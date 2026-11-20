/*
  Warnings:

  - You are about to drop the column `coordinacionPunto` on the `Solicitud` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Publicacion" ADD COLUMN     "precioNegociable" BOOLEAN NOT NULL DEFAULT false,
ALTER COLUMN "sku" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Solicitud" DROP COLUMN "coordinacionPunto";
