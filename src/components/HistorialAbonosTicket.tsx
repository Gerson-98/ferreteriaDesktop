import React, { useEffect, useState } from "react";

// Helper moneda
const formatoMoneda = (valor: any) => {
  return new Intl.NumberFormat("es-GT", {
    style: "currency",
    currency: "GTQ",
    minimumFractionDigits: 2,
  }).format(Number(valor) || 0);
};

// Helper fecha corta para ticket
const formatoFecha = (fecha: any) => {
  if (!fecha) return "-";
  return new Date(fecha).toLocaleDateString("es-GT", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
};

// ─────────────────────────────────────────────────────
// MODO GLOBAL: Estado de Cuenta completo del cliente
// Se activa cuando datos.modoGlobal === true
// ─────────────────────────────────────────────────────
function TicketEstadoCuentaGlobal({ datos }: { datos: any }) {
  const { config } = datos;

  const deudaTotal = Number(datos.deudaTotal || 0);
  const totalAbonado = Number(datos.totalAbonado || 0);
  const totalAnticipos = Number(datos.totalAnticipos || 0);
  const saldoPendiente = Number(datos.saldoPendiente || 0);
  const estaAlDia = saldoPendiente <= 0.01 && totalAnticipos >= 0;
  const ultimosMovimientos: any[] = datos.ultimosMovimientos || [];

  return (
    <div className="min-h-screen bg-white flex justify-center p-2 cursor-default">
      <div className="bg-white w-full max-w-[80mm] shadow-xl px-3 py-4 text-black font-mono text-[11px] leading-tight">
        {/* 1. ENCABEZADO EMPRESA */}
        <div className="text-center border-b border-dashed border-black pb-3 mb-3">
          <h1 className="text-base font-black uppercase tracking-tight break-words">
            {config?.nombre || "MI EMPRESA"}
          </h1>
          <p className="text-[9px] text-black mt-0.5">
            {config?.direccion || "Ciudad"}
          </p>
          {config?.telefono && (
            <p className="text-[9px] text-black">Tel: {config.telefono}</p>
          )}
          {config?.nit && (
            <p className="text-[9px] text-black">NIT: {config.nit}</p>
          )}
        </div>

        {/* 2. TÍTULO */}
        <div className="text-center mb-3">
          <h2 className="text-xs font-black uppercase border-2 border-black inline-block px-2 py-0.5 rounded-sm">
            ESTADO DE CUENTA
          </h2>
          <p className="text-[9px] text-black mt-1">
            {new Date().toLocaleString("es-GT")}
          </p>
        </div>

        {/* 3. DATOS DEL CLIENTE */}
        <div className="border-b border-dashed border-black pb-2 mb-3 text-[10px]">
          <div className="mt-0.5">
            <span className="block text-black text-[9px]">Cliente:</span>
            <span className="font-black uppercase text-xs block truncate">
              {datos.clienteNombre || "—"}
            </span>
          </div>
          {datos.clienteNit && datos.clienteNit !== "C/F" && (
            <div className="flex justify-between mt-0.5">
              <span className="text-black">NIT:</span>
              <span className="font-bold">{datos.clienteNit}</span>
            </div>
          )}
          <div className="flex justify-between mt-0.5">
            <span className="text-black">Ventas registradas:</span>
            <span className="font-bold">{datos.totalVentas ?? "—"}</span>
          </div>
          {(datos.ventasPendientes ?? 0) > 0 && (
            <div className="flex justify-between">
              <span className="text-black">Cuentas pendientes:</span>
              <span className="font-bold">{datos.ventasPendientes}</span>
            </div>
          )}
        </div>

        {/* 4. RESUMEN FINANCIERO */}
        <div className="border border-black rounded p-2 mb-4 text-[10px]">
          <div className="text-[9px] font-black uppercase text-black mb-1 tracking-wider">
            RESUMEN GENERAL
          </div>
          <div className="flex justify-between mb-1">
            <span>Deuda Total (créditos):</span>
            <span className="font-bold">{formatoMoneda(deudaTotal)}</span>
          </div>
          <div className="flex justify-between mb-1">
            <span>Total Abonado:</span>
            <span className="font-bold">{formatoMoneda(totalAbonado)}</span>
          </div>
          {totalAnticipos > 0 && (
            <div className="flex justify-between mb-1">
              <span>Saldo a Favor:</span>
              <span className="font-bold">{formatoMoneda(totalAnticipos)}</span>
            </div>
          )}
          <div className="border-t border-black my-1"></div>
          <div className="flex justify-between items-center text-xs">
            <span className="font-black uppercase">Saldo Pendiente:</span>
            <span className="font-black text-sm">
              {formatoMoneda(saldoPendiente)}
            </span>
          </div>
          {estaAlDia && (
            <div className="text-center text-[9px] font-black text-black uppercase mt-1">
              -- CUENTA AL DÍA --
            </div>
          )}
          {totalAnticipos > 0 && (
            <div className="text-center text-[9px] text-black mt-1">
              Tiene saldo a favor de {formatoMoneda(totalAnticipos)}
            </div>
          )}
        </div>

        {/* 5. ÚLTIMOS MOVIMIENTOS */}
        {ultimosMovimientos.length > 0 && (
          <div className="mb-2">
            <div className="flex justify-between border-b border-black text-[9px] font-black pb-1 mb-2">
              <span>ÚLTIMOS MOVIMIENTOS</span>
              <span className="text-[8px] font-normal">
                ({ultimosMovimientos.length})
              </span>
            </div>
            {ultimosMovimientos.map((mov: any, i: number) => {
              const esVenta = mov.tipo === "VENTA";
              const esAnticipo = mov.tipo === "ANTICIPO";
              return (
                <div
                  key={i}
                  className="mb-1.5 pb-1.5 border-b border-dashed border-black"
                >
                  <div className="flex justify-between text-[9px] text-black mb-0.5">
                    <span>{formatoFecha(mov.fecha)}</span>
                    <span
                      className={`text-[8px] font-black px-1 rounded ${
                        esVenta ? "bg-black text-white" : esAnticipo ? "" : ""
                      }`}
                    >
                      {mov.tipo}
                    </span>
                  </div>
                  <div className="flex justify-between font-bold text-[10px]">
                    <span>{mov.descripcion}</span>
                    <span>{formatoMoneda(mov.monto)}</span>
                  </div>
                  {esVenta && mov.credito > 0 && (
                    <div className="flex justify-between text-[9px] text-black">
                      <span>A crédito:</span>
                      <span>{formatoMoneda(mov.credito)}</span>
                    </div>
                  )}
                  {esVenta && mov.estadoPago && (
                    <div className="text-[8px] text-black">
                      Estado: {mov.estadoPago}
                    </div>
                  )}
                  {!esVenta && mov.metodoPago && (
                    <div className="text-[8px] text-black">
                      Vía:{" "}
                      {mov.metodoPago === "DEPOSITO" ? "Depósito" : "Efectivo"}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* 6. PIE DE PÁGINA */}
        <div className="text-center text-[9px] text-black border-t border-dashed border-black pt-2 mt-4">
          <p>{config?.mensajeFinal || "Gracias por su preferencia"}</p>
        </div>

        {/* 7. BOTONES (No se imprimen) */}
        <div className="mt-6 flex flex-col gap-2 print:hidden">
          <button
            onClick={() => window.print()}
            className="bg-slate-900 hover:bg-black text-white py-2 text-xs font-bold rounded shadow transition"
          >
            IMPRIMIR TICKET
          </button>
          <button
            onClick={async () => {
              try {
                const ipc = (window as any).require("electron").ipcRenderer;
                const res = await ipc.invoke("guardar-pdf");
                if (res?.success) {
                  const btn = document.getElementById("btn-pdf-Habono");
                  if (btn) {
                    btn.textContent = "✅ Guardado";
                    setTimeout(() => {
                      btn.textContent = "📥 Descargar PDF";
                    }, 2000);
                  }
                }
              } catch (e) {
                console.error("Error al generar PDF:", e);
                alert("Error: " + e);
              }
            }}
            id="btn-pdf-Habono"
            className="bg-emerald-600 text-white py-2 font-bold rounded hover:bg-emerald-700 transition-colors text-xs"
          >
            📥 Descargar PDF
          </button>
          <button
            onClick={() => window.close()}
            className="bg-slate-300 hover:bg-slate-400 text-black py-2 text-xs font-bold rounded shadow transition"
          >
            CERRAR
          </button>
        </div>

        {/* ESTILOS DE IMPRESIÓN */}
        <style>{`
  @media print {
    @page { 
      margin: 0; 
      size: 80mm auto; 
    }
    body { 
      background: white !important; 
      margin: 0 !important; 
      padding: 0 !important; 
    }
    * {
      color: #000000 !important;
      border-color: #000000 !important;
      text-shadow: none !important;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .bg-slate-100, .bg-slate-200, .bg-slate-50 {
      background-color: transparent !important;
    }
    .min-h-screen, .ticket-container { 
      min-height: auto !important; 
      background: white !important;
      padding-left: 2mm !important;
      padding-right: 2mm !important;
      margin: 0 !important;
    }
    .bg-white { 
      box-shadow: none !important; 
      width: 100% !important; 
      max-width: none !important; 
      padding-top: 0 !important; 
    }
    .print\\:hidden { 
      display: none !important; 
    }
  }
`}</style>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────
// MODO INDIVIDUAL: Estado de cuenta de una venta específica
// Lógica original intacta
// ─────────────────────────────────────────────────────
function TicketVentaIndividual({ datos }: { datos: any }) {
  const { config } = datos;

  const abonosOrdenados = [...(datos.listaAbonos || [])].sort(
    (a: any, b: any) =>
      new Date(a.fecha).getTime() - new Date(b.fecha).getTime(),
  );

  const totalAbonadoReal = abonosOrdenados.reduce(
    (acc: number, abono: any) =>
      acc + (abono.anulado ? 0 : Number(abono.monto)),
    0,
  );

  const totalVenta = Number(datos.totalVenta);
  const pagoCreditoInicial = Number(datos.pagoCredito || 0);

  const deudaBase =
    pagoCreditoInicial > 0
      ? pagoCreditoInicial
      : datos.estadoPago === "PENDIENTE" || datos.estadoPago === "PARCIAL"
        ? totalVenta
        : 0;

  const saldoPendienteReal = (() => {
    if (datos.estadoPago === "PAGADO") return 0;
    const saldoCalculado = Math.max(0, deudaBase - totalAbonadoReal);
    return saldoCalculado < 0.01 ? 0 : saldoCalculado;
  })();

  const estaLiquidada = saldoPendienteReal <= 0.01;

  let saldoProgresivo = deudaBase;
  const abonosConCalculo = abonosOrdenados.map((abono: any) => {
    if (!abono.anulado) {
      saldoProgresivo = Math.max(0, saldoProgresivo - Number(abono.monto));
    }
    return { ...abono, saldoCalculado: saldoProgresivo };
  });

  return (
    <div className="min-h-screen bg-white flex justify-center p-2 cursor-default">
      <div className="bg-white w-full max-w-[80mm] shadow-xl px-3 py-4 text-black font-mono text-[11px] leading-tight">
        {/* 1. ENCABEZADO EMPRESA */}
        <div className="text-center border-b border-dashed border-black pb-3 mb-3">
          <h1 className="text-base font-black uppercase tracking-tight break-words">
            {config?.nombre || "MI EMPRESA"}
          </h1>
          <p className="text-[9px] text-black mt-0.5">
            {config?.direccion || "Ciudad"}
          </p>
          {config?.telefono && (
            <p className="text-[9px] text-black">Tel: {config.telefono}</p>
          )}
          {config?.nit && (
            <p className="text-[9px] text-black">NIT: {config.nit}</p>
          )}
        </div>

        {/* 2. TÍTULO DEL DOCUMENTO */}
        <div className="text-center mb-3">
          <h2 className="text-xs font-black uppercase border-2 border-black inline-block px-2 py-0.5 rounded-sm">
            ESTADO DE CUENTA
          </h2>
          <p className="text-[9px] text-black mt-1">
            {new Date().toLocaleString("es-GT")}
          </p>
        </div>

        {/* 3. DATOS CLIENTE Y VENTA */}
        <div className="border-b border-dashed border-black pb-2 mb-2 text-[10px]">
          <div className="flex justify-between">
            <span className="text-black">Ref. Venta:</span>
            <span className="font-bold">#{datos.ventaId}</span>
          </div>
          <div className="mt-1">
            <span className="block text-black text-[9px]">Cliente:</span>
            <span className="font-bold uppercase text-xs block truncate">
              {datos.cliente}
            </span>
          </div>
        </div>

        {/* 4. RESUMEN FINANCIERO */}
        <div className="bg-white border border-black rounded p-2 mb-4 text-[10px]">
          <div className="text-[9px] font-black uppercase text-black mb-1 tracking-wider">
            RESUMEN
          </div>
          <div className="flex justify-between mb-1">
            <span>Total Venta:</span>
            <span className="font-bold">{formatoMoneda(totalVenta)}</span>
          </div>
          {Number(datos.pagoEfectivo || 0) > 0 && (
            <div className="flex justify-between mb-1 text-[9px] text-black">
              <span>Pagado efectivo:</span>
              <span>{formatoMoneda(datos.pagoEfectivo)}</span>
            </div>
          )}
          {Number(datos.pagoDeposito || 0) > 0 && (
            <div className="flex justify-between mb-1 text-[9px] text-black">
              <span>Pagado depósito:</span>
              <span>{formatoMoneda(datos.pagoDeposito)}</span>
            </div>
          )}
          {pagoCreditoInicial > 0 && (
            <div className="flex justify-between mb-1 font-bold">
              <span>Crédito otorgado:</span>
              <span>{formatoMoneda(pagoCreditoInicial)}</span>
            </div>
          )}
          <div className="border-t border-black my-1"></div>
          <div className="flex justify-between mb-1">
            <span>Total abonado:</span>
            <span className="font-bold">{formatoMoneda(totalAbonadoReal)}</span>
          </div>
          <div className="border-t border-black my-1"></div>
          <div className="flex justify-between items-center text-xs">
            <span className="font-bold uppercase">Saldo Pendiente:</span>
            <span className="font-black text-sm">
              {formatoMoneda(saldoPendienteReal)}
            </span>
          </div>
          {estaLiquidada && (
            <div className="text-center text-[9px] font-bold text-black uppercase mt-1">
              -- CUENTA PAGADA --
            </div>
          )}
        </div>

        {/* 5. LISTA DE ABONOS */}
        <div className="mb-2">
          <div className="flex justify-between border-b border-black text-[9px] font-bold pb-1 mb-2">
            <span>FECHA / PAGO</span>
            <span>SALDO</span>
          </div>

          {abonosConCalculo.length > 0 ? (
            abonosConCalculo.map((abono: any, i: number) => (
              <div
                key={i}
                className={`mb-2 pb-2 border-b border-dashed border-black ${abono.anulado ? "opacity-50" : ""}`}
              >
                <div className="flex justify-between text-[9px] text-black mb-0.5">
                  <span>{formatoFecha(abono.fecha)}</span>
                  <span className="text-[8px]">#{i + 1}</span>
                </div>
                <div className="flex justify-between font-bold text-[10px] items-center">
                  <div className="flex flex-col">
                    <span
                      className={abono.anulado ? "line-through text-black" : ""}
                    >
                      {(() => {
                        const ef = Number(abono.pagoEfectivo || 0);
                        const dp = Number(abono.pagoDeposito || 0);
                        if (abono.anulado) return "ANULADO";
                        if (ef > 0 && dp > 0) return "MIXTO";
                        if (dp > 0) return "DEPOSITO";
                        return "EFECTIVO";
                      })()}
                    </span>
                    {abono.anulado && (
                      <span className="text-[8px] text-black font-normal">
                        Sin efecto
                      </span>
                    )}
                  </div>
                  <span
                    className={abono.anulado ? "line-through text-black" : ""}
                  >
                    {formatoMoneda(abono.monto)}
                  </span>
                </div>
                {!abono.anulado && (
                  <div className="flex justify-between text-[9px] text-black mt-0.5">
                    <span>Restante:</span>
                    <span>{formatoMoneda(abono.saldoCalculado)}</span>
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="text-center text-black italic py-2">
              Sin abonos registrados
            </div>
          )}
        </div>

        {/* 6. PIE DE PÁGINA */}
        <div className="text-center text-[9px] text-black border-t border-dashed border-black pt-2 mt-4">
          <p>{config?.mensajeFinal || "Gracias por su preferencia"}</p>
        </div>

        {/* 7. BOTONES (No se imprimen) */}
        <div className="mt-6 flex flex-col gap-2 print:hidden">
          <button
            onClick={() => window.print()}
            className="bg-slate-900 hover:bg-black text-white py-2 text-xs font-bold rounded shadow transition"
          >
            IMPRIMIR TICKET
          </button>
          <button
            onClick={async () => {
              try {
                const ipc = (window as any).require("electron").ipcRenderer;
                const res = await ipc.invoke("guardar-pdf");
                if (res?.success) {
                  const btn = document.getElementById("btn-pdf-Habono");
                  if (btn) {
                    btn.textContent = "✅ Guardado";
                    setTimeout(() => {
                      btn.textContent = "📥 Descargar PDF";
                    }, 2000);
                  }
                }
              } catch (e) {
                console.error("Error al generar PDF:", e);
                alert("Error: " + e);
              }
            }}
            id="btn-pdf-Habono"
            className="bg-emerald-600 text-white py-2 font-bold rounded hover:bg-emerald-700 transition-colors text-xs"
          >
            📥 Descargar PDF
          </button>
          <button
            onClick={() => window.close()}
            className="bg-slate-300 hover:bg-slate-400 text-black py-2 text-xs font-bold rounded shadow transition"
          >
            CERRAR
          </button>
        </div>

        {/* ESTILOS DE IMPRESIÓN */}
        <style>{`
  @media print {
    @page { 
      margin: 0; 
      size: 80mm auto; 
    }
    body { 
      background: white !important; 
      margin: 0 !important; 
      padding: 0 !important; 
    }
    * {
      color: #000000 !important;
      border-color: #000000 !important;
      text-shadow: none !important;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .bg-slate-100, .bg-slate-200, .bg-slate-50 {
      background-color: transparent !important;
    }
    .min-h-screen, .ticket-container { 
      min-height: auto !important; 
      background: white !important;
      padding-left: 2mm !important;
      padding-right: 2mm !important;
      margin: 0 !important;
    }
    .bg-white { 
      box-shadow: none !important; 
      width: 100% !important; 
      max-width: none !important; 
      padding-top: 0 !important; 
    }
    .print\\:hidden { 
      display: none !important; 
    }
  }
`}</style>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────
// COMPONENTE RAÍZ — Decide qué modo renderizar
// ─────────────────────────────────────────────────────
export default function HistorialAbonosTicket() {
  const [datos, setDatos] = useState<any>(null);

  useEffect(() => {
    let ipcRenderer: any;
    try {
      ipcRenderer = (window as any).require("electron").ipcRenderer;
    } catch (error) {
      console.error("Error cargando ipcRenderer", error);
      return;
    }

    const recibirDatos = (_event: any, data: any) => {
      setDatos(data);
    };

    // Leer el channelId único que main.ts pasó en la URL
    const hash = window.location.hash;
    const channelId =
      new URLSearchParams(hash.includes("?") ? hash.split("?")[1] : "").get(
        "channel",
      ) || "ventana-historial-lista";

    ipcRenderer.on("datos-historial", recibirDatos);
    ipcRenderer.send(channelId);

    return () => {
      ipcRenderer.removeListener("datos-historial", recibirDatos);
    };
  }, []);

  if (!datos)
    return (
      <div className="flex h-screen items-center justify-center bg-white text-xs font-bold text-black animate-pulse">
        Cargando ticket...
      </div>
    );

  // 🔥 CLAVE: Si modoGlobal = true → Estado de Cuenta completo del cliente
  //           Si modoGlobal = false/undefined → Estado de cuenta de una venta
  if (datos.modoGlobal) {
    return <TicketEstadoCuentaGlobal datos={datos} />;
  }

  return <TicketVentaIndividual datos={datos} />;
}
