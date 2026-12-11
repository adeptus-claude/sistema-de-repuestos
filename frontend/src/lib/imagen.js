// Las fotos de celular pesan 3–8 MB y subirlas así tardaba ~15 s (y las de más
// de 5 MB las rechazaba el backend). Antes de subir, se reducen en el navegador
// a un tamaño de sobra para el catálogo: lado mayor de 1600 px, JPEG al 82 %.
// Resultado típico: 150–400 KB.
const LADO_MAXIMO = 1600
const CALIDAD = 0.82
const YA_LIVIANA = 400 * 1024

// Igual que MAX_IMAGEN_MB del backend (backend/src/lib/upload.js): Vercel no
// acepta peticiones de más de 4,5 MB.
export const MAX_IMAGEN_BYTES = 4 * 1024 * 1024

async function decodificar(archivo) {
  // createImageBitmap respeta la orientación EXIF (fotos "de costado").
  if ('createImageBitmap' in window) {
    try {
      return await createImageBitmap(archivo, { imageOrientation: 'from-image' })
    } catch {
      /* navegador sin soporte para esa opción: se usa <img> */
    }
  }
  const url = URL.createObjectURL(archivo)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    return img
  } finally {
    URL.revokeObjectURL(url)
  }
}

/**
 * Devuelve { archivo, antes, despues } con la versión optimizada. Si la foto ya
 * es liviana, o si algo falla, devuelve la original: nunca bloquea la subida.
 */
export function optimizarImagen(archivo) {
  // El formulario la prepara apenas se elige; al publicar ya está lista.
  if (!preparadas.has(archivo)) preparadas.set(archivo, optimizar(archivo))
  return preparadas.get(archivo)
}
const preparadas = new WeakMap()

async function optimizar(archivo) {
  const antes = archivo.size
  if (antes <= YA_LIVIANA) return { archivo, antes, despues: antes }
  try {
    const img = await decodificar(archivo)
    const escala = Math.min(1, LADO_MAXIMO / Math.max(img.width, img.height))
    const ancho = Math.round(img.width * escala)
    const alto = Math.round(img.height * escala)

    const canvas = document.createElement('canvas')
    canvas.width = ancho
    canvas.height = alto
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#ffffff' // un PNG con transparencia no queda con fondo negro
    ctx.fillRect(0, 0, ancho, alto)
    ctx.drawImage(img, 0, 0, ancho, alto)
    img.close?.()

    const blob = await new Promise((ok) => canvas.toBlob(ok, 'image/jpeg', CALIDAD))
    if (!blob || blob.size >= antes) return { archivo, antes, despues: antes }
    const nombre = archivo.name.replace(/\.[^.]+$/, '') + '.jpg'
    return { archivo: new File([blob], nombre, { type: 'image/jpeg' }), antes, despues: blob.size }
  } catch {
    return { archivo, antes, despues: antes }
  }
}

export function tamanoLegible(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}
