import React, { useEffect, useState } from "react";

// Helper para formatear dinero en Quetzales
// Number() maneja tanto 'number' puro como strings Decimal serializados por Prisma/IPC
const formatoMoneda = (valor: any) => {
  return new Intl.NumberFormat("es-GT", {
    style: "currency",
    currency: "GTQ",
    minimumFractionDigits: 2,
  }).format(Number(valor) || 0);
};

// Helper para fecha con hora
const formatoFecha = (fecha: any) => {
  if (!fecha) return "-";
  return new Date(fecha).toLocaleDateString("es-GT", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function HistorialAbonosPrint() {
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
      <div className="flex h-screen items-center justify-center bg-white text-xl font-bold text-black">
        Cargando reporte...
      </div>
    );

  const { config } = datos;

  // ─── LOGICA DE CALCULO ──────────────────────────────────────────────────────
  //
  // Los datos llegan FRESCOS desde la DB: main.ts re-consulta prisma.abono
  // antes de enviarlos, por lo que siempre reflejan el estado real al momento
  // de abrir la ventana de impresion.

  const abonosOrdenados = [...(datos.listaAbonos || [])].sort(
    (a: any, b: any) =>
      new Date(a.fecha).getTime() - new Date(b.fecha).getTime(),
  );

  // Solo sumamos los abonos que NO estan anulados
  const totalAbonadoReal = abonosOrdenados.reduce(
    (acc: number, abono: any) =>
      acc + (abono.anulado ? 0 : Number(abono.monto)),
    0,
  );

  const totalVenta = Number(datos.totalVenta);
  const pagoEfectivoInicial = Number(datos.pagoEfectivo || 0);
  const pagoDepositoInicial = Number(datos.pagoDeposito || 0);
  const pagoCreditoInicial = Number(datos.pagoCredito || 0);

  // La deuda base es el crédito asignado, NO el total completo.
  // Para ventas mixtas (ej: Q100 total = Q25 efectivo + Q50 depósito + Q25 crédito),
  // la deuda es Q25, no Q100.
  const deudaBase =
    pagoCreditoInicial > 0
      ? pagoCreditoInicial
      : datos.estadoPago === "PENDIENTE" || datos.estadoPago === "PARCIAL"
        ? totalVenta
        : 0;

  const esVentaMixta = pagoEfectivoInicial > 0 || pagoDepositoInicial > 0;

  // 🔥 CORRECCIÓN: Cálculo preciso del saldo pendiente
  const saldoPendienteReal = (() => {
    // Si la venta está marcada como PAGADA, el saldo debe ser 0
    if (datos.estadoPago === "PAGADO") {
      return 0;
    }

    // Calcular el saldo real: deuda - abonos
    const saldoCalculado = Math.max(0, deudaBase - totalAbonadoReal);

    // Si el saldo es menor a 1 centavo, considerar como 0
    // Esto evita errores de redondeo (ej: 0.001 por diferencias de decimales)
    if (saldoCalculado < 0.01) {
      return 0;
    }

    return saldoCalculado;
  })();

  const estaLiquidada = saldoPendienteReal <= 0.01;

  // Saldo progresivo para la tabla: parte de la deuda base (no del total)
  let saldoProgresivo = deudaBase;
  const abonosConCalculo = abonosOrdenados.map((abono: any) => {
    if (!abono.anulado) {
      saldoProgresivo = Math.max(0, saldoProgresivo - Number(abono.monto));
    }
    return { ...abono, saldoCalculado: saldoProgresivo };
  });

  const cantidadAnulados = abonosConCalculo.filter(
    (a: any) => a.anulado,
  ).length;
  // ───────────────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-white text-black p-10 font-sans cursor-default">
      {/* ENCABEZADO */}
      <header className="flex justify-between items-start border-b-2 border-black pb-6 mb-8">
        <div>
          <h1 className="text-3xl font-black uppercase tracking-tight text-black">
            {config?.nombre || "MI EMPRESA"}
          </h1>
          <div className="text-sm text-black mt-1 font-medium">
            <p>{config?.direccion || "Ciudad, Guatemala"}</p>
            <p>NIT: {config?.nit || "C/F"}</p>
            {config?.telefono && <p>Tel: {config.telefono}</p>}
          </div>
        </div>
        <div className="text-right">
          <h2 className="text-xl font-bold text-black uppercase tracking-widest">
            Estado de Cuenta
          </h2>
          <p className="text-sm font-bold text-black mt-1">
            {new Date().toLocaleDateString("es-GT", { dateStyle: "long" })}
          </p>
        </div>
      </header>

      {/* INFO GENERAL */}
      <div className="bg-white p-6 rounded-lg mb-8 border border-black shadow-sm print:shadow-none print:border-black">
        <div className="grid grid-cols-2 gap-y-4 gap-x-8">
          <div>
            <span className="block text-xs font-bold uppercase text-black">
              Cliente
            </span>
            <span className="text-lg font-bold text-black">
              {datos.cliente}
            </span>
          </div>
          <div className="text-right">
            <span className="block text-xs font-bold uppercase text-black">
              Ref. Venta
            </span>
            <span className="text-lg font-mono font-bold text-black">
              #{datos.ventaId}
            </span>
          </div>

          <div className="border-t border-black col-span-2 my-1" />

          <div>
            <span className="block text-xs font-bold uppercase text-black">
              Total Venta Original
            </span>
            <span className="text-xl font-bold text-black">
              {formatoMoneda(totalVenta)}
            </span>
          </div>
          <div className="text-right">
            <span className="block text-xs font-bold uppercase text-black">
              Total Abonado
            </span>
            <span className="text-xl font-bold text-black">
              {formatoMoneda(totalAbonadoReal)}
            </span>
          </div>

          {/* Desglose de pagos iniciales para ventas mixtas */}
          {esVentaMixta && pagoCreditoInicial > 0 && (
            <>
              <div className="col-span-2 border-t border-black pt-2" />
              <div className="col-span-2">
                <span className="block text-xs font-bold uppercase text-black mb-2">
                  Pagos al momento de la venta
                </span>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  {pagoEfectivoInicial > 0 && (
                    <div className="flex justify-between bg-emerald-50 px-3 py-1.5 rounded border border-emerald-100">
                      <span className="text-black font-medium">
                        💵 Efectivo:
                      </span>
                      <span className="font-bold text-black">
                        {formatoMoneda(pagoEfectivoInicial)}
                      </span>
                    </div>
                  )}
                  {pagoDepositoInicial > 0 && (
                    <div className="flex justify-between bg-blue-50 px-3 py-1.5 rounded border border-blue-100">
                      <span className="text-black font-medium">
                        🏦 Depósito:
                      </span>
                      <span className="font-bold text-black">
                        {formatoMoneda(pagoDepositoInicial)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between bg-purple-50 px-3 py-1.5 rounded border border-purple-100">
                    <span className="text-black font-medium">📝 Crédito:</span>
                    <span className="font-bold text-black">
                      {formatoMoneda(pagoCreditoInicial)}
                    </span>
                  </div>
                </div>
              </div>
            </>
          )}

          <div className="col-span-2 text-right border-t border-black pt-3">
            <span className="block text-xs font-bold uppercase text-black">
              Saldo Pendiente
            </span>
            <span
              className={`text-2xl font-black ${
                estaLiquidada ? "text-black" : "text-black"
              }`}
            >
              {formatoMoneda(saldoPendienteReal)}
            </span>
          </div>
        </div>
      </div>

      {/* BADGE LIQUIDADA */}
      {estaLiquidada && (
        <div className="mb-8 p-4 border-2 border-green-600 bg-green-50 text-black font-black text-center text-lg uppercase tracking-widest rounded-lg">
          Esta Venta esta Liquidada
        </div>
      )}

      {/* TABLA DE PAGOS */}
      <h3 className="text-sm font-bold uppercase text-black mb-3 border-b border-black pb-1">
        Historial de Pagos
      </h3>

      <table className="w-full text-sm mb-12">
        <thead>
          <tr className="border-b-2 border-black text-xs uppercase font-bold text-black text-left">
            <th className="py-2 pl-2">#</th>
            <th className="py-2">Fecha / Usuario</th>
            <th className="py-2">Método</th>
            <th className="py-2 text-right">Abono</th>
            <th className="py-2 text-right pr-2">Saldo Restante</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-black">
          {abonosConCalculo.length > 0 ? (
            abonosConCalculo.map((abono: any, index: number) => (
              <tr
                key={abono.id ?? index}
                className={abono.anulado ? "bg-red-50" : "hover:bg-white"}
              >
                {/* Numero */}
                <td className="py-3 pl-2 font-bold text-black">{index + 1}</td>

                {/* Fecha + responsable */}
                <td className="py-3">
                  <div
                    className={`font-medium ${
                      abono.anulado ? "text-black line-through" : "text-black"
                    }`}
                  >
                    {formatoFecha(abono.fecha)}
                  </div>
                  <div className="text-[10px] uppercase text-black font-bold mt-0.5">
                    {abono.anulado
                      ? `ANULADO POR: ${abono.anuladoPor || "Admin"}`
                      : `RECIBIDO POR: ${abono.usuario || "Sistema"}`}
                  </div>
                  {abono.anulado && abono.motivoAnulacion && (
                    <div className="text-[10px] text-black italic mt-0.5">
                      Motivo: {abono.motivoAnulacion}
                    </div>
                  )}
                </td>

                {/* 🔥 Método de pago */}
                <td className="py-3">
                  {(() => {
                    const ef = Number(abono.pagoEfectivo || 0);
                    const dep = Number(abono.pagoDeposito || 0);
                    if (ef > 0 && dep > 0)
                      return (
                        <div>
                          <span className="text-[10px] font-bold text-black bg-orange-50 px-1.5 py-0.5 rounded border border-orange-200">
                            Mixto
                          </span>
                          <div className="text-[9px] text-black mt-0.5">
                            💵Q{ef.toFixed(2)} + 🏦Q{dep.toFixed(2)}
                          </div>
                          {abono.referenciaBancaria && (
                            <div className="text-[9px] text-black font-mono">
                              Ref: {abono.referenciaBancaria}
                            </div>
                          )}
                        </div>
                      );
                    if (dep > 0)
                      return (
                        <div>
                          <span className="text-[10px] font-bold text-black bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">
                            🏦 Depósito
                          </span>
                          {abono.referenciaBancaria && (
                            <div className="text-[9px] text-black font-mono mt-0.5">
                              Ref: {abono.referenciaBancaria}
                            </div>
                          )}
                        </div>
                      );
                    return (
                      <span className="text-[10px] font-bold text-black bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                        💵 Efectivo
                      </span>
                    );
                  })()}
                </td>

                {/* Monto: tachado si anulado */}
                <td
                  className={`py-3 text-right font-bold ${
                    abono.anulado ? "text-black line-through" : "text-black"
                  }`}
                >
                  {formatoMoneda(abono.monto)}
                </td>

                {/* Saldo progresivo: marcado claramente si el abono no tiene efecto */}
                <td className="py-3 text-right pr-2 font-mono font-medium text-black">
                  {abono.anulado ? (
                    <span className="text-black text-xs italic not-italic">
                      Sin efecto
                    </span>
                  ) : (
                    formatoMoneda(abono.saldoCalculado)
                  )}
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={5} className="text-center py-8 text-black italic">
                No se han registrado abonos aun.
              </td>
            </tr>
          )}
        </tbody>

        {/* FILA DE TOTALES */}
        {abonosConCalculo.length > 0 && (
          <tfoot>
            <tr className="border-t-2 border-black">
              <td
                colSpan={3}
                className="py-3 pl-2 text-xs font-bold text-black"
              >
                {cantidadAnulados > 0 && (
                  <span className="text-black uppercase">
                    {cantidadAnulados} abono(s) anulado(s) no contabilizado(s)
                  </span>
                )}
              </td>
              <td className="py-3 text-right font-black text-black">
                {formatoMoneda(totalAbonadoReal)}
              </td>
              <td
                className={`py-3 text-right pr-2 font-black ${
                  estaLiquidada ? "text-black" : "text-black"
                }`}
              >
                {formatoMoneda(saldoPendienteReal)}
              </td>
            </tr>
          </tfoot>
        )}
      </table>

      {/* FOOTER */}
      <div className="fixed bottom-0 left-0 right-0 p-8 text-center bg-white print:static">
        <p className="text-sm text-black italic">
          "{config?.mensajeFinal || "Gracias por su preferencia!"}"
        </p>
      </div>

      {/* BOTONES (ocultos al imprimir) */}
      <div className="fixed bottom-8 right-8 flex gap-4 print:hidden">
        <button
          onClick={() => window.close()}
          className="bg-slate-500 hover:bg-slate-600 text-white font-bold py-3 px-6 rounded-full shadow-lg transition"
        >
          Cerrar
        </button>
        <button
          onClick={() => window.print()}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-full shadow-lg flex items-center gap-2 transition"
        >
          Imprimir Historial
        </button>
        <button
          onClick={async () => {
            try {
              const ipc = (window as any).require("electron").ipcRenderer;
              const res = await ipc.invoke("guardar-pdf");
              if (res?.success) {
                const btn = document.getElementById("btn-pdf-historial");
                if (btn) {
                  btn.textContent = "✅ Guardado";
                  setTimeout(() => {
                    btn.textContent = "📥 PDF";
                  }, 2000);
                }
              }
            } catch (err) {
              console.error("Error al guardar PDF:", err);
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
          @page { margin: 15mm; size: letter; }
          body { background: white; -webkit-print-color-adjust: exact; }
          .print\\:hidden { display: none !important; }
          .bg-red-50 { background-color: #fef2f2 !important; }
          .bg-green-50 { background-color: #f0fdf4 !important; }
          /* Integridad de tablas largas — no cortar filas */
          table { page-break-inside: auto; }
          tr { page-break-inside: avoid; page-break-after: auto; }
          thead { display: table-header-group; }
          tfoot { display: table-footer-group; }
          /* No cortar la info general */
          .bg-slate-50.p-6 { page-break-inside: avoid; }
          /* Footer estático en impresión */
          .fixed.bottom-0 { position: relative !important; bottom: auto !important; margin-top: 2rem; }
          * { color: #000000 !important; border-color: #000000 !important; }
        }
      `}</style>
    </div>
  );
}
