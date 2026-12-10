import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Escenario, api, conToken, prisma } from './helpers.js'

const esc = new Escenario('recuperacion')
let tec

beforeAll(async () => {
  await esc.preparar()
  tec = await esc.tecnico('olvidadizo', 'original123')
})

afterAll(async () => {
  await esc.limpiar()
  expect(await esc.restantes()).toBe(0)
})

const pedirEnlace = (correo) => api().post('/api/auth/olvide-password').send({ correo })
const restablecer = (token, password) =>
  api().post('/api/auth/restablecer-password').send({ token, password })

describe('Recuperación de contraseña', () => {
  it('el registro no expone passwordHash ni resetToken', async () => {
    const r = await api().get('/api/auth/me').set(conToken(tec.token))
    expect(r.status).toBe(200)
    expect(r.body.usuario).not.toHaveProperty('passwordHash')
    expect(r.body.usuario).not.toHaveProperty('resetToken')
    expect(r.body.usuario).not.toHaveProperty('resetTokenExp')
  })

  it('un correo inexistente responde 404', async () => {
    const r = await pedirEnlace(esc.correo('no-existe'))
    expect(r.status).toBe(404)
  })

  it('genera un token de 64 caracteres, sin importar mayúsculas en el correo', async () => {
    const r = await pedirEnlace(tec.correo.toUpperCase())
    expect(r.status).toBe(200)
    expect(r.body.token).toMatch(/^[0-9a-f]{64}$/)
  })

  it('pedir un enlace nuevo invalida el anterior', async () => {
    const viejo = (await pedirEnlace(tec.correo)).body.token
    await pedirEnlace(tec.correo)
    expect((await restablecer(viejo, 'nueva12345')).status).toBe(400)
  })

  it('rechaza contraseñas de menos de 8 caracteres', async () => {
    const token = (await pedirEnlace(tec.correo)).body.token
    expect((await restablecer(token, 'corta')).status).toBe(400)
  })

  it('rechaza un token inventado', async () => {
    expect((await restablecer('x'.repeat(64), 'nueva12345')).status).toBe(400)
  })

  it('una cuenta suspendida no puede restablecer (403, sin JWT)', async () => {
    const token = (await pedirEnlace(tec.correo)).body.token
    await prisma.usuario.update({ where: { id: tec.usuarioId }, data: { estado: 'suspendido' } })
    try {
      const r = await restablecer(token, 'nueva12345')
      expect(r.status).toBe(403)
      expect(r.body.token).toBeUndefined()
    } finally {
      await prisma.usuario.update({ where: { id: tec.usuarioId }, data: { estado: 'activo' } })
    }
  })

  it('el admin no puede recuperar su contraseña, ni con un token ya emitido (403)', async () => {
    await esc.admin()
    const correo = esc.correo('admin')
    const r = await pedirEnlace(correo)
    expect(r.status).toBe(403)
    expect(r.body.token).toBeUndefined()

    const token = 'a'.repeat(40) + Date.now()
    await prisma.usuario.update({
      where: { correo },
      data: { resetToken: token, resetTokenExp: new Date(Date.now() + 60_000) },
    })
    expect((await restablecer(token, 'nueva12345')).status).toBe(403)
  })

  it('rechaza un token vencido', async () => {
    const token = (await pedirEnlace(tec.correo)).body.token
    await prisma.usuario.update({
      where: { id: tec.usuarioId },
      data: { resetTokenExp: new Date(Date.now() - 1000) },
    })
    expect((await restablecer(token, 'nueva12345')).status).toBe(400)
  })

  it('flujo completo: cambia la contraseña e inicia sesión automáticamente', async () => {
    const token = (await pedirEnlace(tec.correo)).body.token
    const r = await restablecer(token, 'nueva12345')
    expect(r.status).toBe(200)
    expect(r.body.usuario.correo).toBe(tec.correo)
    expect(r.body.usuario).not.toHaveProperty('passwordHash')
    expect(r.body.usuario).not.toHaveProperty('resetToken')

    // El JWT devuelto sirve para usar la app (auto-login).
    expect((await api().get('/api/auth/me').set(conToken(r.body.token))).status).toBe(200)

    // El token es de un solo uso.
    expect((await restablecer(token, 'otra123456')).status).toBe(400)

    // La contraseña vieja ya no sirve y la nueva sí.
    const login = (password) => api().post('/api/auth/login').send({ correo: tec.correo, password })
    expect((await login('original123')).status).toBe(401)
    expect((await login('nueva12345')).status).toBe(200)
  })
})
