import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Escenario, api, conToken, prisma } from './helpers.js'
import { subirACloudinary } from '../src/lib/upload.js'

// Flujo completo por la API: publicar → solicitar → aceptar → coordinar →
// confirmar entrega → calificar. Cloudinary está simulado (tests/setup).
const esc = new Escenario('flujo')
let vend, comp
let pubId, solicitud, operacion

// Unos bytes con tipo image/png: el contenido da igual, la subida está simulada.
const FOTO = Buffer.from('89504e470d0a1a0a', 'hex')

beforeAll(async () => {
  await esc.preparar()
  vend = await esc.tecnico('vendedor')
  comp = await esc.tecnico('comprador')
})

afterAll(async () => {
  await esc.limpiar()
  expect(await esc.restantes()).toBe(0)
})

const disponibles = async () => {
  const p = await prisma.publicacion.findUnique({ where: { id: pubId } })
  return { total: p.cantidadTotal, reservada: p.cantidadReservada }
}

const coordinar = (quien, datos) =>
  api().patch(`/api/solicitudes/${solicitud.id}/coordinacion`).set(conToken(quien.token)).send(datos)

const ultimoAviso = async (quien) =>
  (await api().get('/api/notificaciones').set(conToken(quien.token))).body.notificaciones[0]

/** Próxima fecha (desde mañana) que cae en ese día de la semana (0 = domingo). */
const proximo = (dia) => {
  const d = new Date(Date.now() + 86_400_000)
  while (d.getUTCDay() !== dia) d.setUTCDate(d.getUTCDate() + 1)
  return d.toISOString().slice(0, 10)
}

describe('Flujo de compra completo', () => {
  it('publicar sin foto se rechaza (400)', async () => {
    const r = await api()
      .post('/api/publicaciones')
      .set(conToken(vend.token))
      .field({ nombre: 'Sin foto', categoriaId: esc.categoriaId, marca: 'Samsung', modelos: '["A10"]', cantidadTotal: '3', precio: '100' })
    expect(r.status).toBe(400)
  })

  it('una foto de más de 4 MB se rechaza con un mensaje claro (límite de Vercel)', async () => {
    const grande = Buffer.alloc(4 * 1024 * 1024 + 1)
    const r = await api()
      .post('/api/publicaciones')
      .set(conToken(vend.token))
      .field({ nombre: 'Foto grande', categoriaId: esc.categoriaId, marca: 'Samsung', modelos: '["A10"]', cantidadTotal: '1', precio: '100' })
      .attach('imagen', grande, { filename: 'grande.png', contentType: 'image/png' })
    expect(r.status).toBe(400)
    expect(r.body.error).toMatch(/máximo de 4 MB/)
  })

  it('el vendedor publica un repuesto con foto', async () => {
    const r = await api()
      .post('/api/publicaciones')
      .set(conToken(vend.token))
      .field({
        nombre: 'Pantalla Galaxy A10',
        categoriaId: esc.categoriaId,
        marca: 'Samsung',
        modelos: '["A10"]',
        descripcion: 'Original',
        cantidadTotal: '3',
        precio: '150',
      })
      .attach('imagen', FOTO, { filename: 'foto.png', contentType: 'image/png' })
    expect(r.status).toBe(201)
    expect(r.body.publicacion.imagenUrl).toMatch(/^https:\/\/res\.cloudinary\.com\//)
    expect(subirACloudinary).toHaveBeenCalled()
    pubId = r.body.publicacion.id
  })

  it('aparece en el catálogo del comprador, no en el del vendedor', async () => {
    const delComprador = await api().get('/api/publicaciones').set(conToken(comp.token))
    expect(delComprador.body.publicaciones.some((p) => p.id === pubId)).toBe(true)
    const delVendedor = await api().get('/api/publicaciones').set(conToken(vend.token))
    expect(delVendedor.body.publicaciones.some((p) => p.id === pubId)).toBe(false)
  })

  it('no se puede pedir más de lo disponible ni la propia publicación', async () => {
    const mucho = await api()
      .post('/api/solicitudes')
      .set(conToken(comp.token))
      .send({ publicacionId: pubId, cantidad: 99, modalidadEntrega: 'presencial' })
    expect(mucho.status).toBe(400)
    const propia = await api()
      .post('/api/solicitudes')
      .set(conToken(vend.token))
      .send({ publicacionId: pubId, cantidad: 1, modalidadEntrega: 'presencial' })
    expect(propia.status).toBe(400)
  })

  it('el comprador envía una solicitud y recibe un código correlativo', async () => {
    const maxAntes = (await prisma.solicitud.aggregate({ _max: { numero: true } }))._max.numero || 0
    const r = await api()
      .post('/api/solicitudes')
      .set(conToken(comp.token))
      .send({ publicacionId: pubId, cantidad: 2, modalidadEntrega: 'presencial', nota: 'Paso por la tarde' })
    expect(r.status).toBe(201)
    solicitud = r.body.solicitud
    expect(Number.isInteger(solicitud.numero)).toBe(true)
    expect(solicitud.numero).toBeGreaterThan(maxAntes)
  })

  it('el vendedor recibe la notificación de la solicitud', async () => {
    const r = await api().get('/api/notificaciones').set(conToken(vend.token))
    expect(r.body.notificaciones.some((n) => n.tipo === 'solicitud_recibida' && n.refSolicitudId === solicitud.id)).toBe(true)
  })

  it('solo el vendedor puede aceptar (403 para el comprador)', async () => {
    const r = await api().patch(`/api/solicitudes/${solicitud.id}/aceptar`).set(conToken(comp.token))
    expect(r.status).toBe(403)
  })

  it('aceptar reserva las unidades', async () => {
    const r = await api().patch(`/api/solicitudes/${solicitud.id}/aceptar`).set(conToken(vend.token))
    expect(r.status).toBe(200)
    expect(await disponibles()).toEqual({ total: 3, reservada: 2 })
  })

  it('no se puede coordinar una entrega en el pasado ni sin día', async () => {
    expect((await coordinar(vend, { fecha: '2020-01-01' })).status).toBe(400)
    expect((await coordinar(vend, {})).status).toBe(400)
    expect((await coordinar(vend, { fecha: '2999-02-31' })).status).toBe(400)
  })

  it('no se puede elegir un día en que el taller no atiende', async () => {
    await prisma.tecnico.update({ where: { id: vend.id }, data: { horario: 'Lun a Vie, 08:30 - 18:30' } })
    const r = await coordinar(comp, { fecha: proximo(0) })
    expect(r.status).toBe(400)
    expect(r.body.error).toMatch(/no atiende los domingos/)
  })

  it('el comprador propone un día y el vendedor recibe el aviso', async () => {
    const r = await coordinar(comp, { fecha: proximo(1), observaciones: 'Paso por el taller' })
    expect(r.status).toBe(200)
    expect(r.body.solicitud).toMatchObject({ entrega: 'pendiente_entrega', coordinacionFecha: proximo(1) })
    expect(await ultimoAviso(vend)).toMatchObject({ titulo: 'Día de entrega propuesto' })
  })

  it('el vendedor confirma el día propuesto', async () => {
    const r = await coordinar(vend, { fecha: proximo(1) })
    expect(r.body.solicitud.entrega).toBe('en_proceso')
    expect(await ultimoAviso(comp)).toMatchObject({ titulo: 'Día de entrega confirmado' })
  })

  it('cambiar solo las indicaciones no deshace el acuerdo; proponer otro día sí', async () => {
    const igual = await coordinar(comp, { fecha: proximo(1), observaciones: 'Llevo el equipo' })
    expect(igual.body.solicitud.entrega).toBe('en_proceso')
    const otro = await coordinar(comp, { fecha: proximo(2) })
    expect(otro.body.solicitud.entrega).toBe('pendiente_entrega')
  })

  it('el vendedor puede definir otro día', async () => {
    const r = await coordinar(vend, { fecha: proximo(3) })
    expect(r.body.solicitud).toMatchObject({ entrega: 'en_proceso', coordinacionFecha: proximo(3) })
    expect(await ultimoAviso(comp)).toMatchObject({ titulo: 'Día de entrega definido' })
  })

  it('confirmar la entrega descuenta el inventario y registra la operación con su código', async () => {
    const maxAntes = (await prisma.operacion.aggregate({ _max: { numero: true } }))._max.numero || 0
    const r = await api().patch(`/api/solicitudes/${solicitud.id}/confirmar-entrega`).set(conToken(vend.token))
    expect(r.status).toBe(201)
    operacion = r.body.operacion
    expect(operacion.estado).toBe('finalizada')
    expect(operacion.confirmadaPorId).toBe(vend.id)
    expect(operacion.numero).toBeGreaterThan(maxAntes)
    expect(await disponibles()).toEqual({ total: 1, reservada: 0 })
  })

  it('con la entrega confirmada ya no se coordina (409)', async () => {
    expect((await coordinar(comp, { fecha: proximo(4) })).status).toBe(409)
  })

  it('el comprador ve la compra en sus operaciones y recibe el aviso', async () => {
    const r = await api().get('/api/operaciones?rol=compra').set(conToken(comp.token))
    expect(r.body.operaciones.some((o) => o.id === operacion.id)).toBe(true)
    expect(await ultimoAviso(comp)).toMatchObject({ titulo: 'Compra completada', refOperacionId: operacion.id })
  })

  it('no se puede confirmar dos veces (409)', async () => {
    const r = await api().patch(`/api/solicitudes/${solicitud.id}/confirmar-entrega`).set(conToken(vend.token))
    expect(r.status).toBe(409)
  })

  it('las listas devuelven el código visible (numero)', async () => {
    const sols = await api().get('/api/solicitudes').set(conToken(comp.token))
    expect(sols.body.solicitudes.every((s) => Number.isInteger(s.numero))).toBe(true)
    const ops = await api().get('/api/operaciones').set(conToken(comp.token))
    expect(ops.body.operaciones.every((o) => Number.isInteger(o.numero))).toBe(true)
  })

  it('ambos pueden calificarse al final', async () => {
    const califica = (token, estrellas) =>
      api().post(`/api/operaciones/${operacion.id}/calificacion`).set(conToken(token)).send({ estrellas })
    expect((await califica(comp.token, 5)).status).toBe(201)
    expect((await califica(vend.token, 4)).status).toBe(201)
  })
})

describe('Respuestas simultáneas', () => {
  it('aceptar dos veces a la vez reserva una sola vez', async () => {
    const antes = await disponibles()
    const { body } = await api()
      .post('/api/solicitudes')
      .set(conToken(comp.token))
      .send({ publicacionId: pubId, cantidad: 1, modalidadEntrega: 'presencial' })
    await prisma.publicacion.update({ where: { id: pubId }, data: { cantidadTotal: 5 } })
    const aceptar = () => api().patch(`/api/solicitudes/${body.solicitud.id}/aceptar`).set(conToken(vend.token))
    const estados = (await Promise.all([aceptar(), aceptar()])).map((r) => r.status).sort()
    expect(estados).toEqual([200, 409])
    expect((await disponibles()).reservada).toBe(antes.reservada + 1)
  })

  it('cancelar una solicitud pendiente no dice que liberó unidades', async () => {
    const { body } = await api()
      .post('/api/solicitudes')
      .set(conToken(comp.token))
      .send({ publicacionId: pubId, cantidad: 1, modalidadEntrega: 'presencial' })
    await api().patch(`/api/solicitudes/${body.solicitud.id}/cancelar`).set(conToken(comp.token))
    expect((await ultimoAviso(vend)).detalle).not.toMatch(/liberadas/)
  })
})
