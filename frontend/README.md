# Frontend — RepuestoTech

Interfaz web del *Sistema Web de Gestión, Localización y Comercialización de Repuestos de
Celulares entre Técnicos*. Esta es la **versión de demostración**: funciona con datos ficticios
locales, sin backend.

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

Queda en `http://localhost:5173`.

```bash
npm run build     # compila a dist/
npm run preview   # sirve el build
```

## Cuentas de demostración

Cualquier contraseña es válida. Las dos cuentas permiten mostrar el flujo desde ambos lados:

| Correo | Papel en el demo |
|---|---|
| `carlos.mamani@demo.bo` | Vendedor (ElectroFix Express, La Cancha) |
| `roberto.vargas@demo.bo` | Comprador (MóvilServ Vargas, Av. Heroínas) |

El estado se guarda en `localStorage`. Para volver al punto inicial: **Reiniciar datos del demo**,
en el pie del menú lateral o en la pantalla de inicio de sesión.

## Pantallas incluidas

Inicio de sesión · Panel del técnico · Catálogo y búsqueda · Detalle de repuesto · Enviar
solicitud · Mapa de técnicos · Mi inventario · Registrar/editar repuesto · Solicitudes
recibidas y enviadas · Detalle de solicitud con coordinación y confirmación de entrega ·
Historial de operaciones · Detalle de operación · Centro de notificaciones.

Fuera del demo por ahora: recuperación de contraseña, registro de técnico, perfil comercial y
los tres paneles de administrador.

## Estructura

```
src/
├── components/ui.jsx      Componentes compartidos (Button, Card, Table, Modal, Badge…)
├── context/DemoContext    Estado y reglas de negocio. Única capa que toca los datos.
├── data/mockData.js       Datos ficticios (técnicos, publicaciones, solicitudes, operaciones)
├── layout/                Sidebar, Topbar y AppLayout
├── lib/format.js          Bolivianos, fechas, distancias y etiquetas de estado
└── pages/                 Una pantalla por archivo
```

## Conexión con la API

Todas las lecturas y escrituras pasan por `src/context/DemoContext.jsx`. Para conectar el
backend basta con reemplazar el cuerpo de esas funciones por llamadas `fetch`; las pantallas no
cambian.

Funciones que corresponden a endpoints: `iniciarSesion`, `crearPublicacion`,
`actualizarPublicacion`, `alternarEstadoPublicacion`, `crearSolicitud`, `responderSolicitud`,
`cancelarSolicitud`, `guardarCoordinacion`, `confirmarEntrega`, `marcarLeida`.

## Reglas de alcance respetadas

- El precio lo publica el vendedor; la negociación es presencial.
- No hay pasarela de pago: el pago ocurre fuera del sistema.
- No hay chat interno ni negociación digital de precio o cantidad.
- No se puede solicitar más unidades de las disponibles.
- Aceptar una solicitud reserva las unidades; rechazar o cancelar las libera.
- La entrega la confirma el vendedor; al confirmar se descuenta el inventario y se registra la
  operación.
- No hay seguimiento GPS del envío.

## Pendientes de confirmar con el equipo

Estos puntos aparecen en la interfaz pero **no están decididos**; conviene revisarlos con
Nicolás antes de fijar el modelo de datos:

1. **Plazo de expiración de las reservas.** No está implementado porque no se definió el tiempo.
2. **Precio final acordado presencialmente.** El demo solo guarda el precio publicado.
3. **Visibilidad del celular.** Hoy se muestra al aceptar la solicitud; falta confirmar la
   política.
4. **SKU y filtros en cascada marca → modelo.** Vienen del diseño de Stitch, no del documento de
   requisitos.
5. **Carga de fotografías.** La zona existe en el formulario pero está deshabilitada; depende
   del backend.
6. Calificaciones y reputación de técnicos: presentes en el mockup de Stitch, **no** implementadas
   por estar fuera del alcance acordado.
