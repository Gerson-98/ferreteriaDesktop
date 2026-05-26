-- CreateIndex
CREATE INDEX "Abono_ventaId_anulado_idx" ON "Abono"("ventaId", "anulado");

-- CreateIndex
CREATE INDEX "Abono_clienteId_fecha_idx" ON "Abono"("clienteId", "fecha");

-- CreateIndex
CREATE INDEX "Cliente_activo_nombre_idx" ON "Cliente"("activo", "nombre");

-- CreateIndex
CREATE INDEX "Cliente_saldoActual_idx" ON "Cliente"("saldoActual");

-- CreateIndex
CREATE INDEX "DetalleVenta_ventaId_idx" ON "DetalleVenta"("ventaId");

-- CreateIndex
CREATE INDEX "DetalleVenta_productoId_idx" ON "DetalleVenta"("productoId");

-- CreateIndex
CREATE INDEX "MovimientoCaja_cajaSesionId_fecha_idx" ON "MovimientoCaja"("cajaSesionId", "fecha");

-- CreateIndex
CREATE INDEX "MovimientoCaja_tipo_fecha_idx" ON "MovimientoCaja"("tipo", "fecha");

-- CreateIndex
CREATE INDEX "Venta_anulada_createdAt_idx" ON "Venta"("anulada", "createdAt");

-- CreateIndex
CREATE INDEX "Venta_estadoPago_createdAt_idx" ON "Venta"("estadoPago", "createdAt");

-- CreateIndex
CREATE INDEX "Venta_usuarioId_createdAt_idx" ON "Venta"("usuarioId", "createdAt");
