import { Router } from 'express'
import { prisma } from '../lib/prisma.js'
import { requiereAuth } from '../middleware/auth.js'

export const catalogosRouter = Router()

catalogosRouter.get('/zonas', requiereAuth, async (req, res, next) => {
  try {
    const zonas = await prisma.zona.findMany({ orderBy: { nombre: 'asc' } })
    res.json({ ok: true, zonas })
  } catch (err) {
    next(err)
  }
})

catalogosRouter.get('/categorias', requiereAuth, async (req, res, next) => {
  try {
    const categorias = await prisma.categoria.findMany({ orderBy: { nombre: 'asc' } })
    res.json({ ok: true, categorias })
  } catch (err) {
    next(err)
  }
})
