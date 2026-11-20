# Sistema de Repuestos — RepuestoTech

Sistema web de gestión, localización y comercialización de repuestos de celulares entre
técnicos. Permite publicar repuestos disponibles, buscarlos por marca/modelo/zona, ubicar al
vendedor más cercano en un mapa, y coordinar la compra y entrega entre técnicos.

Tiene dos roles: **técnico** (se registra solo, publica y compra repuestos) y
**administrador** (gestiona técnicos y categorías, modera publicaciones y comentarios, y ve
reportes). Incluye registro público de técnicos, recuperación de contraseña y
**calificaciones y reputación**: después de cada operación, comprador y vendedor se califican
mutuamente. Por ahora la recuperación de contraseña funciona en modo demostración, sin envío
de correo.

## Estructura del proyecto

```
frontend/   React 19 + Vite — interfaz web (ver frontend/README.md)
backend/    Node.js + Express + Prisma — API REST (ver backend/README.md)
```

## Puesta en marcha rápida

Desde la **carpeta raíz** del proyecto, en una sola terminal:

```bash
npm install   # instala la raíz, backend/ y frontend/ (solo la primera vez o tras un pull)
npm run dev   # levanta backend (:4000) y frontend (:5173) juntos
```

La salida de cada uno aparece marcada con `[backend]` o `[frontend]`, y Ctrl+C detiene los
dos. Abre `http://localhost:5173`, o la dirección `Network:` desde otro dispositivo de tu red.

Si prefieres verlos por separado, sigue funcionando la forma anterior: `npm run dev` dentro
de `backend/` y dentro de `frontend/`, cada uno en su propia terminal.

> **Recién clonado**: antes de levantar el backend hay que crear `backend/.env` a partir de
> `backend/.env.example` con las claves reales (no están en git; pídelas al equipo). Sin ese
> archivo el backend no arranca y el frontend muestra "No se pudo conectar con el servidor".

Instrucciones completas (variables de entorno, migraciones, cuentas de demostración) en
[`backend/README.md`](backend/README.md) y [`frontend/README.md`](frontend/README.md).

## Infraestructura

- **Base de datos**: PostgreSQL en [Neon](https://neon.tech), compartida por el equipo.
- **Fotos de los repuestos**: [Cloudinary](https://cloudinary.com).
- El backend no guarda nada en su propio disco — queda listo para desplegarse en cualquier
  hosting sin perder datos ni archivos entre reinicios.

## Equipo

Ramas de trabajo por integrante/área: `feature/pedro-frontend`, `feature/nicolas-backend`,
`feature/cristian-redes`, `feature/katerine-testing`, `feature/luis-devops`. El trabajo
integrado vive en `develop` y `main`.
