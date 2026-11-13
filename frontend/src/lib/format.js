/** Montos en bolivianos: prefijo "Bs." con espacio no separable y coma decimal. */
export function bs(valor) {
  const n = Number(valor || 0)
  return `Bs. ${n.toLocaleString('es-BO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

/** "12 nov" o "12 nov 2025" si es de otro año. Nunca parte en dos líneas. */
export function fechaCorta(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  const ahora = new Date()
  const anio = d.getFullYear() === ahora.getFullYear() ? '' : ` ${d.getFullYear()}`
  return `${String(d.getDate()).padStart(2, '0')} ${MESES[d.getMonth()]}${anio}`
}

/** "12 nov · 16:12". Reloj de 24 horas: evita el "p. m." que rompe la línea. */
export function fechaHora(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  return `${fechaCorta(iso)} · ${hh}:${mm}`
}

/** Concuerda el sustantivo con la cantidad: 1 unidad / 3 unidades. */
export function plural(n, singular, plural_) {
  return `${n} ${n === 1 ? singular : plural_}`
}

/** Distancia aproximada en km entre dos pares [lat, lng] (fórmula del semiverseno). */
export function distanciaKm(a, b) {
  if (!a || !b) return null
  const R = 6371
  const rad = (d) => (d * Math.PI) / 180
  const dLat = rad(b[0] - a[0])
  const dLng = rad(b[1] - a[1])
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2
  return R * 2 * Math.asin(Math.sqrt(h))
}

export function distanciaTexto(km) {
  if (km == null) return '—'
  if (km < 1) return `${Math.round(km * 1000)} m`
  return `${km.toFixed(1)} km`
}

export const ETIQUETA_ENTREGA = {
  presencial: 'Entrega presencial',
  envio: 'Envío coordinado',
}

export const ETIQUETA_SOLICITUD = {
  pendiente: 'Pendiente',
  aceptada: 'Aceptada',
  rechazada: 'Rechazada',
  cancelada: 'Cancelada',
}

export const ETIQUETA_OPERACION = {
  pendiente_entrega: 'Pendiente de entrega',
  en_proceso: 'En proceso',
  finalizada: 'Finalizada',
  no_concretada: 'No concretada',
}

/** Mapea un estado del dominio al tono semántico de los badges. */
export function tonoEstado(estado) {
  switch (estado) {
    case 'aceptada':
    case 'finalizada':
    case 'disponible':
    case 'activa':
    case 'activo':
      return 'exito'
    case 'pendiente':
    case 'pendiente_entrega':
    case 'en_proceso':
    case 'reservado':
    case 'suspendido':
      return 'aviso'
    case 'rechazada':
    case 'cancelada':
    case 'no_concretada':
    case 'agotado':
      return 'error'
    default:
      return 'neutro'
  }
}
