-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Venta" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "total" DECIMAL NOT NULL,
    "pagoCon" DECIMAL NOT NULL,
    "cambio" DECIMAL NOT NULL,
    "usuario" TEXT NOT NULL DEFAULT 'Cajero',
    "clienteId" INTEGER,
    "estadoPago" TEXT NOT NULL DEFAULT 'PAGADO',
    "estadoEntrega" TEXT NOT NULL DEFAULT 'ENTREGADO',
    "tipoPago" TEXT NOT NULL DEFAULT 'CONTADO',
    "fechaEntrega" DATETIME,
    "notas" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Venta_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Venta" ("cambio", "clienteId", "createdAt", "estadoEntrega", "estadoPago", "fechaEntrega", "id", "notas", "pagoCon", "total", "usuario") SELECT "cambio", "clienteId", "createdAt", "estadoEntrega", "estadoPago", "fechaEntrega", "id", "notas", "pagoCon", "total", "usuario" FROM "Venta";
DROP TABLE "Venta";
ALTER TABLE "new_Venta" RENAME TO "Venta";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
