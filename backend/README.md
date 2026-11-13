# Backend — Repuestos Móviles

API REST en Node.js + Express + Prisma + PostgreSQL para el sistema de gestión, localización
y comercialización de repuestos de celulares entre técnicos.

## Stack

- Node.js + Express — API REST
- Prisma ORM — acceso a PostgreSQL
- JWT (`jsonwebtoken`) + `bcryptjs` — autenticación
- `multer` — subida de fotos de los repuestos (se guardan en `uploads/`, servidas en `/uploads/...`)

## Requisitos

- Node.js 18+
- PostgreSQL corriendo localmente (o accesible por red)

## Puesta en marcha

```bash
npm install

cp .env.example .env
# Edita .env: DATABASE_URL (tu base de datos), JWT_SECRET (cualquier string largo)

npx prisma migrate dev   # crea las tablas
npm run seed             # carga zonas, categorías y las 5 cuentas de técnico de demostración
npm run dev              # http://localhost:4000
```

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
  seed-assets/         Imágenes genéricas por categoría (respaldo para el seed)

src/
  app.js               Configuración de Express, montaje de rutas
  server.js             Punto de entrada
  lib/                  prisma client, JWT, manejo de errores, notificaciones, subida de archivos
  middleware/auth.js    requiereAuth / requiereTecnico
  routes/               auth, catalogos (zonas/categorías), tecnicos, publicaciones,
                        solicitudes, operaciones, notificaciones

uploads/                Fotos subidas por los técnicos (no se versiona, ver .gitignore)
```

## Reglas de negocio clave

- La reserva de stock al aceptar una solicitud usa una actualización SQL condicional dentro de
  una transacción (`UPDATE ... WHERE cantidadTotal - cantidadReservada >= cantidad`), para que
  dos aceptaciones simultáneas no sobrevendan unidades.
- La imagen del repuesto es obligatoria al publicar (no al editar, si ya tiene una).
- Un `Usuario` (credenciales/rol) es independiente de un `Tecnico` (perfil comercial): un admin
  puede existir sin taller ni ubicación.
