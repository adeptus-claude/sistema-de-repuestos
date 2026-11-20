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
cp .env .env.local   # opcional: solo si necesitas apuntar a otro backend que no sea localhost:4000
npm run dev
```

Queda en `http://localhost:5173`. Necesita el backend corriendo en paralelo (ver
`../backend/README.md`) — por defecto se conecta a `http://localhost:4000/api`
(variable `VITE_API_URL` en `.env`).

```bash
npm run build     # compila a dist/
npm run preview   # sirve el build
```

## Cuentas de demostración

Contraseña para todas: `demo1234` (cuentas reales, creadas por el seed del backend).

| Correo | Papel en el demo |
|---|---|
| `carlos.mamani@demo.bo` | Vendedor (ElectroFix Express, La Cancha) |
| `roberto.vargas@demo.bo` | Comprador (MóvilServ Vargas, Av. Heroínas) |

La sesión se guarda como un token JWT en `localStorage` (no los datos del sistema — esos
siempre se leen de la API). Cerrar sesión o que el token expire borra ese token; los datos
reales quedan intactos en la base.

## Pantallas incluidas

Inicio de sesión · Panel del técnico · Catálogo y búsqueda · Detalle de repuesto · Enviar
solicitud · Mapa de técnicos · Perfil público de un técnico · Mi inventario · Registrar/editar
repuesto (con foto obligatoria) · Solicitudes recibidas y enviadas · Detalle de solicitud con
coordinación y confirmación de entrega · Historial de operaciones · Detalle de operación ·
Centro de notificaciones.

Fuera de alcance por ahora: registro público de técnico (las cuentas se crean por backend/seed
o, a futuro, por un panel de administrador), recuperación de contraseña, y los paneles de
administrador en sí.

## Estructura

```
src/
├── components/ui.jsx      Componentes compartidos (Button, Card, Table, Modal, Badge…)
├── context/DemoContext    Adaptador entre la API real y lo que esperan las pantallas.
│                          Única capa que toca los datos — ver "Conexión con la API".
├── data/mockData.js       Solo taxonomía de marcas/modelos (lo único sin tabla propia)
├── layout/                Sidebar, Topbar y AppLayout
├── lib/
│   ├── api.js             Cliente HTTP (fetch), manejo de token JWT y URLs de imágenes
│   ├── format.js          Bolivianos, fechas, distancias y etiquetas de estado
│   └── movimiento.js
└── pages/                 Una pantalla por archivo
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
