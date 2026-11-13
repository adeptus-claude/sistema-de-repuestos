/**
 * El sistema operativo puede pedir que se reduzca el movimiento en pantalla.
 * Las transiciones lo consultan antes de animar.
 */
export function sinMovimiento() {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
