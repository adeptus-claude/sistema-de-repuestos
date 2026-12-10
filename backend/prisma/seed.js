import 'dotenv/config'
import crypto from 'crypto'
import bcrypt from 'bcryptjs'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { prisma } from '../src/lib/prisma.js'
import { subirACloudinary } from '../src/lib/upload.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const CARPETA_SEED_ASSETS = path.join(__dirname, 'seed-assets')

// Imagen genérica de respaldo por categoría, solo para no dejar sin foto las
// publicaciones de ejemplo (en uso normal, la imagen es obligatoria y la sube
// el técnico al publicar).
const IMAGEN_GENERICA_POR_CATEGORIA = {
  'cat-pantalla': 'pantalla.png',
  'cat-bateria': 'bateria.png',
  'cat-carga': 'carga.png',
  'cat-flex': 'flex.png',
  'cat-camara': 'camara.png',
  'cat-integrado': 'integrado.png',
}

// Una sola subida a Cloudinary por categoría, aunque varias publicaciones la reutilicen.
const cacheImagenGenerica = {}

async function imagenGenerica(categoriaSlug) {
  if (cacheImagenGenerica[categoriaSlug]) return cacheImagenGenerica[categoriaSlug]
  const archivo = IMAGEN_GENERICA_POR_CATEGORIA[categoriaSlug]
  const buffer = fs.readFileSync(path.join(CARPETA_SEED_ASSETS, archivo))
  const url = await subirACloudinary(buffer, 'image/png')
  cacheImagenGenerica[categoriaSlug] = url
  return url
}

const ZONAS = [
  { slug: 'cb-cancha', nombre: 'Cochabamba / La Cancha', ciudad: 'Cochabamba' },
  { slug: 'cb-heroinas', nombre: 'Cochabamba / Av. Heroínas', ciudad: 'Cochabamba' },
  { slug: 'cb-quillacollo', nombre: 'Cochabamba / Quillacollo', ciudad: 'Cochabamba' },
  { slug: 'cb-prado', nombre: 'Cochabamba / El Prado', ciudad: 'Cochabamba' },
  { slug: 'cb-america', nombre: 'Cochabamba / Zona América', ciudad: 'Cochabamba' },
]

const CATEGORIAS = [
  { slug: 'cat-pantalla', nombre: 'Pantallas y módulos' },
  { slug: 'cat-bateria', nombre: 'Baterías' },
  { slug: 'cat-carga', nombre: 'Pines y centros de carga' },
  { slug: 'cat-flex', nombre: 'Flex y cables' },
  { slug: 'cat-camara', nombre: 'Cámaras' },
  { slug: 'cat-integrado', nombre: 'Circuitos integrados' },
]

// Contraseña compartida para las cuentas de demostración (anunciada en Login.jsx).
const CLAVE_DEMO = 'demo1234'

const TECNICOS = [
  {
    slug: 'tec-01',
    nombres: 'Carlos',
    apellidos: 'Mamani Quispe',
    nombreCorto: 'Tec. Carlos Mamani',
    correo: 'carlos.mamani@demo.bo',
    celular: '+591 71234567',
    taller: 'ElectroFix Express',
    direccion: 'La Cancha, Pasillo Electrónico, Puesto 14',
    zonaSlug: 'cb-cancha',
    lat: -17.3977,
    lng: -66.1568,
    horario: 'Lun a Sáb, 09:00 - 19:00',
    estado: 'activo',
  },
  {
    slug: 'tec-02',
    nombres: 'Roberto',
    apellidos: 'Vargas Loza',
    nombreCorto: 'Tec. Roberto Vargas',
    correo: 'roberto.vargas@demo.bo',
    celular: '+591 78811223',
    taller: 'MóvilServ Vargas',
    direccion: 'Av. Heroínas esq. Av. San Martín, Local 5',
    zonaSlug: 'cb-heroinas',
    lat: -17.3928,
    lng: -66.1575,
    horario: 'Lun a Vie, 08:30 - 18:30',
    estado: 'activo',
  },
  {
    slug: 'tec-03',
    nombres: 'Lucía',
    apellidos: 'Choque Apaza',
    nombreCorto: 'Tec. Lucía Choque',
    correo: 'lucia.choque@demo.bo',
    celular: '+591 72255441',
    taller: 'TecniCel Quillacollo',
    direccion: 'Plaza Bolívar, Kiosco 7, Quillacollo',
    zonaSlug: 'cb-quillacollo',
    lat: -17.3959,
    lng: -66.2835,
    horario: 'Lun a Dom, 09:00 - 20:00',
    estado: 'activo',
  },
  {
    slug: 'tec-04',
    nombres: 'Marco',
    apellidos: 'Peñaranda Rojas',
    nombreCorto: 'Tec. Marco Peñaranda',
    correo: 'marco.penaranda@demo.bo',
    celular: '+591 70099887',
    taller: 'Servicel Cochabamba',
    direccion: 'El Prado, Av. Ballivián, Local 212',
    zonaSlug: 'cb-prado',
    lat: -17.3836,
    lng: -66.1621,
    horario: 'Lun a Sáb, 08:00 - 18:00',
    estado: 'activo',
  },
  {
    slug: 'tec-05',
    nombres: 'Daniela',
    apellidos: 'Ortiz Salvatierra',
    nombreCorto: 'Tec. Daniela Ortiz',
    correo: 'daniela.ortiz@demo.bo',
    celular: '+591 76543321',
    taller: 'Ortiz Celulares',
    direccion: 'Zona América, Galería Facultativo, Local 48',
    zonaSlug: 'cb-america',
    lat: -17.3765,
    lng: -66.15,
    horario: 'Lun a Sáb, 09:00 - 19:00',
    estado: 'suspendido',
  },
]

const PUBLICACIONES = [
  {
    tecnicoSlug: 'tec-01',
    sku: 'PAN-SAM-A54',
    nombre: 'Módulo pantalla Super AMOLED Galaxy A54',
    categoriaSlug: 'cat-pantalla',
    marca: 'Samsung',
    modelos: ['Galaxy A54'],
    descripcion: 'Módulo completo con marco, probado antes del empaque. Incluye adhesivo de montaje.',
    cantidadTotal: 6,
    precio: 620,
  },
  {
    tecnicoSlug: 'tec-01',
    sku: 'BAT-XIA-N12',
    nombre: 'Batería BN5J Redmi Note 12',
    categoriaSlug: 'cat-bateria',
    marca: 'Xiaomi',
    modelos: ['Redmi Note 12'],
    descripcion: 'Batería nueva, 5000 mAh. Ciclo cero.',
    cantidadTotal: 14,
    precio: 95,
  },
  {
    tecnicoSlug: 'tec-01',
    sku: 'PIN-MOT-G22',
    nombre: 'Centro de carga Moto G22 tipo C',
    categoriaSlug: 'cat-carga',
    marca: 'Motorola',
    modelos: ['Moto G22'],
    descripcion: 'Placa de carga con micrófono integrado.',
    cantidadTotal: 0,
    precio: 70,
  },
  {
    tecnicoSlug: 'tec-01',
    sku: 'FLEX-SAM-S21',
    nombre: 'Flex de encendido y volumen Galaxy S21',
    categoriaSlug: 'cat-flex',
    marca: 'Samsung',
    modelos: ['Galaxy S21'],
    descripcion: 'Repuesto desmontado de equipo de exhibición, sin uso.',
    cantidadTotal: 3,
    precio: 55,
    estado: 'inactiva',
  },
  {
    tecnicoSlug: 'tec-02',
    sku: 'PAN-SAM-S21',
    nombre: 'Módulo pantalla OLED Galaxy S21',
    categoriaSlug: 'cat-pantalla',
    marca: 'Samsung',
    modelos: ['Galaxy S21'],
    descripcion: 'Pantalla con marco negro. Garantía de prueba en el puesto.',
    cantidadTotal: 4,
    precio: 890,
  },
  {
    tecnicoSlug: 'tec-02',
    sku: 'BAT-APP-I11',
    nombre: 'Batería iPhone 11 con flex de salud',
    categoriaSlug: 'cat-bateria',
    marca: 'Apple',
    modelos: ['iPhone 11'],
    descripcion: 'Incluye flex programado, no muestra aviso de batería.',
    cantidadTotal: 8,
    precio: 240,
  },
  {
    tecnicoSlug: 'tec-02',
    sku: 'CAM-XIA-10C',
    nombre: 'Cámara trasera principal Redmi 10C',
    categoriaSlug: 'cat-camara',
    marca: 'Xiaomi',
    modelos: ['Redmi 10C'],
    descripcion: 'Módulo de cámara 50 MP, probado.',
    cantidadTotal: 5,
    precio: 110,
  },
  {
    tecnicoSlug: 'tec-03',
    sku: 'PAN-XIA-N12',
    nombre: 'Pantalla IPS Redmi Note 12 sin marco',
    categoriaSlug: 'cat-pantalla',
    marca: 'Xiaomi',
    modelos: ['Redmi Note 12'],
    descripcion: 'Pantalla suelta para cambio de cristal con marco original.',
    cantidadTotal: 9,
    precio: 310,
  },
  {
    tecnicoSlug: 'tec-03',
    sku: 'PIN-SAM-A14',
    nombre: 'Pin de carga Galaxy A14',
    categoriaSlug: 'cat-carga',
    marca: 'Samsung',
    modelos: ['Galaxy A14'],
    descripcion: 'Pin suelto para soldadura directa.',
    cantidadTotal: 22,
    precio: 35,
  },
  {
    tecnicoSlug: 'tec-04',
    sku: 'PAN-APP-13PM',
    nombre: 'Pantalla iPhone 13 Pro Max incell',
    categoriaSlug: 'cat-pantalla',
    marca: 'Apple',
    modelos: ['iPhone 13 Pro Max'],
    descripcion: 'Calidad incell, conserva Face ID. Probada en taller.',
    cantidadTotal: 2,
    precio: 1450,
  },
  {
    tecnicoSlug: 'tec-04',
    sku: 'INT-GEN-PM845',
    nombre: 'Integrado de carga PM845',
    categoriaSlug: 'cat-integrado',
    marca: 'Xiaomi',
    modelos: ['Redmi Note 12', 'Poco X5 Pro'],
    descripcion: 'Integrado recuperado de placa donante, con pines reballeados.',
    cantidadTotal: 12,
    precio: 65,
  },
  {
    tecnicoSlug: 'tec-04',
    sku: 'BAT-HUA-P30L',
    nombre: 'Batería HB386589 Huawei P30 Lite',
    categoriaSlug: 'cat-bateria',
    marca: 'Huawei',
    modelos: ['P30 Lite'],
    descripcion: 'Batería nueva sellada.',
    cantidadTotal: 7,
    precio: 120,
  },
  {
    tecnicoSlug: 'tec-05',
    sku: 'FLEX-MOT-G84',
    nombre: 'Flex de carga Moto G84',
    categoriaSlug: 'cat-flex',
    marca: 'Motorola',
    modelos: ['Moto G84'],
    descripcion: 'Flex con conector de pantalla.',
    cantidadTotal: 4,
    precio: 85,
  },
]

async function sembrarCatalogos() {
  const zonaIdPorSlug = {}
  for (const z of ZONAS) {
    const zona =
      (await prisma.zona.findFirst({ where: { nombre: z.nombre } })) ||
      (await prisma.zona.create({ data: { nombre: z.nombre, ciudad: z.ciudad } }))
    zonaIdPorSlug[z.slug] = zona.id
  }

  const categoriaIdPorSlug = {}
  for (const c of CATEGORIAS) {
    const categoria =
      (await prisma.categoria.findFirst({ where: { nombre: c.nombre } })) ||
      (await prisma.categoria.create({ data: { nombre: c.nombre } }))
    categoriaIdPorSlug[c.slug] = categoria.id
  }

  return { zonaIdPorSlug, categoriaIdPorSlug }
}

async function sembrarTecnicos(zonaIdPorSlug) {
  const tecnicoIdPorSlug = {}
  const passwordHash = await bcrypt.hash(CLAVE_DEMO, 10)

  for (const t of TECNICOS) {
    let usuario = await prisma.usuario.findUnique({
      where: { correo: t.correo },
      include: { tecnico: true },
    })

    if (!usuario) {
      usuario = await prisma.usuario.create({
        data: {
          correo: t.correo,
          passwordHash,
          rol: 'tecnico',
          estado: t.estado,
          tecnico: {
            create: {
              nombres: t.nombres,
              apellidos: t.apellidos,
              nombreCorto: t.nombreCorto,
              celular: t.celular,
              taller: t.taller,
              direccion: t.direccion,
              zonaId: zonaIdPorSlug[t.zonaSlug],
              lat: t.lat,
              lng: t.lng,
              horario: t.horario,
            },
          },
        },
        include: { tecnico: true },
      })
      console.log(`Técnico creado: ${t.correo}`)
    }

    tecnicoIdPorSlug[t.slug] = usuario.tecnico.id
  }

  return tecnicoIdPorSlug
}

async function sembrarPublicaciones(tecnicoIdPorSlug, categoriaIdPorSlug) {
  for (const p of PUBLICACIONES) {
    const existente = await prisma.publicacion.findFirst({ where: { sku: p.sku } })
    if (existente) continue

    await prisma.publicacion.create({
      data: {
        tecnicoId: tecnicoIdPorSlug[p.tecnicoSlug],
        sku: p.sku,
        nombre: p.nombre,
        categoriaId: categoriaIdPorSlug[p.categoriaSlug],
        marca: p.marca,
        modelos: p.modelos,
        descripcion: p.descripcion,
        imagenUrl: await imagenGenerica(p.categoriaSlug),
        cantidadTotal: p.cantidadTotal,
        precio: p.precio,
        estado: p.estado || 'activa',
      },
    })
    console.log(`Publicación creada: ${p.sku}`)
  }
}

async function sembrarAdmin() {
  const correo = 'admin@repuestosmoviles.bo'
  const existente = await prisma.usuario.findUnique({ where: { correo } })
  if (existente) return
  // Sin clave conocida: el repositorio es público y el admin controla todo.
  const clave = process.env.ADMIN_PASSWORD || crypto.randomBytes(12).toString('base64url')
  const passwordHash = await bcrypt.hash(clave, 10)
  await prisma.usuario.create({
    data: { correo, passwordHash, rol: 'admin', estado: 'activo' },
  })
  console.log(`Administrador creado: ${correo}`)
  if (!process.env.ADMIN_PASSWORD) {
    console.log(`Contraseña generada (guárdala, no se vuelve a mostrar): ${clave}`)
  }
}

async function main() {
  const { zonaIdPorSlug, categoriaIdPorSlug } = await sembrarCatalogos()
  const tecnicoIdPorSlug = await sembrarTecnicos(zonaIdPorSlug)
  await sembrarPublicaciones(tecnicoIdPorSlug, categoriaIdPorSlug)
  await sembrarAdmin()
  console.log('Seed completo. Contraseña de las cuentas de demostración:', CLAVE_DEMO)
}

main()
  .catch((err) => {
    console.error(err)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
