-- SQL dump generated using DBML (dbml.dbdiagram.io)
-- Database: PostgreSQL
-- Generated at: 2026-12-10T19:24:24.755Z

CREATE TYPE "Rol" AS ENUM (
  'tecnico',
  'admin'
);

CREATE TYPE "EstadoUsuario" AS ENUM (
  'activo',
  'suspendido'
);

CREATE TYPE "EstadoPublicacion" AS ENUM (
  'activa',
  'inactiva'
);

CREATE TYPE "ModalidadEntrega" AS ENUM (
  'presencial',
  'envio'
);

CREATE TYPE "EstadoSolicitud" AS ENUM (
  'pendiente',
  'aceptada',
  'rechazada',
  'cancelada'
);

CREATE TYPE "EstadoEntrega" AS ENUM (
  'pendiente_entrega',
  'en_proceso',
  'finalizada',
  'no_concretada'
);

CREATE TYPE "EstadoOperacion" AS ENUM (
  'finalizada',
  'no_concretada'
);

CREATE TABLE "Usuario" (
  "id" text PRIMARY KEY,
  "correo" text UNIQUE NOT NULL,
  "passwordHash" text NOT NULL,
  "rol" "Rol" NOT NULL DEFAULT 'tecnico',
  "estado" "EstadoUsuario" NOT NULL DEFAULT 'activo',
  "creadoEn" timestamp(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  "resetToken" text UNIQUE,
  "resetTokenExp" timestamp(3)
);

CREATE TABLE "Tecnico" (
  "id" text PRIMARY KEY,
  "usuarioId" text UNIQUE NOT NULL,
  "nombres" text NOT NULL,
  "apellidos" text NOT NULL,
  "nombreCorto" text NOT NULL,
  "celular" text NOT NULL,
  "taller" text NOT NULL,
  "direccion" text NOT NULL,
  "zonaId" text NOT NULL,
  "lat" double precision NOT NULL,
  "lng" double precision NOT NULL,
  "horario" text NOT NULL
);

CREATE TABLE "Zona" (
  "id" text PRIMARY KEY,
  "nombre" text NOT NULL,
  "ciudad" text NOT NULL
);

CREATE TABLE "Categoria" (
  "id" text PRIMARY KEY,
  "nombre" text NOT NULL
);

CREATE TABLE "Publicacion" (
  "id" text PRIMARY KEY,
  "tecnicoId" text NOT NULL,
  "sku" text,
  "nombre" text NOT NULL,
  "categoriaId" text NOT NULL,
  "marca" text NOT NULL,
  "modelos" text[],
  "descripcion" text NOT NULL,
  "imagenUrl" text NOT NULL,
  "cantidadTotal" integer NOT NULL DEFAULT 0,
  "cantidadReservada" integer NOT NULL DEFAULT 0,
  "precio" double precision NOT NULL,
  "precioNegociable" boolean NOT NULL DEFAULT false,
  "estado" "EstadoPublicacion" NOT NULL DEFAULT 'activa',
  "creadaEn" timestamp(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);

CREATE TABLE "Solicitud" (
  "id" text PRIMARY KEY,
  "numero" serial UNIQUE NOT NULL,
  "publicacionId" text NOT NULL,
  "compradorId" text NOT NULL,
  "vendedorId" text NOT NULL,
  "cantidad" integer NOT NULL,
  "modalidadEntrega" "ModalidadEntrega" NOT NULL,
  "estado" "EstadoSolicitud" NOT NULL DEFAULT 'pendiente',
  "entrega" "EstadoEntrega",
  "nota" text,
  "creadaEn" timestamp(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  "respondidaEn" timestamp(3),
  "coordinacionFecha" text,
  "coordinacionHora" text,
  "coordinacionObservaciones" text
);

CREATE TABLE "Operacion" (
  "id" text PRIMARY KEY,
  "numero" serial UNIQUE NOT NULL,
  "solicitudId" text UNIQUE NOT NULL,
  "publicacionId" text NOT NULL,
  "skuNombre" text NOT NULL,
  "compradorId" text NOT NULL,
  "vendedorId" text NOT NULL,
  "cantidad" integer NOT NULL,
  "precioPublicado" double precision NOT NULL,
  "modalidadEntrega" "ModalidadEntrega" NOT NULL,
  "estado" "EstadoOperacion" NOT NULL,
  "confirmadaPorId" text,
  "fecha" timestamp(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);

CREATE TABLE "Notificacion" (
  "id" text PRIMARY KEY,
  "tecnicoId" text NOT NULL,
  "tipo" text NOT NULL,
  "titulo" text NOT NULL,
  "detalle" text NOT NULL,
  "refSolicitudId" text,
  "refOperacionId" text,
  "fecha" timestamp(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  "leida" boolean NOT NULL DEFAULT false
);

CREATE TABLE "Calificacion" (
  "id" text PRIMARY KEY,
  "operacionId" text NOT NULL,
  "autorId" text NOT NULL,
  "calificadoId" text NOT NULL,
  "estrellas" integer NOT NULL,
  "comentario" text,
  "comentarioOculto" boolean NOT NULL DEFAULT false,
  "creadaEn" timestamp(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  CONSTRAINT "Calificacion_estrellas_rango" CHECK ("estrellas" BETWEEN 1 AND 5),
  CONSTRAINT "Calificacion_no_autocalificar" CHECK ("autorId" <> "calificadoId")
);

CREATE INDEX "Notificacion_tecnicoId_fecha_idx" ON "Notificacion" ("tecnicoId", "fecha");

CREATE INDEX "Calificacion_calificadoId_idx" ON "Calificacion" ("calificadoId");

CREATE UNIQUE INDEX "Calificacion_operacionId_autorId_key" ON "Calificacion" ("operacionId", "autorId");

COMMENT ON TABLE "Usuario" IS 'Credenciales y rol. Un admin no tiene perfil de Tecnico.';

COMMENT ON COLUMN "Usuario"."passwordHash" IS 'bcrypt';

COMMENT ON COLUMN "Usuario"."resetToken" IS 'Recuperación de contraseña: token de un solo uso';

COMMENT ON COLUMN "Usuario"."resetTokenExp" IS 'Vence 1 hora después de pedirlo';

COMMENT ON TABLE "Tecnico" IS 'Perfil comercial del técnico: taller, zona y ubicación.';

COMMENT ON COLUMN "Tecnico"."usuarioId" IS 'Único: relación 1:1 con Usuario';

COMMENT ON COLUMN "Tecnico"."lat" IS 'Ubicación del taller en el mapa';

COMMENT ON TABLE "Publicacion" IS 'Repuesto publicado en el catálogo por un técnico.';

COMMENT ON COLUMN "Publicacion"."modelos" IS 'Modelos compatibles';

COMMENT ON COLUMN "Publicacion"."imagenUrl" IS 'URL en Cloudinary';

COMMENT ON COLUMN "Publicacion"."cantidadReservada" IS 'Reservadas por solicitudes aceptadas';

COMMENT ON TABLE "Solicitud" IS 'Pedido de compra de un técnico a otro. Al aceptarse reserva unidades.';

COMMENT ON COLUMN "Solicitud"."numero" IS 'Código visible: SOL-0042';

COMMENT ON TABLE "Operacion" IS 'Entrega confirmada: descuenta inventario y queda en el historial.';

COMMENT ON COLUMN "Operacion"."numero" IS 'Código visible: OP-0017';

COMMENT ON COLUMN "Operacion"."solicitudId" IS 'Único: relación 1:1 con Solicitud';

COMMENT ON COLUMN "Operacion"."estado" IS 'Antes texto libre; ahora enum';

COMMENT ON COLUMN "Operacion"."confirmadaPorId" IS 'Antes sin llave foránea; ahora referencia a Tecnico';

COMMENT ON TABLE "Notificacion" IS 'Avisos internos. Se paginan por técnico, del más reciente al más antiguo.';

COMMENT ON COLUMN "Notificacion"."refSolicitudId" IS 'Antes texto suelto; ahora llave foránea';

COMMENT ON COLUMN "Notificacion"."refOperacionId" IS 'Antes texto suelto; ahora llave foránea';

COMMENT ON TABLE "Calificacion" IS 'Comprador y vendedor se califican mutuamente tras una operación finalizada.';

COMMENT ON COLUMN "Calificacion"."comentarioOculto" IS 'El admin puede ocultar el texto';

ALTER TABLE "Tecnico" ADD FOREIGN KEY ("usuarioId") REFERENCES "Usuario" ("id") ON DELETE RESTRICT ON UPDATE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "Tecnico" ADD FOREIGN KEY ("zonaId") REFERENCES "Zona" ("id") ON DELETE RESTRICT ON UPDATE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "Publicacion" ADD FOREIGN KEY ("tecnicoId") REFERENCES "Tecnico" ("id") ON DELETE RESTRICT ON UPDATE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "Publicacion" ADD FOREIGN KEY ("categoriaId") REFERENCES "Categoria" ("id") ON DELETE RESTRICT ON UPDATE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "Solicitud" ADD FOREIGN KEY ("publicacionId") REFERENCES "Publicacion" ("id") ON DELETE RESTRICT ON UPDATE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "Solicitud" ADD FOREIGN KEY ("compradorId") REFERENCES "Tecnico" ("id") ON DELETE RESTRICT ON UPDATE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "Solicitud" ADD FOREIGN KEY ("vendedorId") REFERENCES "Tecnico" ("id") ON DELETE RESTRICT ON UPDATE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "Operacion" ADD FOREIGN KEY ("solicitudId") REFERENCES "Solicitud" ("id") ON DELETE RESTRICT ON UPDATE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "Operacion" ADD FOREIGN KEY ("publicacionId") REFERENCES "Publicacion" ("id") ON DELETE RESTRICT ON UPDATE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "Operacion" ADD FOREIGN KEY ("compradorId") REFERENCES "Tecnico" ("id") ON DELETE RESTRICT ON UPDATE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "Operacion" ADD FOREIGN KEY ("vendedorId") REFERENCES "Tecnico" ("id") ON DELETE RESTRICT ON UPDATE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "Operacion" ADD FOREIGN KEY ("confirmadaPorId") REFERENCES "Tecnico" ("id") ON DELETE SET NULL ON UPDATE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "Notificacion" ADD FOREIGN KEY ("tecnicoId") REFERENCES "Tecnico" ("id") ON DELETE RESTRICT ON UPDATE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "Notificacion" ADD FOREIGN KEY ("refSolicitudId") REFERENCES "Solicitud" ("id") ON DELETE SET NULL ON UPDATE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "Notificacion" ADD FOREIGN KEY ("refOperacionId") REFERENCES "Operacion" ("id") ON DELETE SET NULL ON UPDATE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "Calificacion" ADD FOREIGN KEY ("operacionId") REFERENCES "Operacion" ("id") ON DELETE RESTRICT ON UPDATE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "Calificacion" ADD FOREIGN KEY ("autorId") REFERENCES "Tecnico" ("id") ON DELETE RESTRICT ON UPDATE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "Calificacion" ADD FOREIGN KEY ("calificadoId") REFERENCES "Tecnico" ("id") ON DELETE RESTRICT ON UPDATE CASCADE DEFERRABLE INITIALLY IMMEDIATE;
