import { Router } from 'express'
import { prisma } from '../lib/prisma.js'
import { requiereAuth } from '../middleware/auth.js'
import { SIN_CALIFICACIONES, calificacionPublica, reputacionDe } from '../lib/calificaciones.js'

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
    const reputacion = await reputacionDe(tecnicos.map((t) => t.id))
    res.json({
      ok: true,
      tecnicos: tecnicos.map((t) => ({
        ...conEstado(t),
        reputacion: reputacion.get(t.id) || SIN_CALIFICACIONES,
      })),
    })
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
    const reputacion = await reputacionDe([tecnico.id])
    res.json({
      ok: true,
      tecnico: { ...conEstado(tecnico), reputacion: reputacion.get(tecnico.id) || SIN_CALIFICACIONES },
    })
  } catch (err) {
    next(err)
  }
})

// Calificaciones recibidas, las más recientes primero. `comoVendedor` indica
// si el técnico fue el vendedor en esa operación (lo calificó su comprador).
tecnicosRouter.get('/:id/calificaciones', requiereAuth, async (req, res, next) => {
  try {
    const calificaciones = await prisma.calificacion.findMany({
      where: { calificadoId: req.params.id },
      include: {
        autor: { select: { id: true, nombreCorto: true, taller: true } },
        operacion: { select: { skuNombre: true, vendedorId: true } },
      },
      orderBy: { creadaEn: 'desc' },
      take: 50,
    })
    res.json({
      ok: true,
      calificaciones: calificaciones.map(({ operacion, ...c }) =>
        calificacionPublica({
          ...c,
          skuNombre: operacion.skuNombre,
          comoVendedor: operacion.vendedorId === req.params.id,
        }),
      ),
    })
  } catch (err) {
    next(err)
  }
})
