import { Router } from 'express'
import { prisma } from '../lib/prisma.js'
import { requiereAuth } from '../middleware/auth.js'

export const tecnicosRouter = Router()

// El frontend decide por sí mismo si oculta técnicos suspendidos (igual que hacía
// con los datos de demostración), así que aquí se devuelven todos, con el estado
// de la cuenta (que vive en Usuario) aplanado como `estado` para no romper esa lógica.
function conEstado(tecnico) {
  const { usuario, ...resto } = tecnico
  return { ...resto, estado: usuario.estado }
}

tecnicosRouter.get('/', requiereAuth, async (req, res, next) => {
  try {
    const { zonaId } = req.query
    const tecnicos = await prisma.tecnico.findMany({
      where: zonaId ? { zonaId } : {},
      include: { zona: true, usuario: { select: { estado: true } } },
      orderBy: { nombreCorto: 'asc' },
    })
    res.json({ ok: true, tecnicos: tecnicos.map(conEstado) })
  } catch (err) {
    next(err)
  }
})

tecnicosRouter.get('/:id', requiereAuth, async (req, res, next) => {
  try {
    const tecnico = await prisma.tecnico.findUnique({
      where: { id: req.params.id },
      include: { zona: true, usuario: { select: { estado: true } } },
    })
    if (!tecnico) return res.status(404).json({ ok: false, error: 'Técnico no encontrado.' })
    res.json({ ok: true, tecnico: conEstado(tecnico) })
  } catch (err) {
    next(err)
  }
})
