import { Router } from 'express'
import { prisma } from '../lib/prisma.js'
import { ApiError } from '../lib/apiError.js'
import { crearNotificacion } from '../lib/notificaciones.js'
import { errorDeFechaDeEntrega, nombreDeFecha } from '../lib/horario.js'
import { requiereAuth, requiereTecnico } from '../middleware/auth.js'

export const solicitudesRouter = Router()

function disponibles(pub) {
  return Math.max(0, pub.cantidadTotal - pub.cantidadReservada)
}

const MODALIDADES = ['presencial', 'envio']

// Cambia el estado solo si la solicitud sigue como se leyó. Si dos personas
// responden a la vez (o alguien toca dos veces el botón), la segunda recibe un
// 409 en vez de reservar o descontar unidades dos veces.
async function cambiarSiSigueIgual(tx, where, data, error) {
  const { count } = await tx.solicitud.updateMany({ where, data })
  if (count === 0) throw new ApiError(409, error)
  return tx.solicitud.findUnique({ where: { id: where.id } })
}

const SIN_FINALIZAR = { OR: [{ entrega: null }, { entrega: { not: 'finalizada' } }] }

solicitudesRouter.post('/', requiereAuth, requiereTecnico, async (req, res, next) => {
  try {
    const { publicacionId, cantidad, modalidadEntrega, nota } = req.body

    if (!publicacionId || !MODALIDADES.includes(modalidadEntrega)) {
      return res.status(400).json({ ok: false, error: 'Faltan campos obligatorios.' })
    }
    const cant = Number(cantidad)
    if (!Number.isFinite(cant) || cant < 1) {
      return res.status(400).json({ ok: false, error: 'Indica una cantidad válida.' })
    }

    const publicacion = await prisma.publicacion.findUnique({
      where: { id: publicacionId },
      include: { tecnico: { select: { usuario: { select: { estado: true } } } } },
    })
    if (
      !publicacion ||
      publicacion.estado !== 'activa' ||
      publicacion.tecnico.usuario.estado !== 'activo'
    ) {
      return res.status(404).json({ ok: false, error: 'La publicación ya no existe.' })
    }
    if (publicacion.tecnicoId === req.tecnico.id) {
      return res.status(400).json({ ok: false, error: 'No puedes solicitar tu propia publicación.' })
    }
    const libres = disponibles(publicacion)
    if (cant > libres) {
      return res
        .status(400)
        .json({ ok: false, error: `Solo hay ${libres} ${libres === 1 ? 'unidad' : 'unidades'} disponibles.` })
    }

    const solicitud = await prisma.$transaction(async (tx) => {
      const creada = await tx.solicitud.create({
        data: {
          publicacionId,
          compradorId: req.tecnico.id,
          vendedorId: publicacion.tecnicoId,
          cantidad: cant,
          modalidadEntrega,
          estado: 'pendiente',
          nota: nota || null,
        },
      })
      await crearNotificacion(
        tx,
        publicacion.tecnicoId,
        'solicitud_recibida',
        'Nueva solicitud de compra',
        `${req.tecnico.nombreCorto} solicitó ${cant} ${cant === 1 ? 'unidad' : 'unidades'} de "${publicacion.nombre}".`,
        { refSolicitudId: creada.id },
      )
      return creada
    })

    res.status(201).json({ ok: true, solicitud })
  } catch (err) {
    next(err)
  }
})

solicitudesRouter.get('/', requiereAuth, requiereTecnico, async (req, res, next) => {
  try {
    const { rol } = req.query
    const where =
      rol === 'compra'
        ? { compradorId: req.tecnico.id }
        : rol === 'venta'
          ? { vendedorId: req.tecnico.id }
          : { OR: [{ compradorId: req.tecnico.id }, { vendedorId: req.tecnico.id }] }

    const solicitudes = await prisma.solicitud.findMany({
      where,
      include: {
        publicacion: true,
        comprador: { select: { id: true, nombreCorto: true, taller: true } },
        vendedor: { select: { id: true, nombreCorto: true, taller: true } },
      },
      orderBy: { creadaEn: 'desc' },
    })
    res.json({ ok: true, solicitudes })
  } catch (err) {
    next(err)
  }
})

solicitudesRouter.get('/:id', requiereAuth, requiereTecnico, async (req, res, next) => {
  try {
    const solicitud = await prisma.solicitud.findUnique({
      where: { id: req.params.id },
      include: {
        publicacion: true,
        comprador: { select: { id: true, nombreCorto: true, taller: true, celular: true } },
        vendedor: { select: { id: true, nombreCorto: true, taller: true, celular: true } },
      },
    })
    if (!solicitud) return res.status(404).json({ ok: false, error: 'Solicitud no encontrada.' })
    if (solicitud.compradorId !== req.tecnico.id && solicitud.vendedorId !== req.tecnico.id) {
      return res.status(403).json({ ok: false, error: 'No tienes acceso a esta solicitud.' })
    }
    res.json({ ok: true, solicitud })
  } catch (err) {
    next(err)
  }
})

solicitudesRouter.patch('/:id/aceptar', requiereAuth, requiereTecnico, async (req, res, next) => {
  try {
    const actualizada = await prisma.$transaction(async (tx) => {
      const sol = await tx.solicitud.findUnique({
        where: { id: req.params.id },
        include: { publicacion: true },
      })
      if (!sol) throw new ApiError(404, 'Solicitud no encontrada.')
      if (sol.vendedorId !== req.tecnico.id) {
        throw new ApiError(403, 'Solo el vendedor puede responder esta solicitud.')
      }
      if (sol.estado !== 'pendiente') {
        throw new ApiError(409, 'La solicitud ya fue respondida.')
      }

      const solActualizada = await cambiarSiSigueIgual(
        tx,
        { id: sol.id, estado: 'pendiente' },
        { estado: 'aceptada', entrega: 'pendiente_entrega', respondidaEn: new Date() },
        'La solicitud ya fue respondida.',
      )

      // Reserva atómica: la condición y el incremento ocurren en una sola
      // instrucción SQL para que dos aceptaciones simultáneas no sobrevendan.
      const afectados = await tx.$executeRaw`
        UPDATE "Publicacion"
        SET "cantidadReservada" = "cantidadReservada" + ${sol.cantidad}
        WHERE id = ${sol.publicacionId}
          AND "cantidadTotal" - "cantidadReservada" >= ${sol.cantidad}
      `
      if (afectados === 0) {
        throw new ApiError(
          409,
          `Ya no hay stock suficiente. Disponibles: ${disponibles(sol.publicacion)}.`,
        )
      }

      await crearNotificacion(
        tx,
        sol.compradorId,
        'solicitud_aceptada',
        'Tu solicitud fue aceptada',
        `${req.tecnico.nombreCorto} aceptó tu solicitud de ${sol.cantidad} ${sol.cantidad === 1 ? 'unidad' : 'unidades'} de "${sol.publicacion.nombre}". Ya están reservadas: propón el día de entrega.`,
        { refSolicitudId: sol.id },
      )

      return solActualizada
    })

    res.json({ ok: true, solicitud: actualizada })
  } catch (err) {
    next(err)
  }
})

solicitudesRouter.patch('/:id/rechazar', requiereAuth, requiereTecnico, async (req, res, next) => {
  try {
    const actualizada = await prisma.$transaction(async (tx) => {
      const sol = await tx.solicitud.findUnique({
        where: { id: req.params.id },
        include: { publicacion: true },
      })
      if (!sol) throw new ApiError(404, 'Solicitud no encontrada.')
      if (sol.vendedorId !== req.tecnico.id) {
        throw new ApiError(403, 'Solo el vendedor puede responder esta solicitud.')
      }
      if (sol.estado !== 'pendiente') {
        throw new ApiError(409, 'La solicitud ya fue respondida.')
      }

      const solActualizada = await cambiarSiSigueIgual(
        tx,
        { id: sol.id, estado: 'pendiente' },
        { estado: 'rechazada', entrega: null, respondidaEn: new Date() },
        'La solicitud ya fue respondida.',
      )

      await crearNotificacion(
        tx,
        sol.compradorId,
        'solicitud_rechazada',
        'Solicitud rechazada',
        `${req.tecnico.nombreCorto} rechazó tu solicitud de "${sol.publicacion.nombre}".`,
        { refSolicitudId: sol.id },
      )

      return solActualizada
    })

    res.json({ ok: true, solicitud: actualizada })
  } catch (err) {
    next(err)
  }
})

// Día de entrega. El comprador lo propone y el vendedor, que conoce su taller,
// lo confirma o define otro:
//   entrega = pendiente_entrega + fecha  → día propuesto, falta que el vendedor confirme
//   entrega = en_proceso                 → día acordado
// La hora la conversan entre ellos por WhatsApp. `hora` se sigue aceptando por
// las solicitudes que ya la tenían, pero la pantalla ya no la pide.
solicitudesRouter.patch('/:id/coordinacion', requiereAuth, requiereTecnico, async (req, res, next) => {
  try {
    const { fecha, hora, observaciones } = req.body
    const indicaciones = typeof observaciones === 'string' ? observaciones.trim() || null : null

    const actualizada = await prisma.$transaction(async (tx) => {
      const sol = await tx.solicitud.findUnique({
        where: { id: req.params.id },
        include: { publicacion: true, vendedor: { select: { horario: true } } },
      })
      if (!sol) throw new ApiError(404, 'Solicitud no encontrada.')
      if (sol.compradorId !== req.tecnico.id && sol.vendedorId !== req.tecnico.id) {
        throw new ApiError(403, 'No tienes acceso a esta solicitud.')
      }
      if (sol.estado !== 'aceptada') {
        throw new ApiError(409, 'Solo se puede coordinar una solicitud aceptada.')
      }
      if (sol.entrega === 'finalizada') {
        throw new ApiError(409, 'La entrega ya fue confirmada.')
      }
      const error = errorDeFechaDeEntrega(fecha, sol.vendedor.horario)
      if (error) throw new ApiError(400, error)

      const soyVendedor = sol.vendedorId === req.tecnico.id
      const mismoDia = sol.coordinacionFecha === fecha
      // Cambiar solo las indicaciones no deshace un día ya acordado.
      const entrega = soyVendedor ? 'en_proceso' : mismoDia ? sol.entrega : 'pendiente_entrega'

      const solActualizada = await cambiarSiSigueIgual(
        tx,
        { id: sol.id, estado: 'aceptada', ...SIN_FINALIZAR },
        {
          coordinacionFecha: fecha,
          coordinacionHora: hora || (mismoDia ? sol.coordinacionHora : null),
          coordinacionObservaciones: indicaciones,
          entrega,
        },
        'La solicitud cambió mientras la editabas. Revísala otra vez.',
      )

      const dia = nombreDeFecha(fecha)
      const yo = req.tecnico.nombreCorto
      const repuesto = `"${sol.publicacion.nombre}"`
      const yaAcordado = mismoDia && sol.entrega === entrega
      const [titulo, detalle] = yaAcordado
        ? ['Indicaciones de entrega actualizadas', `${yo} actualizó las indicaciones para la entrega de ${repuesto}.`]
        : !soyVendedor
          ? ['Día de entrega propuesto', `${yo} propone el ${dia} para la entrega de ${repuesto}. Confírmalo o elige otro día.`]
          : mismoDia
            ? ['Día de entrega confirmado', `${yo} confirmó el ${dia} para la entrega de ${repuesto}. Acuerden la hora por WhatsApp.`]
            : ['Día de entrega definido', `${yo} definió el ${dia} para la entrega de ${repuesto}. Si no puedes, propón otro día.`]

      const otroId = soyVendedor ? sol.compradorId : sol.vendedorId
      await crearNotificacion(tx, otroId, 'coordinacion_actualizada', titulo, detalle, {
        refSolicitudId: sol.id,
      })

      return solActualizada
    })

    res.json({ ok: true, solicitud: actualizada })
  } catch (err) {
    next(err)
  }
})

solicitudesRouter.patch(
  '/:id/confirmar-entrega',
  requiereAuth,
  requiereTecnico,
  async (req, res, next) => {
    try {
      const operacion = await prisma.$transaction(async (tx) => {
        const sol = await tx.solicitud.findUnique({
          where: { id: req.params.id },
          include: { publicacion: true },
        })
        if (!sol) throw new ApiError(404, 'Solicitud no encontrada.')
        if (sol.vendedorId !== req.tecnico.id) {
          throw new ApiError(403, 'Solo el vendedor puede confirmar la entrega.')
        }
        if (sol.estado !== 'aceptada') {
          throw new ApiError(409, 'La solicitud no está aceptada.')
        }
        if (sol.entrega === 'finalizada') {
          throw new ApiError(409, 'La entrega ya fue confirmada.')
        }

        await cambiarSiSigueIgual(
          tx,
          { id: sol.id, estado: 'aceptada', ...SIN_FINALIZAR },
          { entrega: 'finalizada' },
          'La entrega ya fue confirmada.',
        )

        await tx.publicacion.update({
          where: { id: sol.publicacionId },
          data: {
            cantidadTotal: { decrement: sol.cantidad },
            cantidadReservada: { decrement: sol.cantidad },
          },
        })

        const creada = await tx.operacion.create({
          data: {
            solicitudId: sol.id,
            publicacionId: sol.publicacionId,
            skuNombre: sol.publicacion.nombre,
            compradorId: sol.compradorId,
            vendedorId: sol.vendedorId,
            cantidad: sol.cantidad,
            precioPublicado: sol.publicacion.precio,
            modalidadEntrega: sol.modalidadEntrega,
            estado: 'finalizada',
            confirmadaPorId: req.tecnico.id,
          },
        })

        await crearNotificacion(
          tx,
          sol.compradorId,
          'operacion_finalizada',
          'Compra completada',
          `${req.tecnico.nombreCorto} confirmó que te entregó ${sol.cantidad} ${sol.cantidad === 1 ? 'unidad' : 'unidades'} de "${sol.publicacion.nombre}". Ya está en tus compras: puedes calificar al vendedor.`,
          { refOperacionId: creada.id },
        )

        return creada
      })

      res.status(201).json({ ok: true, operacion })
    } catch (err) {
      next(err)
    }
  },
)

solicitudesRouter.patch('/:id/cancelar', requiereAuth, requiereTecnico, async (req, res, next) => {
  try {
    const actualizada = await prisma.$transaction(async (tx) => {
      const sol = await tx.solicitud.findUnique({
        where: { id: req.params.id },
        include: { publicacion: true },
      })
      if (!sol) throw new ApiError(404, 'Solicitud no encontrada.')
      if (sol.compradorId !== req.tecnico.id && sol.vendedorId !== req.tecnico.id) {
        throw new ApiError(403, 'No tienes acceso a esta solicitud.')
      }
      if (sol.entrega === 'finalizada') {
        throw new ApiError(409, 'La operación ya fue finalizada.')
      }
      if (!['pendiente', 'aceptada'].includes(sol.estado)) {
        throw new ApiError(409, 'La solicitud ya no se puede cancelar.')
      }

      const solActualizada = await cambiarSiSigueIgual(
        tx,
        { id: sol.id, estado: sol.estado, ...SIN_FINALIZAR },
        { estado: 'cancelada', entrega: null },
        'La solicitud cambió mientras la cancelabas. Revísala otra vez.',
      )

      if (sol.estado === 'aceptada') {
        await tx.$executeRaw`
          UPDATE "Publicacion"
          SET "cantidadReservada" = GREATEST(0, "cantidadReservada" - ${sol.cantidad})
          WHERE id = ${sol.publicacionId}
        `
      }

      const otroId = sol.compradorId === req.tecnico.id ? sol.vendedorId : sol.compradorId
      await crearNotificacion(
        tx,
        otroId,
        'solicitud_cancelada',
        'Solicitud cancelada',
        `${req.tecnico.nombreCorto} canceló la solicitud de "${sol.publicacion.nombre}".${sol.estado === 'aceptada' ? ' Las unidades reservadas fueron liberadas.' : ''}`,
        { refSolicitudId: sol.id },
      )

      return solActualizada
    })

    res.json({ ok: true, solicitud: actualizada })
  } catch (err) {
    next(err)
  }
})
