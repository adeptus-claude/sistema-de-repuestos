-- Integridad referencial detectada al modelar el esquema en dbdiagram.io:
-- tres columnas guardaban ids o estados como texto suelto, sin que la base
-- los validara. Solo agrega reglas: no borra ni modifica datos existentes.

-- 1) Operacion.estado: de texto libre a enum.
--    (Prisma generaría DROP COLUMN + ADD COLUMN, que borraría los estados;
--    aquí se convierte la columna conservando sus valores.)
CREATE TYPE "EstadoOperacion" AS ENUM ('finalizada', 'no_concretada');
ALTER TABLE "Operacion"
  ALTER COLUMN "estado" TYPE "EstadoOperacion" USING "estado"::"EstadoOperacion";

-- 2) Operacion.confirmadaPorId -> Tecnico.id
ALTER TABLE "Operacion" ADD CONSTRAINT "Operacion_confirmadaPorId_fkey"
  FOREIGN KEY ("confirmadaPorId") REFERENCES "Tecnico"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- 3) Notificacion.refSolicitudId -> Solicitud.id y refOperacionId -> Operacion.id
ALTER TABLE "Notificacion" ADD CONSTRAINT "Notificacion_refSolicitudId_fkey"
  FOREIGN KEY ("refSolicitudId") REFERENCES "Solicitud"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Notificacion" ADD CONSTRAINT "Notificacion_refOperacionId_fkey"
  FOREIGN KEY ("refOperacionId") REFERENCES "Operacion"("id") ON DELETE SET NULL ON UPDATE CASCADE;
