/*
  Warnings:

  - You are about to alter the column `cantidad` on the `DetalleVenta` table. The data in that column could be lost. The data in that column will be cast from `Int` to `Decimal`.
  - You are about to alter the column `cantidad` on the `MovimientoInventario` table. The data in that column could be lost. The data in that column will be cast from `Int` to `Decimal`.

*/
-- DropIndex
DROP INDEX "Abono_referenciaBancaria_key";

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_DetalleVenta" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "ventaId" INTEGER NOT NULL,
    "productoId" INTEGER NOT NULL,
    "cantidad" DECIMAL NOT NULL,
    "precioUnit" DECIMAL NOT NULL,
    "subtotal" DECIMAL NOT NULL,
    CONSTRAINT "DetalleVenta_ventaId_fkey" FOREIGN KEY ("ventaId") REFERENCES "Venta" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "DetalleVenta_productoId_fkey" FOREIGN KEY ("productoId") REFERENCES "Producto" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_DetalleVenta" ("cantidad", "id", "precioUnit", "productoId", "subtotal", "ventaId") SELECT "cantidad", "id", "precioUnit", "productoId", "subtotal", "ventaId" FROM "DetalleVenta";
DROP TABLE "DetalleVenta";
ALTER TABLE "new_DetalleVenta" RENAME TO "DetalleVenta";
CREATE TABLE "new_MovimientoInventario" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "productoId" INTEGER NOT NULL,
    "tipo" TEXT NOT NULL,
    "cantidad" DECIMAL NOT NULL,
    "motivo" TEXT,
    "usuarioId" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MovimientoInventario_productoId_fkey" FOREIGN KEY ("productoId") REFERENCES "Producto" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "MovimientoInventario_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_MovimientoInventario" ("cantidad", "createdAt", "id", "motivo", "productoId", "tipo", "usuarioId") SELECT "cantidad", "createdAt", "id", "motivo", "productoId", "tipo", "usuarioId" FROM "MovimientoInventario";
DROP TABLE "MovimientoInventario";
ALTER TABLE "new_MovimientoInventario" RENAME TO "MovimientoInventario";
CREATE INDEX "MovimientoInventario_productoId_idx" ON "MovimientoInventario"("productoId");
CREATE INDEX "MovimientoInventario_createdAt_idx" ON "MovimientoInventario"("createdAt");
CREATE TABLE "new_Venta" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "total" DECIMAL NOT NULL,
    "pagoEfectivo" DECIMAL NOT NULL DEFAULT 0,
    "pagoDeposito" DECIMAL NOT NULL DEFAULT 0,
    "pagoCredito" DECIMAL NOT NULL DEFAULT 0,
    "referenciaBancaria" TEXT,
    "bancoDeposito" TEXT,
    "pagoCon" DECIMAL NOT NULL DEFAULT 0,
    "cambio" DECIMAL NOT NULL DEFAULT 0,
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
INSERT INTO "new_Venta" ("anulada", "anuladaPorId", "bancoDeposito", "cambio", "clienteId", "createdAt", "estadoEntrega", "estadoPago", "fechaAnulacion", "fechaEntrega", "id", "motivoAnulacion", "notas", "pagoCon", "pagoCredito", "pagoDeposito", "pagoEfectivo", "referenciaBancaria", "tipoPago", "total", "usuarioId") SELECT "anulada", "anuladaPorId", "bancoDeposito", "cambio", "clienteId", "createdAt", "estadoEntrega", "estadoPago", "fechaAnulacion", "fechaEntrega", "id", "motivoAnulacion", "notas", "pagoCon", "pagoCredito", "pagoDeposito", "pagoEfectivo", "referenciaBancaria", "tipoPago", "total", "usuarioId" FROM "Venta";
DROP TABLE "Venta";
ALTER TABLE "new_Venta" RENAME TO "Venta";
CREATE INDEX "Venta_createdAt_idx" ON "Venta"("createdAt");
CREATE INDEX "Venta_clienteId_idx" ON "Venta"("clienteId");
CREATE INDEX "Venta_referenciaBancaria_idx" ON "Venta"("referenciaBancaria");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
