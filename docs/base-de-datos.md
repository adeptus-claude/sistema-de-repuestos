# Base de datos: modelo, verificación y API

Tarea #16 (Backend y DBA). Pedro Chucamani hizo el diagrama, el
SQL, el ensayo local y las primeras pruebas de la API. Luis Zurita hizo la
ejecución y la verificación en Neon, y el inicio de sesión con token.

## Resumen

| Parte | Estado | Evidencia |
|---|---|---|
| A. Diagrama en dbdiagram.io | Hecho | `evidencias/base-datos/01-diagrama-dbdiagram.jpg` |
| A. SQL del modelo (DDL) | Hecho | `evidencias/base-datos/02-esquema-exportado.sql` |
| B. Ejecutar en Neon (`modelado_dbdiagram`) | Hecho: 9 / 18 / 7 / 2 | sección 4.2 del informe |
| B. Ensayo previo en PostgreSQL 17 local | Hecho: 9 / 18 / 7 / 2 | `evidencias/base-datos/03-verificacion-ensayo-local.txt` |
| C. La base rechaza datos inválidos | Hecho en el ensayo local y en Neon | ver abajo |
| D. API: salud y ruta protegida | Hecho | ver abajo |
| D. API: inicio de sesión con token | Hecho | ver abajo |

## A. Del DBML al diagrama y al SQL

El modelo está en `docs/modelo/esquema.dbml`: 9 tablas, 7 enumerados, 18 llaves
foráneas y 2 reglas CHECK. Se pegó tal cual en el editor de dbdiagram.io (sin el
botón *Import*, que espera SQL) y se ordenó de izquierda a derecha para que se vean
todas las relaciones.

El SQL de `02-esquema-exportado.sql` se generó con `dbml2sql` de `@dbml/cli`, la
herramienta oficial de DBML, que usa la misma librería que el botón
*Export → PostgreSQL* de dbdiagram.io. Contiene exactamente 9 `CREATE TABLE`,
7 `CREATE TYPE`, 18 `FOREIGN KEY` y 2 `CHECK`.

## B. Verificación del esquema

Sin acceso a Neon todavía, el SQL se probó primero en una base PostgreSQL 17
local (Docker), llamada igual que la de la guía: `modelado_nicolas`. Después se
corrió `docs/modelo/verificacion.sql`. Los cuatro resultados coinciden con la
guía:

| Consulta | Esperado | Obtenido | Qué demuestra |
|---|---|---|---|
| 1. Tablas | 9 | 9 | Se crearon todas las tablas del modelo |
| 2. Llaves foráneas | 18 | 18 | Todas las relaciones, con su cardinalidad |
| 3. Enumerados | 7 | 7 | Los tipos con valores fijos, como los estados |
| 4. Reglas CHECK | 2 | 2 | Las reglas de las calificaciones |

En Neon se usó la base `modelado_dbdiagram`, separada de `neondb`, que es la base
real de la aplicación. La verificación se repitió el 10/12/2026 con el mismo
resultado: 9 / 18 / 7 / 2.

## C. La base se defiende

Las dos inserciones de la guía fallan, y eso es lo correcto:

```
INSERT INTO "Publicacion" ... 'no-existe' ...
ERROR:  insert or update on table "Publicacion" violates foreign key constraint "Publicacion_tecnicoId_fkey"
DETAIL:  Key (tecnicoId)=(no-existe) is not present in table "Tecnico".

INSERT INTO "Calificacion" ... estrellas = 9
ERROR:  new row for relation "Calificacion" violates check constraint "Calificacion_estrellas_rango"
```

La primera la rechaza la llave foránea: no se puede publicar a nombre de un
técnico que no existe. La segunda la rechaza la regla CHECK: las estrellas van de
1 a 5.

En Neon (10/12/2026) se repitieron las dos, más una calificación de alguien a sí
mismo. La base rechazó las tres (códigos 23503, 23514 y 23514) y no guardó nada.

## D. La API responde

| Petición | Esperado | Obtenido |
|---|---|---|
| `GET https://adeptusclaude.lat/api/health` | 200, `"ok": true` | 200, `{"ok":true,"zonas":5}` |
| `GET https://adeptusclaude.lat/api/publicaciones` sin token | 401 | 401, `{"ok":false,"error":"Token no proporcionado."}` |
| `POST https://adeptusclaude.lat/api/auth/login` | 200 con token | 200, devuelve el token |
| `GET https://adeptusclaude.lat/api/publicaciones` con token | 200 | 200, devuelve el catálogo |

Las dos últimas se probaron por consola el 10/12/2026 contra
`https://api.adeptusclaude.lat/api`, con la cuenta demo `carlos.mamani@demo.bo`.

## Las relaciones del modelo, explicadas

### Dos relaciones 1:1

En una relación 1:1, la llave foránea además es **única**: cada registro de un
lado se corresponde con a lo sumo uno del otro.

- **`Usuario` – `Tecnico`** (`Tecnico.usuarioId`, única). `Usuario` guarda las
  credenciales y el rol; `Tecnico` guarda el perfil comercial: taller, zona y
  ubicación. Cada técnico tiene una sola cuenta y cada cuenta, como máximo, un
  perfil de técnico. El administrador tiene cuenta pero no perfil.
- **`Solicitud` – `Operacion`** (`Operacion.solicitudId`, única). Una solicitud
  aceptada se convierte en una sola operación cuando el vendedor confirma la
  entrega. Una solicitud nunca genera dos operaciones.

### Una relación 1:N

- **`Tecnico` – `Publicacion`** (`Publicacion.tecnicoId`). Un técnico publica
  muchos repuestos, y cada publicación pertenece a un único técnico. Como la
  columna no es única, puede repetirse en muchas filas. La regla de borrado es
  `RESTRICT`: no se puede borrar un técnico que tenga publicaciones.

### Una regla CHECK

- **`Calificacion_estrellas_rango`**: `"estrellas" BETWEEN 1 AND 5`. La base
  rechaza cualquier calificación fuera de ese rango aunque la aplicación tuviera
  un error, como se vio en la parte C. La otra regla,
  `Calificacion_no_autocalificar`, impide que alguien se califique a sí mismo
  (`"autorId" <> "calificadoId"`).
