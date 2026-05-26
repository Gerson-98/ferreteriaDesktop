/*
  Warnings:

  - You are about to drop the column `usuario` on the `MovimientoCaja` table. All the data in the column will be lost.
  - Added the required column `cajaSesionId` to the `MovimientoCaja` table without a default value. This is not possible if the table is not empty.

*/
-- CreateTable
CREATE TABLE "CajaSesion" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "fechaInicio" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fechaFin" DATETIME,
    "saldoInicial" DECIMAL NOT NULL,
    "saldoFinal" DECIMAL,
    "estado" TEXT NOT NULL DEFAULT 'ABIERTA',
    "usuario" TEXT NOT NULL
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_MovimientoCaja" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "cajaSesionId" INTEGER NOT NULL,
    "tipo" TEXT NOT NULL,
    "monto" DECIMAL NOT NULL,
    "descripcion" TEXT NOT NULL,
    "ventaId" INTEGER,
    "fecha" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MovimientoCaja_cajaSesionId_fkey" FOREIGN KEY ("cajaSesionId") REFERENCES "CajaSesion" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_MovimientoCaja" ("descripcion", "fecha", "id", "monto", "tipo") SELECT "descripcion", "fecha", "id", "monto", "tipo" FROM "MovimientoCaja";
DROP TABLE "MovimientoCaja";
ALTER TABLE "new_MovimientoCaja" RENAME TO "MovimientoCaja";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
