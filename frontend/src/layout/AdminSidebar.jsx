import { NavLink } from 'react-router-dom'
import { useDemo } from '../context/DemoContext'
import { Icon } from '../components/ui'

const ITEMS = [
  { to: '/admin', icon: 'bar_chart', label: 'Reportes', fin: true },
  { to: '/admin/tecnicos', icon: 'group', label: 'Técnicos' },
  { to: '/admin/categorias', icon: 'category', label: 'Categorías' },
  { to: '/admin/publicaciones', icon: 'inventory_2', label: 'Publicaciones' },
  { to: '/admin/solicitudes', icon: 'swap_horiz', label: 'Solicitudes' },
  { to: '/admin/operaciones', icon: 'receipt_long', label: 'Operaciones' },
  { to: '/admin/calificaciones', icon: 'star', label: 'Calificaciones' },
  { to: '/admin/cuenta', icon: 'lock', label: 'Mi cuenta' },
]

export default function AdminSidebar({ abierto, onCerrar }) {
  const { usuario, cerrarSesion } = useDemo()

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
                <Icon name="shield_person" size={20} className="text-on-primary" />
              </span>
              <span className="font-headline-md text-headline-md tracking-tight">
                Administración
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

          <nav className="flex flex-col gap-space-xs px-space-sm mt-space-sm">
            {ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.fin}
                onClick={onCerrar}
                className={({ isActive }) =>
                  `flex items-center gap-space-sm px-space-sm py-space-sm rounded transition-colors font-body-sm text-body-sm ${
                    isActive
                      ? 'bg-primary-container text-on-primary font-semibold'
                      : 'text-inverse-on-surface/80 hover:bg-white/10 hover:text-inverse-on-surface'
                  }`
                }
              >
                <Icon name={item.icon} size={18} />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="p-space-sm border-t border-white/10">
          <div className="px-space-sm py-space-sm">
            <p className="font-label-md text-label-md truncate">{usuario?.correo}</p>
            <p className="font-label-sm text-label-sm text-inverse-on-surface/60">Administrador</p>
          </div>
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
