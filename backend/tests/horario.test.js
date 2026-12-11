import { describe, expect, it } from 'vitest'
import { diasDeAtencion, errorDeFechaDeEntrega, nombreDeFecha } from '../src/lib/horario.js'

const dias = (h) => {
  const d = diasDeAtencion(h)
  return d && [...d].sort()
}

describe('Días de atención según el horario del taller', () => {
  it.each([
    ['Lun a Sáb, 09:00 - 19:00', [1, 2, 3, 4, 5, 6]],
    ['Lun a Vie, 08:30 - 18:30', [1, 2, 3, 4, 5]],
    ['Lun a Dom, 09:00 - 20:00', [0, 1, 2, 3, 4, 5, 6]],
    ['lunes a viernes 9-18, sábado 9-13', [1, 2, 3, 4, 5, 6]],
    ['Lun, Mié y Vie, 9:00 - 18:00', [1, 3, 5]],
    ['Sábado a martes', [0, 1, 2, 6]],
    ['Todos los días', [0, 1, 2, 3, 4, 5, 6]],
    ['9:00 - 18:00', null],
    ['', null],
  ])('%s', (horario, esperado) => expect(dias(horario)).toEqual(esperado))

  it('explica por qué un día no sirve', () => {
    expect(errorDeFechaDeEntrega('2999-01-06', 'Lun a Vie')).toBe(
      'El taller no atiende los domingos. Su horario es: Lun a Vie.',
    )
    expect(errorDeFechaDeEntrega('2999-01-07', 'Lun a Vie')).toBeNull()
    expect(nombreDeFecha('2026-12-11')).toBe('viernes 11/12')
  })
})
