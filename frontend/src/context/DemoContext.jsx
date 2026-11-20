import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { MARCAS, MODELOS } from '../data/mockData.js'
import { apiFetch, guardarToken, obtenerToken } from '../lib/api.js'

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
  const [notificaciones, setNotificaciones] = useState([])

  // Estado exclusivo del panel de administración.
  const [adminTecnicos, setAdminTecnicos] = useState([])
  const [adminPublicaciones, setAdminPublicaciones] = useState([])
  const [adminSolicitudes, setAdminSolicitudes] = useState([])
  const [adminOperaciones, setAdminOperaciones] = useState([])
  const [adminCalificaciones, setAdminCalificaciones] = useState([])
  const [reportes, setReportes] = useState(null)

  const usuarioId = usuario?.id || null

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

  const cargarNotificaciones = useCallback(async () => {
    const r = await apiFetch('/notificaciones')
    if (r.ok) setNotificaciones(r.notificaciones)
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
    async (id) => {
      const r = await apiFetch(`/admin/calificaciones/${id}/comentario`, { method: 'PATCH' })
      if (!r.ok) return aviso(r.error, 'error')
      await cargarAdminCalificaciones()
      aviso(r.calificacion.comentarioOculto ? 'Comentario ocultado.' : 'Comentario visible otra vez.')
    },
    [cargarAdminCalificaciones, aviso],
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
    async (id) => {
      const r = await apiFetch(`/admin/tecnicos/${id}/estado`, { method: 'PATCH' })
      if (!r.ok) return aviso(r.error, 'error')
      await cargarAdminTecnicos()
      aviso(r.estado === 'activo' ? 'Cuenta reactivada.' : 'Cuenta suspendida.')
    },
    [cargarAdminTecnicos, aviso],
  )

  const crearCategoria = useCallback(
    async (nombre) => {
      const r = await apiFetch('/admin/categorias', { method: 'POST', body: { nombre } })
      if (!r.ok) {
        aviso(r.error, 'error')
        return r
      }
      await cargarCategorias()
      aviso('Categoría creada.')
      return { ok: true }
    },
    [cargarCategorias, aviso],
  )

  const actualizarCategoria = useCallback(
    async (id, nombre) => {
      const r = await apiFetch(`/admin/categorias/${id}`, { method: 'PUT', body: { nombre } })
      if (!r.ok) {
        aviso(r.error, 'error')
        return r
      }
      await cargarCategorias()
      aviso('Categoría actualizada.')
      return { ok: true }
    },
    [cargarCategorias, aviso],
  )

  const eliminarCategoria = useCallback(
    async (id) => {
      const r = await apiFetch(`/admin/categorias/${id}`, { method: 'DELETE' })
      if (!r.ok) {
        aviso(r.error, 'error')
        return r
      }
      await cargarCategorias()
      aviso('Categoría eliminada.', 'aviso')
      return { ok: true }
    },
    [cargarCategorias, aviso],
  )

  const alternarEstadoPublicacionAdmin = useCallback(
    async (id) => {
      const r = await apiFetch(`/admin/publicaciones/${id}/estado`, { method: 'PATCH' })
      if (!r.ok) return aviso(r.error, 'error')
      await cargarAdminPublicaciones()
      aviso(
        r.publicacion.estado === 'activa' ? 'Publicación reactivada.' : 'Publicación desactivada.',
      )
    },
    [cargarAdminPublicaciones, aviso],
  )

  // Al montar: si hay una sesión guardada (token JWT), se intenta restaurar.
  useEffect(() => {
    const token = obtenerToken()
    if (!token) return
    ;(async () => {
      const r = await apiFetch('/auth/me')
      if (!r.ok) {
        guardarToken(null)
        return
      }
      setUsuario(aplanarUsuario(r.usuario))
      await (r.usuario.rol === 'admin' ? cargarTodoAdmin() : cargarTodo())
    })()
    // Solo debe ejecutarse una vez, al montar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Con sesión activa, revisa cada 30s si hay notificaciones nuevas (otro
  // técnico puede generarlas en cualquier momento, sin que recarguemos la página).
  useEffect(() => {
    if (!usuarioId) return
    const id = setInterval(cargarNotificaciones, 30000)
    return () => clearInterval(id)
  }, [usuarioId, cargarNotificaciones])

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
  const iniciarSesion = useCallback(
    async (correo, password) => {
      const r = await apiFetch('/auth/login', {
        method: 'POST',
        body: { correo, password },
        auth: false,
      })
      if (!r.ok) return r
      guardarToken(r.token)
      setUsuario(aplanarUsuario(r.usuario))
      await (r.usuario.rol === 'admin' ? cargarTodoAdmin() : cargarTodo())
      return { ok: true }
    },
    [cargarTodo, cargarTodoAdmin],
  )

  const registrarTecnico = useCallback(
    async (datos) => {
      const r = await apiFetch('/auth/register', { method: 'POST', body: datos, auth: false })
      if (!r.ok) return r
      guardarToken(r.token)
      setUsuario(aplanarUsuario(r.usuario))
      await cargarTodo()
      return { ok: true }
    },
    [cargarTodo],
  )

  const solicitarRecuperacion = useCallback(async (correo) => {
    return apiFetch('/auth/olvide-password', { method: 'POST', body: { correo }, auth: false })
  }, [])

  const restablecerPassword = useCallback(
    async (token, password) => {
      const r = await apiFetch('/auth/restablecer-password', {
        method: 'POST',
        body: { token, password },
        auth: false,
      })
      if (!r.ok) return r
      guardarToken(r.token)
      setUsuario(aplanarUsuario(r.usuario))
      await (r.usuario.rol === 'admin' ? cargarTodoAdmin() : cargarTodo())
      return { ok: true }
    },
    [cargarTodo, cargarTodoAdmin],
  )

  const cerrarSesion = useCallback(() => {
    guardarToken(null)
    setUsuario(null)
    setPublicaciones([])
    setSolicitudes([])
    setOperaciones([])
    setNotificaciones([])
    setAdminTecnicos([])
    setAdminPublicaciones([])
    setAdminSolicitudes([])
    setAdminOperaciones([])
    setAdminCalificaciones([])
    setReportes(null)
  }, [])

  // --- Inventario ---------------------------------------------------------
  const crearPublicacion = useCallback(
    async (datos) => {
      const r = await apiFetch('/publicaciones', { method: 'POST', body: formDataPublicacion(datos) })
      if (!r.ok) {
        aviso(r.error, 'error')
        return r
      }
      await cargarPublicaciones()
      aviso('Repuesto publicado en tu inventario.')
      return { ok: true, id: r.publicacion.id }
    },
    [cargarPublicaciones, aviso],
  )

  // Acepta parches parciales (p. ej. solo cantidadTotal desde "Mi inventario"):
  // se completan con los datos actuales antes de enviar, porque la API exige
  // los campos obligatorios en cada PUT.
  const actualizarPublicacion = useCallback(
    async (id, datos) => {
      const actual = publicaciones.find((p) => p.id === id) || {}
      const r = await apiFetch(`/publicaciones/${id}`, {
        method: 'PUT',
        body: formDataPublicacion({ ...actual, ...datos }),
      })
      if (!r.ok) {
        aviso(r.error, 'error')
        return r
      }
      await cargarPublicaciones()
      aviso('Publicación actualizada.')
      return { ok: true }
    },
    [publicaciones, cargarPublicaciones, aviso],
  )

  const alternarEstadoPublicacion = useCallback(
    async (id) => {
      const r = await apiFetch(`/publicaciones/${id}/estado`, { method: 'PATCH' })
      if (!r.ok) return aviso(r.error, 'error')
      await cargarPublicaciones()
      aviso(
        r.publicacion.estado === 'activa' ? 'Publicación reactivada.' : 'Publicación desactivada.',
      )
    },
    [cargarPublicaciones, aviso],
  )

  // --- Solicitudes ----------------------------------------------------------
  const crearSolicitud = useCallback(
    async ({ publicacionId, cantidad, modalidadEntrega, nota }) => {
      const r = await apiFetch('/solicitudes', {
        method: 'POST',
        body: { publicacionId, cantidad, modalidadEntrega, nota },
      })
      if (!r.ok) return r
      await Promise.all([cargarSolicitudes(), cargarPublicaciones()])
      aviso('Solicitud enviada. El vendedor recibirá una notificación interna.')
      return { ok: true, id: r.solicitud.id }
    },
    [cargarSolicitudes, cargarPublicaciones, aviso],
  )

  const responderSolicitud = useCallback(
    async (solicitudId, decision) => {
      const accion = decision === 'aceptada' ? 'aceptar' : 'rechazar'
      const r = await apiFetch(`/solicitudes/${solicitudId}/${accion}`, { method: 'PATCH' })
      if (!r.ok) return r
      await Promise.all([cargarSolicitudes(), cargarPublicaciones()])
      aviso(
        decision === 'aceptada' ? 'Solicitud aceptada. Unidades reservadas.' : 'Solicitud rechazada.',
        decision === 'aceptada' ? 'exito' : 'aviso',
      )
      return { ok: true }
    },
    [cargarSolicitudes, cargarPublicaciones, aviso],
  )

  const cancelarSolicitud = useCallback(
    async (solicitudId) => {
      const r = await apiFetch(`/solicitudes/${solicitudId}/cancelar`, { method: 'PATCH' })
      if (!r.ok) return r
      await Promise.all([cargarSolicitudes(), cargarPublicaciones()])
      aviso('Solicitud cancelada. Se liberaron las unidades reservadas.', 'aviso')
      return { ok: true }
    },
    [cargarSolicitudes, cargarPublicaciones, aviso],
  )

  const guardarCoordinacion = useCallback(
    async (solicitudId, coordinacion) => {
      const r = await apiFetch(`/solicitudes/${solicitudId}/coordinacion`, {
        method: 'PATCH',
        body: coordinacion,
      })
      if (!r.ok) return r
      await cargarSolicitudes()
      aviso('Datos de coordinación guardados.')
      return { ok: true }
    },
    [cargarSolicitudes, aviso],
  )

  const confirmarEntrega = useCallback(
    async (solicitudId) => {
      const r = await apiFetch(`/solicitudes/${solicitudId}/confirmar-entrega`, {
        method: 'PATCH',
      })
      if (!r.ok) return r
      await Promise.all([cargarSolicitudes(), cargarPublicaciones(), cargarOperaciones()])
      aviso('Entrega confirmada. Inventario actualizado y operación registrada.')
      return { ok: true, operacionId: r.operacion.id }
    },
    [cargarSolicitudes, cargarPublicaciones, cargarOperaciones, aviso],
  )

  // --- Calificaciones -------------------------------------------------------
  // Recarga técnicos además de operaciones: la reputación del calificado cambia.
  const calificarOperacion = useCallback(
    async (operacionId, { estrellas, comentario }) => {
      const r = await apiFetch(`/operaciones/${operacionId}/calificacion`, {
        method: 'POST',
        body: { estrellas, comentario },
      })
      if (!r.ok) return r
      await Promise.all([cargarOperaciones(), cargarTecnicos()])
      aviso('Calificación enviada. ¡Gracias!')
      return { ok: true }
    },
    [cargarOperaciones, cargarTecnicos, aviso],
  )

  // Las calificaciones recibidas se piden al abrir un perfil (no se cargan todas
  // al iniciar sesión).
  const cargarCalificacionesTecnico = useCallback(async (tecnicoId) => {
    return apiFetch(`/tecnicos/${tecnicoId}/calificaciones`)
  }, [])

  // --- Notificaciones -------------------------------------------------------
  const misNotificaciones = notificaciones
  const noLeidas = misNotificaciones.filter((n) => !n.leida).length

  const marcarLeida = useCallback(
    async (id, leida = true) => {
      const r = await apiFetch(`/notificaciones/${id}/leida`, { method: 'PATCH', body: { leida } })
      if (r.ok) await cargarNotificaciones()
    },
    [cargarNotificaciones],
  )

  const marcarTodasLeidas = useCallback(async () => {
    const r = await apiFetch('/notificaciones/leer-todas', { method: 'PATCH' })
    if (r.ok) await cargarNotificaciones()
  }, [cargarNotificaciones])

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

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>
}

export function useDemo() {
  const ctx = useContext(DemoContext)
  if (!ctx) throw new Error('useDemo debe usarse dentro de <DemoProvider>')
  return ctx
}
