import { createContext, useContext } from 'react'

// Qué botón inició la acción en curso: ese botón muestra el giro de espera sin
// que cada pantalla tenga que avisarle. Enter en un formulario también cuenta,
// porque el navegador simula un clic en su botón de enviar.
let ultimo = null
if (typeof document !== 'undefined') {
  document.addEventListener(
    'click',
    (e) => {
      ultimo = e.target.closest?.('button')?.dataset.boton ?? null
    },
    true,
  )
}
export const botonPulsado = () => ultimo

export const BotonEnEspera = createContext(null)
export const useBotonEnEspera = () => useContext(BotonEnEspera)
