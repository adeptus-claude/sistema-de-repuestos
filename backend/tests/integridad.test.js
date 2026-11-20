import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Escenario, prisma } from './helpers.js'

// Reglas de integridad que agregó la migración `integridad_referencial`
// (detectadas al validar las llaves foráneas del modelo en dbdiagram.io).
// Se prueban directo contra la base: deben cumplirse aunque alguien se salte la API.
const esc = new Escenario('integridad')
let vend, comp, op

beforeAll(async () => {
  await esc.preparar()
  vend = await esc.tecnico('vendedor')
  comp = await esc.tecnico('comprador')
  op = await esc.operacionFinalizada(vend, comp)
})

afterAll(async () => {
  await esc.limpiar()
  expect(await esc.restantes()).toBe(0)
})

const NO_EXISTE = '00000000-0000-0000-0000-000000000000'
const aviso = (extra) =>
  prisma.notificacion.create({
    data: { tecnicoId: vend.id, tipo: 'solicitud_recibida', titulo: 't', detalle: 'd', ...extra },
  })

describe('Llaves foráneas nuevas', () => {
  it('una notificación no puede apuntar a una solicitud inexistente', async () => {
    await expect(aviso({ refSolicitudId: NO_EXISTE })).rejects.toThrow()
  })

  it('una notificación no puede apuntar a una operación inexistente', async () => {
    await expect(aviso({ refOperacionId: NO_EXISTE })).rejects.toThrow()
  })

  it('una notificación sí acepta referencias válidas', async () => {
    const n = await aviso({ refSolicitudId: op.solicitudId, refOperacionId: op.id })
    expect(n.refSolicitudId).toBe(op.solicitudId)
  })

  it('confirmadaPorId debe ser un técnico existente', async () => {
    await expect(
      prisma.operacion.update({ where: { id: op.id }, data: { confirmadaPorId: NO_EXISTE } }),
    ).rejects.toThrow()
    const ok = await prisma.operacion.update({ where: { id: op.id }, data: { confirmadaPorId: vend.id } })
    expect(ok.confirmadaPorId).toBe(vend.id)
  })

  it('si se borra la solicitud, el aviso se conserva con la referencia en null', async () => {
    const sol = await prisma.solicitud.create({
      data: {
        publicacionId: op.publicacionId,
        compradorId: comp.id,
        vendedorId: vend.id,
        cantidad: 1,
        modalidadEntrega: 'presencial',
      },
    })
    const n = await aviso({ refSolicitudId: sol.id })
    await prisma.solicitud.delete({ where: { id: sol.id } })
    const despues = await prisma.notificacion.findUnique({ where: { id: n.id } })
    expect(despues).not.toBeNull()
    expect(despues.refSolicitudId).toBeNull()
  })
})

describe('Estado de la operación como enum', () => {
  it('rechaza un estado que no existe', async () => {
    await expect(
      prisma.$executeRaw`UPDATE "Operacion" SET estado = 'perdida' WHERE id = ${op.id}`,
    ).rejects.toThrow()
  })

  it('acepta los estados válidos', async () => {
    const r = await prisma.operacion.update({ where: { id: op.id }, data: { estado: 'no_concretada' } })
    expect(r.estado).toBe('no_concretada')
    await prisma.operacion.update({ where: { id: op.id }, data: { estado: 'finalizada' } })
  })
})
