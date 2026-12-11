# Despliegue en Vercel con dominio propio

Guía para publicar RepuestoTech en `adeptusclaude.lat`, con el dominio
gestionado desde Cloudflare y la aplicación alojada en Vercel.

Estado al 10 de diciembre: producción funcionando en <https://adeptusclaude.lat>
(proyecto de Vercel `adeptusclaude/repuestos-moviles`, plan Hobby). La API
responde en `/api/health` con `{"ok":true,"zonas":5}`.

## Configuración final

| Dirección | Dónde corre | Qué sirve |
|---|---|---|
| `www.adeptusclaude.lat` | Cloudflare Pages (lo publica Luis) | Frontend. Llama a la API en `https://api.adeptusclaude.lat/api`. |
| `api.adeptusclaude.lat` | Vercel | API (servicio `backend`). Subdominio propio, como pide la guía. |
| `adeptusclaude.lat` | Vercel | Frontend y API en el mismo origen (montaje original). |

El backend usa `cors()` sin restricciones, así que el frontend de Pages puede
llamar a `api.adeptusclaude.lat` desde otro origen sin cambios en el código.
En Pages, el build necesita `VITE_API_URL=https://api.adeptusclaude.lat/api`;
en Vercel se mantiene `VITE_API_URL=/api` (`frontend/.env`).

## Cómo queda montado en Vercel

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

Requiere permiso de **admin** sobre `adeptus-claude/sistema-de-repuestos`. Un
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

> ⚠️ **En el plan Hobby, Vercel revisa quién es el autor del último commit.** Si
> no es miembro del equipo de Vercel, bloquea el despliegue con
> `DEPLOYMENT_BLOCKED` / `TEAM_ACCESS_REQUIRED`, aunque quien lo lance desde la
> CLI sí sea miembro. Hobby no admite colaboradores: el equipo `adeptusclaude`
> tiene un solo miembro. Ver "Registro del 10 de diciembre".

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

**Settings → Domains → Add**, o desde la terminal:

```bash
npx vercel domains add api.adeptusclaude.lat repuestos-moviles --scope adeptusclaude
npx vercel domains verify api.adeptusclaude.lat --scope adeptusclaude   # muestra el registro que pide
```

El dominio raíz ya está verificado para el equipo, así que **no hace falta
registro TXT**: basta con el CNAME.

### 2. En Cloudflare

Zona `adeptusclaude.lat` → **DNS → Records**:

| Tipo | Nombre | Contenido | Proxy |
|---|---|---|---|
| `CNAME` | `@` | (el que indicó Vercel; Cloudflare lo aplana y se resuelve a `64.29.17.1` y `216.198.79.1`) | **DNS only** (nube gris) |
| `CNAME` | `api` | `12f87cf8b5529626.vercel-dns-017.com` | **DNS only** (nube gris) |
| (lo define Luis) | `www` | Cloudflare Pages | — |

Los valores son los que mostró Vercel el 10 de diciembre. Si se vuelve a
agregar el dominio, usar los que muestre en ese momento: pueden cambiar.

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
curl https://api.adeptusclaude.lat/api/health
```

Las dos deben responder `{"ok":true,"zonas":5}`.

Para comprobar el DNS, el servidor y el certificado:

```bash
dig +short NS adeptusclaude.lat          # isla / jake.ns.cloudflare.com
dig +short api.adeptusclaude.lat         # debe llegar a Vercel
curl -I https://api.adeptusclaude.lat/api/health   # server: Vercel
```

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
| El DNS es válido pero HTTPS no abre (`certificate_missing`) | Emitir el certificado: `npx vercel certs issue <dominio> --scope adeptusclaude`. |
| Vercel no encuentra el repositorio | Falta permiso de admin: ver opción B. |
| `DEPLOYMENT_BLOCKED` / `TEAM_ACCESS_REQUIRED` al desplegar | El autor del último commit no es miembro del equipo de Vercel. En Hobby solo puede haber un miembro: ver "Registro del 10 de diciembre". |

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

## Registro del 10 de diciembre

Lo que se hizo para la tarea #17, con el resultado real de cada paso.

1. **Enlace del proyecto.** `npx vercel link --project repuestos-moviles
   --scope adeptusclaude` desde `main` (commit `b28ac68`). La CLI crea un
   `.env.local` con un token de Vercel que `.vercelignore` no excluye; se borró
   antes de desplegar para que no se subiera.
2. **Redespliegue.** Desde `main`, `npx vercel deploy --prod` respondió
   `DEPLOYMENT_BLOCKED` (`TEAM_ACCESS_REQUIRED`): el último commit de `main` es
   un merge de Luis, que no es miembro del equipo de Vercel, y el plan Hobby no
   admite colaboradores. Se desplegó entonces desde la rama
   `tarea/pedro-vercel`, cuyo último commit es de Pedro (miembro del equipo) y
   que tiene el mismo código que `main` más este documento. Resultado: despliegue
   `repuestos-moviles-jr12p8mwg` en estado *Ready*, asignado a
   `adeptusclaude.lat` y `api.adeptusclaude.lat`. Comprobación: el frontend
   publicado ya no contiene la cuenta del administrador
   (`admin@repuestosmoviles.bo`), que se quitó en "Proteger la cuenta del
   administrador"; `/api/health` responde `{"ok":true,"zonas":5}`.
   Mientras el plan siga en Hobby, cada redespliegue tiene que salir de un
   commit de Pedro.
3. **`DATABASE_URL`.** Las seis variables de producción (`DATABASE_URL`,
   `DIRECT_URL`, `JWT_SECRET` y las tres de Cloudinary) están marcadas como
   *Sensitive*: Vercel no permite volver a leer su valor, ni en el panel ni con
   la CLI. Por eso se comprobó por el síntoma: con la conexión reutilizada,
   `/api/health` (que hace un `count` en la base) responde en **~255 ms**,
   incluido el viaje a São Paulo. Con `&pgbouncer=true` cada consulta tarda
   cerca de un segundo, así que la cadena actual no lleva ese parámetro. No se
   cambió nada.
4. **Dominio de la API.** Se agregó `api.adeptusclaude.lat` al proyecto. Vercel
   pide un único registro: `CNAME api → 12f87cf8b5529626.vercel-dns-017.com`,
   con la nube gris. No pide TXT. Luis creó el registro; Vercel validó el
   DNS pero no emitió el certificado solo (`certificate_missing`), así que se
   emitió con `npx vercel certs issue api.adeptusclaude.lat --scope
   adeptusclaude`. Resultado: dominio válido, certificado de Let's Encrypt y
   `https://api.adeptusclaude.lat/api/health` → `{"ok":true,"zonas":5}`.
5. **`www` en Cloudflare Pages (11 de diciembre).** Con sesión iniciada con
   la cuenta demo de técnico, recorriendo inicio, catálogo, mapa y solicitudes,
   el frontend de `www.adeptusclaude.lat` hace todas sus peticiones de datos a
   `api.adeptusclaude.lat` y todas responden 200: `auth/me`, `zonas`,
   `categorias`, `tecnicos`, `publicaciones`, `publicaciones/mias`,
   `solicitudes`, `operaciones` y `notificaciones` (entre 244 y 534 ms).
6. **11 de diciembre: despliegue del PR #36** (`feature/flujo-entrega`), a
   pedido de Luis y antes de unirlo a `main`. El PR no cambia la base ni agrega
   variables de entorno, y la rama ya contiene todo lo que hay en `main`. Como
   el último commit es de Luis, se desplegó desde una rama local con este
   registro como último commit (de Pedro, miembro del equipo de Vercel).

