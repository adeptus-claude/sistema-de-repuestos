const BASE_URL = import.meta.env.VITE_API_URL || '/api'
const CLAVE_TOKEN = 'repuestotech.token'

// El backend sirve los archivos subidos (fotos de repuestos) desde el mismo
// origen que la API, fuera del prefijo /api.
export const ORIGEN_ARCHIVOS = BASE_URL.replace(/\/api\/?$/, '')

// Las fotos de repuestos ahora viven en Cloudinary (URL absoluta). Esta
// función sigue soportando el formato anterior (ruta relativa /uploads/...)
// por si queda alguna publicación antigua sin migrar.
//
// Con `ancho`, Cloudinary entrega la foto reducida y en formato liviano: una
// miniatura pasa de ~70 KB a ~1 KB.
export function urlImagen(imagenUrl, ancho) {
  if (!imagenUrl) return ''
  if (ancho && imagenUrl.startsWith('https://res.cloudinary.com/')) {
    return imagenUrl.replace(/\/upload\/(?=v\d+\/)/, `/upload/f_auto,q_auto,c_limit,w_${ancho}/`)
  }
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
export async function apiFetch(path, { method = 'GET', body, auth = true, onProgreso } = {}) {
  const esFormData = body instanceof FormData
  const headers = esFormData ? {} : { 'Content-Type': 'application/json' }
  if (auth) {
    const token = obtenerToken()
    if (token) headers.Authorization = `Bearer ${token}`
  }

  // fetch no informa cuánto se lleva subido; para mostrar el % de una foto se
  // usa XMLHttpRequest, que sí lo hace.
  if (onProgreso) return subirConProgreso(`${BASE_URL}${path}`, method, headers, body, onProgreso)

  let respuesta
  try {
    respuesta = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      cache: 'no-store',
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

function subirConProgreso(url, method, headers, body, onProgreso) {
  return new Promise((resolver) => {
    const xhr = new XMLHttpRequest()
    xhr.open(method, url)
    Object.entries(headers).forEach(([k, v]) => xhr.setRequestHeader(k, v))
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgreso(Math.round((e.loaded / e.total) * 100))
    }
    // Terminó de subir: desde aquí espera la respuesta del servidor.
    xhr.upload.onload = () => onProgreso(100)
    xhr.onload = () => {
      let datos
      try {
        datos = JSON.parse(xhr.responseText)
      } catch {
        return resolver({ ok: false, error: 'Respuesta inválida del servidor.' })
      }
      if (xhr.status >= 400 && datos.ok === undefined) {
        return resolver({ ok: false, error: datos.error || 'Ocurrió un error inesperado.' })
      }
      resolver(datos)
    }
    xhr.onerror = () => resolver({ ok: false, error: 'No se pudo conectar con el servidor.' })
    xhr.send(body)
  })
}
