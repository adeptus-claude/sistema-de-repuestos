import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useNavigate } from 'react-router-dom'
import { useDemo } from '../context/DemoContext'
import { Badge, Button, Card, EmptyState, Icon, PageHeader } from '../components/ui'
import { fechaHora } from '../lib/format'
import { sinMovimiento } from '../lib/movimiento'

const ICONO = {
  solicitud_recibida: { i: 'swap_horiz', tono: 'aviso' },
  solicitud_aceptada: { i: 'check_circle', tono: 'exito' },
  solicitud_rechazada: { i: 'cancel', tono: 'error' },
  solicitud_cancelada: { i: 'undo', tono: 'error' },
  coordinacion_actualizada: { i: 'local_shipping', tono: 'info' },
  operacion_finalizada: { i: 'task_alt', tono: 'exito' },
  publicacion_moderada: { i: 'shield_person', tono: 'aviso' },
  calificacion_recibida: { i: 'star', tono: 'aviso' },
}

const FONDO = {
  exito: 'bg-[#ecfdf5] text-[#065f46]',
  aviso: 'bg-[#fffbeb] text-[#92400e]',
  error: 'bg-[#fef2f2] text-[#991b1b]',
  info: 'bg-surface-container text-primary',
}

const PESTANIAS = [
  { id: 'todas', label: 'Todas' },
  { id: 'no_leidas', label: 'Sin leer' },
]

function Aviso({ n, indice, quieto, onAlternarLeida, onAbrir }) {
  const meta = ICONO[n.tipo] || { i: 'notifications', tono: 'info' }
  return (
    <motion.li
      layout={quieto ? false : 'position'}
      initial={quieto ? false : { opacity: 0, y: -10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={quieto ? undefined : { opacity: 0, x: 24, transition: { duration: 0.15 } }}
      // Al cargar una página nueva, los avisos aparecen en cascada.
      transition={{ type: 'spring', stiffness: 420, damping: 32, delay: quieto ? 0 : Math.min(indice % 20, 10) * 0.025 }}
      className={`interactivo relative flex flex-wrap sm:flex-nowrap items-start gap-space-sm sm:gap-space-md p-space-md rounded-lg border overflow-hidden ${
        n.leida
          ? 'bg-surface-container-lowest border-outline-variant/70 hover:border-outline'
          : 'bg-primary-fixed/25 border-primary-container/40 hover:border-primary-container'
      }`}
    >
      {/* Franja lateral de "no leída": se desvanece al marcarla. */}
      <span
        aria-hidden="true"
        className={`absolute left-0 top-0 bottom-0 w-1 bg-primary-container transition-opacity duration-300 ${
          n.leida ? 'opacity-0' : 'opacity-100'
        }`}
      />

      <span
        className={`relative w-10 h-10 rounded-lg flex items-center justify-center shrink-0 border border-black/5 ${FONDO[meta.tono]}`}
      >
        <Icon name={meta.i} size={20} />
        {!n.leida && (
          <span className="absolute -top-1 -right-1 flex w-3 h-3">
            {!quieto && (
              <span className="absolute inline-flex w-full h-full rounded-full bg-primary-container opacity-60 animate-ping" />
            )}
            <span className="relative inline-flex w-3 h-3 rounded-full bg-primary-container border-2 border-surface-container-lowest" />
          </span>
        )}
      </span>

      <div className="min-w-0 flex-1 basis-[calc(100%-4rem)] sm:basis-0">
        <div className="flex items-center gap-space-sm flex-wrap">
          <p className="font-headline-sm text-headline-sm text-on-surface">{n.titulo}</p>
          {!n.leida && <Badge tono="info">Nueva</Badge>}
        </div>
        <p className="font-body-md text-body-md text-on-surface-variant mt-0.5">{n.detalle}</p>
        <p className="font-label-sm text-label-sm text-outline mt-space-xs flex items-center gap-1">
          <Icon name="schedule" size={14} />
          {fechaHora(n.fecha)}
        </p>
      </div>

      <div className="flex items-center gap-space-xs shrink-0 ml-auto">
        <Button
          variant="ghost"
          icon={n.leida ? 'mark_email_unread' : 'mark_email_read'}
          title={n.leida ? 'Marcar como no leída' : 'Marcar como leída'}
          onClick={() => onAlternarLeida(n)}
        />
        {(n.refSolicitudId || n.refOperacionId) && (
          <Button variant="secondary" icon="open_in_new" onClick={() => onAbrir(n)}>
            Abrir
          </Button>
        )}
      </div>
    </motion.li>
  )
}

function Esqueleto() {
  return (
    <ul className="flex flex-col gap-space-sm" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <li
          key={i}
          className="flex items-start gap-space-md p-space-md rounded-lg border border-outline-variant/60 animate-pulse"
        >
          <span className="w-10 h-10 rounded-lg bg-surface-container-high" />
          <span className="flex-1 flex flex-col gap-space-xs">
            <span className="h-4 w-2/5 rounded bg-surface-container-high" />
            <span className="h-3 w-4/5 rounded bg-surface-container" />
            <span className="h-3 w-1/4 rounded bg-surface-container" />
          </span>
        </li>
      ))}
    </ul>
  )
}

export default function Notificaciones() {
  const navigate = useNavigate()
  const quieto = sinMovimiento()
  const {
    misNotificaciones,
    noLeidas,
    marcarLeida,
    marcarTodasLeidas,
    cargarMasNotificaciones,
    hayMasNotificaciones,
    pedirNotificaciones,
  } = useDemo()
  const [filtro, setFiltro] = useState('todas')
  const [cargandoMas, setCargandoMas] = useState(false)

  // "Sin leer" pagina su propia lista en el servidor. Un aviso marcado como
  // leído aquí se queda visible (ya leído) para que la lista no salte.
  const [sinLeer, setSinLeer] = useState({ items: null, siguiente: null })

  useEffect(() => {
    if (filtro !== 'no_leidas') return
    let vigente = true
    pedirNotificaciones({ soloNoLeidas: true }).then((r) => {
      if (vigente && r.ok) setSinLeer({ items: r.notificaciones, siguiente: r.siguiente })
    })
    return () => {
      vigente = false
    }
  }, [filtro, pedirNotificaciones])

  // Avisos que llegaron (revisión cada 30 s) después de abrir "Sin leer".
  const primeraSinLeer = sinLeer.items?.[0]
  const nuevasSinLeer =
    filtro === 'no_leidas' && sinLeer.items
      ? misNotificaciones.filter(
          (n) =>
            !n.leida &&
            !sinLeer.items.some((s) => s.id === n.id) &&
            (!primeraSinLeer || new Date(n.fecha) > new Date(primeraSinLeer.fecha)),
        )
      : []

  const lista =
    filtro === 'todas' ? misNotificaciones : sinLeer.items && [...nuevasSinLeer, ...sinLeer.items]
  const hayMas = filtro === 'todas' ? hayMasNotificaciones : Boolean(sinLeer.siguiente)

  const alternarLeida = async (n) => {
    const leida = !n.leida
    setSinLeer((s) =>
      s.items ? { ...s, items: s.items.map((x) => (x.id === n.id ? { ...x, leida } : x)) } : s,
    )
    const r = await marcarLeida(n.id, leida)
    if (!r.ok) {
      setSinLeer((s) =>
        s.items ? { ...s, items: s.items.map((x) => (x.id === n.id ? { ...x, leida: !leida } : x)) } : s,
      )
    }
  }

  const abrir = (n) => {
    if (!n.leida) alternarLeida(n)
    if (n.refSolicitudId) navigate(`/solicitudes/${n.refSolicitudId}`)
    else if (n.refOperacionId) navigate(`/operaciones/${n.refOperacionId}`)
  }

  const marcarTodas = async () => {
    setSinLeer((s) => (s.items ? { ...s, items: s.items.map((x) => ({ ...x, leida: true })) } : s))
    await marcarTodasLeidas()
  }

  const cargarMas = async () => {
    setCargandoMas(true)
    if (filtro === 'todas') {
      await cargarMasNotificaciones()
    } else {
      const r = await pedirNotificaciones({ soloNoLeidas: true, antes: sinLeer.siguiente })
      if (r.ok) {
        setSinLeer((s) => {
          const ya = new Set(s.items.map((x) => x.id))
          return { items: [...s.items, ...r.notificaciones.filter((x) => !ya.has(x.id))], siguiente: r.siguiente }
        })
      }
    }
    setCargandoMas(false)
  }

  return (
    <>
      <PageHeader
        titulo="Notificaciones"
        descripcion="Avisos internos de la plataforma sobre solicitudes, coordinación y operaciones. No se envían por WhatsApp, SMS ni correo."
        acciones={
          noLeidas > 0 && (
            <Button variant="secondary" icon="mark_email_read" onClick={marcarTodas}>
              Marcar todas como leídas
            </Button>
          )
        }
      />

      <Card padded={false}>
        <div className="flex items-center gap-space-xs px-space-lg pt-space-md border-b border-outline-variant" role="tablist">
          {PESTANIAS.map((p) => {
            const activa = filtro === p.id
            return (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={activa}
                onClick={() => setFiltro(p.id)}
                className={`relative flex items-center gap-space-xs px-space-md h-10 font-label-md text-label-md transition-colors ${
                  activa ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {p.label}
                {p.id === 'no_leidas' && noLeidas > 0 && (
                  <motion.span
                    key={noLeidas}
                    initial={quieto ? false : { scale: 0.5 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 600, damping: 18 }}
                    className="min-w-[20px] h-5 px-1.5 rounded-full bg-primary-container text-on-primary font-label-sm text-label-sm tnum flex items-center justify-center"
                  >
                    {noLeidas}
                  </motion.span>
                )}
                {/* Indicador que se desliza entre pestañas. */}
                {activa && (
                  <motion.span
                    layoutId="pestania-notificaciones"
                    className="absolute left-0 right-0 -bottom-px h-0.5 bg-primary-container rounded-full"
                    transition={quieto ? { duration: 0 } : { type: 'spring', stiffness: 500, damping: 35 }}
                  />
                )}
              </button>
            )
          })}
        </div>

        <div className="p-space-md md:p-space-lg">
          {lista === null || lista === undefined ? (
            <Esqueleto />
          ) : lista.length === 0 ? (
            <EmptyState
              icon={filtro === 'no_leidas' ? 'mark_email_read' : 'notifications_off'}
              titulo={filtro === 'no_leidas' ? 'Estás al día' : 'Sin notificaciones'}
              detalle={
                filtro === 'no_leidas'
                  ? 'No tienes avisos pendientes de leer.'
                  : 'Aquí aparecerán los avisos cuando recibas solicitudes o cambie el estado de una operación.'
              }
            />
          ) : (
            <>
              <ul className="flex flex-col gap-space-sm">
                <AnimatePresence initial={false}>
                  {lista.map((n, i) => (
                    <Aviso
                      key={n.id}
                      n={n}
                      indice={i}
                      quieto={quieto}
                      onAlternarLeida={alternarLeida}
                      onAbrir={abrir}
                    />
                  ))}
                </AnimatePresence>
              </ul>

              <div className="flex flex-col items-center gap-space-xs mt-space-lg">
                {hayMas ? (
                  <Button variant="secondary" icon="expand_more" cargando={cargandoMas} onClick={cargarMas}>
                    {cargandoMas ? 'Cargando…' : 'Cargar más'}
                  </Button>
                ) : (
                  <motion.p
                    initial={quieto ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="font-body-sm text-body-sm text-outline flex items-center gap-space-xs"
                  >
                    <Icon name="done_all" size={16} />
                    {filtro === 'no_leidas' ? 'No hay más avisos sin leer.' : 'Llegaste al inicio de tu historial.'}
                  </motion.p>
                )}
                <span className="font-label-sm text-label-sm text-outline tnum">
                  Mostrando {lista.length} {lista.length === 1 ? 'aviso' : 'avisos'}
                </span>
              </div>
            </>
          )}
        </div>
      </Card>
    </>
  )
}
