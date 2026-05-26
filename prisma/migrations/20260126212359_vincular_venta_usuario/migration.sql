/*
  Warnings:

  - You are about to drop the column `usuario` on the `Venta` table. All the data in the column will be lost.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Venta" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "total" DECIMAL NOT NULL,
    "pagoCon" DECIMAL NOT NULL,
    "cambio" DECIMAL NOT NULL,
    "clienteId" INTEGER,
    "usuarioId" INTEGER,
    "estadoPago" TEXT NOT NULL DEFAULT 'PAGADO',
    "estadoEntrega" TEXT NOT NULL DEFAULT 'ENTREGADO',
    "tipoPago" TEXT NOT NULL DEFAULT 'CONTADO',
    "fechaEntrega" DATETIME,
    "notas" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Venta_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Venta_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Venta" ("cambio", "clienteId", "createdAt", "estadoEntrega", "estadoPago", "fechaEntrega", "id", "notas", "pagoCon", "tipoPago", "total") SELECT "cambio", "clienteId", "createdAt", "estadoEntrega", "estadoPago", "fechaEntrega", "id", "notas", "pagoCon", "tipoPago", "total" FROM "Venta";
DROP TABLE "Venta";
ALTER TABLE "new_Venta" RENAME TO "Venta";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
