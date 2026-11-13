/*
  Warnings:

  - Made the column `imagenUrl` on table `Publicacion` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "Publicacion" ALTER COLUMN "imagenUrl" SET NOT NULL;
