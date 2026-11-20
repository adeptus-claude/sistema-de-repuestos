import { useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { useDemo } from '../context/DemoContext'
import { Avatar, Icon } from '../components/ui'
import { fechaHora } from '../lib/format'

export default function Topbar({ onAbrirMenu }) {
  const navigate = useNavigate()
  const { usuario, misNotificaciones, noLeidas, zonaPorId, marcarLeida } = useDemo()
  const [texto, setTexto] = useState('')
  const [abierto, setAbierto] = useState(false)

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
        className="lg:hidden p-space-sm -ml-space-sm rounded text-on-surface-variant hover:bg-surface-container-low"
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
            className="relative p-space-sm text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low rounded-full transition-colors"
            aria-label={`Notificaciones${noLeidas ? `, ${noLeidas} sin leer` : ''}`}
          >
            <Icon name="notifications" size={22} />
            {noLeidas > 0 && (
              <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 bg-error text-on-error rounded-full font-label-sm text-label-sm flex items-center justify-center tnum">
                {noLeidas}
              </span>
            )}
          </button>

          {abierto && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setAbierto(false)} />
              <div className="absolute right-0 mt-space-xs w-80 max-w-[calc(100vw-2rem)] bg-surface-container-lowest border border-[#cbd5e1] rounded-lg shadow-level2 z-50 overflow-hidden">
                <div className="px-space-md py-space-sm border-b border-outline-variant flex items-center justify-between">
                  <span className="font-headline-sm text-headline-sm">Notificaciones</span>
                  <span className="font-label-sm text-label-sm text-outline tnum">
                    {noLeidas} sin leer
                  </span>
                </div>
                <ul className="max-h-80 overflow-y-auto divide-y divide-outline-variant/60">
                  {misNotificaciones.slice(0, 6).map((n) => (
                    <li key={n.id}>
                      <button
                        type="button"
                        onClick={() => abrirNotificacion(n)}
                        className={`w-full text-left px-space-md py-space-sm hover:bg-surface-container-low transition-colors ${n.leida ? '' : 'bg-surface-container-low'}`}
                      >
                        <p className="font-label-md text-label-md text-on-surface">{n.titulo}</p>
                        <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                          {n.detalle}
                        </p>
                        <p className="font-label-sm text-label-sm text-outline mt-1">
                          {fechaHora(n.fecha)}
                        </p>
                      </button>
                    </li>
                  ))}
                  {misNotificaciones.length === 0 && (
                    <li className="px-space-md py-space-lg text-center font-body-sm text-body-sm text-on-surface-variant">
                      Sin notificaciones.
                    </li>
                  )}
                </ul>
                <button
                  type="button"
                  onClick={() => {
                    setAbierto(false)
                    navigate('/notificaciones')
                  }}
                  className="w-full px-space-md py-space-sm bg-surface font-label-md text-label-md text-primary hover:bg-surface-container-low transition-colors"
                >
                  Ver todas las notificaciones
                </button>
              </div>
            </>
          )}
        </div>

        <div className="h-8 w-px bg-outline-variant/40 hidden sm:block" />

        <div className="flex items-center gap-space-sm">
          <Avatar nombre={usuario?.nombreCorto || ''} size={32} />
          <div className="hidden xl:flex flex-col">
            <span className="font-label-md text-label-md text-on-surface">
              {usuario?.nombreCorto}
            </span>
            <span className="font-label-sm text-label-sm text-outline">{usuario?.taller}</span>
          </div>
        </div>
      </div>
    </header>
  )
}
