-- Verificación del esquema creado con el SQL exportado de dbdiagram.io.
-- Ejecutar en el SQL Editor de Neon, sobre la base `modelado_dbdiagram`.

-- 1) Tablas creadas (deben ser 9). En la base de la app aparecen 10: la décima
--    es _prisma_migrations, la tabla interna de Prisma (no es parte del modelo).
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
ORDER BY table_name;

-- 2) Llaves foráneas con su cardinalidad y regla de borrado (deben ser 18)
SELECT
  tc.table_name                    AS tabla,
  kcu.column_name                  AS columna,
  ccu.table_name                   AS referencia_a,
  rc.delete_rule                   AS al_borrar,
  CASE WHEN EXISTS (
    SELECT 1
    FROM information_schema.table_constraints u
    JOIN information_schema.key_column_usage uk
      ON uk.constraint_name = u.constraint_name AND uk.table_name = u.table_name
    WHERE u.table_name = tc.table_name
      AND u.constraint_type = 'UNIQUE'
      AND uk.column_name = kcu.column_name
  ) OR EXISTS (
    SELECT 1 FROM pg_indexes i
    WHERE i.tablename = tc.table_name
      AND i.indexdef LIKE 'CREATE UNIQUE INDEX%(' || quote_ident(kcu.column_name) || ')'
  ) THEN '1:1' ELSE 'N:1' END     AS cardinalidad
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu
  ON kcu.constraint_name = tc.constraint_name AND kcu.table_name = tc.table_name
JOIN information_schema.constraint_column_usage ccu
  ON ccu.constraint_name = tc.constraint_name
JOIN information_schema.referential_constraints rc
  ON rc.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_schema = 'public'
ORDER BY tabla, columna;

-- 3) Enums (deben ser 7)
SELECT t.typname AS enum, string_agg(e.enumlabel, ', ' ORDER BY e.enumsortorder) AS valores
FROM pg_type t
JOIN pg_enum e ON e.enumtypid = t.oid
GROUP BY t.typname
ORDER BY t.typname;

-- 4) Restricciones CHECK de Calificacion (deben ser 2)
SELECT conname AS restriccion, pg_get_constraintdef(oid) AS regla
FROM pg_constraint
WHERE conrelid = '"Calificacion"'::regclass AND contype = 'c';
