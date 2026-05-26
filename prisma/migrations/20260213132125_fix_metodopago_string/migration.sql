-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Abono" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "monto" DECIMAL NOT NULL,
    "pagoEfectivo" DECIMAL NOT NULL DEFAULT 0,
    "pagoDeposito" DECIMAL NOT NULL DEFAULT 0,
    "referenciaDeposito" TEXT,
    "bancoDeposito" TEXT,
    "fecha" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "nota" TEXT,
    "ventaId" INTEGER,
    "clienteId" INTEGER NOT NULL,
    "usuarioId" INTEGER,
    "anulado" BOOLEAN NOT NULL DEFAULT false,
    "motivoAnulacion" TEXT,
    "anuladoPorId" INTEGER,
    "fechaAnulacion" DATETIME,
    CONSTRAINT "Abono_ventaId_fkey" FOREIGN KEY ("ventaId") REFERENCES "Venta" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Abono_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Abono_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Abono_anuladoPorId_fkey" FOREIGN KEY ("anuladoPorId") REFERENCES "Usuario" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Abono" ("anulado", "anuladoPorId", "clienteId", "fecha", "fechaAnulacion", "id", "monto", "motivoAnulacion", "nota", "ventaId") SELECT "anulado", "anuladoPorId", "clienteId", "fecha", "fechaAnulacion", "id", "monto", "motivoAnulacion", "nota", "ventaId" FROM "Abono";
DROP TABLE "Abono";
ALTER TABLE "new_Abono" RENAME TO "Abono";
CREATE INDEX "Abono_referenciaDeposito_idx" ON "Abono"("referenciaDeposito");
CREATE TABLE "new_MovimientoCaja" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "cajaSesionId" INTEGER NOT NULL,
    "tipo" TEXT NOT NULL,
    "metodoPago" TEXT NOT NULL DEFAULT 'EFECTIVO',
    "monto" DECIMAL NOT NULL,
    "descripcion" TEXT NOT NULL,
    "referenciaDeposito" TEXT,
    "bancoDeposito" TEXT,
    "usuarioId" INTEGER,
    "ventaId" INTEGER,
    "fecha" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MovimientoCaja_cajaSesionId_fkey" FOREIGN KEY ("cajaSesionId") REFERENCES "CajaSesion" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "MovimientoCaja_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_MovimientoCaja" ("cajaSesionId", "descripcion", "fecha", "id", "monto", "tipo", "usuarioId", "ventaId") SELECT "cajaSesionId", "descripcion", "fecha", "id", "monto", "tipo", "usuarioId", "ventaId" FROM "MovimientoCaja";
DROP TABLE "MovimientoCaja";
ALTER TABLE "new_MovimientoCaja" RENAME TO "MovimientoCaja";
CREATE INDEX "MovimientoCaja_metodoPago_idx" ON "MovimientoCaja"("metodoPago");
CREATE INDEX "MovimientoCaja_referenciaDeposito_idx" ON "MovimientoCaja"("referenciaDeposito");
CREATE TABLE "new_Venta" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "total" DECIMAL NOT NULL,
    "pagoEfectivo" DECIMAL NOT NULL DEFAULT 0,
    "pagoDeposito" DECIMAL NOT NULL DEFAULT 0,
    "pagoCredito" DECIMAL NOT NULL DEFAULT 0,
    "referenciaDeposito" TEXT,
    "bancoDeposito" TEXT,
    "pagoCon" DECIMAL NOT NULL,
    "cambio" DECIMAL NOT NULL,
    "clienteId" INTEGER,
    "usuarioId" INTEGER,
    "estadoPago" TEXT NOT NULL DEFAULT 'PAGADO',
    "estadoEntrega" TEXT NOT NULL DEFAULT 'ENTREGADO',
    "tipoPago" TEXT NOT NULL DEFAULT 'CONTADO',
    "fechaEntrega" DATETIME,
    "notas" TEXT,
    "anulada" BOOLEAN NOT NULL DEFAULT false,
    "motivoAnulacion" TEXT,
    "anuladaPorId" INTEGER,
    "fechaAnulacion" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Venta_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Venta_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Venta_anuladaPorId_fkey" FOREIGN KEY ("anuladaPorId") REFERENCES "Usuario" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Venta" ("anulada", "anuladaPorId", "cambio", "clienteId", "createdAt", "estadoEntrega", "estadoPago", "fechaAnulacion", "fechaEntrega", "id", "motivoAnulacion", "notas", "pagoCon", "tipoPago", "total", "usuarioId") SELECT "anulada", "anuladaPorId", "cambio", "clienteId", "createdAt", "estadoEntrega", "estadoPago", "fechaAnulacion", "fechaEntrega", "id", "motivoAnulacion", "notas", "pagoCon", "tipoPago", "total", "usuarioId" FROM "Venta";
DROP TABLE "Venta";
ALTER TABLE "new_Venta" RENAME TO "Venta";
CREATE INDEX "Venta_createdAt_idx" ON "Venta"("createdAt");
CREATE INDEX "Venta_clienteId_idx" ON "Venta"("clienteId");
CREATE INDEX "Venta_referenciaDeposito_idx" ON "Venta"("referenciaDeposito");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
