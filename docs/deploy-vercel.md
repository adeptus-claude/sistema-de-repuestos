# Despliegue en Vercel con dominio propio

Guía para publicar RepuestoTech en `adeptusclaude.lat`, con el dominio
gestionado desde Cloudflare y la aplicación alojada en Vercel.

Estado actual: **ya hay un despliegue funcionando** en
<https://repuestos-moviles-brown.vercel.app> (proyecto
`adeptusclaude/repuestos-moviles`). Sirve el frontend; la API responde error
hasta que se carguen las variables de entorno.

## Cómo queda montado

Un único proyecto de Vercel con **dos servicios** declarados en `vercel.json`:

```
adeptusclaude.lat/            -> servicio "frontend" (Vite, archivos estáticos)
adeptusclaude.lat/api/...     -> servicio "backend"  (Express, src/server.js)
```

Comparten origen, así que no hace falta configurar CORS ni un segundo dominio
para la API. El frontend llama a `/api` de forma relativa (`frontend/.env`),
igual que en desarrollo.

> El backend corre como **servicio Express normal** — el mismo
> `backend/src/server.js` que se usa en local, con su `app.listen`. No hay que
> adaptar nada a serverless.

Detalles del backend que importan en Vercel:

- **El cliente de Prisma se regenera en cada despliegue** gracias al
  `postinstall: prisma generate` de `backend/package.json`. No hay que quitarlo:
  si el despliegue usara un cliente viejo, fallaría con cualquier cambio del
  esquema (por ejemplo, el listado de operaciones desde que `estado` es un enum).
- **Peticiones de hasta 4,5 MB.** Por eso las fotos tienen un máximo de 4 MB
  (`MAX_IMAGEN_MB` en `backend/src/lib/upload.js`). El navegador las comprime antes
  a ~250 KB, así que en la práctica no se llega.
- **La sesión se guarda en memoria 15 s** (`middleware/auth.js`). Vercel puede
  tener varias instancias del backend, cada una con su propia memoria. Al
  suspender una cuenta desde el admin, el cambio se aplica al instante en la
  instancia que atendió esa acción y en **hasta 15 s** en las demás. Es un
  intercambio aceptado para no consultar la base en cada petición.

`services` es una función en **beta** de Vercel. Cuando un repositorio tiene
varias aplicaciones, la CLI las detecta y entonces las claves de build
(`buildCommand`, `outputDirectory`, `functions`, `framework`…) **tienen que ir
dentro de cada servicio**, no en el nivel superior del `vercel.json`; si se
dejan arriba, la CLI falla diciendo que el servicio propietario es ambiguo.

## Antes de que funcione

Hacen falta las credenciales reales. Sin ellas el backend arranca y se apaga
solo: `backend/src/lib/verificarEnv.js` corta el proceso y la API devuelve
`FUNCTION_INVOCATION_FAILED`.

- **Neon** (base de datos): `DATABASE_URL` y `DIRECT_URL`
- **Cloudinary** (fotos): `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`,
  `CLOUDINARY_API_SECRET`
- **`JWT_SECRET`**: generado aparte, distinto al de desarrollo:
  `openssl rand -base64 48`

> `DATABASE_URL` debe ser la cadena **con pooler**: el host lleva `-pooler`
> (`ep-xxxx-pooler.<región>.aws.neon.tech`). Sin el pooler se agota el límite de
> conexiones de Neon. `DIRECT_URL` es la directa (sin `-pooler`), solo para
> migraciones.
>
> ⚠️ **Sin `&pgbouncer=true` al final.** Son dos cosas distintas: el pooler (el
> host `-pooler`) sí hace falta; el parámetro `pgbouncer=true` no. Ese parámetro
> obliga a Prisma a hacer varios viajes de red extra por consulta (~1000 ms en
> vez de ~180 ms). El pooler de Neon ya soporta prepared statements. La cadena
> queda así:
> `postgresql://usuario:clave@ep-xxxx-pooler.<región>.aws.neon.tech/neondb?sslmode=require`
> (ver "Rendimiento" en `backend/README.md`).

Se cargan en **Settings → Environment Variables** del proyecto, para
*Production*, *Preview* y *Development*. Nunca van al repositorio.

## Desplegar

Hay dos caminos. El recomendado para la entrega es el primero.

### A. Conectado a GitHub (deploy automático)

Requiere permiso de **admin** sobre `Luislfzt/sistema-de-repuestos`. Un
colaborador con permiso de `push` no puede: Vercel ni siquiera lista el
repositorio. Lo hace el dueño del repositorio desde
**Add New → Project → GitHub**.

Con esto, cada push despliega solo.

### B. Desde la máquina, con la CLI

No necesita permisos sobre el repositorio.

```bash
cd <raíz del proyecto>
npx vercel login
npx vercel deploy          # despliegue de prueba
npx vercel deploy --prod   # a producción
```

`.vercelignore` evita que `backend/.env` se suba. `frontend/.env` **sí** se
sube a propósito: no tiene secretos y Vite lo necesita en el build.

La contra: no hay despliegue automático al hacer push.

## Migraciones

Vercel no las corre. Antes del primer uso, desde una máquina con las
credenciales de Neon:

```bash
cd backend
DATABASE_URL="<cadena directa de Neon>" DIRECT_URL="<cadena directa de Neon>" npx prisma migrate deploy
```

Para los datos de demostración, `npm run seed` (sube fotos a Cloudinary, así que
necesita esas credenciales).

## Dominio

### 1. En Vercel

**Settings → Domains → Add** → `adeptusclaude.lat` y `www.adeptusclaude.lat`.
Vercel mostrará los registros DNS que espera.

### 2. En Cloudflare

Zona `adeptusclaude.lat` → **DNS → Records**:

| Tipo | Nombre | Contenido | Proxy |
|---|---|---|---|
| `A` | `@` | `76.76.21.21` | **DNS only** (nube gris) |
| `CNAME` | `www` | `cname.vercel-dns.com` | **DNS only** (nube gris) |

Usar los valores exactos que muestre Vercel: pueden cambiar.

**El proxy naranja hay que dejarlo desactivado al principio.** Con el proxy
activo, Cloudflare intercepta la validación del certificado y Vercel se queda en
"Invalid Configuration". Cuando Vercel dé el dominio por válido y emita el
certificado, se puede activar, y entonces en **SSL/TLS** hay que poner el modo
en **Full (strict)**; en *Flexible* se produce un bucle de redirecciones.

> La zona ya tiene un registro `A` para `experto.adeptusclaude.lat` apuntando a
> `169.58.97.170` (IBM Cloud), que es de otro servidor del equipo. No tocarlo.

## Protección del despliegue

El proyecto se creó con **Deployment Protection** activa (`vercel_authentication`):
las URLs piden iniciar sesión en Vercel, así que alguien de fuera no puede
abrirlas. Para una demostración pública hay que desactivarla en
**Settings → Deployment Protection**.

Mientras esté activa, para probar desde la terminal:

```bash
npx vercel curl https://repuestos-moviles-brown.vercel.app/api/health
```

## Comprobar

```bash
curl https://adeptusclaude.lat/api/health
```

Debe responder `{"ok":true,"zonas":5}`.

## Problemas frecuentes

| Síntoma | Causa |
|---|---|
| `The top-level properties ... cannot be used with services` | Claves de build fuera de `services` en `vercel.json`. |
| `FUNCTION_INVOCATION_FAILED` en `/api` | Falta alguna variable de entorno. Verlo con `npx vercel logs <url>`. |
| `Too many connections` en Neon | `DATABASE_URL` apunta al host directo: debe ser el host con `-pooler`. |
| La API funciona pero cada acción tarda varios segundos | `DATABASE_URL` tiene `&pgbouncer=true`: quitarlo. |
| Error al publicar con una foto grande (`FUNCTION_PAYLOAD_TOO_LARGE` o "Respuesta inválida del servidor") | Vercel no acepta peticiones de más de 4,5 MB. El navegador comprime la foto y la app rechaza las de más de 4 MB con un mensaje claro; si aparece, la compresión falló en ese navegador. |
| La URL pide iniciar sesión en Vercel | Deployment Protection activa. |
| El dominio queda en "Invalid Configuration" | Proxy de Cloudflare activo antes de emitir el certificado. |
| Vercel no encuentra el repositorio | Falta permiso de admin: ver opción B. |

## Lo que este montaje NO cubre

La consigna (UT5/UT6) menciona **contenedores, servidores y balanceo de carga**.
Vercel los administra de forma opaca: no hay un contenedor ni un servidor que el
equipo gestione, y el balanceo no se configura. Lo que sí se puede mostrar y
justificar es la parte de **UT5**: DNS propio en Cloudflare, CDN, certificados
TLS y proxy inverso.

Si se exige evidencia de contenedores o de un servidor administrado por el
equipo, conviene mirar qué corre en `experto.adeptusclaude.lat`, que es un
servidor propio, y consultarlo con el docente antes de dar el despliegue por
terminado.
