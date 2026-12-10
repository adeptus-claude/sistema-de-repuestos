import multer from 'multer'
import { v2 as cloudinary } from 'cloudinary'
import { ApiError } from './apiError.js'

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
})

const TIPOS_PERMITIDOS = ['image/jpeg', 'image/png', 'image/webp']

// 4 MB y no más: en Vercel una petición no puede superar 4,5 MB (y la foto va
// junto con el resto del formulario). Por encima de eso Vercel la corta antes
// de llegar aquí, con un error que el usuario no entiende. El navegador ya la
// comprime a ~250 KB (frontend/src/lib/imagen.js); este tope es el respaldo.
export const MAX_IMAGEN_MB = 4

// En memoria, no en disco: el archivo se sube a Cloudinary y no queda
// rastro en el servidor, así que sobrevive a cualquier redeploy.
const subirImagen = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGEN_MB * 1024 * 1024 },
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
    if (err?.code === 'LIMIT_FILE_SIZE') {
      return next(new ApiError(400, `La foto supera el máximo de ${MAX_IMAGEN_MB} MB. Elige una más liviana.`))
    }
    if (err) return next(new ApiError(400, err.message || 'No se pudo procesar la imagen.'))
    next()
  })
}

export async function subirACloudinary(buffer, mimetype) {
  const dataUri = `data:${mimetype};base64,${buffer.toString('base64')}`
  const resultado = await cloudinary.uploader.upload(dataUri, { folder: 'repuestos-moviles' })
  return resultado.secure_url
}
