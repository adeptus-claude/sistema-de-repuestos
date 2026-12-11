import { Router } from 'express'
import { prisma } from '../lib/prisma.js'
import { ApiError } from '../lib/apiError.js'
import { olvidarUsuario, requiereAuth, requiereAdmin } from '../middleware/auth.js'
import { SIN_CALIFICACIONES, reputacionDe } from '../lib/calificaciones.js'
import { crearNotificacion } from '../lib/notificaciones.js'

export const adminRouter = Router()

adminRouter.use(requiereAuth, requiereAdmin)

function disponibles(pub) {
  return Math.max(0, pub.cantidadTotal - pub.cantidadReservada)
}

// --- Técnicos -------------------------------------------------------------

adminRouter.get('/tecnicos', async (req, res, next) => {
  try {
    const tecnicos = await prisma.tecnico.findMany({
      include: { zona: true, usuario: { select: { correo: true, estado: true, rol: true } } },
      orderBy: { nombreCorto: 'asc' },
    })
    const reputacion = await reputacionDe(tecnicos.map((t) => t.id))
    res.json({
      ok: true,
      tecnicos: tecnicos.map((t) => ({
        ...t,
        correo: t.usuario.correo,
        estado: t.usuario.estado,
        reputacion: reputacion.get(t.id) || SIN_CALIFICACIONES,
      })),
    })
  } catch (err) {
    next(err)
  }
})

adminRouter.patch('/tecnicos/:id/estado', async (req, res, next) => {
  try {
    const tecnico = await prisma.tecnico.findUnique({ where: { id: req.params.id } })
    if (!tecnico) throw new ApiError(404, 'Técnico no encontrado.')

    const usuario = await prisma.usuario.findUnique({ where: { id: tecnico.usuarioId } })
    const nuevoEstado = usuario.estado === 'activo' ? 'suspendido' : 'activo'
    await prisma.usuario.update({ where: { id: usuario.id }, data: { estado: nuevoEstado } })
    olvidarUsuario(usuario.id)
    res.json({ ok: true, estado: nuevoEstado })
  } catch (err) {
    next(err)
  }
})

// --- Categorías -------------------------------------------------------------

adminRouter.get('/categorias', async (req, res, next) => {
  try {
    const categorias = await prisma.categoria.findMany({
      include: { _count: { select: { publicaciones: true } } },
      orderBy: { nombre: 'asc' },
    })
    res.json({ ok: true, categorias })
  } catch (err) {
    next(err)
  }
})

// Dos categorías con el mismo nombre confunden a quien publica.
async function exigirNombreLibre(nombre, idPropio) {
  const repetida = await prisma.categoria.findFirst({
    where: {
      nombre: { equals: nombre, mode: 'insensitive' },
      ...(idPropio ? { id: { not: idPropio } } : {}),
    },
  })
  if (repetida) throw new ApiError(409, `Ya existe la categoría "${repetida.nombre}".`)
}

adminRouter.post('/categorias', async (req, res, next) => {
  try {
    const nombre = (req.body.nombre || '').trim()
    if (!nombre) return res.status(400).json({ ok: false, error: 'Indica un nombre.' })
    await exigirNombreLibre(nombre)
    const categoria = await prisma.categoria.create({ data: { nombre } })
    res.status(201).json({ ok: true, categoria })
  } catch (err) {
    next(err)
  }
})

adminRouter.put('/categorias/:id', async (req, res, next) => {
  try {
    const nombre = (req.body.nombre || '').trim()
    if (!nombre) return res.status(400).json({ ok: false, error: 'Indica un nombre.' })
    await exigirNombreLibre(nombre, req.params.id)
    const categoria = await prisma.categoria.update({
      where: { id: req.params.id },
      data: { nombre },
    })
    res.json({ ok: true, categoria })
  } catch (err) {
    next(err)
  }
})

adminRouter.delete('/categorias/:id', async (req, res, next) => {
  try {
    const enUso = await prisma.publicacion.count({ where: { categoriaId: req.params.id } })
    if (enUso > 0) {
      return res.status(409).json({
        ok: false,
        error: `No se puede eliminar: ${enUso} publicación(es) usan esta categoría.`,
      })
    }
    await prisma.categoria.delete({ where: { id: req.params.id } })
    res.json({ ok: true })
  } catch (err) {
    next(err)
  }
})

// --- Publicaciones (supervisión) -------------------------------------------

adminRouter.get('/publicaciones', async (req, res, next) => {
  try {
    const publicaciones = await prisma.publicacion.findMany({
      include: { categoria: true, tecnico: { select: { id: true, taller: true, nombreCorto: true } } },
      orderBy: { creadaEn: 'desc' },
    })
    res.json({ ok: true, publicaciones: publicaciones.map((p) => ({ ...p, disponibles: disponibles(p) })) })
  } catch (err) {
    next(err)
  }
})

adminRouter.patch('/publicaciones/:id/estado', async (req, res, next) => {
  try {
    const existente = await prisma.publicacion.findUnique({ where: { id: req.params.id } })
    if (!existente) throw new ApiError(404, 'Publicación no encontrada.')
    const nuevoEstado = existente.estado === 'activa' ? 'inactiva' : 'activa'
    // El dueño se entera: antes su repuesto desaparecía del catálogo sin aviso.
    const publicacion = await prisma.$transaction(async (tx) => {
      const cambiada = await tx.publicacion.update({
        where: { id: existente.id },
        data: { estado: nuevoEstado },
      })
      const activa = nuevoEstado === 'activa'
      await crearNotificacion(
        tx,
        existente.tecnicoId,
        'publicacion_moderada',
        activa ? 'Publicación reactivada' : 'Publicación desactivada',
        activa
          ? `El administrador volvió a mostrar "${existente.nombre}" en el catálogo.`
          : `El administrador ocultó "${existente.nombre}" del catálogo. Revisa sus datos antes de volver a publicarla.`,
      )
      return cambiada
    })
    res.json({ ok: true, publicacion })
  } catch (err) {
    next(err)
  }
})

// --- Solicitudes y operaciones (solo consulta) -----------------------------

adminRouter.get('/solicitudes', async (req, res, next) => {
  try {
    const solicitudes = await prisma.solicitud.findMany({
      include: {
        publicacion: { select: { nombre: true, sku: true } },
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

adminRouter.get('/operaciones', async (req, res, next) => {
  try {
    const operaciones = await prisma.operacion.findMany({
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

// --- Calificaciones ---------------------------------------------------------
// El admin ve todas, incluido el texto de los comentarios ocultos, y puede
// ocultar o volver a mostrar un comentario. No puede editar ni borrar
// calificaciones, y las estrellas siempre cuentan en la reputación.

adminRouter.get('/calificaciones', async (req, res, next) => {
  try {
    const calificaciones = await prisma.calificacion.findMany({
      include: {
        autor: { select: { id: true, nombreCorto: true, taller: true } },
        calificado: { select: { id: true, nombreCorto: true, taller: true } },
        operacion: { select: { skuNombre: true } },
      },
      orderBy: { creadaEn: 'desc' },
    })
    res.json({ ok: true, calificaciones })
  } catch (err) {
    next(err)
  }
})

adminRouter.patch('/calificaciones/:id/comentario', async (req, res, next) => {
  try {
    const actual = await prisma.calificacion.findUnique({ where: { id: req.params.id } })
    if (!actual) throw new ApiError(404, 'Calificación no encontrada.')
    if (!actual.comentario) throw new ApiError(409, 'Esta calificación no tiene comentario.')
    const calificacion = await prisma.calificacion.update({
      where: { id: actual.id },
      data: { comentarioOculto: !actual.comentarioOculto },
    })
    res.json({ ok: true, calificacion })
  } catch (err) {
    next(err)
  }
})

// --- Reportes básicos --------------------------------------------------------

adminRouter.get('/reportes', async (req, res, next) => {
  try {
    // Primer día del mes a las 00:00 de Bolivia (UTC-4), no del servidor.
    const enBolivia = new Date(Date.now() - 4 * 3_600_000)
    const inicioMes = new Date(Date.UTC(enBolivia.getUTCFullYear(), enBolivia.getUTCMonth(), 1, 4))

    const [
      tecnicosActivos,
      tecnicosSuspendidos,
      publicacionesActivas,
      publicacionesInactivas,
      solicitudesPendientes,
      solicitudesAceptadas,
      operacionesEsteMes,
      operacionesTotal,
    ] = await Promise.all([
      prisma.usuario.count({ where: { rol: 'tecnico', estado: 'activo' } }),
      prisma.usuario.count({ where: { rol: 'tecnico', estado: 'suspendido' } }),
      prisma.publicacion.count({ where: { estado: 'activa' } }),
      prisma.publicacion.count({ where: { estado: 'inactiva' } }),
      prisma.solicitud.count({ where: { estado: 'pendiente' } }),
      // Una solicitud entregada sigue «aceptada»: aquí solo cuentan las que faltan entregar.
      prisma.solicitud.count({
        where: { estado: 'aceptada', OR: [{ entrega: null }, { entrega: { not: 'finalizada' } }] },
      }),
      prisma.operacion.findMany({ where: { fecha: { gte: inicioMes } }, select: { cantidad: true, precioPublicado: true } }),
      prisma.operacion.count(),
    ])

    const valorEsteMes = operacionesEsteMes.reduce((a, o) => a + o.cantidad * o.precioPublicado, 0)

    res.json({
      ok: true,
      reportes: {
        tecnicosActivos,
        tecnicosSuspendidos,
        publicacionesActivas,
        publicacionesInactivas,
        solicitudesPendientes,
        solicitudesAceptadas,
        operacionesEsteMes: operacionesEsteMes.length,
        valorEsteMes,
        operacionesTotal,
      },
    })
  } catch (err) {
    next(err)
  }
})
