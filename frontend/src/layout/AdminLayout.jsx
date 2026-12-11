import { Suspense, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Toaster } from 'sonner'
import AdminSidebar from './AdminSidebar'
import { Icon } from '../components/ui'
import { EsqueletoPagina } from '../components/Esqueleto'
import { sinMovimiento } from '../lib/movimiento'

export default function AdminLayout() {
  const [menuAbierto, setMenuAbierto] = useState(false)
  const { pathname } = useLocation()
  const quieto = sinMovimiento()

  return (
    <div className="min-h-screen bg-surface">
      <AdminSidebar abierto={menuAbierto} onCerrar={() => setMenuAbierto(false)} />

      <header className="fixed top-0 left-0 lg:left-64 right-0 h-16 bg-surface-container-lowest/95 backdrop-blur-xl border-b border-outline-variant/60 z-30 px-margin lg:px-space-lg flex items-center gap-space-md">
        <button
          type="button"
          onClick={() => setMenuAbierto(true)}
          className="lg:hidden p-space-sm -ml-space-sm rounded text-on-surface-variant hover:bg-surface-container-low"
          aria-label="Abrir menú"
        >
          <Icon name="menu" size={22} />
        </button>
        <span className="font-headline-sm text-headline-sm text-on-surface">
          Panel de administración
        </span>
      </header>

      <div className="lg:pl-64">
        <main className="pt-16 min-h-screen">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={pathname}
              initial={quieto ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={quieto ? undefined : { opacity: 0, transition: { duration: 0.07 } }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="px-margin md:px-margin-tablet lg:px-space-lg py-space-lg flex flex-col gap-space-lg max-w-[1600px] mx-auto"
            >
              <Suspense fallback={<EsqueletoPagina />}>
                <Outlet />
              </Suspense>
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <Toaster
        position="bottom-right"
        closeButton
        richColors
        toastOptions={{ style: { fontFamily: 'Inter, sans-serif', fontSize: '14px' } }}
      />
    </div>
  )
}
