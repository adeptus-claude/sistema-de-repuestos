# Modelado en dbdiagram.io y ejecución en Neon

Entrega del punto 5: modelar el esquema relacional en **DBML**, validar llaves foráneas y
cardinalidades, exportar el DDL para PostgreSQL y ejecutarlo con **Run SQL** en Neon.

| Archivo | Qué es |
|---|---|
| `esquema.dbml` | El modelo completo, para pegar en dbdiagram.io |
| `verificacion.sql` | Consultas para comprobar en Neon lo que se creó |

El DBML es **el mismo esquema que usa la app** (`backend/prisma/schema.prisma`): mismos
nombres, tipos, índices y reglas de borrado. No es un modelo aparte.

## El modelo

**9 tablas · 7 enums · 18 llaves foráneas · 2 restricciones CHECK**

| Relación | Cardinalidad |
|---|---|
| Usuario – Tecnico | **1:1** (`Tecnico.usuarioId` es único; el admin no tiene técnico) |
| Zona – Tecnico | 1:N |
| Tecnico – Publicacion | 1:N |
| Categoria – Publicacion | 1:N |
| Publicacion – Solicitud | 1:N |
| Tecnico – Solicitud (comprador y vendedor) | 1:N, dos veces |
| Solicitud – Operacion | **1:1** (`Operacion.solicitudId` es único) |
| Publicacion – Operacion | 1:N |
| Tecnico – Operacion (comprador, vendedor, confirmó) | 1:N, tres veces |
| Tecnico – Notificacion | 1:N |
| Solicitud – Notificacion · Operacion – Notificacion | 1:N, opcionales |
| Operacion – Calificacion | 1:N (máximo 2: una por participante) |
| Tecnico – Calificacion (autor y calificado) | 1:N, dos veces |

### Lo que encontró la validación de llaves foráneas

Al revisar el modelo aparecieron tres columnas que guardaban referencias **sin que la base
las validara**. Se corrigieron en la base real (migración `integridad_referencial`, con
pruebas en `backend/tests/integridad.test.js`):

1. `Notificacion.refSolicitudId` y `refOperacionId`: eran texto suelto y ahora son llaves
   foráneas. Si se borra la solicitud u operación, el aviso se conserva con la referencia
   en `null`.
2. `Operacion.confirmadaPorId`: ahora es llave foránea hacia `Tecnico`.
3. `Operacion.estado`: era texto libre (la base aceptaba cualquier palabra) y ahora es el
   enum `EstadoOperacion`.

Así se pasó de 15 a **18 llaves foráneas**.

## Paso a paso

### 1. Modelar en dbdiagram.io
1. Entra a [dbdiagram.io](https://dbdiagram.io) → **Create your diagram**.
2. Borra el ejemplo y pega todo el contenido de `esquema.dbml`.
3. Revisa el diagrama: las líneas **1:1** (Usuario–Tecnico, Solicitud–Operacion) se
   dibujan distinto de las **1:N**.
4. 📸 **Captura del diagrama completo.**

> Si dbdiagram marca error en el bloque `checks { ... }` de `Calificacion`, bórralo y
> agrega estas dos líneas al final del SQL exportado (paso 2):
> ```sql
> ALTER TABLE "Calificacion" ADD CONSTRAINT "Calificacion_estrellas_rango" CHECK ("estrellas" BETWEEN 1 AND 5);
> ALTER TABLE "Calificacion" ADD CONSTRAINT "Calificacion_no_autocalificar" CHECK ("autorId" <> "calificadoId");
> ```

### 2. Exportar el DDL
**Export → PostgreSQL**. Guarda el archivo como `docs/modelo/esquema-export.sql`.

Antes de ejecutarlo, revisa que las dos relaciones 1:1 tengan la llave foránea en la tabla
correcta. Tienen que verse así:
```sql
ALTER TABLE "Tecnico" ADD FOREIGN KEY ("usuarioId") REFERENCES "Usuario" ("id") ...
ALTER TABLE "Operacion" ADD FOREIGN KEY ("solicitudId") REFERENCES "Solicitud" ("id") ...
```
Si salen al revés (`"Usuario" ... REFERENCES "Tecnico"`), el modelo obligaría a que todo
usuario sea técnico y toda solicitud tenga una operación. En una relación `-`, dbdiagram
pone la llave foránea en la tabla de la derecha.

### 3. Ejecutar en Neon, en una base aparte

> ⚠️ **No lo ejecutes en la base `neondb`.** Esa es la de la app: ya tiene estas tablas con
> datos reales, así que el script fallaría. Y si se "arregla" con `DROP TABLE`, borraría
> todo y rompería la app.

1. En [console.neon.tech](https://console.neon.tech), abre el proyecto → **Databases** →
   **New database** → nombre: `modelado_dbdiagram`.
2. Abre **SQL Editor** y, arriba, elige la base **`modelado_dbdiagram`**.
3. Pega el SQL exportado → **Run**.
4. 📸 **Captura del resultado exitoso.**

### 4. Verificar
En el mismo SQL Editor (misma base), ejecuta `verificacion.sql`. Debe mostrar **9 tablas,
18 llaves foráneas** (con su cardinalidad 1:1 o N:1 y su regla de borrado), **7 enums** y
**2 CHECK**.

📸 **Captura de la consulta de llaves foráneas.**

Para comprobar que el modelo es **idéntico** al de la app, también se puede comparar con
Prisma usando la cadena de conexión de `modelado_dbdiagram`. Si no imprime nada, el
diagrama y la base de la app son iguales:

```bash
cd backend
npx prisma migrate diff --from-url "<conexión de modelado_dbdiagram>" --to-schema-datamodel prisma/schema.prisma --script
```

## Decisiones del modelo

- **Nombres como en la base real** (`Usuario`, `creadoEn`) y no en `snake_case` como el
  ejemplo de la consigna: así el modelo es el de la app y se puede verificar que coincide.
- **Rol como enum** (`tecnico` / `admin`) y no como tabla `roles`: con dos roles fijos es
  más simple. Ambas formas son válidas.
- **Ids `text` sin valor por defecto**: los UUID los genera la app (Prisma), no la base.
- **`numero` serial** en Solicitud y Operacion: el código visible `SOL-0042` / `OP-0017`.
  El id interno (UUID) se mantiene en las URLs porque no se puede adivinar.
