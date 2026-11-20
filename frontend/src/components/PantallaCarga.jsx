import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Icon } from './ui'
import { sinMovimiento } from '../lib/movimiento'

// Espera antes de mostrar el panel: las acciones rápidas no lo hacen parpadear.
// La capa transparente que bloquea clics sí aparece al instante, para evitar
// dobles envíos (p. ej. publicar dos veces el mismo repuesto).
const RETRASO_MS = 250
const AVISO_LENTO_MS = 8000

const RADIO = 34
const CIRCUNFERENCIA = 2 * Math.PI * RADIO

/** Anillo animado. Con `progreso` (0–100) se llena según el avance real. */
function Anillo({ progreso, quieto }) {
  const conProgreso = typeof progreso === 'number'
  return (
    <div className="relative w-24 h-24">
      <svg viewBox="0 0 80 80" className="w-full h-full -rotate-90">
        <circle cx="40" cy="40" r={RADIO} fill="none" strokeWidth="6" className="stroke-surface-container-high" />
        {conProgreso ? (
          <motion.circle
            cx="40"
            cy="40"
            r={RADIO}
            fill="none"
            strokeWidth="6"
            strokeLinecap="round"
            className="stroke-primary-container"
            strokeDasharray={CIRCUNFERENCIA}
            animate={{ strokeDashoffset: CIRCUNFERENCIA * (1 - progreso / 100) }}
            transition={{ duration: quieto ? 0 : 0.25, ease: 'easeOut' }}
          />
        ) : (
          <motion.circle
            cx="40"
            cy="40"
            r={RADIO}
            fill="none"
            strokeWidth="6"
            strokeLinecap="round"
            className="stroke-primary-container"
            strokeDasharray={`${CIRCUNFERENCIA * 0.28} ${CIRCUNFERENCIA}`}
            style={{ originX: '50%', originY: '50%' }}
            animate={quieto ? undefined : { rotate: 360 }}
            transition={{ duration: 0.9, ease: 'linear', repeat: Infinity }}
          />
        )}
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        {conProgreso ? (
          <span className="font-headline-md text-headline-md text-on-surface tnum">{progreso}%</span>
        ) : (
          <motion.span
            animate={quieto ? undefined : { scale: [1, 1.12, 1], opacity: [0.85, 1, 0.85] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
            className="text-primary"
          >
            <Icon name="memory" size={30} />
          </motion.span>
        )}
      </div>
    </div>
  )
}

function Paso({ paso, estado, quieto }) {
  return (
    <motion.li
      layout={!quieto}
      className="flex items-start gap-space-sm"
      initial={quieto ? false : { opacity: 0, x: -6 }}
      animate={{ opacity: 1, x: 0 }}
    >
      <span className="w-5 h-5 mt-px shrink-0 flex items-center justify-center">
        {estado === 'hecho' ? (
          <motion.span
            initial={quieto ? false : { scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 500, damping: 22 }}
            className="text-[#059669] flex"
          >
            <Icon name="check_circle" size={20} fill />
          </motion.span>
        ) : estado === 'actual' ? (
          <motion.span
            className="w-4 h-4 rounded-full border-2 border-primary-container border-t-transparent"
            animate={quieto ? undefined : { rotate: 360 }}
            transition={{ duration: 0.8, ease: 'linear', repeat: Infinity }}
          />
        ) : (
          <span className="w-3 h-3 rounded-full border-2 border-outline-variant" />
        )}
      </span>
      <span className="min-w-0">
        <span
          className={`block font-body-md text-body-md ${
            estado === 'pendiente' ? 'text-outline' : 'text-on-surface'
          } ${estado === 'actual' ? 'font-semibold' : ''}`}
        >
          {paso.texto}
        </span>
        {paso.detalle && (
          <span className="block font-body-sm text-body-sm text-on-surface-variant tnum">
            {paso.detalle}
          </span>
        )}
      </span>
    </motion.li>
  )
}

/**
 * Panel de carga centrado para acciones que esperan al servidor.
 * `carga`: { titulo, pasos: [{ texto, detalle? }], paso, progreso } o null.
 */
export default function PantallaCarga({ carga }) {
  // Cada acción monta su propio panel (key = id): los temporizadores y el
  // estado "visible"/"lento" empiezan de cero sin tener que reiniciarlos.
  return carga ? <Panel key={carga.id} carga={carga} /> : null
}

function Panel({ carga }) {
  const quieto = sinMovimiento()
  const [visible, setVisible] = useState(false)
  const [lento, setLento] = useState(false)

  useEffect(() => {
    const t1 = setTimeout(() => setVisible(true), RETRASO_MS)
    const t2 = setTimeout(() => setLento(true), AVISO_LENTO_MS)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
    }
  }, [])

  const pasoActual = carga.pasos[carga.paso]

  return (
    <>
      <div className="fixed inset-0 z-[120] cursor-wait" aria-hidden="true" />
      <AnimatePresence>
        {visible && (
          <motion.div
            key="carga"
            className="fixed inset-0 z-[121] flex items-center justify-center p-margin bg-[#0f172a]/45 backdrop-blur-[2px] cursor-wait"
            initial={quieto ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={quieto ? undefined : { opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            <motion.div
              role="status"
              aria-live="polite"
              className="w-full max-w-sm bg-surface-container-lowest rounded-2xl border border-outline-variant/70 shadow-level3 px-space-xl py-space-xl flex flex-col items-center gap-space-lg text-center"
              initial={quieto ? false : { opacity: 0, scale: 0.92, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={quieto ? undefined : { opacity: 0, scale: 0.96, y: 8 }}
              transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            >
              <Anillo progreso={carga.progreso} quieto={quieto} />

              <div className="flex flex-col gap-space-xs">
                <h2 className="font-headline-md text-headline-md text-on-surface">{carga.titulo}</h2>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.p
                    key={pasoActual?.texto || 'sin-paso'}
                    className="font-body-md text-body-md text-on-surface-variant"
                    initial={quieto ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={quieto ? undefined : { opacity: 0, y: -4 }}
                    transition={{ duration: 0.15 }}
                  >
                    {pasoActual ? `${pasoActual.texto}…` : 'Un momento…'}
                  </motion.p>
                </AnimatePresence>
              </div>

              {carga.pasos.length > 1 && (
                <ol className="w-full flex flex-col gap-space-sm text-left border-t border-outline-variant/60 pt-space-md">
                  {carga.pasos.map((p, i) => (
                    <Paso
                      key={p.texto}
                      paso={p}
                      quieto={quieto}
                      estado={i < carga.paso ? 'hecho' : i === carga.paso ? 'actual' : 'pendiente'}
                    />
                  ))}
                </ol>
              )}

              <AnimatePresence>
                {lento && (
                  <motion.p
                    className="font-body-sm text-body-sm text-outline flex items-center gap-space-xs"
                    initial={quieto ? false : { opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                  >
                    <Icon name="wifi" size={16} />
                    La conexión va lenta, seguimos trabajando. No cierres esta página.
                  </motion.p>
                )}
              </AnimatePresence>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
