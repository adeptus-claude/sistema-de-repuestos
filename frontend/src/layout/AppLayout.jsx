import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import { useDemo } from '../context/DemoContext'
import { Icon } from '../components/ui'

const TONOS_AVISO = {
  exito: 'bg-[#065f46] text-white',
  aviso: 'bg-[#92400e] text-white',
  error: 'bg-error text-on-error',
}

function Avisos() {
  const { avisos, cerrarAviso } = useDemo()
  if (avisos.length === 0) return null
  return (
    <div
      className="fixed bottom-margin right-margin z-[110] flex flex-col gap-space-sm w-80 max-w-[calc(100vw-2rem)]"
      role="status"
      aria-live="polite"
    >
      {avisos.map((a) => (
        <div
          key={a.id}
          className={`flex items-start gap-space-sm px-space-md py-space-sm rounded-lg shadow-level3 ${TONOS_AVISO[a.tono] || TONOS_AVISO.exito}`}
        >
          <Icon
            name={a.tono === 'error' ? 'error' : a.tono === 'aviso' ? 'priority_high' : 'check_circle'}
            size={18}
            className="mt-0.5 shrink-0"
          />
          <p className="font-body-sm text-body-sm flex-1">{a.texto}</p>
          <button
            type="button"
            onClick={() => cerrarAviso(a.id)}
            aria-label="Cerrar aviso"
            className="shrink-0 opacity-80 hover:opacity-100"
          >
            <Icon name="close" size={16} />
          </button>
        </div>
      ))}
    </div>
  )
}

export default function AppLayout() {
  const [menuAbierto, setMenuAbierto] = useState(false)
  return (
    <div className="min-h-screen bg-surface">
      <Sidebar abierto={menuAbierto} onCerrar={() => setMenuAbierto(false)} />
      <Topbar onAbrirMenu={() => setMenuAbierto(true)} />
      <div className="lg:pl-64">
        <main className="pt-16 min-h-screen">
          <div className="px-margin md:px-margin-tablet lg:px-space-lg py-space-lg flex flex-col gap-space-lg max-w-[1600px] mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
      <Avisos />
    </div>
  )
}
