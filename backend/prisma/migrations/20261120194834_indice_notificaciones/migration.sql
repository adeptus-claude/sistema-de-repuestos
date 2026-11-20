-- Índice para paginar el historial de notificaciones de cada técnico.
-- Solo agrega un índice: no modifica datos.
CREATE INDEX "Notificacion_tecnicoId_fecha_idx" ON "Notificacion"("tecnicoId", "fecha");
