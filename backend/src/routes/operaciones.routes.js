import { Router } from 'express'
import { prisma } from '../lib/prisma.js'
import { requiereAuth, requiereTecnico } from '../middleware/auth.js'

export const operacionesRouter = Router()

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
      },
      orderBy: { fecha: 'desc' },
    })
    res.json({ ok: true, operaciones })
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
      },
    })
    if (!operacion) return res.status(404).json({ ok: false, error: 'Operación no encontrada.' })
    if (operacion.compradorId !== req.tecnico.id && operacion.vendedorId !== req.tecnico.id) {
      return res.status(403).json({ ok: false, error: 'No tienes acceso a esta operación.' })
    }
    res.json({ ok: true, operacion })
  } catch (err) {
    next(err)
  }
})
