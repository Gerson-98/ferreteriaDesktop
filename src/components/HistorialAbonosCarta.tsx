import React, { useEffect, useState } from "react";

const formatoMoneda = (valor: any) => `Q${(Number(valor) || 0).toFixed(2)}`;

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

export default function HistorialAbonosCarta() {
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
    const hash = window.location.hash; // ej: "#/imprimir-historial-carta?channel=ventana-historial-lista-1234-0.567"
    const channelId =
      new URLSearchParams(hash.includes("?") ? hash.split("?")[1] : "").get(
        "channel",
      ) || "ventana-historial-lista";

    ipcRenderer.on("datos-historial", recibirDatos);
    ipcRenderer.send(channelId); // dispara el canal único (o el fijo como fallback)

    return () => {
      ipcRenderer.removeListener("datos-historial", recibirDatos);
    };
  }, []);

  if (!datos)
    return (
      <div className="flex h-screen items-center justify-center bg-white text-black font-bold animate-pulse">
        Preparando estado de cuenta...
      </div>
    );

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
    const saldoCalc = Math.max(0, deudaBase - totalAbonadoReal);
    return saldoCalc < 0.01 ? 0 : saldoCalc;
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
    <div className="min-h-screen bg-white p-8 flex flex-col items-center font-sans text-black">
      <div className="recibo-hoja bg-white shadow-2xl p-10 max-w-3xl w-full relative border border-black">
        {/* ENCABEZADO */}
        <div className="flex justify-between items-start border-b-2 border-black pb-6 mb-6">
          <div>
            <h1 className="text-3xl font-black text-black uppercase tracking-tight">
              {config?.nombre || "MI EMPRESA"}
            </h1>
            <p className="text-black mt-1 text-sm max-w-xs leading-relaxed">
              {config?.direccion || ""} <br />
              {config?.telefono ? `Tel: ${config.telefono}` : ""} <br />
              NIT: {config?.nit || "C/F"}
            </p>
          </div>

          <div className="text-right">
            <div className="bg-white p-4 rounded-lg border border-black">
              <h2 className="text-xl font-bold text-black">ESTADO DE CUENTA</h2>
              <p className="text-sm text-black mt-1">Fecha de Emisión</p>
              <p className="text-lg font-mono font-bold text-black">
                {new Date().toLocaleDateString("es-GT", { dateStyle: "long" })}
              </p>
            </div>
          </div>
        </div>

        {/* INFO CLIENTE Y VENTA */}
        <div className="grid grid-cols-2 gap-10 mb-6">
          <div>
            <h3 className="text-xs font-bold text-black uppercase tracking-wider mb-2">
              Cliente:
            </h3>
            <div className="text-xl font-bold text-black border-b border-dashed border-black pb-1">
              {datos.cliente}
            </div>
          </div>
          <div>
            <h3 className="text-xs font-bold text-black uppercase tracking-wider mb-2">
              Referencia:
            </h3>
            <div className="text-lg text-black">
              Venta <span className="font-bold">#{datos.ventaId}</span>
            </div>
          </div>
        </div>

        {/* RESUMEN FINANCIERO */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          <div className="bg-white p-4 rounded-xl border border-black text-center">
            <p className="text-[10px] font-bold text-black uppercase">
              Total Venta
            </p>
            <p className="text-lg font-black text-black">
              {formatoMoneda(totalVenta)}
            </p>
          </div>
          {pagoCreditoInicial > 0 && pagoCreditoInicial < totalVenta && (
            <div className="bg-purple-50 p-4 rounded-xl border border-purple-200 text-center">
              <p className="text-[10px] font-bold text-purple-500 uppercase">
                Crédito
              </p>
              <p className="text-lg font-black text-purple-700">
                {formatoMoneda(pagoCreditoInicial)}
              </p>
            </div>
          )}
          <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-200 text-center">
            <p className="text-[10px] font-bold text-emerald-500 uppercase">
              Total Abonado
            </p>
            <p className="text-lg font-black text-emerald-700">
              {formatoMoneda(totalAbonadoReal)}
            </p>
          </div>
          <div
            className={`p-4 rounded-xl border text-center ${estaLiquidada ? "bg-emerald-50 border-emerald-200" : "bg-red-50 border-red-200"}`}
          >
            <p
              className={`text-[10px] font-bold uppercase ${estaLiquidada ? "text-emerald-500" : "text-red-500"}`}
            >
              Saldo Pendiente
            </p>
            <p
              className={`text-lg font-black ${estaLiquidada ? "text-emerald-700" : "text-red-700"}`}
            >
              {formatoMoneda(saldoPendienteReal)}
            </p>
          </div>
        </div>

        {/* ESTADO */}
        {estaLiquidada && (
          <div className="mb-6 text-center">
            <span className="inline-block px-8 py-3 border-4 border-double border-emerald-600 font-black text-emerald-600 uppercase tracking-[0.2em] rounded-lg rotate-[-2deg]">
              ¡CUENTA LIQUIDADA!
            </span>
          </div>
        )}

        {/* TABLA DE ABONOS */}
        <div className="mb-10">
          <div className="bg-slate-800 text-white rounded-t-lg px-6 py-3 font-bold text-sm uppercase">
            Historial de Pagos
          </div>

          <div className="border-x border-b border-black rounded-b-lg overflow-hidden">
            {abonosConCalculo.length > 0 ? (
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-white border-b border-black text-[10px] uppercase font-bold text-black">
                    <th className="px-4 py-3 text-left">#</th>
                    <th className="px-4 py-3 text-left">Fecha</th>
                    <th className="px-4 py-3 text-left">Detalle</th>
                    <th className="px-4 py-3 text-right">Abono</th>
                    <th className="px-4 py-3 text-right">Saldo</th>
                  </tr>
                </thead>
                <tbody>
                  {abonosConCalculo.map((abono: any, idx: number) => (
                    <tr
                      key={abono.id ?? idx}
                      className={`border-b border-black ${abono.anulado ? "bg-red-50 line-through text-black" : "hover:bg-white"}`}
                    >
                      <td className="px-4 py-3 font-mono text-black">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3 text-black">
                        {formatoFecha(abono.fecha)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {abono.anulado ? (
                            <span className="text-red-500 font-bold text-xs">
                              ANULADO
                            </span>
                          ) : (
                            <>
                              {Number(abono.pagoEfectivo || 0) > 0 && (
                                <span className="text-[9px] bg-emerald-50 text-emerald-700 border border-emerald-100 px-1.5 py-0.5 rounded font-bold">
                                  💵 {formatoMoneda(abono.pagoEfectivo)}
                                </span>
                              )}
                              {Number(abono.pagoDeposito || 0) > 0 && (
                                <span className="text-[9px] bg-blue-50 text-blue-700 border border-blue-100 px-1.5 py-0.5 rounded font-bold">
                                  🏦 {formatoMoneda(abono.pagoDeposito)}
                                </span>
                              )}
                              {abono.referenciaBancaria && (
                                <span className="text-[9px] text-black font-mono">
                                  Ref: {abono.referenciaBancaria}
                                </span>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-black">
                        {formatoMoneda(abono.monto)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono">
                        {abono.anulado ? (
                          <span className="text-red-400">ANUL</span>
                        ) : (
                          formatoMoneda(abono.saldoCalculado)
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-white font-black border-t-2 border-black">
                    <td
                      colSpan={3}
                      className="px-4 py-3 uppercase text-xs tracking-widest text-black"
                    >
                      Total
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-emerald-700">
                      {formatoMoneda(totalAbonadoReal)}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-mono ${estaLiquidada ? "text-emerald-600" : "text-red-600"}`}
                    >
                      {formatoMoneda(saldoPendienteReal)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            ) : (
              <div className="text-center text-black py-8 italic">
                Sin abonos registrados
              </div>
            )}
          </div>
        </div>

        {/* FIRMAS */}
        <div className="grid grid-cols-2 gap-20 mt-16 text-center">
          <div>
            <div className="border-t border-black pt-2 w-3/4 mx-auto"></div>
            <p className="text-[10px] text-black uppercase font-black">
              Sello y Firma de Caja
            </p>
          </div>
          <div>
            <div className="border-t border-black pt-2 w-3/4 mx-auto"></div>
            <p className="text-[10px] text-black uppercase font-black">
              Firma del Cliente
            </p>
          </div>
        </div>

        <div className="mt-10 text-center text-[10px] text-black italic">
          {config?.mensajeFinal || "Gracias por su preferencia"}
        </div>
      </div>

      {/* BOTONES */}
      <div className="fixed bottom-6 right-6 flex gap-3 print:hidden">
        <button
          onClick={() => window.close()}
          className="bg-white text-black font-bold py-3 px-6 rounded-full shadow-lg border border-black"
        >
          Cerrar
        </button>
        <button
          onClick={() => window.print()}
          className="bg-slate-900 text-white font-bold py-3 px-6 rounded-full shadow-lg flex items-center gap-2"
        >
          🖨️ Imprimir
        </button>
        <button
          onClick={async () => {
            try {
              // 1. Usamos la conexión directa (window.require) que sabemos que funciona
              const ipc = (window as any).require("electron").ipcRenderer;

              // 2. Enviamos la orden al main.ts
              const res = await ipc.invoke("guardar-pdf");

              // 3. Si se guardó, cambiamos el texto temporalmente
              if (res?.success) {
                const btn = document.getElementById("btn-pdf-historial");
                if (btn) {
                  btn.textContent = "✅ Guardado";

                  // 4. Regresamos al texto original en 2 segundos
                  setTimeout(() => {
                    btn.textContent = "📥 PDF";
                  }, 2000);
                }
              }
            } catch (err) {
              console.error("Error al guardar PDF Carta:", err);
            }
          }}
          id="btn-pdf-historial"
          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-6 rounded-full shadow-lg flex items-center gap-2 transition"
        >
          📥 PDF
        </button>
      </div>

      <style>{`
        @media print {
          @page { size: portrait; margin: 1cm; }
          body { background: white; -webkit-print-color-adjust: exact; }
          .recibo-hoja { border: 1px solid #e2e8f0 !important; box-shadow: none !important; }
          .print\\:hidden { display: none !important; }
          .mb-10, .mb-8 { page-break-inside: avoid; }
          table { page-break-inside: auto; }
          tr { page-break-inside: avoid; }
          * { color: #000000 !important; border-color: #000000 !important; }
        }
      `}</style>
    </div>
  );
}
