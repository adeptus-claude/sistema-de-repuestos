import { Router } from 'express'
import { prisma } from '../lib/prisma.js'
import { ApiError } from '../lib/apiError.js'
import { olvidarUsuario, requiereAuth, requiereTecnico } from '../middleware/auth.js'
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

// El técnico edita su propio perfil. El correo no se cambia aquí: es con lo que
// inicia sesión.
tecnicosRouter.put('/yo', requiereAuth, requiereTecnico, async (req, res, next) => {
  try {
    const data = {}
    for (const campo of ['nombres', 'apellidos', 'celular', 'taller', 'direccion', 'horario']) {
      const valor = typeof req.body[campo] === 'string' ? req.body[campo].trim() : ''
      if (!valor) throw new ApiError(400, 'Faltan campos obligatorios.')
      if (valor.length > 120) throw new ApiError(400, 'Uno de los datos es demasiado largo.')
      data[campo] = valor
    }
    if (data.celular.replace(/\D/g, '').length < 8) {
      throw new ApiError(400, 'El celular debe tener al menos 8 dígitos.')
    }
    data.lat = Number(req.body.lat)
    data.lng = Number(req.body.lng)
    if (!(Math.abs(data.lat) <= 90 && Math.abs(data.lng) <= 180) || req.body.lat == null || req.body.lng == null) {
      throw new ApiError(400, 'Marca la ubicación de tu taller en el mapa.')
    }
    const zona = await prisma.zona.findUnique({ where: { id: String(req.body.zonaId || '') } })
    if (!zona) throw new ApiError(400, 'La zona indicada no existe.')
    data.zonaId = zona.id
    data.nombreCorto = `Tec. ${data.nombres} ${data.apellidos.split(' ')[0]}`

    const tecnico = await prisma.tecnico.update({ where: { id: req.tecnico.id }, data })
    olvidarUsuario(req.usuario.id)
    res.json({ ok: true, tecnico })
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
