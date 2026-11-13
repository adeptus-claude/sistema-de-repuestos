import fs from 'fs'
import multer from 'multer'
import path from 'path'
import { ApiError } from './apiError.js'

export const CARPETA_UPLOADS = path.join(process.cwd(), 'uploads')
fs.mkdirSync(CARPETA_UPLOADS, { recursive: true })

const TIPOS_PERMITIDOS = ['image/jpeg', 'image/png', 'image/webp']

const storage = multer.diskStorage({
  destination: CARPETA_UPLOADS,
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg'
    const nombre = `${Date.now()}-${Math.random().toString(16).slice(2, 10)}${ext}`
    cb(null, nombre)
  },
})

const subirImagen = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!TIPOS_PERMITIDOS.includes(file.mimetype)) {
      return cb(new Error('Solo se permiten imágenes JPG, PNG o WEBP.'))
    }
    cb(null, true)
  },
}).single('imagen')

// Traduce cualquier error de multer (tipo no permitido, archivo muy grande) a
// un ApiError 400 legible, en vez de dejar que caiga al manejador 500 genérico.
export function conImagen(req, res, next) {
  subirImagen(req, res, (err) => {
    if (err) return next(new ApiError(400, err.message || 'No se pudo procesar la imagen.'))
    next()
  })
}
