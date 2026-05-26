-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_CajaSesion" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "fechaInicio" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fechaFin" DATETIME,
    "saldoInicial" DECIMAL NOT NULL,
    "saldoFinal" DECIMAL,
    "estado" TEXT NOT NULL DEFAULT 'ABIERTA',
    "usuario" TEXT NOT NULL,
    "usuarioId" INTEGER,
    CONSTRAINT "CajaSesion_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_CajaSesion" ("estado", "fechaFin", "fechaInicio", "id", "saldoFinal", "saldoInicial", "usuario") SELECT "estado", "fechaFin", "fechaInicio", "id", "saldoFinal", "saldoInicial", "usuario" FROM "CajaSesion";
DROP TABLE "CajaSesion";
ALTER TABLE "new_CajaSesion" RENAME TO "CajaSesion";
CREATE INDEX "CajaSesion_estado_idx" ON "CajaSesion"("estado");
CREATE INDEX "CajaSesion_fechaInicio_idx" ON "CajaSesion"("fechaInicio");
CREATE INDEX "CajaSesion_usuarioId_idx" ON "CajaSesion"("usuarioId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "Abono_clienteId_anulado_ventaId_idx" ON "Abono"("clienteId", "anulado", "ventaId");
