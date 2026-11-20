# Backend — Repuestos Móviles

API REST en Node.js + Express + Prisma + PostgreSQL para el sistema de gestión, localización
y comercialización de repuestos de celulares entre técnicos.

## Stack

- Node.js + Express — API REST
- Prisma ORM — acceso a PostgreSQL
- **Neon** — base de datos PostgreSQL en la nube, compartida por todo el equipo (no hay que
  instalar Postgres local)
- **Cloudinary** — almacenamiento de las fotos de los repuestos (no se guardan en el servidor)
- JWT (`jsonwebtoken`) + `bcryptjs` — autenticación
- `multer` — procesa la subida del archivo (en memoria) antes de mandarlo a Cloudinary

## Requisitos

- Node.js 18+
- Acceso a la base de datos del proyecto en Neon (pedir la cadena de conexión a quien
  administre el proyecto en [console.neon.tech](https://console.neon.tech), o crear la tuya
  propia para desarrollar en aislado)
- Credenciales de Cloudinary (Cloud name, API Key, API Secret) — mismo criterio: pedirlas, o
  crear una cuenta gratuita en [cloudinary.com](https://cloudinary.com/users/register_free)

## Puesta en marcha

```bash
npm install

cp .env.example .env
# Edita .env: DATABASE_URL y DIRECT_URL (tu proyecto de Neon), CLOUDINARY_* (tu cuenta de
# Cloudinary), JWT_SECRET (cualquier string largo)

npx prisma migrate deploy   # aplica las migraciones existentes a la base de Neon
npm run seed                 # carga zonas, categorías y las 5 cuentas de técnico de demostración
npm run dev                  # http://localhost:4000
```

> Si estás creando una base de Neon nueva (no la del equipo), `npx prisma migrate deploy`
> funciona igual: aplica las migraciones ya existentes en `prisma/migrations/` sin pedirte nada
> interactivo. Usa `npx prisma migrate dev` solo cuando vayas a **crear una migración nueva**
> (es decir, cuando cambies `schema.prisma`).

### Cuentas de demostración (creadas por el seed)

Contraseña para todas: `demo1234`

| Correo | Taller |
|---|---|
| carlos.mamani@demo.bo | ElectroFix Express — La Cancha |
| roberto.vargas@demo.bo | MóvilServ Vargas — Av. Heroínas |
| lucia.choque@demo.bo | TecniCel Quillacollo |
| marco.penaranda@demo.bo | Servicel Cochabamba — El Prado |
| daniela.ortiz@demo.bo | Ortiz Celulares — Zona América (cuenta suspendida) |

## Estructura

```
prisma/
  schema.prisma       Modelo de datos (Usuario, Tecnico, Zona, Categoria,
                       Publicacion, Solicitud, Operacion, Notificacion)
  migrations/
  seed.js              Carga zonas, categorías, técnicos y publicaciones de ejemplo
  seed-assets/         Imágenes genéricas por categoría (respaldo para el seed, se
                       suben a Cloudinary al sembrar)

src/
  app.js               Configuración de Express, montaje de rutas
  server.js             Punto de entrada
  lib/                  prisma client, JWT, manejo de errores, notificaciones,
                        subida de imágenes a Cloudinary
  middleware/auth.js    requiereAuth / requiereTecnico
  routes/               auth, catalogos (zonas/categorías), tecnicos, publicaciones,
                        solicitudes, operaciones, notificaciones
```

## Base de datos y archivos: por qué están en la nube

Pensando en el despliegue, el backend no guarda **nada** en el disco del propio servidor:

- **Datos** → [Neon](https://neon.tech) (PostgreSQL serverless). La app se conecta con una
  conexión *pooled* (`DATABASE_URL`, vía PgBouncer); las migraciones usan la conexión directa
  (`DIRECT_URL`). Así, todo el equipo trabaja contra los mismos datos sin instalar nada local.
- **Fotos de los repuestos** → [Cloudinary](https://cloudinary.com). El formulario sube la
  imagen directo desde el navegador hasta el backend, y el backend la reenvía a Cloudinary sin
  tocar el disco (`multer` la recibe en memoria). Se guarda la URL pública que Cloudinary
  devuelve (`https://res.cloudinary.com/...`) en `Publicacion.imagenUrl`.

Esto importa porque muchos hostings (sobre todo los serverless, como Vercel) **no garantizan
que el disco del servidor persista** entre peticiones o redeploys — cualquier archivo guardado
ahí podía desaparecer. Al sacar la base de datos y las fotos del servidor, el backend queda sin
estado (*stateless*) y se puede desplegar, reiniciar o mover de hosting sin perder nada.

## Reglas de negocio clave

- La reserva de stock al aceptar una solicitud usa una actualización SQL condicional dentro de
  una transacción (`UPDATE ... WHERE cantidadTotal - cantidadReservada >= cantidad`), para que
  dos aceptaciones simultáneas no sobrevendan unidades.
- La imagen del repuesto es obligatoria al publicar (no al editar, si ya tiene una).
- Un `Usuario` (credenciales/rol) es independiente de un `Tecnico` (perfil comercial): un admin
  puede existir sin taller ni ubicación.
