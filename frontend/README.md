# Frontend — RepuestoTech

Interfaz web del *Sistema Web de Gestión, Localización y Comercialización de Repuestos de
Celulares entre Técnicos*. Consume la API REST real del backend (`../backend`) — ya no usa
datos ficticios ni `localStorage` para los datos del sistema.

## Stack

- React 19 + Vite
- React Router 6
- Tailwind CSS 3 (tokens del sistema de diseño exportado de Stitch)
- Leaflet + OpenStreetMap (`react-leaflet`)

## Ejecutar

```bash
npm install
npm run dev
```

Queda en `http://localhost:5173`. Necesita el backend corriendo en paralelo **en la misma
máquina** (ver `../backend/README.md`). Si el backend no está corriendo, o no arrancó por
falta de `backend/.env`, todas las pantallas muestran "No se pudo conectar con el servidor".

El frontend llama a `/api` (variable `VITE_API_URL` en `.env`) y Vite reenvía esas peticiones
al backend en `localhost:4000` (proxy en `vite.config.js`). Por eso:

- **Otros dispositivos de la misma red** (un celular, otra PC) pueden abrir la app en
  `http://<IP-de-esta-PC>:5173`. Vite muestra esa dirección como `Network:` al arrancar. Si
  no carga, revisa que el Firewall de Windows permita Node.js en redes privadas.
- Para apuntar a un backend en otro servidor (por ejemplo, uno ya desplegado), define
  `VITE_API_URL=https://ese-servidor/api` en `.env.local`.

```bash
npm run build     # compila a dist/
npm run preview   # sirve el build
```

## Cuentas de demostración

Contraseña de los técnicos: `demo1234` (cuentas reales, creadas por el seed del backend). La
del administrador no se publica: pídela a quien administra el proyecto.

| Correo | Papel en el demo |
|---|---|
| `carlos.mamani@demo.bo` | Vendedor (ElectroFix Express, La Cancha) |
| `roberto.vargas@demo.bo` | Comprador (MóvilServ Vargas, Av. Heroínas) |
| `admin@repuestosmoviles.bo` | Administrador (entra directo al panel `/admin`) |

La lista completa de cuentas está en `../backend/README.md`.

La sesión se guarda como un token JWT en `localStorage` (no los datos del sistema — esos
siempre se leen de la API). Cerrar sesión o que el token expire borra ese token; los datos
reales quedan intactos en la base.

## Pantallas incluidas

**Públicas (sin sesión)**: Inicio de sesión · Registro de técnico (`/registro`, con la
ubicación del taller marcada en un mapa) · Recuperar contraseña (`/olvide-password`) ·
Restablecer contraseña (`/restablecer?token=...`).

**Técnico**: Panel del técnico · Catálogo y búsqueda · Detalle de repuesto · Enviar
solicitud · Mapa de técnicos · Perfil público de un técnico · Mi inventario · Registrar/editar
repuesto (con foto obligatoria) · Solicitudes recibidas y enviadas · Detalle de solicitud con
coordinación y confirmación de entrega · Historial de operaciones · Detalle de operación
(con calificación de la otra parte) · Centro de notificaciones.

**Administrador** (`/admin`): Reportes · Técnicos (activar/suspender, con su reputación) ·
Categorías · Publicaciones (moderación) · Solicitudes · Operaciones · Calificaciones
(ocultar comentarios ofensivos).

### Calificaciones y reputación

- En el **detalle de una operación finalizada**, cada participante califica al otro con 1 a
  5 estrellas y un comentario opcional. Es definitiva. En el historial de operaciones, las
  que faltan calificar llevan la marca **Por calificar**.
- La **reputación** (★ 4.6 (12)) aparece junto al técnico en el catálogo, el detalle del
  repuesto, el mapa y el detalle de la operación. El **perfil del técnico** muestra el
  promedio y los comentarios recibidos, indicando si fueron "como vendedor" o "como
  comprador".
- Los componentes visuales están en `components/ui.jsx`: `Estrellas`, `Reputacion` y
  `SelectorEstrellas`.

`App.jsx` elige el árbol de rutas según la sesión: sin usuario solo existen las rutas
públicas, y cualquier otra URL muestra el login; con rol `admin` se usa el panel de
administración; con rol `tecnico`, la app del técnico.

### Pantalla de carga y fotos

- Las acciones que esperan al servidor (iniciar sesión, publicar, solicitar, aceptar,
  confirmar entrega, calificar, acciones del admin…) muestran un **panel centrado**
  (`components/PantallaCarga.jsx`) con:
  - un anillo animado, que muestra el **% real** cuando se sube una foto;
  - los **pasos** de la acción, que se marcan a medida que avanzan;
  - un aviso si la conexión va lenta (más de 8 s).

  Solo aparece si la acción tarda más de 250 ms, y mientras está activo bloquea los clics
  para evitar dobles envíos. Respeta la preferencia del sistema de reducir el movimiento.
- Para usarlo en una acción nueva, envuélvela en el contexto con
  `conCarga({ titulo, pasos }, async (ctl) => …)`, donde `ctl.paso(i)`, `ctl.detalle(i, texto)`
  y `ctl.progreso(pct)` actualizan el panel.
- **Las fotos se optimizan en el navegador antes de subirse** (`lib/imagen.js`: lado mayor de
  1600 px, JPEG al 82 %). El panel muestra la reducción, por ejemplo "3,2 MB → 250 KB".

### Notificaciones

- **Se cargan por páginas de 20**, con el botón "Cargar más", y no todo el historial. La
  revisión cada 30 s solo pide los avisos nuevos. El contador de la campana viene del
  servidor.
- Las pestañas "Todas" y "Sin leer" paginan cada una en el servidor. Un aviso marcado como
  leído dentro de "Sin leer" queda visible, ya como leído, para que la lista no salte.
- Marcar como leída se ve al instante y se revierte si el servidor falla.
- **Animaciones:**
  - La campana se sacude al llegar un aviso y el contador aparece con un rebote.
  - El menú de la campana se despliega con animación.
  - Los avisos entran en cascada y los no leídos tienen una franja y un punto que late.
  - El indicador de pestaña se desliza entre "Todas" y "Sin leer".
- El administrador ya no consulta notificaciones (antes recibía un 403 cada 30 s).

### Recuperación de contraseña

1. En el login, "¿Olvidaste tu contraseña?" lleva a `/olvide-password`.
2. Se ingresa el correo y el backend genera un enlace válido por 1 hora.
3. En `/restablecer?token=...` se elige la contraseña nueva (mínimo 8 caracteres). Al
   guardarla, la sesión se inicia automáticamente.

> En la versión de demostración el enlace **no se envía por correo**: se muestra en la misma
> pantalla (y en la consola del backend). Ver la advertencia en `../backend/README.md`.

## Estructura

```
src/
├── components/ui.jsx      Componentes compartidos (Button, Card, Table, Modal, Badge…)
├── context/DemoContext    Adaptador entre la API real y lo que esperan las pantallas.
│                          Única capa que toca los datos — ver "Conexión con la API".
├── data/mockData.js       Solo taxonomía de marcas/modelos (lo único sin tabla propia)
├── layout/                Sidebar, Topbar y AppLayout (técnico);
│                          AdminSidebar y AdminLayout (administrador)
├── lib/
│   ├── api.js             Cliente HTTP (fetch), manejo de token JWT y URLs de imágenes
│   ├── format.js          Bolivianos, fechas, distancias y etiquetas de estado
│   └── movimiento.js
└── pages/                 Una pantalla por archivo
    └── admin/             Pantallas del panel de administrador
```

## Conexión con la API

Todas las lecturas y escrituras pasan por `src/context/DemoContext.jsx`, que llama a la API
real (`src/lib/api.js`) y traduce la forma de sus respuestas a la que ya esperaban las
pantallas (por ejemplo, arma `coords: [lat, lng]` a partir de los campos sueltos que devuelve
el backend). Las pantallas no le hablan a la API directamente, solo a este contexto —
mantenerlo así facilita seguir iterando sin tocar cada pantalla una por una.

El nombre `DemoContext` quedó de la etapa en que era datos simulados; hoy es simplemente la
capa de datos de la app.

## Reglas de alcance respetadas

- El precio lo publica el vendedor; puede marcarse como negociable. La negociación final es
  presencial.
- No hay pasarela de pago: el pago ocurre fuera del sistema.
- No hay chat interno ni negociación digital de precio o cantidad.
- No se puede solicitar más unidades de las disponibles — validado también en el backend con
  una transacción atómica, para que dos aceptaciones simultáneas no sobrevendan.
- Aceptar una solicitud reserva las unidades; rechazar o cancelar las libera.
- La entrega la confirma el vendedor; al confirmar se descuenta el inventario y se registra la
  operación. No se pide un punto de entrega libre: siempre es en el taller del vendedor.
- No se puede coordinar una entrega con fecha u hora ya pasada.
- No hay seguimiento GPS del envío.
