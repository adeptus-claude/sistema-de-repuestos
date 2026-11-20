import { Router } from 'express'
import { prisma } from '../lib/prisma.js'
import { ApiError } from '../lib/apiError.js'
import { crearNotificacion } from '../lib/notificaciones.js'
import { requiereAuth, requiereTecnico } from '../middleware/auth.js'

export const solicitudesRouter = Router()

function disponibles(pub) {
  return Math.max(0, pub.cantidadTotal - pub.cantidadReservada)
}

const MODALIDADES = ['presencial', 'envio']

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

    const publicacion = await prisma.publicacion.findUnique({ where: { id: publicacionId } })
    if (!publicacion || publicacion.estado !== 'activa') {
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

      const solActualizada = await tx.solicitud.update({
        where: { id: sol.id },
        data: { estado: 'aceptada', entrega: 'pendiente_entrega', respondidaEn: new Date() },
      })

      await crearNotificacion(
        tx,
        sol.compradorId,
        'solicitud_aceptada',
        'Tu solicitud fue aceptada',
        `${req.tecnico.nombreCorto} aceptó tu solicitud de ${sol.cantidad} ${sol.cantidad === 1 ? 'unidad' : 'unidades'} de "${sol.publicacion.nombre}". Unidades reservadas.`,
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

      const solActualizada = await tx.solicitud.update({
        where: { id: sol.id },
        data: { estado: 'rechazada', entrega: null, respondidaEn: new Date() },
      })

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

solicitudesRouter.patch('/:id/coordinacion', requiereAuth, requiereTecnico, async (req, res, next) => {
  try {
    const { fecha, hora, observaciones } = req.body

    if (fecha && hora) {
      const cuando = new Date(`${fecha}T${hora}`)
      if (Number.isNaN(cuando.getTime()) || cuando.getTime() < Date.now()) {
        return res
          .status(400)
          .json({ ok: false, error: 'La fecha y hora de entrega no pueden estar en el pasado.' })
      }
    }

    const actualizada = await prisma.$transaction(async (tx) => {
      const sol = await tx.solicitud.findUnique({ where: { id: req.params.id } })
      if (!sol) throw new ApiError(404, 'Solicitud no encontrada.')
      if (sol.compradorId !== req.tecnico.id && sol.vendedorId !== req.tecnico.id) {
        throw new ApiError(403, 'No tienes acceso a esta solicitud.')
      }
      if (sol.estado !== 'aceptada') {
        throw new ApiError(409, 'Solo se puede coordinar una solicitud aceptada.')
      }

      const solActualizada = await tx.solicitud.update({
        where: { id: sol.id },
        data: {
          coordinacionFecha: fecha || null,
          coordinacionHora: hora || null,
          coordinacionObservaciones: observaciones || null,
          entrega: sol.entrega === 'pendiente_entrega' ? 'en_proceso' : sol.entrega,
        },
      })

      const otroId = sol.compradorId === req.tecnico.id ? sol.vendedorId : sol.compradorId
      await crearNotificacion(
        tx,
        otroId,
        'coordinacion_actualizada',
        'Datos de entrega actualizados',
        `${req.tecnico.nombreCorto} registró los datos de coordinación de la solicitud.`,
        { refSolicitudId: sol.id },
      )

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

        await tx.publicacion.update({
          where: { id: sol.publicacionId },
          data: {
            cantidadTotal: { decrement: sol.cantidad },
            cantidadReservada: { decrement: sol.cantidad },
          },
        })

        await tx.solicitud.update({
          where: { id: sol.id },
          data: { entrega: 'finalizada' },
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
          'Entrega confirmada',
          `${req.tecnico.nombreCorto} confirmó la entrega de ${sol.cantidad} ${sol.cantidad === 1 ? 'unidad' : 'unidades'} de "${sol.publicacion.nombre}". La operación quedó registrada.`,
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

      if (sol.estado === 'aceptada') {
        await tx.$executeRaw`
          UPDATE "Publicacion"
          SET "cantidadReservada" = GREATEST(0, "cantidadReservada" - ${sol.cantidad})
          WHERE id = ${sol.publicacionId}
        `
      }

      const solActualizada = await tx.solicitud.update({
        where: { id: sol.id },
        data: { estado: 'cancelada', entrega: null },
      })

      const otroId = sol.compradorId === req.tecnico.id ? sol.vendedorId : sol.compradorId
      await crearNotificacion(
        tx,
        otroId,
        'solicitud_cancelada',
        'Solicitud cancelada',
        `${req.tecnico.nombreCorto} canceló la solicitud de "${sol.publicacion.nombre}". Las unidades reservadas fueron liberadas.`,
        { refSolicitudId: sol.id },
      )

      return solActualizada
    })

    res.json({ ok: true, solicitud: actualizada })
  } catch (err) {
    next(err)
  }
})
