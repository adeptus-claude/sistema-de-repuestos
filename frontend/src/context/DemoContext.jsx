import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  CATEGORIAS,
  MARCAS,
  MODELOS,
  NOTIFICACIONES,
  OPERACIONES,
  PUBLICACIONES,
  SOLICITUDES,
  TECNICOS,
  ZONAS,
} from '../data/mockData'

const DemoContext = createContext(null)

// La sesión y los datos del demo sobreviven a un recargado de la página.
// Sin esto, cualquier F5 durante la presentación borraría lo que se acaba de hacer.
const CLAVE_SESION = 'repuestotech.sesion'
const CLAVE_DATOS = 'repuestotech.datos'

function leer(clave, porDefecto) {
  try {
    const crudo = localStorage.getItem(clave)
    return crudo ? JSON.parse(crudo) : porDefecto
  } catch {
    return porDefecto
  }
}

function escribir(clave, valor) {
  try {
    if (valor === null) localStorage.removeItem(clave)
    else localStorage.setItem(clave, JSON.stringify(valor))
  } catch {
    /* almacenamiento no disponible: el estado solo vive en memoria */
  }
}

function sesionGuardada() {
  try {
    return localStorage.getItem(CLAVE_SESION)
  } catch {
    return null
  }
}

function guardarSesion(id) {
  try {
    if (id) localStorage.setItem(CLAVE_SESION, id)
    else localStorage.removeItem(CLAVE_SESION)
  } catch {
    /* almacenamiento no disponible */
  }
}

/** Borra el estado guardado y deja el demo como recién instalado. */
export function reiniciarDemo() {
  escribir(CLAVE_DATOS, null)
  guardarSesion(null)
  window.location.href = '/'
}

// Única capa que toca los datos. Cuando exista la API REST, estas funciones
// pasan a ser llamadas fetch y las pantallas no cambian.
export function DemoProvider({ children }) {
  const [usuarioId, setUsuarioId] = useState(() => {
    const id = sesionGuardada()
    return TECNICOS.some((t) => t.id === id && t.estado === 'activo') ? id : null
  })
  const guardado = leer(CLAVE_DATOS, null)
  const [publicaciones, setPublicaciones] = useState(guardado?.publicaciones || PUBLICACIONES)
  const [solicitudes, setSolicitudes] = useState(guardado?.solicitudes || SOLICITUDES)
  const [operaciones, setOperaciones] = useState(guardado?.operaciones || OPERACIONES)
  const [notificaciones, setNotificaciones] = useState(
    guardado?.notificaciones || NOTIFICACIONES,
  )
  const [avisos, setAvisos] = useState([])

  const usuario = useMemo(
    () => TECNICOS.find((t) => t.id === usuarioId) || null,
    [usuarioId],
  )

  // Un único efecto persiste todo el estado mutable del demo.
  useEffect(() => {
    escribir(CLAVE_DATOS, { publicaciones, solicitudes, operaciones, notificaciones })
  }, [publicaciones, solicitudes, operaciones, notificaciones])

  const tecnicoPorId = useCallback((id) => TECNICOS.find((t) => t.id === id), [])
  const zonaPorId = useCallback((id) => ZONAS.find((z) => z.id === id), [])
  const categoriaPorId = useCallback(
    (id) => CATEGORIAS.find((c) => c.id === id),
    [],
  )
  const publicacionPorId = useCallback(
    (id) => publicaciones.find((p) => p.id === id),
    [publicaciones],
  )

  const aviso = useCallback((texto, tono = 'exito') => {
    const id = `av-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`
    setAvisos((prev) => [...prev, { id, texto, tono }])
    setTimeout(() => setAvisos((prev) => prev.filter((a) => a.id !== id)), 4500)
  }, [])

  const cerrarAviso = useCallback(
    (id) => setAvisos((prev) => prev.filter((a) => a.id !== id)),
    [],
  )

  const notificar = useCallback((usuarioDestino, tipo, titulo, detalle, refs = {}) => {
    setNotificaciones((prev) => [
      {
        id: `not-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
        usuarioId: usuarioDestino,
        tipo,
        titulo,
        detalle,
        fecha: new Date().toISOString(),
        leida: false,
        ...refs,
      },
      ...prev,
    ])
  }, [])

  // --- Sesión -------------------------------------------------------------
  const iniciarSesion = useCallback((correo) => {
    const t = TECNICOS.find(
      (x) => x.correo.toLowerCase() === String(correo).trim().toLowerCase(),
    )
    if (!t) return { ok: false, error: 'No existe una cuenta con ese correo.' }
    if (t.estado !== 'activo')
      return { ok: false, error: 'La cuenta está suspendida. Contacta al administrador.' }
    setUsuarioId(t.id)
    guardarSesion(t.id)
    return { ok: true }
  }, [])

  const cerrarSesion = useCallback(() => {
    setUsuarioId(null)
    guardarSesion(null)
  }, [])

  // --- Disponibilidad -----------------------------------------------------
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

  // --- Inventario ---------------------------------------------------------
  const crearPublicacion = useCallback(
    (datos) => {
      const id = `pub-${String(Date.now()).slice(-6)}`
      setPublicaciones((prev) => [
        {
          id,
          tecnicoId: usuarioId,
          cantidadReservada: 0,
          estado: 'activa',
          ...datos,
          cantidadTotal: Number(datos.cantidadTotal) || 0,
          precio: Number(datos.precio) || 0,
        },
        ...prev,
      ])
      aviso('Repuesto publicado en tu inventario.')
      return id
    },
    [usuarioId, aviso],
  )

  const actualizarPublicacion = useCallback(
    (id, datos) => {
      setPublicaciones((prev) =>
        prev.map((p) => (p.id === id ? { ...p, ...datos } : p)),
      )
      aviso('Publicación actualizada.')
    },
    [aviso],
  )

  const alternarEstadoPublicacion = useCallback(
    (id) => {
      let nuevo = null
      setPublicaciones((prev) =>
        prev.map((p) => {
          if (p.id !== id) return p
          nuevo = p.estado === 'activa' ? 'inactiva' : 'activa'
          return { ...p, estado: nuevo }
        }),
      )
      aviso(nuevo === 'activa' ? 'Publicación reactivada.' : 'Publicación desactivada.')
    },
    [aviso],
  )

  // --- Solicitudes --------------------------------------------------------
  const crearSolicitud = useCallback(
    ({ publicacionId, cantidad, modalidadEntrega, nota }) => {
      const pub = publicaciones.find((p) => p.id === publicacionId)
      if (!pub) return { ok: false, error: 'La publicación ya no existe.' }
      const libres = disponibles(pub)
      const cant = Number(cantidad)
      if (!cant || cant < 1)
        return { ok: false, error: 'Indica una cantidad válida.' }
      if (cant > libres)
        return {
          ok: false,
          error: `Solo hay ${libres} ${libres === 1 ? 'unidad' : 'unidades'} disponibles.`,
        }

      const id = `sol-${String(Date.now()).slice(-6)}`
      setSolicitudes((prev) => [
        {
          id,
          publicacionId,
          compradorId: usuarioId,
          vendedorId: pub.tecnicoId,
          cantidad: cant,
          modalidadEntrega,
          estado: 'pendiente',
          entrega: null,
          nota,
          creadaEn: new Date().toISOString(),
          respondidaEn: null,
          coordinacion: null,
        },
        ...prev,
      ])
      notificar(
        pub.tecnicoId,
        'solicitud_recibida',
        'Nueva solicitud de compra',
        `${usuario?.nombreCorto} solicitó ${cant} ${cant === 1 ? 'unidad' : 'unidades'} de "${pub.nombre}".`,
        { refSolicitudId: id },
      )
      aviso('Solicitud enviada. El vendedor recibirá una notificación interna.')
      return { ok: true, id }
    },
    [publicaciones, disponibles, usuarioId, usuario, notificar, aviso],
  )

  // Aceptar reserva: se valida stock y se reserva en el mismo paso.
  const responderSolicitud = useCallback(
    (solicitudId, decision) => {
      const sol = solicitudes.find((s) => s.id === solicitudId)
      if (!sol || sol.estado !== 'pendiente')
        return { ok: false, error: 'La solicitud ya fue respondida.' }
      const pub = publicaciones.find((p) => p.id === sol.publicacionId)

      if (decision === 'aceptada') {
        const libres = disponibles(pub)
        if (sol.cantidad > libres)
          return {
            ok: false,
            error: `Ya no hay stock suficiente. Disponibles: ${libres}.`,
          }
        setPublicaciones((prev) =>
          prev.map((p) =>
            p.id === pub.id
              ? { ...p, cantidadReservada: p.cantidadReservada + sol.cantidad }
              : p,
          ),
        )
      }

      setSolicitudes((prev) =>
        prev.map((s) =>
          s.id === solicitudId
            ? {
                ...s,
                estado: decision,
                entrega: decision === 'aceptada' ? 'pendiente_entrega' : null,
                respondidaEn: new Date().toISOString(),
              }
            : s,
        ),
      )

      notificar(
        sol.compradorId,
        decision === 'aceptada' ? 'solicitud_aceptada' : 'solicitud_rechazada',
        decision === 'aceptada' ? 'Tu solicitud fue aceptada' : 'Solicitud rechazada',
        decision === 'aceptada'
          ? `${usuario?.nombreCorto} aceptó tu solicitud de ${sol.cantidad} ${sol.cantidad === 1 ? 'unidad' : 'unidades'} de "${pub?.nombre}". Unidades reservadas.`
          : `${usuario?.nombreCorto} rechazó tu solicitud de "${pub?.nombre}".`,
        { refSolicitudId: solicitudId },
      )
      aviso(
        decision === 'aceptada'
          ? 'Solicitud aceptada. Unidades reservadas.'
          : 'Solicitud rechazada.',
        decision === 'aceptada' ? 'exito' : 'aviso',
      )
      return { ok: true }
    },
    [solicitudes, publicaciones, disponibles, usuario, notificar, aviso],
  )

  const cancelarSolicitud = useCallback(
    (solicitudId) => {
      const sol = solicitudes.find((s) => s.id === solicitudId)
      if (!sol) return { ok: false, error: 'Solicitud no encontrada.' }
      if (sol.entrega === 'finalizada')
        return { ok: false, error: 'La operación ya fue finalizada.' }

      // Si estaba aceptada, se liberan las unidades reservadas.
      if (sol.estado === 'aceptada') {
        setPublicaciones((prev) =>
          prev.map((p) =>
            p.id === sol.publicacionId
              ? {
                  ...p,
                  cantidadReservada: Math.max(0, p.cantidadReservada - sol.cantidad),
                }
              : p,
          ),
        )
      }
      setSolicitudes((prev) =>
        prev.map((s) =>
          s.id === solicitudId ? { ...s, estado: 'cancelada', entrega: null } : s,
        ),
      )
      const otro = sol.compradorId === usuarioId ? sol.vendedorId : sol.compradorId
      notificar(
        otro,
        'solicitud_cancelada',
        'Solicitud cancelada',
        `${usuario?.nombreCorto} canceló la solicitud ${solicitudId}. Las unidades reservadas fueron liberadas.`,
        { refSolicitudId: solicitudId },
      )
      aviso('Solicitud cancelada. Se liberaron las unidades reservadas.', 'aviso')
      return { ok: true }
    },
    [solicitudes, usuarioId, usuario, notificar, aviso],
  )

  const guardarCoordinacion = useCallback(
    (solicitudId, coordinacion) => {
      setSolicitudes((prev) =>
        prev.map((s) =>
          s.id === solicitudId
            ? { ...s, coordinacion, entrega: s.entrega === 'pendiente_entrega' ? 'en_proceso' : s.entrega }
            : s,
        ),
      )
      const sol = solicitudes.find((s) => s.id === solicitudId)
      if (sol) {
        const otro = sol.compradorId === usuarioId ? sol.vendedorId : sol.compradorId
        notificar(
          otro,
          'coordinacion_actualizada',
          'Datos de entrega actualizados',
          `${usuario?.nombreCorto} registró los datos de coordinación de la solicitud ${solicitudId}.`,
          { refSolicitudId: solicitudId },
        )
      }
      aviso('Datos de coordinación guardados.')
      return { ok: true }
    },
    [solicitudes, usuarioId, usuario, notificar, aviso],
  )

  // Confirmación de entrega: solo el vendedor. Convierte la reserva en salida
  // definitiva del inventario y genera la operación histórica.
  const confirmarEntrega = useCallback(
    (solicitudId) => {
      const sol = solicitudes.find((s) => s.id === solicitudId)
      if (!sol) return { ok: false, error: 'Solicitud no encontrada.' }
      if (sol.vendedorId !== usuarioId)
        return { ok: false, error: 'Solo el vendedor puede confirmar la entrega.' }
      if (sol.estado !== 'aceptada')
        return { ok: false, error: 'La solicitud no está aceptada.' }
      if (sol.entrega === 'finalizada')
        return { ok: false, error: 'La entrega ya fue confirmada.' }

      const pub = publicaciones.find((p) => p.id === sol.publicacionId)
      setPublicaciones((prev) =>
        prev.map((p) =>
          p.id === sol.publicacionId
            ? {
                ...p,
                cantidadTotal: Math.max(0, p.cantidadTotal - sol.cantidad),
                cantidadReservada: Math.max(0, p.cantidadReservada - sol.cantidad),
              }
            : p,
        ),
      )
      setSolicitudes((prev) =>
        prev.map((s) => (s.id === solicitudId ? { ...s, entrega: 'finalizada' } : s)),
      )
      const opId = `op-${String(Date.now()).slice(-6)}`
      setOperaciones((prev) => [
        {
          id: opId,
          solicitudId,
          publicacionId: sol.publicacionId,
          skuNombre: pub?.nombre || '—',
          compradorId: sol.compradorId,
          vendedorId: sol.vendedorId,
          cantidad: sol.cantidad,
          precioPublicado: pub?.precio || 0,
          modalidadEntrega: sol.modalidadEntrega,
          estado: 'finalizada',
          confirmadaPor: usuarioId,
          fecha: new Date().toISOString(),
        },
        ...prev,
      ])
      notificar(
        sol.compradorId,
        'operacion_finalizada',
        'Entrega confirmada',
        `${usuario?.nombreCorto} confirmó la entrega de ${sol.cantidad} ${sol.cantidad === 1 ? 'unidad' : 'unidades'} de "${pub?.nombre}". La operación quedó registrada.`,
        { refOperacionId: opId },
      )
      aviso('Entrega confirmada. Inventario actualizado y operación registrada.')
      return { ok: true, operacionId: opId }
    },
    [solicitudes, publicaciones, usuarioId, usuario, notificar, aviso],
  )

  // --- Notificaciones -----------------------------------------------------
  const misNotificaciones = useMemo(
    () =>
      notificaciones
        .filter((n) => n.usuarioId === usuarioId)
        .sort((a, b) => new Date(b.fecha) - new Date(a.fecha)),
    [notificaciones, usuarioId],
  )

  const noLeidas = misNotificaciones.filter((n) => !n.leida).length

  const marcarLeida = useCallback((id, leida = true) => {
    setNotificaciones((prev) => prev.map((n) => (n.id === id ? { ...n, leida } : n)))
  }, [])

  const marcarTodasLeidas = useCallback(() => {
    setNotificaciones((prev) =>
      prev.map((n) => (n.usuarioId === usuarioId ? { ...n, leida: true } : n)),
    )
  }, [usuarioId])

  const value = {
    // catálogos
    tecnicos: TECNICOS,
    zonas: ZONAS,
    categorias: CATEGORIAS,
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
    avisos,
    // consultas
    tecnicoPorId,
    zonaPorId,
    categoriaPorId,
    publicacionPorId,
    disponibles,
    estadoPublicacion,
    // acciones
    iniciarSesion,
    cerrarSesion,
    crearPublicacion,
    actualizarPublicacion,
    alternarEstadoPublicacion,
    crearSolicitud,
    responderSolicitud,
    cancelarSolicitud,
    guardarCoordinacion,
    confirmarEntrega,
    marcarLeida,
    marcarTodasLeidas,
    reiniciarDemo,
    aviso,
    cerrarAviso,
  }

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>
}

export function useDemo() {
  const ctx = useContext(DemoContext)
  if (!ctx) throw new Error('useDemo debe usarse dentro de <DemoProvider>')
  return ctx
}
