import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Escenario, api, conToken, prisma } from './helpers.js'

const esc = new Escenario('perfil')
let tec, otro, admin

beforeAll(async () => {
  await esc.preparar()
  tec = await esc.tecnico('titular')
  otro = await esc.tecnico('otro')
  admin = await esc.admin()
})

afterAll(async () => {
  await esc.limpiar()
  expect(await esc.restantes()).toBe(0)
})

const datos = (cambios = {}) => ({
  nombres: 'Ana',
  apellidos: 'Rojas Vega',
  celular: '+591 70000001',
  taller: 'Taller Nuevo',
  direccion: 'Calle 2',
  horario: 'Lun a Vie, 08:00 - 17:00',
  zonaId: esc.zonaId,
  lat: -17.4,
  lng: -66.1,
  ...cambios,
})
const editar = (token, cuerpo) => api().put('/api/tecnicos/yo').set(conToken(token)).send(cuerpo)

describe('Editar el perfil propio', () => {
  it('guarda los cambios y los demás los ven', async () => {
    const r = await editar(tec.token, datos())
    expect(r.status).toBe(200)
    expect(r.body.tecnico).toMatchObject({ nombreCorto: 'Tec. Ana Rojas', taller: 'Taller Nuevo' })
    const visto = await api().get(`/api/tecnicos/${tec.id}`).set(conToken(otro.token))
    expect(visto.body.tecnico).toMatchObject({ celular: '+591 70000001', horario: 'Lun a Vie, 08:00 - 17:00' })
    const yo = await api().get('/api/auth/me').set(conToken(tec.token))
    expect(yo.body.usuario.tecnico.taller).toBe('Taller Nuevo')
  })

  it.each([
    ['un campo vacío', { taller: '  ' }],
    ['un celular corto', { celular: '123' }],
    ['una zona que no existe', { zonaId: 'nada' }],
    ['sin ubicación', { lat: null }],
    ['una ubicación imposible', { lat: 200 }],
  ])('rechaza %s (400)', async (_, cambios) => {
    expect((await editar(tec.token, datos(cambios))).status).toBe(400)
  })

  it('no permite cambiar el correo, el dueño ni el estado', async () => {
    await editar(tec.token, datos({ correo: 'x@x.bo', usuarioId: otro.usuarioId, id: otro.id, estado: 'suspendido' }))
    const u = await prisma.usuario.findUnique({ where: { id: tec.usuarioId }, include: { tecnico: true } })
    expect(u).toMatchObject({ correo: tec.correo, estado: 'activo', tecnico: { id: tec.id } })
  })

  it('el administrador no tiene perfil de técnico (403) y sin sesión da 401', async () => {
    expect((await editar(admin, datos())).status).toBe(403)
    expect((await api().put('/api/tecnicos/yo').send(datos())).status).toBe(401)
  })
})

describe('Cambiar la contraseña', () => {
  const cambiar = (token, actual, nueva) =>
    api().patch('/api/auth/password').set(conToken(token)).send({ actual, nueva })
  const entrar = (correo, password) => api().post('/api/auth/login').send({ correo, password })

  it('pide la actual y un mínimo de 8 caracteres', async () => {
    expect((await cambiar(tec.token, 'equivocada', 'nueva-clave-1')).status).toBe(400)
    expect((await cambiar(tec.token, tec.password, 'corta')).status).toBe(400)
    expect((await entrar(tec.correo, tec.password)).status).toBe(200)
  })

  it('la nueva sirve y la anterior ya no (técnico y administrador)', async () => {
    expect((await cambiar(tec.token, tec.password, 'nueva-clave-1')).status).toBe(200)
    expect((await entrar(tec.correo, tec.password)).status).toBe(401)
    expect((await entrar(tec.correo, 'nueva-clave-1')).status).toBe(200)
    expect((await cambiar(admin, 'admin1234', 'otra-admin-1')).status).toBe(200)
    expect((await entrar(esc.correo('admin'), 'otra-admin-1')).status).toBe(200)
  })
})

describe('Panel del administrador', () => {
  it('no permite dos categorías con el mismo nombre', async () => {
    const { nombre } = await prisma.categoria.findUnique({ where: { id: esc.categoriaId } })
    const r = await api().post('/api/admin/categorias').set(conToken(admin)).send({ nombre: nombre.toUpperCase() })
    expect(r.status).toBe(409)
  })

  it('una solicitud entregada no cuenta como en curso', async () => {
    const contar = async () =>
      (await api().get('/api/admin/reportes').set(conToken(admin))).body.reportes.solicitudesAceptadas
    const antes = await contar()
    await esc.operacionFinalizada(tec, otro)
    expect(await contar()).toBe(antes)
  })

  it('al desactivar una publicación le avisa a su dueño', async () => {
    const pub = await prisma.publicacion.findFirst({ where: { tecnicoId: tec.id } })
    await api().patch(`/api/admin/publicaciones/${pub.id}/estado`).set(conToken(admin))
    const r = await api().get('/api/notificaciones').set(conToken(tec.token))
    expect(r.body.notificaciones[0]).toMatchObject({ tipo: 'publicacion_moderada', titulo: 'Publicación desactivada' })
    await api().patch(`/api/admin/publicaciones/${pub.id}/estado`).set(conToken(admin))
  })

  it('no se puede pedir un repuesto de una cuenta suspendida', async () => {
    const pub = await prisma.publicacion.findFirst({ where: { tecnicoId: tec.id } })
    await api().patch(`/api/admin/tecnicos/${tec.id}/estado`).set(conToken(admin))
    const r = await api()
      .post('/api/solicitudes')
      .set(conToken(otro.token))
      .send({ publicacionId: pub.id, cantidad: 1, modalidadEntrega: 'presencial' })
    expect(r.status).toBe(404)
  })
})
