const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api'
const CLAVE_TOKEN = 'repuestotech.token'

// El backend sirve los archivos subidos (fotos de repuestos) desde el mismo
// origen que la API, fuera del prefijo /api.
export const ORIGEN_ARCHIVOS = BASE_URL.replace(/\/api\/?$/, '')

// Las fotos de repuestos ahora viven en Cloudinary (URL absoluta). Esta
// función sigue soportando el formato anterior (ruta relativa /uploads/...)
// por si queda alguna publicación antigua sin migrar.
export function urlImagen(imagenUrl) {
  if (!imagenUrl) return ''
  return /^https?:\/\//.test(imagenUrl) ? imagenUrl : `${ORIGEN_ARCHIVOS}${imagenUrl}`
}

export function obtenerToken() {
  try {
    return localStorage.getItem(CLAVE_TOKEN)
  } catch {
    return null
  }
}

export function guardarToken(token) {
  try {
    if (token) localStorage.setItem(CLAVE_TOKEN, token)
    else localStorage.removeItem(CLAVE_TOKEN)
  } catch {
    /* almacenamiento no disponible */
  }
}

// Capa única de acceso a la API: siempre devuelve { ok, error?, ...datos },
// nunca lanza excepciones, para que las pantallas sigan revisando `resultado.ok`
// igual que lo hacían con las funciones del demo en localStorage.
export async function apiFetch(path, { method = 'GET', body, auth = true } = {}) {
  const esFormData = body instanceof FormData
  const headers = esFormData ? {} : { 'Content-Type': 'application/json' }
  if (auth) {
    const token = obtenerToken()
    if (token) headers.Authorization = `Bearer ${token}`
  }

  let respuesta
  try {
    respuesta = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : esFormData ? body : JSON.stringify(body),
    })
  } catch {
    return { ok: false, error: 'No se pudo conectar con el servidor.' }
  }

  let datos
  try {
    datos = await respuesta.json()
  } catch {
    return { ok: false, error: 'Respuesta inválida del servidor.' }
  }

  if (!respuesta.ok && datos.ok === undefined) {
    return { ok: false, error: datos.error || 'Ocurrió un error inesperado.' }
  }
  return datos
}
