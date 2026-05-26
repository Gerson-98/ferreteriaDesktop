-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Abono" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "monto" DECIMAL NOT NULL,
    "fecha" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "nota" TEXT,
    "ventaId" INTEGER,
    "clienteId" INTEGER NOT NULL,
    CONSTRAINT "Abono_ventaId_fkey" FOREIGN KEY ("ventaId") REFERENCES "Venta" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Abono_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Abono" ("clienteId", "fecha", "id", "monto", "nota") SELECT "clienteId", "fecha", "id", "monto", "nota" FROM "Abono";
DROP TABLE "Abono";
ALTER TABLE "new_Abono" RENAME TO "Abono";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
