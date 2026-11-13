import { useEffect, useState } from 'react'
import { sinMovimiento } from '../lib/movimiento'

/**
 * Visor del modelo del celular. El visor pesa bastante más que el resto de la
 * aplicación, así que se carga aparte y solo en esta pantalla: hasta que llega,
 * se muestra una silueta y el formulario de acceso ya es utilizable.
 */
export default function Celular3D() {
  const [listo, setListo] = useState(false)
  const quieto = sinMovimiento()

  useEffect(() => {
    let vigente = true
    import('@google/model-viewer').then(() => vigente && setListo(true))
    return () => {
      vigente = false
    }
  }, [])


  return (
    <div className="relative w-full h-full flex items-center justify-center">
      <div
        className="absolute w-56 h-56 rounded-full bg-primary-container/25 blur-3xl"
        aria-hidden="true"
      />

      {listo ? (
        <div className={`w-full h-full ${quieto ? '' : 'flotando'}`}>
          <model-viewer
            src="/celular.glb"
            alt="Modelo tridimensional de un teléfono celular"
            camera-controls=""
            touch-action="pan-y"
            camera-orbit="-28deg 74deg auto"
            min-camera-orbit="auto 20deg auto"
            max-camera-orbit="auto 140deg auto"
            interaction-prompt="none"
            environment-image="neutral"
            exposure="1.15"
            shadow-intensity="0.9"
            shadow-softness="0.8"
            disable-tap=""
            style={{
              width: '100%',
              height: '100%',
              backgroundColor: 'transparent',
              '--poster-color': 'transparent',
            }}
          />
        </div>
      ) : (
        <div
          className="w-24 h-48 rounded-xl border border-white/15 bg-white/5 animate-pulse"
          aria-hidden="true"
        />
      )}
    </div>
  )
}
