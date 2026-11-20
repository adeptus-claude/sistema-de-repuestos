import { Router } from 'express'
import { prisma } from '../lib/prisma.js'
import { ApiError } from '../lib/apiError.js'
import { requiereAuth, requiereTecnico } from '../middleware/auth.js'
import { crearNotificacion } from '../lib/notificaciones.js'
import { MAX_COMENTARIO, calificacionPublica } from '../lib/calificaciones.js'

export const operacionesRouter = Router()

const CAMPOS_CALIFICACION = {
  id: true,
  autorId: true,
  calificadoId: true,
  estrellas: true,
  comentario: true,
  comentarioOculto: true,
  creadaEn: true,
}

function conCalificacionesPublicas(op) {
  return { ...op, calificaciones: op.calificaciones.map(calificacionPublica) }
}

operacionesRouter.get('/', requiereAuth, requiereTecnico, async (req, res, next) => {
  try {
    const { rol } = req.query
    const where =
      rol === 'compra'
        ? { compradorId: req.tecnico.id }
        : rol === 'venta'
          ? { vendedorId: req.tecnico.id }
          : { OR: [{ compradorId: req.tecnico.id }, { vendedorId: req.tecnico.id }] }

    const operaciones = await prisma.operacion.findMany({
      where,
      include: {
        comprador: { select: { id: true, nombreCorto: true, taller: true } },
        vendedor: { select: { id: true, nombreCorto: true, taller: true } },
        calificaciones: { select: CAMPOS_CALIFICACION },
      },
      orderBy: { fecha: 'desc' },
    })
    res.json({ ok: true, operaciones: operaciones.map(conCalificacionesPublicas) })
  } catch (err) {
    next(err)
  }
})

operacionesRouter.get('/:id', requiereAuth, requiereTecnico, async (req, res, next) => {
  try {
    const operacion = await prisma.operacion.findUnique({
      where: { id: req.params.id },
      include: {
        solicitud: true,
        comprador: { select: { id: true, nombreCorto: true, taller: true, celular: true } },
        vendedor: { select: { id: true, nombreCorto: true, taller: true, celular: true } },
        calificaciones: { select: CAMPOS_CALIFICACION },
      },
    })
    if (!operacion) return res.status(404).json({ ok: false, error: 'Operación no encontrada.' })
    if (operacion.compradorId !== req.tecnico.id && operacion.vendedorId !== req.tecnico.id) {
      return res.status(403).json({ ok: false, error: 'No tienes acceso a esta operación.' })
    }
    res.json({ ok: true, operacion: conCalificacionesPublicas(operacion) })
  } catch (err) {
    next(err)
  }
})

// Cada participante califica una sola vez al otro, solo con la operación
// finalizada. La calificación es definitiva (no hay endpoint para editarla).
operacionesRouter.post(
  '/:id/calificacion',
  requiereAuth,
  requiereTecnico,
  async (req, res, next) => {
    try {
      const estrellas = Number(req.body.estrellas)
      if (!Number.isInteger(estrellas) || estrellas < 1 || estrellas > 5) {
        throw new ApiError(400, 'La calificación debe ser de 1 a 5 estrellas.')
      }
      const comentario = typeof req.body.comentario === 'string' ? req.body.comentario.trim() : ''
      if (comentario.length > MAX_COMENTARIO) {
        throw new ApiError(400, `El comentario no puede superar los ${MAX_COMENTARIO} caracteres.`)
      }

      const op = await prisma.operacion.findUnique({ where: { id: req.params.id } })
      if (!op) throw new ApiError(404, 'Operación no encontrada.')
      const yo = req.tecnico.id
      if (op.compradorId !== yo && op.vendedorId !== yo) {
        throw new ApiError(403, 'Solo los participantes de la operación pueden calificar.')
      }
      if (op.estado !== 'finalizada') {
        throw new ApiError(409, 'Solo se pueden calificar operaciones finalizadas.')
      }
      const calificadoId = op.compradorId === yo ? op.vendedorId : op.compradorId

      const calificacion = await prisma.$transaction(async (tx) => {
        const creada = await tx.calificacion.create({
          data: {
            operacionId: op.id,
            autorId: yo,
            calificadoId,
            estrellas,
            comentario: comentario || null,
          },
          select: CAMPOS_CALIFICACION,
        })
        await crearNotificacion(
          tx,
          calificadoId,
          'calificacion_recibida',
          'Recibiste una calificación',
          `${req.tecnico.nombreCorto} te calificó con ${estrellas} ${estrellas === 1 ? 'estrella' : 'estrellas'} por la operación de "${op.skuNombre}".`,
          { refOperacionId: op.id },
        )
        return creada
      })

      res.status(201).json({ ok: true, calificacion: calificacionPublica(calificacion) })
    } catch (err) {
      if (err.code === 'P2002') {
        return next(new ApiError(409, 'Ya calificaste esta operación.'))
      }
      next(err)
    }
  },
)
