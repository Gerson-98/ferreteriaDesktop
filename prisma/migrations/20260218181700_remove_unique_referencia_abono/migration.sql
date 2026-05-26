-- CreateIndex
CREATE INDEX "Abono_fecha_idx" ON "Abono"("fecha");

-- CreateIndex
CREATE INDEX "Abono_clienteId_anulado_idx" ON "Abono"("clienteId", "anulado");

-- CreateIndex
CREATE INDEX "CajaSesion_estado_idx" ON "CajaSesion"("estado");

-- CreateIndex
CREATE INDEX "CajaSesion_fechaInicio_idx" ON "CajaSesion"("fechaInicio");
