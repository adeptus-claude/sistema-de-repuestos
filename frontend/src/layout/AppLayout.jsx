import { Suspense, useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Toaster } from 'sonner'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import { useDemo } from '../context/DemoContext'
import { EsqueletoPagina } from '../components/Esqueleto'
import { sinMovimiento } from '../lib/movimiento'

export default function AppLayout() {
  const [menuAbierto, setMenuAbierto] = useState(false)
  const { pathname } = useLocation()
  const quieto = sinMovimiento()
  const { sincronizar } = useDemo()

  // Al entrar a una pantalla se buscan los últimos cambios de los demás.
  useEffect(() => {
    sincronizar()
  }, [pathname, sincronizar])

  return (
    <div className="min-h-screen bg-surface">
        <Sidebar abierto={menuAbierto} onCerrar={() => setMenuAbierto(false)} />
        <Topbar onAbrirMenu={() => setMenuAbierto(true)} />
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
