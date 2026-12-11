// Días de atención de un taller a partir de su horario ("Lun a Sáb, 09:00 - 19:00").
// El mismo criterio está en frontend/src/lib/horario.js: si cambia uno, cambia el otro.
const DIAS = ['dom', 'lun', 'mar', 'mie', 'jue', 'vie', 'sab']
const NOMBRES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']

/** Días en que atiende (0 = domingo). `null` si el texto no los indica: no se restringe. */
export function diasDeAtencion(horario) {
  const texto = String(horario ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
  if (/todos los dias/.test(texto)) return new Set([0, 1, 2, 3, 4, 5, 6])

  const dia = `\\b(${DIAS.join('|')})[a-z]*`
  const dias = new Set()
  const sueltos = texto.replace(new RegExp(`${dia}\\.?\\s*(?:a|-|al)\\s*${dia}`, 'g'), (_, a, b) => {
    const hasta = DIAS.indexOf(b)
    for (let i = DIAS.indexOf(a); ; i = (i + 1) % 7) {
      dias.add(i)
      if (i === hasta) break
    }
    return ' '
  })
  for (const [, d] of sueltos.matchAll(new RegExp(dia, 'g'))) dias.add(DIAS.indexOf(d))
  return dias.size ? dias : null
}

/** Fecha de hoy en Bolivia (UTC-4, sin horario de verano) como "AAAA-MM-DD". */
export function hoyEnBolivia() {
  return new Date(Date.now() - 4 * 3_600_000).toISOString().slice(0, 10)
}

/** "AAAA-MM-DD" como fecha, o `null` si no es una fecha real del calendario. */
function leerFecha(fecha) {
  if (typeof fecha !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return null
  const d = new Date(`${fecha}T00:00:00Z`)
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== fecha ? null : d
}

/** "viernes 11/12" */
export function nombreDeFecha(fecha) {
  const d = leerFecha(fecha)
  return d ? `${NOMBRES[d.getUTCDay()]} ${d.getUTCDate()}/${d.getUTCMonth() + 1}` : ''
}

/** Motivo por el que ese día no sirve para la entrega, o `null` si sirve. */
export function errorDeFechaDeEntrega(fecha, horario) {
  const d = leerFecha(fecha)
  if (!d) return 'Elige el día de entrega.'
  if (fecha < hoyEnBolivia()) return 'El día de entrega no puede estar en el pasado.'
  const dias = diasDeAtencion(horario)
  if (dias && !dias.has(d.getUTCDay())) {
    return `El taller no atiende los ${NOMBRES[d.getUTCDay()].replace(/o$/, 'os')}. Su horario es: ${horario}.`
  }
  return null
}
