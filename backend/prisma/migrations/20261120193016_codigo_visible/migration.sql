-- Código visible y correlativo para solicitudes (SOL-0042) y operaciones (OP-0017).
-- Las filas existentes se numeran por fecha de creación; las nuevas toman el
-- siguiente valor de la secuencia (equivale a autoincrement() en el esquema).
-- Solo agrega una columna: no modifica ni borra ningún otro dato.

-- Solicitud
ALTER TABLE "Solicitud" ADD COLUMN "numero" INTEGER;
UPDATE "Solicitud" s SET "numero" = o.n
FROM (SELECT id, ROW_NUMBER() OVER (ORDER BY "creadaEn", id) AS n FROM "Solicitud") o
WHERE s.id = o.id;
CREATE SEQUENCE "Solicitud_numero_seq" AS INTEGER OWNED BY "Solicitud"."numero";
SELECT setval('"Solicitud_numero_seq"', COALESCE((SELECT MAX("numero") FROM "Solicitud"), 0) + 1, false);
ALTER TABLE "Solicitud"
  ALTER COLUMN "numero" SET DEFAULT nextval('"Solicitud_numero_seq"'),
  ALTER COLUMN "numero" SET NOT NULL;
CREATE UNIQUE INDEX "Solicitud_numero_key" ON "Solicitud"("numero");

-- Operacion
ALTER TABLE "Operacion" ADD COLUMN "numero" INTEGER;
UPDATE "Operacion" op SET "numero" = o.n
FROM (SELECT id, ROW_NUMBER() OVER (ORDER BY "fecha", id) AS n FROM "Operacion") o
WHERE op.id = o.id;
CREATE SEQUENCE "Operacion_numero_seq" AS INTEGER OWNED BY "Operacion"."numero";
SELECT setval('"Operacion_numero_seq"', COALESCE((SELECT MAX("numero") FROM "Operacion"), 0) + 1, false);
ALTER TABLE "Operacion"
  ALTER COLUMN "numero" SET DEFAULT nextval('"Operacion_numero_seq"'),
  ALTER COLUMN "numero" SET NOT NULL;
CREATE UNIQUE INDEX "Operacion_numero_key" ON "Operacion"("numero");
