import { NavLink } from 'react-router-dom'
import { useDemo } from '../context/DemoContext'
import { Icon } from '../components/ui'

const GRUPOS = [
  {
    titulo: 'Principal',
    items: [
      { to: '/inicio', icon: 'home', label: 'Inicio' },
      { to: '/buscar', icon: 'search', label: 'Buscar repuestos' },
      { to: '/mapa', icon: 'distance', label: 'Mapa de técnicos' },
    ],
  },
  {
    titulo: 'Gestión',
    items: [
      { to: '/inventario', icon: 'inventory_2', label: 'Mi inventario' },
      { to: '/solicitudes', icon: 'swap_horiz', label: 'Solicitudes', badge: 'solicitudes' },
      { to: '/operaciones', icon: 'receipt_long', label: 'Mis operaciones' },
    ],
  },
  {
    titulo: 'Cuenta',
    items: [
      { to: 'perfil', icon: 'person', label: 'Mi perfil' },
      { to: '/notificaciones', icon: 'notifications', label: 'Notificaciones', badge: 'noLeidas' },
    ],
  },
]

export default function Sidebar({ abierto, onCerrar }) {
  const { usuario, solicitudes, usuarioId, noLeidas, cerrarSesion, reiniciarDemo } = useDemo()

  const pendientesRecibidas = solicitudes.filter(
    (s) => s.vendedorId === usuarioId && s.estado === 'pendiente',
  ).length

  const contador = (clave) =>
    clave === 'solicitudes' ? pendientesRecibidas : clave === 'noLeidas' ? noLeidas : 0

  return (
    <>
      {abierto && (
        <div
          className="fixed inset-0 bg-[#0f172a]/50 z-40 lg:hidden"
          onClick={onCerrar}
          aria-hidden="true"
        />
      )}
      <aside
        data-abierto={abierto}
        className={`fixed left-0 top-0 h-full w-64 bg-inverse-surface text-inverse-on-surface z-50 flex flex-col justify-between overflow-y-auto transition-transform lg:translate-x-0 ${
          abierto ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col">
          <div className="h-16 px-space-lg flex items-center justify-between shrink-0">
            <div className="flex items-center gap-space-sm">
              <span className="w-8 h-8 rounded bg-primary-container flex items-center justify-center">
                <Icon name="memory" size={20} className="text-on-primary" />
              </span>
              <span className="font-headline-md text-headline-md tracking-tight">
                RepuestoTech
              </span>
            </div>
            <button
              type="button"
              onClick={onCerrar}
              className="lg:hidden p-1 rounded hover:bg-white/10"
              aria-label="Cerrar menú"
            >
              <Icon name="close" size={20} />
            </button>
          </div>

          <div className="px-space-lg py-space-sm">
            <div className="flex items-center gap-space-xs bg-white/10 px-space-sm py-space-xs rounded">
              <Icon name="verified" size={16} className="text-tertiary-fixed" />
              <span className="font-label-sm text-label-sm text-tertiary-fixed uppercase tracking-wider">
                Técnico registrado
              </span>
            </div>
          </div>

          <nav className="flex flex-col gap-space-xs px-space-sm mt-space-sm">
            {GRUPOS.map((grupo) => (
              <div key={grupo.titulo} className="flex flex-col gap-space-xs">
                <div className="px-space-sm pt-space-md pb-space-xs font-label-sm text-label-sm uppercase tracking-wider text-outline-variant">
                  {grupo.titulo}
                </div>
                {grupo.items.map((item) => {
                  const n = contador(item.badge)
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to === 'perfil' ? `/tecnicos/${usuarioId}` : item.to}
                      onClick={onCerrar}
                      className={({ isActive }) =>
                        `flex items-center justify-between gap-space-sm px-space-sm py-space-sm rounded transition-colors font-body-sm text-body-sm ${
                          isActive
                            ? 'bg-primary-container text-on-primary font-semibold'
                            : 'text-inverse-on-surface/80 hover:bg-white/10 hover:text-inverse-on-surface'
                        }`
                      }
                    >
                      <span className="flex items-center gap-space-sm">
                        <Icon name={item.icon} size={18} />
                        <span>{item.label}</span>
                      </span>
                      {n > 0 && (
                        <span className="font-label-sm text-label-sm bg-error text-on-error px-space-xs py-0.5 rounded tnum">
                          {n}
                        </span>
                      )}
                    </NavLink>
                  )
                })}
              </div>
            ))}
          </nav>
        </div>

        <div className="p-space-sm border-t border-white/10">
          <div className="px-space-sm py-space-sm flex items-center gap-space-sm">
            <div className="min-w-0">
              <p className="font-label-md text-label-md truncate">{usuario?.nombreCorto}</p>
              <p className="font-label-sm text-label-sm text-inverse-on-surface/60 truncate">
                {usuario?.taller}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={reiniciarDemo}
            title="Devuelve los datos ficticios a su estado inicial"
            className="w-full flex items-center gap-space-sm px-space-sm py-space-sm text-inverse-on-surface/70 hover:bg-white/10 rounded transition-colors font-body-sm text-body-sm"
          >
            <Icon name="restart_alt" size={18} />
            <span>Reiniciar datos del demo</span>
          </button>
          <button
            type="button"
            onClick={cerrarSesion}
            className="w-full flex items-center gap-space-sm px-space-sm py-space-sm text-[#ffb4ab] hover:bg-white/10 rounded transition-colors font-body-sm text-body-sm font-semibold"
          >
            <Icon name="logout" size={18} />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>
    </>
  )
}
