import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useDemo } from '../context/DemoContext'
import { Avatar, Button, Icon } from '../components/ui'
import { fechaHora } from '../lib/format'
import { sinMovimiento } from '../lib/movimiento'

export default function Topbar({ onAbrirMenu }) {
  const navigate = useNavigate()
  const { usuario, misNotificaciones, noLeidas, zonaPorId, marcarLeida } = useDemo()
  const [texto, setTexto] = useState('')
  const [abierto, setAbierto] = useState(false)
  const quieto = sinMovimiento()

  const abrirNotificacion = (n) => {
    setAbierto(false)
    marcarLeida(n.id, true)
    if (n.refSolicitudId) navigate(`/solicitudes/${n.refSolicitudId}`)
    else if (n.refOperacionId) navigate(`/operaciones/${n.refOperacionId}`)
    else navigate('/notificaciones')
  }

  const buscar = (e) => {
    e.preventDefault()
    navigate(`/buscar${texto.trim() ? `?q=${encodeURIComponent(texto.trim())}` : ''}`)
  }

  return (
    <header className="fixed top-0 left-0 lg:left-64 right-0 h-16 bg-surface-container-lowest/95 backdrop-blur-xl border-b border-outline-variant/60 z-30 px-margin lg:px-space-lg flex items-center justify-between gap-space-md">
      <button
        type="button"
        onClick={onAbrirMenu}
        className="interactivo lg:hidden w-10 h-10 flex items-center justify-center rounded-md border border-outline-variant/80 bg-surface-container-lowest text-on-surface-variant hover:text-primary hover:border-primary-container/50"
        aria-label="Abrir menú"
      >
        <Icon name="menu" size={22} />
      </button>

      <form onSubmit={buscar} className="flex-1 max-w-2xl relative flex items-center">
        <Icon
          name="search"
          size={20}
          className="absolute left-space-md text-outline pointer-events-none"
        />
        <input
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          className="w-full h-9 pl-10 pr-space-md bg-surface-container-low rounded font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary-container transition-all"
          placeholder="Buscar por repuesto, modelo o marca..."
          type="search"
          aria-label="Buscar repuestos"
        />
      </form>

      <div className="flex items-center gap-space-sm md:gap-space-md">
        <div className="hidden md:flex items-center gap-space-xs bg-surface-container-low px-space-sm py-1.5 rounded">
          <Icon name="location_on" size={18} className="text-secondary" />
          <span className="font-label-md text-label-md text-on-surface">
            {zonaPorId(usuario?.zonaId)?.nombre || '—'}
          </span>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setAbierto((v) => !v)}
            className={`interactivo relative w-10 h-10 flex items-center justify-center rounded-full border ${
              abierto
                ? 'border-primary-container bg-primary-fixed/40 text-primary'
                : 'border-outline-variant/80 bg-surface-container-lowest text-on-surface-variant hover:text-primary hover:border-primary-container/50'
            }`}
            aria-label={`Notificaciones${noLeidas ? `, ${noLeidas} sin leer` : ''}`}
            aria-expanded={abierto}
          >
            {/* Se sacude cuando llega un aviso nuevo (cambia el más reciente). */}
            <motion.span
              key={noLeidas > 0 ? misNotificaciones[0]?.id : 'quieta'}
              className="flex"
              style={{ originY: 0.15 }}
              initial={quieto || noLeidas === 0 ? false : { rotate: 0 }}
              animate={quieto || noLeidas === 0 ? undefined : { rotate: [0, -16, 14, -10, 6, -2, 0] }}
              transition={{ duration: 0.7, ease: 'easeInOut' }}
            >
              <Icon name={noLeidas > 0 ? 'notifications_active' : 'notifications'} size={22} />
            </motion.span>
            <AnimatePresence>
              {noLeidas > 0 && (
                <motion.span
                  key={noLeidas}
                  initial={quieto ? false : { scale: 0.3, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={quieto ? undefined : { scale: 0.3, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 600, damping: 18 }}
                  className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-error text-on-error rounded-full border-2 border-surface-container-lowest font-label-sm text-[10px] leading-none flex items-center justify-center tnum"
                >
                  {noLeidas > 99 ? '99+' : noLeidas}
                </motion.span>
              )}
            </AnimatePresence>
          </button>

          <AnimatePresence>
            {abierto && (
              <>
                <div className="fixed top-0 right-0 w-screen h-screen z-40" onClick={() => setAbierto(false)} />
                <motion.div
                  className="fixed inset-x-margin top-16 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-space-sm sm:w-80 bg-surface-container-lowest border border-[#cbd5e1] rounded-xl shadow-level3 z-50 overflow-hidden"
                  style={{ originX: 1, originY: 0 }}
                  initial={quieto ? false : { opacity: 0, scale: 0.92, y: -6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={quieto ? undefined : { opacity: 0, scale: 0.95, y: -4 }}
                  transition={{ type: 'spring', stiffness: 480, damping: 32 }}
                >
                  <div className="px-space-md py-space-sm border-b border-outline-variant flex items-center justify-between">
                    <span className="font-headline-sm text-headline-sm">Notificaciones</span>
                    <span className="font-label-sm text-label-sm text-outline tnum">
                      {noLeidas} sin leer
                    </span>
                  </div>
                  <ul className="max-h-80 overflow-y-auto p-space-sm flex flex-col gap-space-xs">
                    {misNotificaciones.slice(0, 6).map((n, i) => (
                      <motion.li
                        key={n.id}
                        initial={quieto ? false : { opacity: 0, x: 8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: quieto ? 0 : 0.04 * i, duration: 0.18 }}
                      >
                        <button
                          type="button"
                          onClick={() => abrirNotificacion(n)}
                          className={`interactivo w-full text-left px-space-md py-space-sm rounded-lg border ${
                            n.leida
                              ? 'border-outline-variant/60 bg-surface-container-lowest hover:border-outline'
                              : 'border-primary-container/40 bg-primary-fixed/25 hover:border-primary-container'
                          }`}
                        >
                          <p className="font-label-md text-label-md text-on-surface flex items-center gap-space-xs">
                            {!n.leida && (
                              <span className="w-2 h-2 rounded-full bg-primary-container shrink-0" />
                            )}
                            {n.titulo}
                          </p>
                          <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5 line-clamp-2">
                            {n.detalle}
                          </p>
                          <p className="font-label-sm text-label-sm text-outline mt-1">
                            {fechaHora(n.fecha)}
                          </p>
                        </button>
                      </motion.li>
                    ))}
                    {misNotificaciones.length === 0 && (
                      <li className="px-space-md py-space-lg text-center font-body-sm text-body-sm text-on-surface-variant flex flex-col items-center gap-space-xs">
                        <Icon name="notifications_off" size={28} className="text-outline-variant" />
                        Sin notificaciones.
                      </li>
                    )}
                  </ul>
                  <div className="p-space-sm border-t border-outline-variant bg-surface">
                    <Button
                      variant="secondary"
                      icon="arrow_forward"
                      className="w-full"
                      onClick={() => {
                        setAbierto(false)
                        navigate('/notificaciones')
                      }}
                    >
                      Ver todas las notificaciones
                    </Button>
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>

        <div className="h-8 w-px bg-outline-variant/40 hidden sm:block" />

        <Link
          to={`/tecnicos/${usuario?.id}`}
          aria-label="Ver mi perfil"
          title="Ver mi perfil"
          className="interactivo shrink-0 flex items-center gap-space-sm rounded-md p-1 hover:bg-surface-container-low"
        >
          <Avatar nombre={usuario?.nombreCorto || ''} size={32} />
          <div className="hidden xl:flex flex-col">
            <span className="font-label-md text-label-md text-on-surface">
              {usuario?.nombreCorto}
            </span>
            <span className="font-label-sm text-label-sm text-outline">{usuario?.taller}</span>
          </div>
        </Link>
      </div>
    </header>
  )
}
