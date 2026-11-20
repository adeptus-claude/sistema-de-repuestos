import { Router } from 'express'
import { prisma } from '../lib/prisma.js'
import { requiereAuth, requiereTecnico } from '../middleware/auth.js'
import { conImagen, subirACloudinary } from '../lib/upload.js'

export const publicacionesRouter = Router()

function disponibles(pub) {
  return Math.max(0, pub.cantidadTotal - pub.cantidadReservada)
}

function conDisponibles(pub) {
  return { ...pub, disponibles: disponibles(pub) }
}

// El formulario llega como multipart/form-data (va con el archivo de la imagen),
// así que los modelos viajan como un string JSON en vez de un array nativo.
function parsearModelos(valor) {
  if (Array.isArray(valor)) return valor
  try {
    const lista = JSON.parse(valor)
    return Array.isArray(lista) ? lista : []
  } catch {
    return []
  }
}

// Catálogo: repuestos activos de otros técnicos activos.
publicacionesRouter.get('/', requiereAuth, async (req, res, next) => {
  try {
    const { q, categoriaId, marca, modelo, zonaId, soloDisponibles } = req.query

    const publicaciones = await prisma.publicacion.findMany({
      where: {
        estado: 'activa',
        tecnico: {
          usuario: { estado: 'activo' },
          ...(req.tecnico ? { id: { not: req.tecnico.id } } : {}),
          ...(zonaId ? { zonaId } : {}),
        },
        ...(categoriaId ? { categoriaId } : {}),
        ...(marca ? { marca } : {}),
        ...(modelo ? { modelos: { has: modelo } } : {}),
        ...(q
          ? {
              OR: [
                { nombre: { contains: q, mode: 'insensitive' } },
                { sku: { contains: q, mode: 'insensitive' } },
                { marca: { contains: q, mode: 'insensitive' } },
                { descripcion: { contains: q, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: { categoria: true, tecnico: { include: { zona: true } } },
      orderBy: { creadaEn: 'desc' },
    })

    const resultado = publicaciones
      .map(conDisponibles)
      .filter((p) => soloDisponibles !== 'true' || p.disponibles > 0)

    res.json({ ok: true, publicaciones: resultado })
  } catch (err) {
    next(err)
  }
})

// Inventario propio: todas las publicaciones del técnico autenticado, sin importar el estado.
publicacionesRouter.get('/mias', requiereAuth, requiereTecnico, async (req, res, next) => {
  try {
    const publicaciones = await prisma.publicacion.findMany({
      where: { tecnicoId: req.tecnico.id },
      include: { categoria: true },
      orderBy: { creadaEn: 'desc' },
    })
    res.json({ ok: true, publicaciones: publicaciones.map(conDisponibles) })
  } catch (err) {
    next(err)
  }
})

publicacionesRouter.get('/:id', requiereAuth, async (req, res, next) => {
  try {
    const publicacion = await prisma.publicacion.findUnique({
      where: { id: req.params.id },
      include: { categoria: true, tecnico: { include: { zona: true } } },
    })
    if (!publicacion) {
      return res.status(404).json({ ok: false, error: 'Publicación no encontrada.' })
    }
    res.json({ ok: true, publicacion: conDisponibles(publicacion) })
  } catch (err) {
    next(err)
  }
})

publicacionesRouter.post('/', requiereAuth, requiereTecnico, conImagen, async (req, res, next) => {
  try {
    const { nombre, sku, categoriaId, marca, descripcion, cantidadTotal, precio, precioNegociable } =
      req.body
    const modelos = parsearModelos(req.body.modelos)

    if (!nombre || !categoriaId || !marca || modelos.length === 0) {
      return res.status(400).json({ ok: false, error: 'Faltan campos obligatorios.' })
    }
    if (!req.file) {
      return res.status(400).json({ ok: false, error: 'La imagen del repuesto es obligatoria.' })
    }
    const cantidad = Number(cantidadTotal)
    if (!Number.isFinite(cantidad) || cantidad < 0) {
      return res.status(400).json({ ok: false, error: 'La cantidad debe ser 0 o mayor.' })
    }
    const valorPrecio = Number(precio)
    if (!Number.isFinite(valorPrecio) || valorPrecio <= 0) {
      return res.status(400).json({ ok: false, error: 'Indica un precio válido en bolivianos.' })
    }

    const categoria = await prisma.categoria.findUnique({ where: { id: categoriaId } })
    if (!categoria) {
      return res.status(400).json({ ok: false, error: 'La categoría indicada no existe.' })
    }

    const publicacion = await prisma.publicacion.create({
      data: {
        tecnicoId: req.tecnico.id,
        sku: sku && sku.trim() ? sku.trim().toUpperCase() : null,
        nombre: nombre.trim(),
        categoriaId,
        marca,
        modelos,
        descripcion: (descripcion || '').trim(),
        imagenUrl: await subirACloudinary(req.file.buffer, req.file.mimetype),
        cantidadTotal: cantidad,
        precio: valorPrecio,
        precioNegociable: precioNegociable === 'true' || precioNegociable === true,
      },
    })
    res.status(201).json({ ok: true, publicacion: conDisponibles(publicacion) })
  } catch (err) {
    next(err)
  }
})

publicacionesRouter.put('/:id', requiereAuth, requiereTecnico, conImagen, async (req, res, next) => {
  try {
    const existente = await prisma.publicacion.findUnique({ where: { id: req.params.id } })
    if (!existente) {
      return res.status(404).json({ ok: false, error: 'Publicación no encontrada.' })
    }
    if (existente.tecnicoId !== req.tecnico.id) {
      return res
        .status(403)
        .json({ ok: false, error: 'Solo el técnico propietario puede modificar su inventario.' })
    }

    const { nombre, sku, categoriaId, marca, descripcion, cantidadTotal, precio, precioNegociable } =
      req.body
    const modelos = req.body.modelos !== undefined ? parsearModelos(req.body.modelos) : null

    const cantidad = Number(cantidadTotal)
    if (!Number.isFinite(cantidad) || cantidad < 0) {
      return res.status(400).json({ ok: false, error: 'La cantidad debe ser 0 o mayor.' })
    }
    if (cantidad < existente.cantidadReservada) {
      return res.status(400).json({
        ok: false,
        error: `No puede ser menor que las ${existente.cantidadReservada} unidades reservadas.`,
      })
    }
    const valorPrecio = Number(precio)
    if (!Number.isFinite(valorPrecio) || valorPrecio <= 0) {
      return res.status(400).json({ ok: false, error: 'Indica un precio válido en bolivianos.' })
    }

    if (categoriaId) {
      const categoria = await prisma.categoria.findUnique({ where: { id: categoriaId } })
      if (!categoria) {
        return res.status(400).json({ ok: false, error: 'La categoría indicada no existe.' })
      }
    }

    const nuevaImagenUrl = req.file
      ? await subirACloudinary(req.file.buffer, req.file.mimetype)
      : undefined

    const publicacion = await prisma.publicacion.update({
      where: { id: existente.id },
      data: {
        ...(nombre ? { nombre: nombre.trim() } : {}),
        ...(sku !== undefined ? { sku: sku.trim() ? sku.trim().toUpperCase() : null } : {}),
        ...(categoriaId ? { categoriaId } : {}),
        ...(marca ? { marca } : {}),
        ...(modelos && modelos.length > 0 ? { modelos } : {}),
        ...(descripcion !== undefined ? { descripcion: descripcion.trim() } : {}),
        ...(nuevaImagenUrl ? { imagenUrl: nuevaImagenUrl } : {}),
        cantidadTotal: cantidad,
        precio: valorPrecio,
        precioNegociable: precioNegociable === 'true' || precioNegociable === true,
      },
    })
    res.json({ ok: true, publicacion: conDisponibles(publicacion) })
  } catch (err) {
    next(err)
  }
})

publicacionesRouter.patch('/:id/estado', requiereAuth, requiereTecnico, async (req, res, next) => {
  try {
    const existente = await prisma.publicacion.findUnique({ where: { id: req.params.id } })
    if (!existente) {
      return res.status(404).json({ ok: false, error: 'Publicación no encontrada.' })
    }
    if (existente.tecnicoId !== req.tecnico.id) {
      return res
        .status(403)
        .json({ ok: false, error: 'Solo el técnico propietario puede modificar su inventario.' })
    }

    const nuevoEstado = existente.estado === 'activa' ? 'inactiva' : 'activa'
    const publicacion = await prisma.publicacion.update({
      where: { id: existente.id },
      data: { estado: nuevoEstado },
    })
    res.json({ ok: true, publicacion: conDisponibles(publicacion) })
  } catch (err) {
    next(err)
  }
})
