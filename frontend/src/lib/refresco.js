import { useEffect } from 'react'

/** Carga al abrir la pantalla y la mantiene al día mientras está a la vista. */
export function useRefresco(cargar, cadaMs = 15_000) {
  useEffect(() => {
    cargar()
    const siVisible = () => {
      if (!document.hidden) cargar()
    }
    const id = setInterval(siVisible, cadaMs)
    document.addEventListener('visibilitychange', siVisible)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', siVisible)
    }
  }, [cargar, cadaMs])
}
