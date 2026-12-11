# Avances — RepuestoTech (Examen Final UT5 y UT6)

**Equipo:** Grupo 3, ADEPTUS CLAUDE · **Actualizado:** 10 de diciembre de 2026
**Cierre del examen:** viernes 11 de diciembre de 2026, 23:59
**Tablero:** <https://github.com/orgs/adeptus-claude/projects/1>

## Resumen

| Parte del examen | Estado |
|---|---|
| Aplicación (frontend, API y base de datos) | ✅ Terminada y en línea |
| Modelado en dbdiagram.io y ejecución en Neon | ✅ Hecho |
| Repositorio en una organización | ✅ Hecho |
| Subdominio `api.adeptusclaude.lat` | ✅ Hecho |
| Frontend en Cloudflare Pages (`www`) | ✅ Hecho |
| Proxy (nube naranja), WAF y SSL Full (estricto) | ✅ Hecho |
| Informe en PDF | ✅ Completo; falta que el equipo lo revise |
| Script SQL | ✅ Listo |
| Cuestionario en Moodle | ⬜ Falta |

## ✅ Realizado

### Aplicación

- [x] Catálogo, inventario, mapa, solicitudes, operaciones y panel de administrador
- [x] Registro de técnicos y recuperación de contraseña (PR #6)
- [x] Arranque en clones nuevos y acceso desde la red local (PR #7)
- [x] Backend y frontend con un solo `npm run dev` (PR #8)
- [x] Calificaciones y reputación (PR #9)
- [x] Rendimiento, pantalla de carga y códigos SOL / OP (PR #10)
- [x] Notificaciones paginadas (PR #11)
- [x] Pruebas automáticas de la API (PR #12); hoy son 71
- [x] Configuración de Vercel y ajustes de seguridad (PR #14)

### Base de datos

- [x] Modelo en DBML: `docs/modelo/esquema.dbml` (PR #13, corregido en el #14)
- [x] Tres referencias sin control convertidas en llaves foráneas (PR #13)
- [x] SQL exportado y ejecutado en Neon, en la base `modelado_dbdiagram`
- [x] Verificación: 9 tablas, 18 llaves foráneas, 7 enums y 2 CHECK

### Infraestructura

- [x] Dominio `adeptusclaude.lat` con los nameservers de Cloudflare
- [x] Aplicación en línea en <https://adeptusclaude.lat>
- [x] API conectada a Neon: <https://adeptusclaude.lat/api/health>
- [x] Registro TXT con SPF
- [x] Repositorio transferido a la organización `adeptus-claude`
- [x] Tablero con una tarea por integrante
- [x] Nuevo despliegue en Vercel con la versión de `main` (Pedro, PR #20)
- [x] `api.adeptusclaude.lat` agregado en Vercel (Pedro, PR #20)
- [x] Capturas del despliegue y de `DATABASE_URL` puestas en el informe
- [x] Registros `api`, `www` y `_dmarc` en Cloudflare (Luis)
- [x] Frontend en Cloudflare Pages, conectado a GitHub (Luis)
- [x] Nube naranja en `www` y `api`, regla WAF y SSL Full (strict) (Luis)
- [x] Auditoría por consola y capturas en el informe (Luis)

## ⬜ Pendiente

- [x] Cambiar la clave del administrador
- [x] Unir los PR #20 y #21
- [x] Repositorio y tablero públicos
- [x] Katerine: 12 pruebas del sitio y la API, 11 pasan (tarea #18, PR #24)
- [x] Corregir el ancho de Inicio en el celular (error #23)
- [x] Corregir las observaciones de Katerine: perfil propio (#25), buscador (#27, #28, #29) y cuadros de Mi inventario (#31)
- [x] Publicar las correcciones en `main`
- [ ] Comprobar Inicio en el celular real (#23)
- [x] Modelo verificado en Neon y pruebas de la base (tarea #16, Pedro y Luis)
- [ ] Cada integrante lee el PDF y estudia su tema de teoría
- [x] Un solo integrante sube a Moodle `Grupo_3_RepuestoTech_UT5_UT6.pdf` y `Grupo_3_RepuestoTech_BD.sql` (Luis)
- [ ] Cuestionario respondido (15 minutos)
- [ ] Sitio y API en línea hasta la revisión
