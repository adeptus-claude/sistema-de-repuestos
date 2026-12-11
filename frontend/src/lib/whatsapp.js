/** Número en formato internacional (solo dígitos) o `null` si no parece un celular. */
function numeroInternacional(celular) {
  const digitos = String(celular ?? '').replace(/\D/g, '').replace(/^00/, '')
  if (/^[67]\d{7}$/.test(digitos)) return `591${digitos}` // celular de Bolivia sin código de país
  return digitos.length >= 10 && digitos.length <= 15 ? digitos : null
}

/** Enlace que abre WhatsApp con el mensaje escrito; la persona decide si lo envía. */
export function enlaceWhatsapp(celular, mensaje) {
  const numero = numeroInternacional(celular)
  return numero && `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`
}
