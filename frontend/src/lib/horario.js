// Días de atención de un taller a partir de su horario ("Lun a Sáb, 09:00 - 19:00").
// El mismo criterio está en backend/src/lib/horario.js: si cambia uno, cambia el otro.
const DIAS = ['dom', 'lun', 'mar', 'mie', 'jue', 'vie', 'sab']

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

/** Los próximos días en que el taller atiende (hora de Bolivia), como "AAAA-MM-DD". */
export function proximosDias(horario, cuantos = 12) {
  const dias = diasDeAtencion(horario)
  const d = new Date(Date.now() - 4 * 3_600_000)
  // Si hoy ya pasó la hora de cierre ("... - 19:00"), se empieza desde mañana.
  const cierre = String(horario ?? '').match(/-\s*(\d{1,2}:\d{2})\s*$/)?.[1]
  if (cierre && d.toISOString().slice(11, 16) >= cierre.padStart(5, '0')) {
    d.setUTCDate(d.getUTCDate() + 1)
  }
  const lista = []
  while (lista.length < cuantos) {
    if (!dias || dias.has(d.getUTCDay())) lista.push(d.toISOString().slice(0, 10))
    d.setUTCDate(d.getUTCDate() + 1)
  }
  return lista
}

/** "AAAA-MM-DD" → "viernes 11 de diciembre". */
export function diaLargo(fecha) {
  if (!fecha) return '—'
  return new Date(`${fecha}T12:00:00Z`)
    .toLocaleDateString('es-BO', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      timeZone: 'UTC',
    })
    .replace(',', '')
}
