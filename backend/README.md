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
cp .env.example .env
# Edita .env: DATABASE_URL y DIRECT_URL (tu proyecto de Neon), CLOUDINARY_* (tu cuenta de
# Cloudinary), JWT_SECRET (cualquier string largo)

npm install                  # también genera el cliente de Prisma (postinstall)

npx prisma migrate deploy   # aplica las migraciones existentes a la base de Neon
npm run seed                 # carga zonas, categorías, las 5 cuentas de técnico y la de administrador
npm run dev                  # http://localhost:4000
```

> Si estás creando una base de Neon nueva (no la del equipo), `npx prisma migrate deploy`
> funciona igual: aplica las migraciones ya existentes en `prisma/migrations/` sin pedirte nada
> interactivo. Usa `npx prisma migrate dev` solo cuando vayas a **crear una migración nueva**
> (es decir, cuando cambies `schema.prisma`).

> **Al clonar el repositorio en otra computadora**: `backend/.env` **no está en git** (tiene
> las claves de Neon y Cloudinary), así que hay que crearlo a mano en cada máquina con los
> valores reales, que se pasan por un canal privado y nunca por el repositorio. Si falta, el
> backend no arranca y lo dice en la consola: `Falta configuración del backend: ...`. Si ves
> `@prisma/client did not initialize yet`, corre `npm run prisma:generate`.

### Cuentas de demostración (creadas por el seed)

Contraseña de los técnicos: `demo1234`. La del administrador **no está en el repositorio**: el
seed usa `ADMIN_PASSWORD` o genera una y la muestra una sola vez. Pídela a quien administra el
proyecto. Tampoco se puede recuperar desde la app.

| Correo | Rol | Taller |
|---|---|---|
| admin@repuestosmoviles.bo | Administrador | — (sin perfil de técnico) |
| carlos.mamani@demo.bo | Técnico | ElectroFix Express — La Cancha |
| roberto.vargas@demo.bo | Técnico | MóvilServ Vargas — Av. Heroínas |
| lucia.choque@demo.bo | Técnico | TecniCel Quillacollo |
| marco.penaranda@demo.bo | Técnico | Servicel Cochabamba — El Prado |
| daniela.ortiz@demo.bo | Técnico | Ortiz Celulares — Zona América (cuenta suspendida) |

Los técnicos nuevos también pueden crear su cuenta desde la pantalla de registro del frontend
(`POST /api/auth/register`).

## Autenticación

Todas las rutas van bajo `/api/auth`:

| Método y ruta | Auth | Qué hace |
|---|---|---|
| `POST /register` | — | Crea un `Usuario` técnico con su `Tecnico` (taller, zona, ubicación, horario). Devuelve JWT. |
| `POST /login` | — | Devuelve JWT. Rechaza cuentas suspendidas (403). |
| `GET /me` | JWT | Usuario de la sesión actual, con su perfil de técnico. |
| `POST /olvide-password` | — | Genera un token de recuperación (64 hex, válido 1 hora) para el correo indicado. |
| `POST /restablecer-password` | — | Recibe `{ token, password }`, cambia la contraseña y devuelve un JWT (inicia sesión automáticamente). |

Detalles de la recuperación de contraseña:

- El token se guarda en `Usuario.resetToken` / `Usuario.resetTokenExp`, es de **un solo uso**
  (se borra al restablecer) y pedir uno nuevo invalida el anterior.
- La contraseña nueva debe tener al menos 8 caracteres.
- Una cuenta suspendida no puede restablecer su contraseña (403), igual que en el login.
- Ninguna respuesta incluye `passwordHash`, `resetToken` ni `resetTokenExp`.

> ⚠️ **Modo demostración**: todavía no se envía un correo. `/olvide-password` devuelve el
> token en la respuesta (y lo imprime en la consola del backend) para que el frontend muestre
> el enlace directamente. Eso significa que cualquiera que conozca un correo puede cambiar su
> contraseña, y el 404 revela qué correos tienen cuenta. **Antes de pasar a producción** hay
> que enviar el enlace por correo, no devolver el token y responder siempre lo mismo exista o
> no la cuenta. Solo hace falta cambiar ese endpoint; el resto del flujo queda igual.

`GET /api/zonas` es público (sin JWT) porque el formulario de registro lo necesita antes de
que exista una sesión. Las rutas bajo `/api/admin` exigen JWT con rol `admin`.

## Pruebas

`npm test` corre 62 pruebas de la API (Vitest + Supertest): recuperación de contraseña,
sesión, flujo de compra completo, calificaciones y notificaciones. Necesitan una base de
pruebas (`TEST_DATABASE_URL`, recomendado: una rama de Neon) o el permiso explícito
`PRUEBAS_EN_BASE_COMPARTIDA=1`. Detalles en [`tests/README.md`](tests/README.md).

## Estructura

```
prisma/
  schema.prisma       Modelo de datos (Usuario, Tecnico, Zona, Categoria,
                       Publicacion, Solicitud, Operacion, Notificacion, Calificacion).
                       Diagrama en DBML: ../docs/modelo/esquema.dbml
  migrations/
  seed.js              Carga zonas, categorías, técnicos y publicaciones de ejemplo
  seed-assets/         Imágenes genéricas por categoría (respaldo para el seed, se
                       suben a Cloudinary al sembrar)

src/
  app.js               Configuración de Express, montaje de rutas
  server.js             Punto de entrada
  lib/                  prisma client, JWT, manejo de errores, notificaciones,
                        subida de imágenes a Cloudinary
  middleware/auth.js    requiereAuth / requiereTecnico / requiereAdmin
  routes/               auth, catalogos (zonas/categorías), tecnicos, publicaciones,
                        solicitudes, operaciones (incluye calificar), notificaciones,
                        admin (técnicos, categorías, moderación de publicaciones y
                        de comentarios de calificaciones, reportes)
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

## Rendimiento: por qué la conexión está configurada así

La base está en Neon `us-east-1` (Virginia, EE.UU.). Desde Bolivia, cada viaje de ida y
vuelta a la base cuesta **~190 ms**, así que lo que más pesa es la **cantidad de consultas
por petición**, no lo que hace cada una. Tres ajustes lo reducen:

- **`DATABASE_URL` sin `&pgbouncer=true`.** Ese parámetro obligaba a Prisma a hacer varios
  viajes extra por consulta (~1000 ms cada una en vez de ~180 ms). El pooler de Neon ya
  soporta prepared statements, así que no hace falta. **Si tu `.env` lo tiene, quítalo.**
- **`previewFeatures = ["relationJoins"]`** en `schema.prisma`. Cada `include` se resuelve
  con JOIN en una sola consulta, en vez de una consulta por relación (por ejemplo, el
  catálogo pasó de 4 consultas a 1).
- **Sesión en memoria por 15 s** (`middleware/auth.js`). La verificación de "¿la cuenta sigue
  activa?" no consulta la base en cada petición. Suspender o reactivar desde el panel admin
  limpia esa memoria, así que el cambio se aplica al instante.

Las fotos llegan ya optimizadas desde el navegador (lado mayor de 1600 px, JPEG): una foto
de celular de 3 MB pasa a ~250 KB y publicar baja de ~15 s a ~4 s.

Lo que queda (~1,5–2 s por acción de escritura) es la distancia hasta la base. Hay dos
formas de bajarlo:

- Crear la base de Neon en `sa-east-1` (São Paulo): desde Bolivia responde en ~75 ms en vez
  de ~190 ms.
- Al desplegar, poner el backend **en la misma región que la base**: así cada consulta
  tarda ~1 ms y las acciones bajan a fracciones de segundo.

## Notificaciones paginadas

`GET /api/notificaciones` ya no devuelve todo el historial:

| Parámetro | Qué hace |
|---|---|
| *(ninguno)* | Las 20 más recientes. |
| `antes=<cursor>` | Las 20 anteriores a ese cursor (botón "Cargar más"). |
| `despues=<cursor>` | Solo las posteriores (la revisión cada 30 s del frontend; normalmente 0 o 1). |
| `soloNoLeidas=1` | Filtra las no leídas (pestaña "Sin leer"). |
| `limite=N` | Tamaño de página, de 1 a 50. |

La respuesta trae `notificaciones`, `noLeidas` (contado en la base, no en la página),
`hayMas` y `siguiente` (el cursor para pedir la página que sigue).

- **El cursor es `fecha_id` de una notificación, no un número de página.** Los avisos nuevos
  entran arriba: con páginas numeradas se correría todo y aparecerían repetidos o saltos.
  El `id` desempata avisos con la misma fecha exacta.
- `PATCH /:id/leida` y `PATCH /leer-todas` devuelven el `noLeidas` actualizado, así el
  frontend no vuelve a descargar la lista.
- La tabla tiene un índice `(tecnicoId, fecha)` para estas consultas.

## Calificaciones y reputación

Después de una operación **finalizada**, cada participante califica una vez al otro: el
comprador al vendedor y el vendedor al comprador. Es de 1 a 5 estrellas, con un comentario
opcional de hasta 500 caracteres.

| Método y ruta | Quién | Qué hace |
|---|---|---|
| `POST /api/operaciones/:id/calificacion` | Participante | Califica a la otra parte (`{ estrellas, comentario? }`) y le envía una notificación. |
| `GET /api/tecnicos/:id/calificaciones` | Cualquier sesión | Calificaciones recibidas (las 50 más recientes), con autor y si fue "como vendedor" o "como comprador". |
| `GET /api/admin/calificaciones` | Admin | Todas, incluido el texto de los comentarios ocultos. |
| `PATCH /api/admin/calificaciones/:id/comentario` | Admin | Oculta o vuelve a mostrar el comentario. |

- **La calificación es definitiva**: no hay forma de editarla ni de borrarla. Si alguien
  intenta calificar dos veces la misma operación, recibe 409 (`@@unique([operacionId, autorId])`).
- **La reputación no se guarda en ninguna tabla.** `GET /api/tecnicos` y `/api/tecnicos/:id`
  devuelven `reputacion: { promedio, total }` calculada en el momento a partir de las
  calificaciones, para que nunca quede desactualizada.
- **Un comentario oculto por el admin no sale de la API** para los técnicos (llega como
  `comentario: null, comentarioOculto: true`), pero sus estrellas siguen contando en el
  promedio.
- La base de datos también rechaza estrellas fuera de 1–5 y que alguien se califique a sí
  mismo (restricciones `CHECK`). Es una red de seguridad además de la validación del endpoint.

## Reglas de negocio clave

- **Dos identificadores por solicitud y operación.** El `id` (UUID) es la clave interna y la
  de las URLs: no se puede adivinar, así que nadie puede recorrer `/solicitudes/1`, `/2`, …
  El `numero` (correlativo, lo genera la base) es el que ven las personas: el frontend lo
  muestra como `SOL-0042` u `OP-0017`. Nunca se muestra el UUID en pantalla.
- La reserva de stock al aceptar una solicitud usa una actualización SQL condicional dentro de
  una transacción (`UPDATE ... WHERE cantidadTotal - cantidadReservada >= cantidad`), para que
  dos aceptaciones simultáneas no sobrevendan unidades.
- La imagen del repuesto es obligatoria al publicar (no al editar, si ya tiene una).
- Un `Usuario` (credenciales/rol) es independiente de un `Tecnico` (perfil comercial): un admin
  puede existir sin taller ni ubicación.
