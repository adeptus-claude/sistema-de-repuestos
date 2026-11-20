-- CreateTable
CREATE TABLE "Calificacion" (
    "id" TEXT NOT NULL,
    "operacionId" TEXT NOT NULL,
    "autorId" TEXT NOT NULL,
    "calificadoId" TEXT NOT NULL,
    "estrellas" INTEGER NOT NULL,
    "comentario" TEXT,
    "comentarioOculto" BOOLEAN NOT NULL DEFAULT false,
    "creadaEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Calificacion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Calificacion_calificadoId_idx" ON "Calificacion"("calificadoId");

-- CreateIndex
CREATE UNIQUE INDEX "Calificacion_operacionId_autorId_key" ON "Calificacion"("operacionId", "autorId");

-- AddForeignKey
ALTER TABLE "Calificacion" ADD CONSTRAINT "Calificacion_operacionId_fkey" FOREIGN KEY ("operacionId") REFERENCES "Operacion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Calificacion" ADD CONSTRAINT "Calificacion_autorId_fkey" FOREIGN KEY ("autorId") REFERENCES "Tecnico"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Calificacion" ADD CONSTRAINT "Calificacion_calificadoId_fkey" FOREIGN KEY ("calificadoId") REFERENCES "Tecnico"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Reglas que Prisma no expresa en el esquema: red de seguridad además de la
-- validación del endpoint.
ALTER TABLE "Calificacion" ADD CONSTRAINT "Calificacion_estrellas_rango" CHECK ("estrellas" BETWEEN 1 AND 5);
ALTER TABLE "Calificacion" ADD CONSTRAINT "Calificacion_no_autocalificar" CHECK ("autorId" <> "calificadoId");
