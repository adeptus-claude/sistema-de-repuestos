import { Router } from 'express'
import { prisma } from '../lib/prisma.js'
import { requiereAuth } from '../middleware/auth.js'

export const catalogosRouter = Router()

// Pública (sin requiereAuth): el formulario de registro necesita mostrar
// las zonas antes de que exista una sesión. No es información sensible.
catalogosRouter.get('/zonas', async (req, res, next) => {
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
