-- PARTE C: las dos instrucciones DEBEN FALLAR. Eso es lo correcto.
-- Ejecuta UNA POR UNA en la base modelado_dbdiagram (nunca en neondb).
-- Si pegas las dos juntas, Neon se detiene en el primer error y no verás el segundo.

-- 1) El técnico no existe: la rechaza la llave foránea
--    Error esperado: violates foreign key constraint "Publicacion_tecnicoId_fkey"
INSERT INTO "Publicacion" (id, "tecnicoId", nombre, "categoriaId", marca, descripcion, "imagenUrl", precio)
VALUES ('p1', 'no-existe', 'Batería', 'no-existe', 'Xiaomi', 'Prueba', 'https://ejemplo.com/x.jpg', 80);

-- 2) 9 estrellas: la rechaza la regla CHECK
--    Error esperado: violates check constraint "Calificacion_estrellas_rango"
INSERT INTO "Calificacion" (id, "operacionId", "autorId", "calificadoId", estrellas)
VALUES ('c1', 'op1', 't1', 't2', 9);
