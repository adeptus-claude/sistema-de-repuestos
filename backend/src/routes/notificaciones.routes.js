import { Router } from 'express'
import { prisma } from '../lib/prisma.js'
import { requiereAuth, requiereTecnico } from '../middleware/auth.js'

export const notificacionesRouter = Router()

const POR_PAGINA = 20
const MAX_POR_PAGINA = 50

// Cursor = posición de una notificación en el orden (fecha desc, id desc).
// Se pagina "a partir de esta" y no por número de página: los avisos nuevos
// entran arriba y con páginas numeradas correrían todo (repetidos o saltos).
function cursorDe(n) {
  return n ? `${n.fecha.toISOString()}_${n.id}` : null
}

function leerCursor(valor) {
  if (typeof valor !== 'string') return null
  const corte = valor.indexOf('_')
  const fecha = new Date(valor.slice(0, corte))
  const id = valor.slice(corte + 1)
  if (corte < 0 || Number.isNaN(fecha.getTime()) || !id) return null
  return { fecha, id }
}

// GET /notificaciones?antes=<cursor>&limite=20&soloNoLeidas=1
//   Una página del historial, de la más reciente a la más antigua.
// GET /notificaciones?despues=<cursor>
//   Solo las posteriores a ese cursor (lo que usa la revisión periódica).
// Siempre devuelve `noLeidas` contado en la base, no en la página.
notificacionesRouter.get('/', requiereAuth, requiereTecnico, async (req, res, next) => {
  try {
    const tecnicoId = req.tecnico.id
    const antes = leerCursor(req.query.antes)
    const despues = leerCursor(req.query.despues)
    if ((req.query.antes && !antes) || (req.query.despues && !despues)) {
      return res.status(400).json({ ok: false, error: 'Cursor de paginación inválido.' })
    }
    const limite = Math.min(Math.max(Number(req.query.limite) || POR_PAGINA, 1), MAX_POR_PAGINA)

    const where = { tecnicoId }
    if (req.query.soloNoLeidas === '1') where.leida = false
    if (antes) {
      where.OR = [{ fecha: { lt: antes.fecha } }, { fecha: antes.fecha, id: { lt: antes.id } }]
    } else if (despues) {
      where.OR = [{ fecha: { gt: despues.fecha } }, { fecha: despues.fecha, id: { gt: despues.id } }]
    }

    const [filas, noLeidas] = await Promise.all([
      prisma.notificacion.findMany({
        where,
        orderBy: [{ fecha: 'desc' }, { id: 'desc' }],
        // Una de más para saber si hay otra página sin hacer un count.
        take: despues ? MAX_POR_PAGINA : limite + 1,
      }),
      prisma.notificacion.count({ where: { tecnicoId, leida: false } }),
    ])

    const hayMas = !despues && filas.length > limite
    const notificaciones = hayMas ? filas.slice(0, limite) : filas
    res.json({
      ok: true,
      notificaciones,
      noLeidas,
      hayMas,
      siguiente: hayMas ? cursorDe(notificaciones.at(-1)) : null,
    })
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
    const noLeidas = await prisma.notificacion.count({
      where: { tecnicoId: req.tecnico.id, leida: false },
    })
    res.json({ ok: true, notificacion: actualizada, noLeidas })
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
    res.json({ ok: true, noLeidas: 0 })
  } catch (err) {
    next(err)
  }
})
