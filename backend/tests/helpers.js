import request from 'supertest'
import bcrypt from 'bcryptjs'
import { app } from '../src/app.js'
import { prisma } from '../src/lib/prisma.js'

export { prisma }

/** Cliente HTTP contra la app en memoria (sin levantar un servidor). */
export const api = () => request(app)

/** Encabezado de autorización para supertest. */
export const conToken = (token) => ({ Authorization: `Bearer ${token}` })

/**
 * Un escenario crea sus propios datos (zona, categoría, técnicos, admin) con un
 * prefijo único y los borra en `limpiar()`. Así cada archivo de pruebas es
 * independiente del seed y de los datos reales.
 */
export class Escenario {
  constructor(nombre) {
    this.prefijo = `prueba-${nombre}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}-`
    this.zonaId = null
    this.categoriaId = null
    this.usuarioIds = []
  }

  correo(nombre) {
    return `${this.prefijo}${nombre}@prueba.bo`
  }

  async preparar() {
    const zona = await prisma.zona.create({ data: { nombre: `${this.prefijo}zona`, ciudad: 'Pruebas' } })
    const categoria = await prisma.categoria.create({ data: { nombre: `${this.prefijo}categoria` } })
    this.zonaId = zona.id
    this.categoriaId = categoria.id
    return this
  }

  /** Registra un técnico por la API. Devuelve { token, id, usuarioId, correo, nombreCorto }. */
  async tecnico(nombre, password = 'prueba1234') {
    const correo = this.correo(nombre)
    const r = await api().post('/api/auth/register').send({
      correo,
      password,
      nombres: nombre,
      apellidos: 'Prueba',
      celular: '70000000',
      taller: `Taller ${nombre}`,
      direccion: 'Calle de pruebas 1',
      zonaId: this.zonaId,
      lat: -17.39,
      lng: -66.15,
      horario: '9:00 - 18:00',
    })
    if (r.status !== 201) throw new Error(`No se pudo registrar ${nombre}: ${r.status} ${r.body?.error}`)
    this.usuarioIds.push(r.body.usuario.id)
    return {
      token: r.body.token,
      id: r.body.usuario.tecnico.id,
      usuarioId: r.body.usuario.id,
      correo,
      password,
      nombreCorto: r.body.usuario.tecnico.nombreCorto,
    }
  }

  /** Crea un administrador de prueba e inicia sesión. Devuelve su token. */
  async admin() {
    const correo = this.correo('admin')
    const usuario = await prisma.usuario.create({
      data: { correo, passwordHash: await bcrypt.hash('admin1234', 10), rol: 'admin' },
    })
    this.usuarioIds.push(usuario.id)
    const r = await api().post('/api/auth/login').send({ correo, password: 'admin1234' })
    return r.body.token
  }

  /**
   * Operación ya finalizada entre dos técnicos, creada directo en la base
   * (para pruebas que no son del flujo de compra en sí).
   */
  async operacionFinalizada(vendedor, comprador) {
    const pub = await prisma.publicacion.create({
      data: {
        tecnicoId: vendedor.id,
        nombre: 'Pantalla de prueba',
        categoriaId: this.categoriaId,
        marca: 'Samsung',
        modelos: ['A10'],
        descripcion: 'prueba',
        imagenUrl: 'https://res.cloudinary.com/pruebas/image/upload/v1/foto.jpg',
        cantidadTotal: 5,
        precio: 100,
      },
    })
    const sol = await prisma.solicitud.create({
      data: {
        publicacionId: pub.id,
        compradorId: comprador.id,
        vendedorId: vendedor.id,
        cantidad: 1,
        modalidadEntrega: 'presencial',
        estado: 'aceptada',
        entrega: 'finalizada',
      },
    })
    return prisma.operacion.create({
      data: {
        solicitudId: sol.id,
        publicacionId: pub.id,
        skuNombre: pub.nombre,
        compradorId: comprador.id,
        vendedorId: vendedor.id,
        cantidad: 1,
        precioPublicado: 100,
        modalidadEntrega: 'presencial',
        estado: 'finalizada',
      },
    })
  }

  /** Borra todo lo creado por el escenario, en orden de dependencias. */
  async limpiar() {
    const tecnicos = await prisma.tecnico.findMany({
      where: { usuario: { correo: { startsWith: this.prefijo } } },
      select: { id: true },
    })
    const ids = tecnicos.map((t) => t.id)
    if (ids.length) {
      const deEllos = { OR: [{ compradorId: { in: ids } }, { vendedorId: { in: ids } }] }
      await prisma.calificacion.deleteMany({
        where: { OR: [{ autorId: { in: ids } }, { calificadoId: { in: ids } }] },
      })
      await prisma.notificacion.deleteMany({ where: { tecnicoId: { in: ids } } })
      await prisma.operacion.deleteMany({ where: deEllos })
      await prisma.solicitud.deleteMany({ where: deEllos })
      await prisma.publicacion.deleteMany({ where: { tecnicoId: { in: ids } } })
      await prisma.tecnico.deleteMany({ where: { id: { in: ids } } })
    }
    await prisma.usuario.deleteMany({ where: { correo: { startsWith: this.prefijo } } })
    if (this.categoriaId) await prisma.categoria.deleteMany({ where: { id: this.categoriaId } })
    if (this.zonaId) await prisma.zona.deleteMany({ where: { id: this.zonaId } })
  }

  /** Cuántos registros de este escenario quedan (debe ser 0 tras limpiar). */
  async restantes() {
    return prisma.usuario.count({ where: { correo: { startsWith: this.prefijo } } })
  }
}
