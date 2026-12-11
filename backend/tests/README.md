# Pruebas del backend

Pruebas de la API con **Vitest** + **Supertest**. Llaman a la app de Express en memoria (sin
levantar un servidor ni ocupar puertos) y usan una base de datos real.

```bash
cd backend
npm test             # corre todas una vez
npm run test:watch   # se vuelven a correr al guardar un archivo
```

Desde la raíz del proyecto, `npm test` hace lo mismo.

## Qué cubren (103 pruebas)

| Archivo | Qué prueba |
|---|---|
| `auth.recuperacion.test.js` | Recuperación de contraseña: token de un solo uso, vencimiento, cuentas suspendidas, inicio de sesión automático. |
| `sesion.test.js` | Sesión en memoria: suspender o reactivar se aplica al instante; tokens inválidos. |
| `flujo-compra.test.js` | Publicar con foto → solicitar → aceptar (reserva de stock) → coordinar → confirmar (descuenta inventario) → calificar; códigos `SOL`/`OP`. |
| `calificaciones.test.js` | Validaciones, permisos, reputación, moderación del admin, restricciones `CHECK` de la base. |
| `notificaciones.test.js` | Paginación por cursor (con fechas empatadas), "Sin leer", revisión de nuevas, contadores, aislamiento entre técnicos. |

## La base de datos de pruebas

Las pruebas **crean y borran datos de verdad**. Por seguridad, se niegan a correr si no se
les indica qué base usar.

### Opción recomendada: una rama de Neon solo para pruebas

Una rama de Neon es una copia aislada de la base: lo que hagan las pruebas ahí no toca los
datos del equipo, y en el plan gratuito no cuesta nada.

1. En [console.neon.tech](https://console.neon.tech), entra al proyecto → **Branches** →
   **Create branch**, a partir de `main`. Ponle un nombre como `pruebas`.
2. Copia la cadena de conexión **pooled** de esa rama y agrégala a tu `backend/.env` (sin
   `&pgbouncer=true`):
   ```
   TEST_DATABASE_URL="postgresql://...-pooler.../neondb?sslmode=require"
   ```
3. `npm test`.

Cuando alguien agregue una migración nueva, hay que aplicarla también a la rama de pruebas.
Usa la cadena **directa** (sin `-pooler`) de la rama:
```bash
DATABASE_URL="<directa de la rama>" DIRECT_URL="<directa de la rama>" npx prisma migrate deploy
```

### Opción rápida: la base compartida

```bash
PRUEBAS_EN_BASE_COMPARTIDA=1 npm test
```

Los datos de prueba llevan el prefijo `prueba-` y se borran al terminar, incluso si una
prueba falla. Mientras corren, conviven con los datos reales.

## Detalles

- **Cada archivo es independiente**: crea su propia zona, categoría, técnicos y admin (clase
  `Escenario` en `helpers.js`) y no depende del seed.
- **Cloudinary está simulado** (`setup/entorno.js`): publicar con foto no sube nada real.
- Las pruebas corren en serie y tardan unos 2–3 minutos, porque la base está en otra región
  (~200 ms por consulta). Con una base cercana tardarían mucho menos.
- Para agregar una prueba: crea `tests/<tema>.test.js`, arma un `Escenario` en `beforeAll` y
  llama a `esc.limpiar()` en `afterAll`.
