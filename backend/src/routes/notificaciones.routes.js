import { Router } from 'express'
import { prisma } from '../lib/prisma.js'
import { requiereAuth, requiereTecnico } from '../middleware/auth.js'

export const notificacionesRouter = Router()

notificacionesRouter.get('/', requiereAuth, requiereTecnico, async (req, res, next) => {
  try {
    const notificaciones = await prisma.notificacion.findMany({
      where: { tecnicoId: req.tecnico.id },
      orderBy: { fecha: 'desc' },
    })
    const noLeidas = notificaciones.filter((n) => !n.leida).length
    res.json({ ok: true, notificaciones, noLeidas })
  } catch (err) {
    next(err)
  }
})

notificacionesRouter.patch('/:id/leida', requiereAuth, requiereTecnico, async (req, res, next) => {
  try {
    const { leida = true } = req.body
    const notificacion = await prisma.notificacion.findUnique({ where: { id: req.params.id } })
    if (!notificacion) {
      return res.status(404).json({ ok: false, error: 'Notificación no encontrada.' })
    }
    if (notificacion.tecnicoId !== req.tecnico.id) {
      return res.status(403).json({ ok: false, error: 'No tienes acceso a esta notificación.' })
    }

    const actualizada = await prisma.notificacion.update({
      where: { id: notificacion.id },
      data: { leida: Boolean(leida) },
    })
    res.json({ ok: true, notificacion: actualizada })
  } catch (err) {
    next(err)
  }
})

notificacionesRouter.patch('/leer-todas', requiereAuth, requiereTecnico, async (req, res, next) => {
  try {
    await prisma.notificacion.updateMany({
      where: { tecnicoId: req.tecnico.id, leida: false },
      data: { leida: true },
    })
    res.json({ ok: true })
  } catch (err) {
    next(err)
  }
})
