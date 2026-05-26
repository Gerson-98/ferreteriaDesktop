import React, { useEffect, useState, useCallback } from "react";

interface HistorialModalProps {
  venta: any;
  alCerrar: () => void;
  onImprimir: (formato: "TICKET" | "CARTA") => void; // 🔥 Cambio aquí
  usuarioActual?: { id: number; nombre: string };
  onAbonoAnulado?: () => void;
}

function BadgePago({ pagoEfectivo, pagoDeposito, referencia, banco }: any) {
  const ef = Number(pagoEfectivo || 0);
  const dep = Number(pagoDeposito || 0);
  if (ef === 0 && dep === 0) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {ef > 0 && (
        <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-700 text-[10px] font-black px-2 py-1 rounded-lg border border-emerald-200">
          💵 Efectivo Q{ef.toFixed(2)}
        </span>
      )}
      {dep > 0 && (
        <div className="flex flex-col gap-0.5">
          <span className="inline-flex items-center gap-1 bg-blue-100 text-blue-700 text-[10px] font-black px-2 py-1 rounded-lg border border-blue-200">
            🏦 Depósito Q{dep.toFixed(2)}
          </span>
          {referencia && (
            <span className="text-[9px] text-slate-500 pl-1 font-mono">
              Ref: <strong>{referencia}</strong>
              {banco ? ` • ${banco}` : ""}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export default function HistorialModal({
  venta,
  alCerrar,
  onImprimir,
  usuarioActual,
  onAbonoAnulado,
}: HistorialModalProps) {
  const [historialReal, setHistorialReal] = useState<any[]>([]);
  const [cargando, setCargando] = useState(true);
  const [confirmarAnular, setConfirmarAnular] = useState<{
    id: number;
    visible: boolean;
  }>({ id: 0, visible: false });
  const [motivoAnulacion, setMotivoAnulacion] = useState("");
  const [procesando, setProcesando] = useState(false);
  const [tabActiva, setTabActiva] = useState<"pagos" | "auditoria">("pagos");
  const [auditoria, setAuditoria] = useState<any[]>([]);
  const [cargandoAuditoria, setCargandoAuditoria] = useState(false);
  const [mostrarOpcionesImpresion, setMostrarOpcionesImpresion] =
    useState(false);

  const totalVenta = Number(venta?.total || 0);
  const pagoInicialCredito = Number(venta?.pagoCredito || 0);
  const totalAbonadoReal = historialReal.reduce((acc, a) => {
    const esSaldoFavor = a.nota?.includes("Consumo de saldo a favor");
    return acc + (a.anulado || esSaldoFavor ? 0 : Number(a.monto));
  }, 0);

  // ✅ FIX: Calcular deuda pendiente correctamente
  // Si pagoCredito > 0: la deuda es pagoCredito - abonos (ventas nuevas con desglose)
  // Si pagoCredito = 0 Y estadoPago es PENDIENTE/PARCIAL: la deuda es total - abonos (ventas legacy)
  // Si estadoPago = PAGADO: deuda = 0
  const deudaBase =
    pagoInicialCredito > 0
      ? pagoInicialCredito
      : venta?.estadoPago === "PENDIENTE" || venta?.estadoPago === "PARCIAL"
        ? totalVenta
        : 0;
  const saldoPendienteActual = Math.max(0, deudaBase - totalAbonadoReal);

  const cargarHistorial = useCallback(async () => {
    if (!venta?.id) return;
    try {
      setCargando(true);
      const res = await (window as any).ipcRenderer.invoke(
        "obtener-historial-venta",
        venta.id,
      );
      if (res.success) setHistorialReal(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setCargando(false);
    }
  }, [venta?.id]);

  const cargarAuditoria = useCallback(async () => {
    if (!venta?.id) return;
    try {
      setCargandoAuditoria(true);
      const res = await (window as any).ipcRenderer.invoke(
        "obtener-auditoria-venta",
        venta.id,
      );
      if (res.success) setAuditoria(res.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setCargandoAuditoria(false);
    }
  }, [venta?.id]);

  useEffect(() => {
    cargarHistorial();
  }, [cargarHistorial]);

  useEffect(() => {
    if (tabActiva === "auditoria" && auditoria.length === 0) {
      cargarAuditoria();
    }
  }, [tabActiva, cargarAuditoria]);

  // HistorialModal.tsx, líneas 121-142
  const ejecutarAnulacion = async () => {
    if (!motivoAnulacion.trim()) return;
    const user = JSON.parse(localStorage.getItem("usuario_ferreteria") || "{}");
    const idReal = usuarioActual?.id || user?.id;
    if (!idReal) {
      // No hay sesión válida — no permitir anular
      return;
    }
    try {
      setProcesando(true);
      const res = await (window as any).ipcRenderer.invoke("anular-abono", {
        abonoId: confirmarAnular.id,
        motivo: motivoAnulacion,
        usuarioId: idReal,
      });
      if (res.success) {
        setConfirmarAnular({ id: 0, visible: false });
        setMotivoAnulacion("");
        await cargarHistorial();
        onAbonoAnulado?.();
      }
    } finally {
      setProcesando(false);
    }
  };

  if (!venta) return null;

  const getLabelVenta = () => {
    const ef = Number(venta.pagoEfectivo || 0);
    const dep = Number(venta.pagoDeposito || 0);
    const cr = Number(venta.pagoCredito || 0);
    const p = [];
    if (ef > 0) p.push("💵 Efectivo");
    if (dep > 0) p.push("🏦 Depósito");
    if (cr > 0) p.push("📝 Crédito");
    return p.length ? p.join(" + ") : "💵 Efectivo";
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center z-50 backdrop-blur-md p-4">
      {confirmarAnular.visible && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl border border-slate-200">
            <div className="text-center mb-4">
              <span className="text-4xl">⚠️</span>
              <h4 className="text-lg font-black text-slate-800 mt-2 uppercase">
                ¿Anular este abono?
              </h4>
              <p className="text-slate-500 text-sm">
                Aumentará la deuda y generará un egreso en caja.
              </p>
            </div>
            <label className="block text-xs font-bold text-slate-400 uppercase mb-1">
              Motivo
            </label>
            <textarea
              autoFocus
              rows={3}
              className="w-full border border-slate-200 rounded-xl p-3 text-sm mb-4 focus:ring-2 focus:ring-red-500 outline-none resize-none"
              placeholder="Ej: Error en monto, cheque rechazado..."
              value={motivoAnulacion}
              onChange={(e) => setMotivoAnulacion(e.target.value)}
            />
            <div className="flex gap-2">
              <button
                disabled={procesando}
                onClick={() => {
                  setConfirmarAnular({ id: 0, visible: false });
                  setMotivoAnulacion("");
                }}
                className="flex-1 py-3 font-bold text-slate-500 hover:bg-slate-100 rounded-xl transition-colors disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                onClick={ejecutarAnulacion}
                disabled={procesando}
                className="flex-1 py-3 font-bold bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {procesando ? "Anulando..." : "Confirmar"}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 flex flex-col max-h-[88vh]">
        {/* HEADER */}
        <div className="p-5 border-b border-slate-100 bg-slate-50 shrink-0">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">
                📜 Detalle de Venta
              </h3>
              <p className="text-slate-500 text-sm">
                Venta{" "}
                <span className="text-blue-600 font-bold">#{venta?.id}</span>
                <span className="text-slate-400 text-xs ml-2">
                  {getLabelVenta()}
                </span>
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <span className="block text-[10px] font-bold uppercase text-slate-400">
                  Deuda Actual
                </span>
                {cargando ? (
                  <span className="text-sm text-slate-400 italic">
                    calculando...
                  </span>
                ) : (
                  <span
                    className={`text-lg font-black ${saldoPendienteActual <= 0.05 ? "text-emerald-600" : "text-red-600"}`}
                  >
                    Q{saldoPendienteActual.toFixed(2)}
                  </span>
                )}
              </div>
              <button
                onClick={alCerrar}
                className="text-slate-400 hover:text-slate-700 text-2xl font-black"
              >
                ✕
              </button>
            </div>
          </div>

          {/* TABS */}
          <div className="flex gap-1 mt-3 bg-slate-200 p-1 rounded-xl">
            <button
              onClick={() => setTabActiva("pagos")}
              className={`flex-1 py-2 rounded-lg text-xs font-black transition-all ${tabActiva === "pagos" ? "bg-white text-blue-700 shadow-md" : "text-slate-500 hover:text-slate-700"}`}
            >
              💰 Pagos y Abonos
            </button>
            <button
              onClick={() => setTabActiva("auditoria")}
              className={`flex-1 py-2 rounded-lg text-xs font-black transition-all ${tabActiva === "auditoria" ? "bg-white text-blue-700 shadow-md" : "text-slate-500 hover:text-slate-700"}`}
            >
              📋 Auditoría
            </button>
          </div>
        </div>

        {tabActiva === "pagos" && (
          <>
            {/* Pago original */}
            <div className="px-5 py-3 bg-blue-50 border-b border-blue-100 shrink-0">
              <p className="text-[10px] font-black text-blue-500 uppercase mb-1">
                Pago registrado en la venta
              </p>
              <div className="flex flex-wrap gap-2">
                {Number(venta.pagoEfectivo || 0) > 0 && (
                  <span className="bg-emerald-100 text-emerald-700 text-xs font-black px-2 py-1 rounded-lg border border-emerald-200">
                    💵 Q{Number(venta.pagoEfectivo).toFixed(2)}
                  </span>
                )}
                {Number(venta.pagoDeposito || 0) > 0 && (
                  <div className="flex flex-col gap-0.5">
                    <span className="bg-blue-100 text-blue-700 text-xs font-black px-2 py-1 rounded-lg border border-blue-200">
                      🏦 Q{Number(venta.pagoDeposito).toFixed(2)}
                    </span>
                    {venta.referenciaBancaria && (
                      <span className="text-[9px] text-slate-500 pl-1 font-mono">
                        Ref: <strong>{venta.referenciaBancaria}</strong>
                        {venta.bancoDeposito ? ` • ${venta.bancoDeposito}` : ""}
                      </span>
                    )}
                  </div>
                )}
                {Number(venta.pagoCredito || 0) > 0 && (
                  <span className="bg-purple-100 text-purple-700 text-xs font-black px-2 py-1 rounded-lg border border-purple-200">
                    📝 Crédito Q{Number(venta.pagoCredito).toFixed(2)}
                  </span>
                )}
                {Number(venta.cambio || 0) > 0 && (
                  <span className="bg-amber-100 text-amber-700 text-xs font-black px-2 py-1 rounded-lg border border-amber-200">
                    ↩️ Cambio Q{Number(venta.cambio).toFixed(2)}
                  </span>
                )}
              </div>
            </div>

            {/* TIMELINE */}
            <div className="flex-1 overflow-y-auto p-5">
              {cargando ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mr-3" />
                  <p className="text-slate-400 font-bold text-sm">
                    Cargando abonos...
                  </p>
                </div>
              ) : historialReal.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-4xl mb-2">📭</p>
                  <p className="text-slate-400 font-bold text-sm">
                    {pagoInicialCredito === 0
                      ? "Venta cobrada completamente al registrarse"
                      : "Sin abonos registrados aún"}
                  </p>
                </div>
              ) : (
                <div className="relative border-l-2 border-slate-200 ml-3 space-y-5 pb-2">
                  {historialReal.map((log: any, idx: number) => (
                    <div
                      key={log.id || idx}
                      className={`relative pl-8 ${log.anulado ? "opacity-80" : ""}`}
                    >
                      <div
                        className={`absolute -left-[9px] top-1 w-4 h-4 rounded-full border-2 border-white ring-2 ${log.anulado ? "bg-red-500 ring-red-100" : "bg-emerald-500 ring-emerald-100"}`}
                      />

                      <div
                        className={`p-4 rounded-xl border ${log.anulado ? "bg-red-50 border-red-200" : "bg-white border-slate-200 hover:shadow-md"} transition-all`}
                      >
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`text-[10px] font-black uppercase px-2 py-1 rounded tracking-wider border ${log.anulado ? "text-red-700 bg-red-100 border-red-200" : "text-emerald-700 bg-emerald-50 border-emerald-200"}`}
                            >
                              {log.anulado ? "🚫 ANULADO" : "💰 ABONO"}
                            </span>
                            {!log.anulado && (
                              <button
                                onClick={() =>
                                  setConfirmarAnular({
                                    id: log.id,
                                    visible: true,
                                  })
                                }
                                className="text-[10px] font-black uppercase bg-red-100 text-red-600 hover:bg-red-600 hover:text-white px-3 py-1 rounded-lg transition-all active:scale-95"
                              >
                                Anular
                              </button>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-400 font-mono bg-slate-100 px-2 py-1 rounded whitespace-nowrap">
                            {log.fecha
                              ? new Date(log.fecha).toLocaleString("es-GT")
                              : "---"}
                          </span>
                        </div>

                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <p
                              className={`text-slate-600 text-sm font-medium ${log.anulado ? "line-through text-slate-400" : ""}`}
                            >
                              {log.nota || "Abono a cuenta"}
                            </p>
                            <BadgePago
                              pagoEfectivo={log.pagoEfectivo}
                              pagoDeposito={log.pagoDeposito}
                              referencia={log.referenciaBancaria}
                              banco={log.bancoDeposito}
                            />
                          </div>
                          <span
                            className={`text-xl font-black ml-4 ${log.anulado ? "text-red-400 line-through" : "text-slate-900"}`}
                          >
                            Q{Number(log.monto).toFixed(2)}
                          </span>
                        </div>

                        {log.anulado && log.motivoAnulacion && (
                          <div className="mt-3 p-2 bg-white/80 rounded-lg border border-red-200 text-[11px] text-red-700">
                            <span className="font-black uppercase text-[9px] block">
                              Motivo:
                            </span>
                            {log.motivoAnulacion}
                          </div>
                        )}

                        <div className="flex flex-col gap-1 mt-3 pt-2 border-t border-slate-100 text-[10px]">
                          <span className="text-slate-500 font-bold">
                            👤 Recibido por: {log.usuario || "Sistema"}
                          </span>
                          {log.anulado && (
                            <span className="text-red-600 font-bold">
                              ❌ Anulado por: {log.anuladoPor || "Admin"}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* TAB: AUDITORÍA */}
        {tabActiva === "auditoria" && (
          <div className="flex-1 overflow-y-auto p-5">
            {cargandoAuditoria ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mr-3" />
                <p className="text-slate-400 font-bold text-sm">
                  Cargando auditoría...
                </p>
              </div>
            ) : auditoria.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-4xl mb-2">📋</p>
                <p className="text-slate-400 font-bold text-sm">
                  Sin registros de auditoría
                </p>
              </div>
            ) : (
              <div className="relative border-l-2 border-slate-200 ml-3 space-y-4 pb-2">
                {auditoria.map((log: any, idx: number) => {
                  const iconMap: Record<string, string> = {
                    VENTA_CREADA: "🛒",
                    VENTA_EDITADA: "✏️",
                    VENTA_ANULADA: "🚫",
                    ABONO_RECIBIDO: "💰",
                    ABONO_ANULADO: "❌",
                    ENTREGA_PARCIAL: "📦",
                    ENTREGA_TOTAL: "✅",
                    SALDO_CARGADO: "💳",
                  };
                  const colorMap: Record<string, string> = {
                    VENTA_CREADA: "bg-emerald-500 ring-emerald-100",
                    VENTA_EDITADA: "bg-amber-500 ring-amber-100",
                    VENTA_ANULADA: "bg-red-500 ring-red-100",
                    ABONO_RECIBIDO: "bg-blue-500 ring-blue-100",
                    ABONO_ANULADO: "bg-red-400 ring-red-100",
                    ENTREGA_PARCIAL: "bg-purple-500 ring-purple-100",
                    ENTREGA_TOTAL: "bg-emerald-600 ring-emerald-100",
                    SALDO_CARGADO: "bg-teal-500 ring-teal-100",
                  };
                  const icon = iconMap[log.accion] || "📝";
                  const dotColor =
                    colorMap[log.accion] || "bg-slate-400 ring-slate-100";

                  return (
                    <div key={log.id || idx} className="relative pl-8">
                      <div
                        className={`absolute -left-[9px] top-1 w-4 h-4 rounded-full border-2 border-white ring-2 ${dotColor}`}
                      />
                      <div className="p-3 rounded-xl border border-slate-200 bg-white hover:shadow-md transition-all">
                        <div className="flex justify-between items-start mb-1">
                          <span className="text-xs font-black uppercase text-slate-600 flex items-center gap-1">
                            {icon} {log.accion?.replace(/_/g, " ")}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono bg-slate-100 px-2 py-0.5 rounded whitespace-nowrap">
                            {log.createdAt
                              ? new Date(log.createdAt).toLocaleString("es-GT")
                              : "---"}
                          </span>
                        </div>
                        <p className="text-sm text-slate-700">
                          {log.descripcion}
                        </p>
                        {log.usuario && (
                          <p className="text-[10px] text-slate-400 font-bold mt-1">
                            👤 {log.usuario.nombre || "Sistema"}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* FOOTER */}

        <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-between items-center shrink-0">
          {/* SELECTOR DE FORMATO DE IMPRESIÓN */}
          <div className="relative">
            <button
              onClick={() =>
                setMostrarOpcionesImpresion(!mostrarOpcionesImpresion)
              }
              disabled={cargando}
              className="flex items-center gap-2 bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 px-5 py-2.5 rounded-xl font-bold transition-all disabled:opacity-50 shadow-sm"
            >
              🖨️ Estado de Cuenta
              <svg
                className={`w-4 h-4 transition-transform ${mostrarOpcionesImpresion ? "rotate-180" : ""}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </button>

            {/* 🔥 DROPDOWN DE OPCIONES */}
            {mostrarOpcionesImpresion && (
              <div
                className="absolute bottom-full mb-2 left-0 bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden z-50 min-w-[240px]"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="p-2">
                  <button
                    onClick={() => {
                      onImprimir("TICKET");
                      setMostrarOpcionesImpresion(false);
                    }}
                    className="w-full px-4 py-3 text-left hover:bg-slate-50 rounded-lg flex items-center gap-3 font-bold text-sm transition-all group"
                  >
                    <span className="text-2xl group-hover:scale-110 transition-transform">
                      🎫
                    </span>
                    <div className="flex-1">
                      <div className="text-slate-800">Formato Ticket</div>
                      <div className="text-xs text-slate-400 font-normal">
                        Térmico 58mm
                      </div>
                    </div>
                  </button>

                  <div className="h-px bg-slate-100 my-1" />

                  <button
                    onClick={() => {
                      onImprimir("CARTA");
                      setMostrarOpcionesImpresion(false);
                    }}
                    className="w-full px-4 py-3 text-left hover:bg-slate-50 rounded-lg flex items-center gap-3 font-bold text-sm transition-all group"
                  >
                    <span className="text-2xl group-hover:scale-110 transition-transform">
                      📄
                    </span>
                    <div className="flex-1">
                      <div className="text-slate-800">Formato Carta</div>
                      <div className="text-xs text-slate-400 font-normal">
                        Letter (8.5" x 11")
                      </div>
                    </div>
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            onClick={alCerrar}
            className="bg-slate-800 hover:bg-slate-900 text-white px-6 py-2.5 rounded-xl font-bold shadow-lg transition-all"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
