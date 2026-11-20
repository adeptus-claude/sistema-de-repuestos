import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Escenario, api, conToken, prisma } from './helpers.js'

const esc = new Escenario('calificaciones')
let vend, comp, intruso, admin, op

beforeAll(async () => {
  await esc.preparar()
  vend = await esc.tecnico('vendedor')
  comp = await esc.tecnico('comprador')
  intruso = await esc.tecnico('intruso')
  admin = await esc.admin()
  op = await esc.operacionFinalizada(vend, comp)
})

afterAll(async () => {
  await esc.limpiar()
  expect(await esc.restantes()).toBe(0)
})

const calificar = (token, body) =>
  api().post(`/api/operaciones/${op.id}/calificacion`).set(conToken(token)).send(body)

describe('Calificaciones: validaciones y permisos', () => {
  it('la reputación empieza vacía', async () => {
    const r = await api().get(`/api/tecnicos/${vend.id}`).set(conToken(comp.token))
    expect(r.body.tecnico.reputacion).toEqual({ promedio: null, total: 0 })
  })

  it.each([
    ['0 estrellas', { estrellas: 0 }],
    ['6 estrellas', { estrellas: 6 }],
    ['4.5 estrellas', { estrellas: 4.5 }],
    ['comentario de más de 500', { estrellas: 5, comentario: 'x'.repeat(501) }],
  ])('rechaza %s (400)', async (_, body) => {
    expect((await calificar(comp.token, body)).status).toBe(400)
  })

  it('un técnico que no participó no puede calificar (403)', async () => {
    expect((await calificar(intruso.token, { estrellas: 1 })).status).toBe(403)
  })

  it('el admin no puede calificar (403)', async () => {
    expect((await calificar(admin, { estrellas: 1 })).status).toBe(403)
  })

  it('una operación inexistente responde 404', async () => {
    const r = await api()
      .post('/api/operaciones/no-existe/calificacion')
      .set(conToken(comp.token))
      .send({ estrellas: 3 })
    expect(r.status).toBe(404)
  })
})

describe('Calificaciones: flujo', () => {
  it('el comprador califica al vendedor (comentario recortado)', async () => {
    const r = await calificar(comp.token, { estrellas: 5, comentario: '  Excelente, todo original  ' })
    expect(r.status).toBe(201)
    expect(r.body.calificacion.calificadoId).toBe(vend.id)
    expect(r.body.calificacion.comentario).toBe('Excelente, todo original')
  })

  it('no se puede calificar dos veces la misma operación (409)', async () => {
    expect((await calificar(comp.token, { estrellas: 1 })).status).toBe(409)
  })

  it('el vendedor califica al comprador, sin comentario', async () => {
    const r = await calificar(vend.token, { estrellas: 3 })
    expect(r.status).toBe(201)
    expect(r.body.calificacion.calificadoId).toBe(comp.id)
    expect(r.body.calificacion.comentario).toBeNull()
  })

  it('el calificado recibe una notificación', async () => {
    const r = await api().get('/api/notificaciones').set(conToken(vend.token))
    expect(
      r.body.notificaciones.some((n) => n.tipo === 'calificacion_recibida' && n.refOperacionId === op.id),
    ).toBe(true)
  })

  it('la reputación se calcula en el detalle y en la lista de técnicos', async () => {
    const detalle = await api().get(`/api/tecnicos/${vend.id}`).set(conToken(comp.token))
    expect(detalle.body.tecnico.reputacion).toEqual({ promedio: 5, total: 1 })
    const lista = await api().get('/api/tecnicos').set(conToken(comp.token))
    expect(lista.body.tecnicos.find((t) => t.id === comp.id).reputacion.promedio).toBe(3)
  })

  it('las operaciones incluyen ambas calificaciones', async () => {
    const r = await api().get('/api/operaciones').set(conToken(comp.token))
    expect(r.body.operaciones.find((o) => o.id === op.id).calificaciones).toHaveLength(2)
  })

  it('el perfil lista las calificaciones con autor y rol', async () => {
    const delVendedor = await api().get(`/api/tecnicos/${vend.id}/calificaciones`).set(conToken(intruso.token))
    expect(delVendedor.body.calificaciones[0]).toMatchObject({
      comentario: 'Excelente, todo original',
      comoVendedor: true,
    })
    expect(delVendedor.body.calificaciones[0].autor.nombreCorto).toBeTruthy()

    const delComprador = await api().get(`/api/tecnicos/${comp.id}/calificaciones`).set(conToken(intruso.token))
    expect(delComprador.body.calificaciones[0].comoVendedor).toBe(false)
  })
})

describe('Calificaciones: moderación del admin', () => {
  let conComentario, sinComentario

  beforeAll(async () => {
    conComentario = await prisma.calificacion.findFirst({ where: { operacionId: op.id, autorId: comp.id } })
    sinComentario = await prisma.calificacion.findFirst({ where: { operacionId: op.id, autorId: vend.id } })
  })

  const alternar = (token, id) =>
    api().patch(`/api/admin/calificaciones/${id}/comentario`).set(conToken(token))

  it('un técnico no puede moderar (403)', async () => {
    expect((await alternar(comp.token, conComentario.id)).status).toBe(403)
  })

  it('no se puede ocultar una calificación sin comentario (409)', async () => {
    expect((await alternar(admin, sinComentario.id)).status).toBe(409)
  })

  it('al ocultarlo, el texto no sale de la API para técnicos', async () => {
    const r = await alternar(admin, conComentario.id)
    expect(r.body.calificacion.comentarioOculto).toBe(true)

    const perfil = await api().get(`/api/tecnicos/${vend.id}/calificaciones`).set(conToken(intruso.token))
    expect(perfil.body.calificaciones[0]).toMatchObject({ comentario: null, comentarioOculto: true })

    const detalle = await api().get(`/api/operaciones/${op.id}`).set(conToken(vend.token))
    expect(detalle.body.operacion.calificaciones.find((c) => c.id === conComentario.id).comentario).toBeNull()
  })

  it('las estrellas siguen contando y el admin sí ve el texto', async () => {
    const t = await api().get(`/api/tecnicos/${vend.id}`).set(conToken(comp.token))
    expect(t.body.tecnico.reputacion).toEqual({ promedio: 5, total: 1 })

    const adm = await api().get('/api/admin/calificaciones').set(conToken(admin))
    expect(adm.body.calificaciones.find((c) => c.id === conComentario.id).comentario).toBe(
      'Excelente, todo original',
    )

    const tecnicosAdmin = await api().get('/api/admin/tecnicos').set(conToken(admin))
    expect(tecnicosAdmin.body.tecnicos.find((x) => x.id === vend.id).reputacion.total).toBe(1)
  })

  it('el admin puede volver a mostrarlo', async () => {
    const r = await alternar(admin, conComentario.id)
    expect(r.body.calificacion.comentarioOculto).toBe(false)
  })
})

describe('Calificaciones: restricciones de la base de datos', () => {
  it('rechaza estrellas fuera de 1–5 aunque se salte la API', async () => {
    await expect(
      prisma.calificacion.create({
        data: { operacionId: op.id, autorId: intruso.id, calificadoId: vend.id, estrellas: 9 },
      }),
    ).rejects.toThrow()
  })

  it('rechaza que alguien se califique a sí mismo', async () => {
    await expect(
      prisma.calificacion.create({
        data: { operacionId: op.id, autorId: intruso.id, calificadoId: intruso.id, estrellas: 3 },
      }),
    ).rejects.toThrow()
  })
})
