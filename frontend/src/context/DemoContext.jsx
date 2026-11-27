import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { MARCAS, MODELOS } from '../data/mockData.js'
import { apiFetch, guardarToken, obtenerToken } from '../lib/api.js'
import { MAX_IMAGEN_BYTES, optimizarImagen, tamanoLegible } from '../lib/imagen.js'
import PantallaCarga from '../components/PantallaCarga.jsx'

const DemoContext = createContext(null)

// Adaptadores: traducen la forma de la API real a la forma que ya esperan
// las pantallas (que se escribieron primero contra datos de demostración).
function aplanarTecnico(t) {
  return { ...t, coords: [t.lat, t.lng] }
}

function aplanarSolicitud(s) {
  return {
    ...s,
    coordinacion: s.coordinacionFecha
      ? {
          fecha: s.coordinacionFecha,
          hora: s.coordinacionHora,
          observaciones: s.coordinacionObservaciones,
        }
      : null,
  }
}

function aplanarOperacion(o) {
  return { ...o, confirmadaPor: o.confirmadaPorId }
}

// El backend recibe las publicaciones como multipart/form-data (va junto la
// foto), así que se construye un FormData en vez de enviar JSON.
function formDataPublicacion(datos) {
  const fd = new FormData()
  const {
    nombre,
    sku,
    categoriaId,
    marca,
    modelos,
    descripcion,
    cantidadTotal,
    precio,
    precioNegociable,
    imagen,
  } = datos
  if (nombre !== undefined) fd.append('nombre', nombre)
  if (sku !== undefined) fd.append('sku', sku || '')
  if (categoriaId !== undefined) fd.append('categoriaId', categoriaId)
  if (marca !== undefined) fd.append('marca', marca)
  if (modelos !== undefined) fd.append('modelos', JSON.stringify(modelos))
  if (descripcion !== undefined) fd.append('descripcion', descripcion)
  if (cantidadTotal !== undefined) fd.append('cantidadTotal', cantidadTotal)
  if (precio !== undefined) fd.append('precio', precio)
  if (precioNegociable !== undefined) fd.append('precioNegociable', precioNegociable ? 'true' : 'false')
  if (imagen instanceof File) fd.append('imagen', imagen)
  return fd
}

function aplanarUsuario(me) {
  if (!me) return null
  // Un admin no tiene perfil de Tecnico (sin taller, zona ni coordenadas):
  // se expone solo lo que sí tiene (id, correo, rol, estado de la cuenta).
  if (!me.tecnico) {
    return { id: me.id, correo: me.correo, rol: me.rol, estado: me.estado }
  }
  return {
    ...me.tecnico,
    coords: [me.tecnico.lat, me.tecnico.lng],
    estado: me.estado,
    correo: me.correo,
    rol: me.rol,
  }
}

// Ya no hay datos de demostración que "reiniciar": esto solo cierra la sesión
// y recarga, para no arriesgarse a borrar información real de la base de datos.
export function reiniciarDemo() {
  guardarToken(null)
  window.location.href = '/'
}

export function DemoProvider({ children }) {
  const [usuario, setUsuario] = useState(null)
  const [zonas, setZonas] = useState([])
  const [categorias, setCategorias] = useState([])
  const [tecnicos, setTecnicos] = useState([])
  const [publicaciones, setPublicaciones] = useState([])
  const [solicitudes, setSolicitudes] = useState([])
  const [operaciones, setOperaciones] = useState([])
  // Notificaciones: solo las páginas ya cargadas (no todo el historial).
  // `noLeidas` viene contado por el servidor, no de esta lista parcial.
  const [notificaciones, setNotificaciones] = useState([])
  const [noLeidas, setNoLeidas] = useState(0)
  const [notifSiguiente, setNotifSiguiente] = useState(null)
  const notificacionesRef = useRef([])
  useEffect(() => {
    notificacionesRef.current = notificaciones
  }, [notificaciones])

  // Estado exclusivo del panel de administración.
  const [adminTecnicos, setAdminTecnicos] = useState([])
  const [adminPublicaciones, setAdminPublicaciones] = useState([])
  const [adminSolicitudes, setAdminSolicitudes] = useState([])
  const [adminOperaciones, setAdminOperaciones] = useState([])
  const [adminCalificaciones, setAdminCalificaciones] = useState([])
  const [reportes, setReportes] = useState(null)

  const usuarioId = usuario?.id || null

  // --- Pantalla de carga ------------------------------------------------------
  // conCarga({ titulo, pasos }, async (ctl) => ...) muestra el panel centrado
  // mientras dura la acción. ctl.paso(i) avanza al paso i, ctl.detalle(i, txt)
  // agrega un dato a un paso y ctl.progreso(pct) llena el anillo (subidas).
  const [carga, setCarga] = useState(null)
  const idCarga = useRef(0)

  const conCarga = useCallback(async ({ titulo, pasos = [] }, accion) => {
    const id = ++idCarga.current
    const actualizar = (cambio) =>
      setCarga((c) => (c && c.id === id ? { ...c, ...cambio(c) } : c))
    setCarga({ id, titulo, pasos: pasos.map((texto) => ({ texto })), paso: 0, progreso: null })
    const ctl = {
      paso: (i) => actualizar(() => ({ paso: i, progreso: null })),
      detalle: (i, detalle) =>
        actualizar((c) => ({ pasos: c.pasos.map((p, j) => (j === i ? { ...p, detalle } : p)) })),
      progreso: (pct) => actualizar(() => ({ progreso: pct })),
    }
    try {
      return await accion(ctl)
    } finally {
      setCarga((c) => (c && c.id === id ? null : c))
    }
  }, [])

  const aviso = useCallback((texto, tono = 'exito') => {
    const emisor = { exito: toast.success, aviso: toast.warning, error: toast.error }
    ;(emisor[tono] || toast)(texto)
  }, [])

  const cargarZonas = useCallback(async () => {
    const r = await apiFetch('/zonas')
    if (r.ok) setZonas(r.zonas)
  }, [])

  const cargarCategorias = useCallback(async () => {
    const r = await apiFetch('/categorias')
    if (r.ok) setCategorias(r.categorias)
  }, [])

  const cargarTecnicos = useCallback(async () => {
    const r = await apiFetch('/tecnicos')
    if (r.ok) setTecnicos(r.tecnicos.map(aplanarTecnico))
  }, [])

  // El catálogo (de otros) y el inventario propio llegan por endpoints distintos;
  // se combinan en un solo array, igual de forma que lo exponía el demo.
  const cargarPublicaciones = useCallback(async () => {
    const [otras, mias] = await Promise.all([
      apiFetch('/publicaciones'),
      apiFetch('/publicaciones/mias'),
    ])
    setPublicaciones([
      ...(otras.ok ? otras.publicaciones : []),
      ...(mias.ok ? mias.publicaciones : []),
    ])
  }, [])

  const cargarSolicitudes = useCallback(async () => {
    const r = await apiFetch('/solicitudes')
    if (r.ok) setSolicitudes(r.solicitudes.map(aplanarSolicitud))
  }, [])

  const cargarOperaciones = useCallback(async () => {
    const r = await apiFetch('/operaciones')
    if (r.ok) setOperaciones(r.operaciones.map(aplanarOperacion))
  }, [])

  // Primera página (las 20 más recientes). Reemplaza lo cargado.
  const cargarNotificaciones = useCallback(async () => {
    const r = await apiFetch('/notificaciones')
    if (!r.ok) return
    setNotificaciones(r.notificaciones)
    setNoLeidas(r.noLeidas)
    setNotifSiguiente(r.siguiente)
  }, [])

  // Página siguiente del historial, agregada al final.
  const cargarMasNotificaciones = useCallback(async () => {
    if (!notifSiguiente) return { ok: true }
    const r = await apiFetch(`/notificaciones?antes=${encodeURIComponent(notifSiguiente)}`)
    if (!r.ok) return r
    setNotificaciones((lista) => {
      const ya = new Set(lista.map((n) => n.id))
      return [...lista, ...r.notificaciones.filter((n) => !ya.has(n.id))]
    })
    setNoLeidas(r.noLeidas)
    setNotifSiguiente(r.siguiente)
    return { ok: true }
  }, [notifSiguiente])

  // Revisión periódica: pide solo lo posterior a la más reciente que ya hay
  // (normalmente 0 o 1 aviso), en vez de volver a bajar todo el historial.
  const revisarNotificacionesNuevas = useCallback(async () => {
    const primera = notificacionesRef.current[0]
    if (!primera) return cargarNotificaciones()
    const cursor = `${new Date(primera.fecha).toISOString()}_${primera.id}`
    const r = await apiFetch(`/notificaciones?despues=${encodeURIComponent(cursor)}`)
    if (!r.ok) return
    setNoLeidas(r.noLeidas)
    if (r.notificaciones.length === 0) return
    setNotificaciones((lista) => {
      const ya = new Set(lista.map((n) => n.id))
      return [...r.notificaciones.filter((n) => !ya.has(n.id)), ...lista]
    })
  }, [cargarNotificaciones])

  // Para la pestaña "Sin leer", que pagina su propia lista.
  const pedirNotificaciones = useCallback(({ antes, soloNoLeidas } = {}) => {
    const q = new URLSearchParams()
    if (antes) q.set('antes', antes)
    if (soloNoLeidas) q.set('soloNoLeidas', '1')
    return apiFetch(`/notificaciones${q.size ? `?${q}` : ''}`)
  }, [])

  const cargarTodo = useCallback(
    () =>
      Promise.all([
        cargarZonas(),
        cargarCategorias(),
        cargarTecnicos(),
        cargarPublicaciones(),
        cargarSolicitudes(),
        cargarOperaciones(),
        cargarNotificaciones(),
      ]),
    [
      cargarZonas,
      cargarCategorias,
      cargarTecnicos,
      cargarPublicaciones,
      cargarSolicitudes,
      cargarOperaciones,
      cargarNotificaciones,
    ],
  )

  // --- Panel de administración ---------------------------------------------
  const cargarAdminTecnicos = useCallback(async () => {
    const r = await apiFetch('/admin/tecnicos')
    if (r.ok) setAdminTecnicos(r.tecnicos.map(aplanarTecnico))
  }, [])

  const cargarAdminPublicaciones = useCallback(async () => {
    const r = await apiFetch('/admin/publicaciones')
    if (r.ok) setAdminPublicaciones(r.publicaciones)
  }, [])

  const cargarAdminSolicitudes = useCallback(async () => {
    const r = await apiFetch('/admin/solicitudes')
    if (r.ok) setAdminSolicitudes(r.solicitudes.map(aplanarSolicitud))
  }, [])

  const cargarAdminOperaciones = useCallback(async () => {
    const r = await apiFetch('/admin/operaciones')
    if (r.ok) setAdminOperaciones(r.operaciones.map(aplanarOperacion))
  }, [])

  const cargarAdminCalificaciones = useCallback(async () => {
    const r = await apiFetch('/admin/calificaciones')
    if (r.ok) setAdminCalificaciones(r.calificaciones)
  }, [])

  const alternarComentarioCalificacion = useCallback(
    (id) =>
      conCarga({ titulo: 'Actualizando el comentario' }, async () => {
        const r = await apiFetch(`/admin/calificaciones/${id}/comentario`, { method: 'PATCH' })
        if (!r.ok) return aviso(r.error, 'error')
        await cargarAdminCalificaciones()
        aviso(r.calificacion.comentarioOculto ? 'Comentario ocultado.' : 'Comentario visible otra vez.')
      }),
    [conCarga, cargarAdminCalificaciones, aviso],
  )

  const cargarReportes = useCallback(async () => {
    const r = await apiFetch('/admin/reportes')
    if (r.ok) setReportes(r.reportes)
    return r
  }, [])

  const cargarTodoAdmin = useCallback(
    () =>
      Promise.all([
        cargarZonas(),
        cargarCategorias(),
        cargarAdminTecnicos(),
        cargarAdminPublicaciones(),
        cargarAdminSolicitudes(),
        cargarAdminOperaciones(),
        cargarReportes(),
      ]),
    [
      cargarZonas,
      cargarCategorias,
      cargarAdminTecnicos,
      cargarAdminPublicaciones,
      cargarAdminSolicitudes,
      cargarAdminOperaciones,
      cargarReportes,
    ],
  )

  const suspenderTecnico = useCallback(
    (id) =>
      conCarga({ titulo: 'Actualizando la cuenta' }, async () => {
        const r = await apiFetch(`/admin/tecnicos/${id}/estado`, { method: 'PATCH' })
        if (!r.ok) return aviso(r.error, 'error')
        await cargarAdminTecnicos()
        aviso(r.estado === 'activo' ? 'Cuenta reactivada.' : 'Cuenta suspendida.')
      }),
    [conCarga, cargarAdminTecnicos, aviso],
  )

  const crearCategoria = useCallback(
    (nombre) =>
      conCarga({ titulo: 'Creando la categoría' }, async () => {
        const r = await apiFetch('/admin/categorias', { method: 'POST', body: { nombre } })
        if (!r.ok) {
          aviso(r.error, 'error')
          return r
        }
        await cargarCategorias()
        aviso('Categoría creada.')
        return { ok: true }
      }),
    [conCarga, cargarCategorias, aviso],
  )

  const actualizarCategoria = useCallback(
    (id, nombre) =>
      conCarga({ titulo: 'Guardando la categoría' }, async () => {
        const r = await apiFetch(`/admin/categorias/${id}`, { method: 'PUT', body: { nombre } })
        if (!r.ok) {
          aviso(r.error, 'error')
          return r
        }
        await cargarCategorias()
        aviso('Categoría actualizada.')
        return { ok: true }
      }),
    [conCarga, cargarCategorias, aviso],
  )

  const eliminarCategoria = useCallback(
    (id) =>
      conCarga({ titulo: 'Eliminando la categoría' }, async () => {
        const r = await apiFetch(`/admin/categorias/${id}`, { method: 'DELETE' })
        if (!r.ok) {
          aviso(r.error, 'error')
          return r
        }
        await cargarCategorias()
        aviso('Categoría eliminada.', 'aviso')
        return { ok: true }
      }),
    [conCarga, cargarCategorias, aviso],
  )

  const alternarEstadoPublicacionAdmin = useCallback(
    (id) =>
      conCarga({ titulo: 'Actualizando la publicación' }, async () => {
        const r = await apiFetch(`/admin/publicaciones/${id}/estado`, { method: 'PATCH' })
        if (!r.ok) return aviso(r.error, 'error')
        await cargarAdminPublicaciones()
        aviso(
          r.publicacion.estado === 'activa' ? 'Publicación reactivada.' : 'Publicación desactivada.',
        )
      }),
    [conCarga, cargarAdminPublicaciones, aviso],
  )

  // Al montar: si hay una sesión guardada (token JWT), se intenta restaurar.
  useEffect(() => {
    const token = obtenerToken()
    if (!token) return
    conCarga({ titulo: 'Abriendo tu sesión', pasos: ['Verificando tu sesión', 'Cargando tu información'] }, async (ctl) => {
      const r = await apiFetch('/auth/me')
      if (!r.ok) {
        guardarToken(null)
        return
      }
      ctl.paso(1)
      await (r.usuario.rol === 'admin' ? cargarTodoAdmin() : cargarTodo())
      setUsuario(aplanarUsuario(r.usuario))
    })
    // Solo debe ejecutarse una vez, al montar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Con sesión activa, revisa cada 30s si hay notificaciones nuevas (otro
  // técnico puede generarlas en cualquier momento, sin que recarguemos la página).
  // El admin no tiene notificaciones (antes recibía un 403 cada 30 s).
  const esTecnico = Boolean(usuarioId) && usuario?.rol !== 'admin'
  useEffect(() => {
    if (!esTecnico) return
    const id = setInterval(revisarNotificacionesNuevas, 30000)
    return () => clearInterval(id)
  }, [esTecnico, revisarNotificacionesNuevas])

  const tecnicoPorId = useCallback((id) => tecnicos.find((t) => t.id === id), [tecnicos])
  const zonaPorId = useCallback((id) => zonas.find((z) => z.id === id), [zonas])
  const categoriaPorId = useCallback((id) => categorias.find((c) => c.id === id), [categorias])
  const publicacionPorId = useCallback(
    (id) => publicaciones.find((p) => p.id === id),
    [publicaciones],
  )

  const disponibles = useCallback(
    (pub) => Math.max(0, (pub?.cantidadTotal || 0) - (pub?.cantidadReservada || 0)),
    [],
  )

  const estadoPublicacion = useCallback(
    (pub) => {
      if (pub.estado === 'inactiva') return 'inactivo'
      const libres = disponibles(pub)
      if (libres === 0 && pub.cantidadReservada > 0) return 'reservado'
      if (libres === 0) return 'agotado'
      return 'disponible'
    },
    [disponibles],
  )

  // --- Sesión -------------------------------------------------------------
  // Tras autenticarse se cargan los datos ANTES de fijar el usuario: así se
  // entra a la app con todo listo, en vez de ver pantallas vacías que se llenan.
  const entrarConSesion = useCallback(
    async (r) => {
      guardarToken(r.token)
      await (r.usuario.rol === 'admin' ? cargarTodoAdmin() : cargarTodo())
      setUsuario(aplanarUsuario(r.usuario))
    },
    [cargarTodo, cargarTodoAdmin],
  )

  const iniciarSesion = useCallback(
    (correo, password) =>
      conCarga(
        { titulo: 'Iniciando sesión', pasos: ['Verificando tus credenciales', 'Cargando tu información'] },
        async (ctl) => {
          const r = await apiFetch('/auth/login', {
            method: 'POST',
            body: { correo, password },
            auth: false,
          })
          if (!r.ok) return r
          ctl.paso(1)
          await entrarConSesion(r)
          return { ok: true }
        },
      ),
    [conCarga, entrarConSesion],
  )

  const registrarTecnico = useCallback(
    (datos) =>
      conCarga(
        { titulo: 'Creando tu cuenta', pasos: ['Registrando tu taller', 'Preparando tu panel'] },
        async (ctl) => {
          const r = await apiFetch('/auth/register', { method: 'POST', body: datos, auth: false })
          if (!r.ok) return r
          ctl.paso(1)
          await entrarConSesion(r)
          return { ok: true }
        },
      ),
    [conCarga, entrarConSesion],
  )

  const solicitarRecuperacion = useCallback(
    (correo) =>
      conCarga({ titulo: 'Generando enlace de recuperación' }, () =>
        apiFetch('/auth/olvide-password', { method: 'POST', body: { correo }, auth: false }),
      ),
    [conCarga],
  )

  const restablecerPassword = useCallback(
    (token, password) =>
      conCarga(
        { titulo: 'Cambiando tu contraseña', pasos: ['Guardando la contraseña nueva', 'Iniciando sesión'] },
        async (ctl) => {
          const r = await apiFetch('/auth/restablecer-password', {
            method: 'POST',
            body: { token, password },
            auth: false,
          })
          if (!r.ok) return r
          ctl.paso(1)
          await entrarConSesion(r)
          return { ok: true }
        },
      ),
    [conCarga, entrarConSesion],
  )

  const cerrarSesion = useCallback(() => {
    guardarToken(null)
    setUsuario(null)
    setPublicaciones([])
    setSolicitudes([])
    setOperaciones([])
    setNotificaciones([])
    setNoLeidas(0)
    setNotifSiguiente(null)
    setAdminTecnicos([])
    setAdminPublicaciones([])
    setAdminSolicitudes([])
    setAdminOperaciones([])
    setAdminCalificaciones([])
    setReportes(null)
  }, [])

  // --- Inventario ---------------------------------------------------------
  // Guardar con foto: optimizar en el navegador → subir (con % real) → guardar.
  // Sin foto nueva (p. ej. solo cambiar cantidad), solo el último paso.
  const guardarConFoto = useCallback(
    (titulo, datos, enviar) => {
      const conFoto = datos.imagen instanceof File
      const pasos = conFoto
        ? ['Optimizando la foto', 'Subiendo la foto', 'Guardando en el catálogo']
        : ['Guardando los cambios']
      return conCarga({ titulo, pasos }, async (ctl) => {
        let imagen = datos.imagen
        if (conFoto) {
          const opt = await optimizarImagen(datos.imagen)
          imagen = opt.archivo
          ctl.detalle(
            0,
            opt.despues < opt.antes
              ? `${tamanoLegible(opt.antes)} → ${tamanoLegible(opt.despues)}`
              : tamanoLegible(opt.antes),
          )
          // Si no se pudo reducir (formato raro, navegador sin soporte), no se
          // intenta subir: el servidor la rechazaría y en Vercel el error ni
          // siquiera llegaría como mensaje legible.
          if (imagen.size > MAX_IMAGEN_BYTES) {
            return {
              ok: false,
              error: `La foto pesa ${tamanoLegible(imagen.size)} y el máximo es 4 MB. Prueba con otra foto o tómala con menor resolución.`,
            }
          }
          ctl.paso(1)
        }
        const r = await enviar(formDataPublicacion({ ...datos, imagen }), (pct) => {
          ctl.progreso(pct)
          // Subida terminada: ahora el servidor la guarda en Cloudinary y la base.
          if (pct >= 100) ctl.paso(2)
        })
        if (!r.ok) return r
        ctl.paso(pasos.length - 1)
        await cargarPublicaciones()
        return r
      })
    },
    [conCarga, cargarPublicaciones],
  )

  const crearPublicacion = useCallback(
    async (datos) => {
      const r = await guardarConFoto('Publicando tu repuesto', datos, (body, onProgreso) =>
        apiFetch('/publicaciones', { method: 'POST', body, onProgreso }),
      )
      if (!r.ok) {
        aviso(r.error, 'error')
        return r
      }
      aviso('Repuesto publicado en tu inventario.')
      return { ok: true, id: r.publicacion.id }
    },
    [guardarConFoto, aviso],
  )

  // Acepta parches parciales (p. ej. solo cantidadTotal desde "Mi inventario"):
  // se completan con los datos actuales antes de enviar, porque la API exige
  // los campos obligatorios en cada PUT.
  const actualizarPublicacion = useCallback(
    async (id, datos) => {
      const actual = publicaciones.find((p) => p.id === id) || {}
      const r = await guardarConFoto(
        'Actualizando la publicación',
        { ...actual, ...datos },
        (body, onProgreso) =>
          apiFetch(`/publicaciones/${id}`, {
            method: 'PUT',
            body,
            // Sin foto nueva no hay subida que medir.
            onProgreso: datos.imagen instanceof File ? onProgreso : undefined,
          }),
      )
      if (!r.ok) {
        aviso(r.error, 'error')
        return r
      }
      aviso('Publicación actualizada.')
      return { ok: true }
    },
    [publicaciones, guardarConFoto, aviso],
  )

  const alternarEstadoPublicacion = useCallback(
    (id) =>
      conCarga({ titulo: 'Actualizando la publicación' }, async () => {
        const r = await apiFetch(`/publicaciones/${id}/estado`, { method: 'PATCH' })
        if (!r.ok) return aviso(r.error, 'error')
        await cargarPublicaciones()
        aviso(
          r.publicacion.estado === 'activa' ? 'Publicación reactivada.' : 'Publicación desactivada.',
        )
      }),
    [conCarga, cargarPublicaciones, aviso],
  )

  // --- Solicitudes ----------------------------------------------------------
  // Patrón de las acciones de solicitudes: [enviar al servidor] → [actualizar
  // pantallas], con el panel de carga mostrando en qué paso va.
  const accionConRecarga = useCallback(
    (titulo, pasos, llamar, recargar) =>
      conCarga({ titulo, pasos }, async (ctl) => {
        const r = await llamar()
        if (!r.ok) return r
        ctl.paso(pasos.length - 1)
        await recargar()
        return r
      }),
    [conCarga],
  )

  const crearSolicitud = useCallback(
    async ({ publicacionId, cantidad, modalidadEntrega, nota }) => {
      const r = await accionConRecarga(
        'Enviando tu solicitud',
        ['Reservando tu pedido con el vendedor', 'Actualizando tus solicitudes'],
        () =>
          apiFetch('/solicitudes', {
            method: 'POST',
            body: { publicacionId, cantidad, modalidadEntrega, nota },
          }),
        () => Promise.all([cargarSolicitudes(), cargarPublicaciones()]),
      )
      if (!r.ok) return r
      aviso('Solicitud enviada. El vendedor recibirá una notificación interna.')
      return { ok: true, id: r.solicitud.id }
    },
    [accionConRecarga, cargarSolicitudes, cargarPublicaciones, aviso],
  )

  const responderSolicitud = useCallback(
    async (solicitudId, decision) => {
      const acepta = decision === 'aceptada'
      const r = await accionConRecarga(
        acepta ? 'Aceptando la solicitud' : 'Rechazando la solicitud',
        [acepta ? 'Reservando las unidades' : 'Registrando tu respuesta', 'Actualizando tus solicitudes'],
        () => apiFetch(`/solicitudes/${solicitudId}/${acepta ? 'aceptar' : 'rechazar'}`, { method: 'PATCH' }),
        () => Promise.all([cargarSolicitudes(), cargarPublicaciones()]),
      )
      if (!r.ok) return r
      aviso(
        acepta ? 'Solicitud aceptada. Unidades reservadas.' : 'Solicitud rechazada.',
        acepta ? 'exito' : 'aviso',
      )
      return { ok: true }
    },
    [accionConRecarga, cargarSolicitudes, cargarPublicaciones, aviso],
  )

  const cancelarSolicitud = useCallback(
    async (solicitudId) => {
      const r = await accionConRecarga(
        'Cancelando la solicitud',
        ['Liberando las unidades reservadas', 'Actualizando tus solicitudes'],
        () => apiFetch(`/solicitudes/${solicitudId}/cancelar`, { method: 'PATCH' }),
        () => Promise.all([cargarSolicitudes(), cargarPublicaciones()]),
      )
      if (!r.ok) return r
      aviso('Solicitud cancelada. Se liberaron las unidades reservadas.', 'aviso')
      return { ok: true }
    },
    [accionConRecarga, cargarSolicitudes, cargarPublicaciones, aviso],
  )

  const guardarCoordinacion = useCallback(
    async (solicitudId, coordinacion) => {
      const r = await accionConRecarga(
        'Guardando la coordinación',
        ['Registrando fecha y hora de entrega', 'Avisando a la otra parte'],
        () =>
          apiFetch(`/solicitudes/${solicitudId}/coordinacion`, {
            method: 'PATCH',
            body: coordinacion,
          }),
        cargarSolicitudes,
      )
      if (!r.ok) return r
      aviso('Datos de coordinación guardados.')
      return { ok: true }
    },
    [accionConRecarga, cargarSolicitudes, aviso],
  )

  const confirmarEntrega = useCallback(
    async (solicitudId) => {
      const r = await accionConRecarga(
        'Confirmando la entrega',
        ['Descontando del inventario', 'Registrando la operación'],
        () => apiFetch(`/solicitudes/${solicitudId}/confirmar-entrega`, { method: 'PATCH' }),
        () => Promise.all([cargarSolicitudes(), cargarPublicaciones(), cargarOperaciones()]),
      )
      if (!r.ok) return r
      aviso('Entrega confirmada. Inventario actualizado y operación registrada.')
      return { ok: true, operacionId: r.operacion.id }
    },
    [accionConRecarga, cargarSolicitudes, cargarPublicaciones, cargarOperaciones, aviso],
  )

  // --- Calificaciones -------------------------------------------------------
  // Recarga técnicos además de operaciones: la reputación del calificado cambia.
  const calificarOperacion = useCallback(
    async (operacionId, { estrellas, comentario }) => {
      const r = await accionConRecarga(
        'Enviando tu calificación',
        ['Guardando tu calificación', 'Actualizando la reputación'],
        () =>
          apiFetch(`/operaciones/${operacionId}/calificacion`, {
            method: 'POST',
            body: { estrellas, comentario },
          }),
        () => Promise.all([cargarOperaciones(), cargarTecnicos()]),
      )
      if (!r.ok) return r
      aviso('Calificación enviada. ¡Gracias!')
      return { ok: true }
    },
    [accionConRecarga, cargarOperaciones, cargarTecnicos, aviso],
  )

  // Las calificaciones recibidas se piden al abrir un perfil (no se cargan todas
  // al iniciar sesión).
  const cargarCalificacionesTecnico = useCallback(async (tecnicoId) => {
    return apiFetch(`/tecnicos/${tecnicoId}/calificaciones`)
  }, [])

  // --- Notificaciones -------------------------------------------------------
  const misNotificaciones = notificaciones

  // Se marca en pantalla al instante y el servidor confirma después (con el
  // contador real). Si falla, se revierte. No vuelve a descargar la lista.
  const marcarLeida = useCallback(
    async (id, leida = true) => {
      const cambiar = (valor) =>
        setNotificaciones((lista) => lista.map((n) => (n.id === id ? { ...n, leida: valor } : n)))
      cambiar(leida)
      const r = await apiFetch(`/notificaciones/${id}/leida`, { method: 'PATCH', body: { leida } })
      if (!r.ok) {
        cambiar(!leida)
        aviso(r.error, 'error')
        return r
      }
      setNoLeidas(r.noLeidas)
      return r
    },
    [aviso],
  )

  const marcarTodasLeidas = useCallback(async () => {
    const antes = notificacionesRef.current
    const contadorAntes = noLeidas
    setNotificaciones((lista) => lista.map((n) => ({ ...n, leida: true })))
    setNoLeidas(0)
    const r = await apiFetch('/notificaciones/leer-todas', { method: 'PATCH' })
    if (!r.ok) {
      setNotificaciones(antes)
      setNoLeidas(contadorAntes)
      aviso(r.error, 'error')
    }
    return r
  }, [noLeidas, aviso])

  const value = {
    // catálogos
    tecnicos,
    zonas,
    cargarZonas,
    categorias,
    marcas: MARCAS,
    modelos: MODELOS,
    // estado
    usuario,
    usuarioId,
    publicaciones,
    solicitudes,
    operaciones,
    misNotificaciones,
    noLeidas,
    // consultas
    tecnicoPorId,
    zonaPorId,
    categoriaPorId,
    publicacionPorId,
    disponibles,
    estadoPublicacion,
    // acciones
    iniciarSesion,
    registrarTecnico,
    solicitarRecuperacion,
    restablecerPassword,
    cerrarSesion,
    crearPublicacion,
    actualizarPublicacion,
    alternarEstadoPublicacion,
    crearSolicitud,
    responderSolicitud,
    cancelarSolicitud,
    guardarCoordinacion,
    confirmarEntrega,
    calificarOperacion,
    cargarCalificacionesTecnico,
    marcarLeida,
    marcarTodasLeidas,
    cargarMasNotificaciones,
    pedirNotificaciones,
    hayMasNotificaciones: Boolean(notifSiguiente),
    reiniciarDemo,
    aviso,
    // panel de administración
    adminTecnicos,
    adminPublicaciones,
    adminSolicitudes,
    adminOperaciones,
    reportes,
    cargarCategorias,
    cargarAdminTecnicos,
    cargarAdminPublicaciones,
    cargarAdminSolicitudes,
    cargarAdminOperaciones,
    cargarReportes,
    suspenderTecnico,
    crearCategoria,
    actualizarCategoria,
    eliminarCategoria,
    alternarEstadoPublicacionAdmin,
    adminCalificaciones,
    cargarAdminCalificaciones,
    alternarComentarioCalificacion,
  }

  return (
    <DemoContext.Provider value={value}>
      {children}
      <PantallaCarga carga={carga} />
    </DemoContext.Provider>
  )
}

export function useDemo() {
  const ctx = useContext(DemoContext)
  if (!ctx) throw new Error('useDemo debe usarse dentro de <DemoProvider>')
  return ctx
}
