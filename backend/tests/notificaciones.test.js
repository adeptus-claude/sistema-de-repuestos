import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Escenario, api, conToken, prisma } from './helpers.js'

const esc = new Escenario('notificaciones')
let a, b, admin, enBase, noLeidasReal

beforeAll(async () => {
  await esc.preparar()
  a = await esc.tecnico('a')
  b = await esc.tecnico('b')
  admin = await esc.admin()

  // 45 avisos: cada 3 comparten la misma fecha exacta (empates, el caso que
  // suele romper una paginación). Los de índice par quedan sin leer.
  const base = Date.now() - 3_600_000
  await prisma.notificacion.createMany({
    data: Array.from({ length: 45 }, (_, i) => ({
      tecnicoId: a.id,
      tipo: 'solicitud_recibida',
      titulo: `Aviso ${i}`,
      detalle: 'x',
      fecha: new Date(base + Math.floor(i / 3) * 1000),
      leida: i % 2 === 1,
    })),
  })
  enBase = await prisma.notificacion.findMany({
    where: { tecnicoId: a.id },
    orderBy: [{ fecha: 'desc' }, { id: 'desc' }],
  })
  noLeidasReal = enBase.filter((n) => !n.leida).length
})

afterAll(async () => {
  await esc.limpiar()
  expect(await esc.restantes()).toBe(0)
})

const listar = (token, query = '') => api().get(`/api/notificaciones${query}`).set(conToken(token))

async function recorrerTodo(token, extra = '') {
  const vistas = []
  let pagina = await listar(token, extra ? `?${extra}` : '')
  const paginas = [pagina]
  vistas.push(...pagina.body.notificaciones)
  while (pagina.body.siguiente) {
    const q = `?antes=${encodeURIComponent(pagina.body.siguiente)}${extra ? `&${extra}` : ''}`
    pagina = await listar(token, q)
    paginas.push(pagina)
    vistas.push(...pagina.body.notificaciones)
  }
  return { vistas, paginas }
}

describe('Notificaciones: paginación', () => {
  it('la primera página trae 20, indica que hay más y cuenta las no leídas en la base', async () => {
    const r = await listar(a.token)
    expect(r.body.notificaciones).toHaveLength(20)
    expect(r.body.hayMas).toBe(true)
    expect(r.body.noLeidas).toBe(noLeidasReal)
  })

  it('recorre el historial en 3 páginas sin repetidos, faltantes ni desorden', async () => {
    const { vistas, paginas } = await recorrerTodo(a.token)
    expect(paginas.map((p) => p.body.notificaciones.length)).toEqual([20, 20, 5])
    expect(paginas.at(-1).body).toMatchObject({ hayMas: false, siguiente: null })
    expect(new Set(vistas.map((n) => n.id)).size).toBe(45)
    expect(vistas.map((n) => n.id)).toEqual(enBase.map((n) => n.id))
  })

  it('"Sin leer" pagina en el servidor y trae solo las no leídas', async () => {
    const { vistas } = await recorrerTodo(a.token, 'soloNoLeidas=1')
    expect(vistas).toHaveLength(noLeidasReal)
    expect(vistas.every((n) => !n.leida)).toBe(true)
  })

  it('respeta el límite por página y lo topa en 50', async () => {
    expect((await listar(a.token, '?limite=5')).body.notificaciones).toHaveLength(5)
    expect((await listar(a.token, '?limite=999')).body.notificaciones.length).toBeLessThanOrEqual(50)
  })

  it('rechaza un cursor inválido (400)', async () => {
    expect((await listar(a.token, '?antes=basura')).status).toBe(400)
    expect((await listar(a.token, '?despues=basura')).status).toBe(400)
  })
})

describe('Notificaciones: revisión periódica (solo lo nuevo)', () => {
  let cursor

  beforeAll(() => {
    cursor = `${enBase[0].fecha.toISOString()}_${enBase[0].id}`
  })

  it('sin novedades devuelve 0', async () => {
    const r = await listar(a.token, `?despues=${encodeURIComponent(cursor)}`)
    expect(r.body.notificaciones).toHaveLength(0)
  })

  it('trae exactamente las nuevas y el contador sube', async () => {
    await prisma.notificacion.createMany({
      data: [1, 2].map((k) => ({ tecnicoId: a.id, tipo: 'solicitud_aceptada', titulo: `Nueva ${k}`, detalle: 'x' })),
    })
    const r = await listar(a.token, `?despues=${encodeURIComponent(cursor)}`)
    expect(r.body.notificaciones.map((n) => n.titulo).sort()).toEqual(['Nueva 1', 'Nueva 2'])
    expect(r.body.noLeidas).toBe(noLeidasReal + 2)
  })
})

describe('Notificaciones: marcar leídas', () => {
  it('marcar una devuelve el contador actualizado', async () => {
    const unaNoLeida = (await listar(a.token, '?soloNoLeidas=1&limite=1')).body.notificaciones[0]
    const antes = (await listar(a.token, '?limite=1')).body.noLeidas
    const r = await api()
      .patch(`/api/notificaciones/${unaNoLeida.id}/leida`)
      .set(conToken(a.token))
      .send({ leida: true })
    expect(r.body.noLeidas).toBe(antes - 1)
  })

  it('"marcar todas" deja el contador en 0', async () => {
    const r = await api().patch('/api/notificaciones/leer-todas').set(conToken(a.token))
    expect(r.body.noLeidas).toBe(0)
    expect(await prisma.notificacion.count({ where: { tecnicoId: a.id, leida: false } })).toBe(0)
  })
})

describe('Notificaciones: aislamiento', () => {
  it('un técnico no ve avisos de otro', async () => {
    const r = await listar(b.token)
    expect(r.body.notificaciones).toHaveLength(0)
    expect(r.body.noLeidas).toBe(0)
  })

  it('un técnico no puede marcar avisos de otro (403)', async () => {
    const r = await api()
      .patch(`/api/notificaciones/${enBase[0].id}/leida`)
      .set(conToken(b.token))
      .send({ leida: false })
    expect(r.status).toBe(403)
  })

  it('el admin no tiene notificaciones (403)', async () => {
    expect((await listar(admin)).status).toBe(403)
  })
})
