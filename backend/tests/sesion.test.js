import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Escenario, api, conToken } from './helpers.js'

// La sesión se guarda en memoria 15 s (middleware/auth.js). Estas pruebas
// aseguran que suspender o reactivar desde el admin no espera a ese plazo.
const esc = new Escenario('sesion')
let tec, admin

beforeAll(async () => {
  await esc.preparar()
  tec = await esc.tecnico('cacheado')
  admin = await esc.admin()
})

afterAll(async () => {
  await esc.limpiar()
  expect(await esc.restantes()).toBe(0)
})

const me = () => api().get('/api/auth/me').set(conToken(tec.token))
const alternarEstado = () => api().patch(`/api/admin/tecnicos/${tec.id}/estado`).set(conToken(admin))

describe('Sesión en memoria y suspensión', () => {
  it('la sesión activa responde (y queda en memoria)', async () => {
    expect((await me()).status).toBe(200)
  })

  it('suspender se aplica al instante pese a la memoria', async () => {
    expect((await alternarEstado()).body.estado).toBe('suspendido')
    expect((await me()).status).toBe(401)
  })

  it('reactivar también se aplica al instante', async () => {
    expect((await alternarEstado()).body.estado).toBe('activo')
    expect((await me()).status).toBe(200)
  })

  it('una cuenta suspendida no puede iniciar sesión', async () => {
    await alternarEstado()
    const r = await api().post('/api/auth/login').send({ correo: tec.correo, password: tec.password })
    expect(r.status).toBe(403)
    await alternarEstado()
  })

  it('rechaza peticiones sin token o con token inválido', async () => {
    expect((await api().get('/api/auth/me')).status).toBe(401)
    expect((await api().get('/api/auth/me').set(conToken('no-es-un-jwt'))).status).toBe(401)
  })
})
