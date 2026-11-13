import { useCallback, useEffect, useRef, useState } from 'react'
import { Icon } from './ui'
import { sinMovimiento } from '../lib/movimiento'

/**
 * Carrusel de diapositivas con avance automático, puntos de navegación y
 * flechas. Se detiene al pasar el puntero, al enfocar con el teclado y cuando
 * el sistema pide reducir el movimiento.
 */
export default function Carrusel({ slides, intervalo = 6000, className = '' }) {
  const [activo, setActivo] = useState(0)
  const [detenido, setDetenido] = useState(false)
  const quieto = sinMovimiento()
  const total = slides.length
  const temporizador = useRef(null)

  const ir = useCallback((i) => setActivo(((i % total) + total) % total), [total])
  const siguiente = useCallback(() => ir(activo + 1), [ir, activo])
  const anterior = useCallback(() => ir(activo - 1), [ir, activo])

  useEffect(() => {
    if (quieto || detenido || total < 2) return
    temporizador.current = setTimeout(() => ir(activo + 1), intervalo)
    return () => clearTimeout(temporizador.current)
  }, [activo, detenido, quieto, intervalo, total, ir])

  return (
    <section
      className={`relative overflow-hidden rounded-lg ${className}`}
      aria-roledescription="carrusel"
      aria-label="Destacados"
      onMouseEnter={() => setDetenido(true)}
      onMouseLeave={() => setDetenido(false)}
      onFocusCapture={() => setDetenido(true)}
      onBlurCapture={() => setDetenido(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') siguiente()
        if (e.key === 'ArrowLeft') anterior()
      }}
    >
      <div
        className="flex h-full transition-transform duration-500 ease-out"
        style={{
          transform: `translateX(-${activo * 100}%)`,
          transitionDuration: quieto ? '0ms' : undefined,
        }}
      >
        {slides.map((s, i) => (
          <div
            key={s.titulo}
            className="w-full shrink-0"
            aria-hidden={i !== activo}
            role="group"
            aria-roledescription="diapositiva"
            aria-label={`${i + 1} de ${total}`}
          >
            {s.contenido}
          </div>
        ))}
      </div>

      {total > 1 && (
        <>
          <button
            type="button"
            onClick={anterior}
            aria-label="Anterior"
            className="absolute left-space-sm top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-surface-container-lowest/85 text-on-surface shadow-level2 flex items-center justify-center hover:bg-surface-container-lowest transition-colors"
          >
            <Icon name="chevron_left" size={22} />
          </button>
          <button
            type="button"
            onClick={siguiente}
            aria-label="Siguiente"
            className="absolute right-space-sm top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-surface-container-lowest/85 text-on-surface shadow-level2 flex items-center justify-center hover:bg-surface-container-lowest transition-colors"
          >
            <Icon name="chevron_right" size={22} />
          </button>

          <div className="absolute bottom-space-md left-1/2 -translate-x-1/2 flex items-center gap-space-xs">
            {slides.map((s, i) => (
              <button
                key={s.titulo}
                type="button"
                onClick={() => ir(i)}
                aria-label={`Ir a la diapositiva ${i + 1}`}
                aria-current={i === activo}
                className={`h-2 rounded-full transition-all ${
                  i === activo
                    ? 'w-6 bg-primary-container'
                    : 'w-2 bg-on-surface/25 hover:bg-on-surface/40'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  )
}
