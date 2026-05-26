import { useEffect, useState } from "react";

export default function CorteCarta() {
  const [datos, setDatos] = useState<any>(null);

  useEffect(() => {
    (window as any).electronAPI.onDatosCorte((data: any) => {
      setDatos(data);
    });
  }, []);

  if (!datos)
    return (
      <div className="flex h-screen items-center justify-center bg-white text-black font-bold">
        Generando reporte de caja...
      </div>
    );

  // ── Solo extraer valores precalculados — NO recalcular nada ──
  const {
    config,
    fecha,
    esReimpresion,
    apertura = 0,
    ventasEfectivo = 0,
    ventasDeposito = 0,
    ventasCredito = 0,
    abonosEfectivo = 0,
    abonosDeposito = 0,
    saldoFavorAplicado = 0,
    ingresosExtra = 0,
    egresos = 0,
    efectivoEsperado = 0,
    totalBancario = 0,
    ventasBrutas = 0,
    totalVentasActivas = 0,
  } = datos;

  // Convertir a números seguros
  const n = (v: any) => Number(v || 0);

  const aperturaNum = n(apertura);
  const vEfectivo = n(ventasEfectivo);
  const vDeposito = n(ventasDeposito);
  const vCredito = n(ventasCredito);
  const abEfectivo = n(abonosEfectivo);
  const abDeposito = n(abonosDeposito);
  const sfAplicado = n(saldoFavorAplicado);
  const ingExtra = n(ingresosExtra);
  const egTotal = n(egresos);
  const efEsperado = n(efectivoEsperado);
  const tBancario = n(totalBancario);
  const vBrutas = n(ventasBrutas);
  const numVentas = n(totalVentasActivas);

  const fechaObj = new Date(fecha);
  const fechaFormateada = fechaObj.toLocaleDateString("es-GT", {
    dateStyle: "full",
  });
  const horaFormateada = fechaObj.toLocaleTimeString("es-GT", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="min-h-screen bg-white p-8 flex justify-center overflow-auto">
      <div className="bg-white shadow-2xl p-10 w-[216mm] min-h-[279mm] text-black relative">
        {/* CABECERA */}
        <header className="flex justify-between items-start border-b-2 border-black pb-6 mb-8">
          <div>
            <h1 className="text-3xl font-black uppercase tracking-tight text-black">
              {config?.nombre || "MI EMPRESA"}
            </h1>
            <p className="text-sm text-black mt-1">
              {config?.direccion}
              {config?.telefono && <> | Tel: {config.telefono}</>}
            </p>
            {config?.nit && (
              <p className="text-sm text-black">NIT: {config.nit}</p>
            )}
          </div>
          <div className="text-right">
            <h2 className="text-xl font-bold text-black uppercase tracking-widest">
              Corte de Caja
            </h2>
            {esReimpresion && (
              <span className="inline-block bg-amber-100 text-amber-700 text-[10px] font-black px-2 py-0.5 rounded mt-1 uppercase">
                Reimpresión
              </span>
            )}
            <p className="text-sm font-bold text-black mt-1">
              {fechaFormateada}
            </p>
            <p className="text-sm text-black">{horaFormateada}</p>
          </div>
        </header>

        {/* ═══ A. EFECTIVO FÍSICO ESPERADO ═══ */}
        <div className="mb-8">
          <h3 className="text-xs font-black uppercase text-black tracking-widest mb-4">
            A. Efectivo Físico Esperado
          </h3>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b-2 border-black text-xs uppercase font-bold text-black">
                <th className="py-2 text-left">Concepto</th>
                <th className="py-2 text-right">Monto</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black">
              <tr>
                <td className="py-3 font-medium text-black">
                  (+) Apertura (Fondo Inicial)
                </td>
                <td className="py-3 text-right font-mono font-bold text-black">
                  Q{aperturaNum.toFixed(2)}
                </td>
              </tr>
              <tr className="bg-emerald-50/30">
                <td className="py-3 font-bold text-emerald-800">
                  (+) Ventas en Efectivo
                </td>
                <td className="py-3 text-right font-mono font-bold text-emerald-700">
                  Q{vEfectivo.toFixed(2)}
                </td>
              </tr>
              {abEfectivo > 0 && (
                <tr className="bg-emerald-50/20">
                  <td className="py-3 font-medium text-emerald-700">
                    (+) Abonos en Efectivo
                  </td>
                  <td className="py-3 text-right font-mono font-bold text-emerald-600">
                    Q{abEfectivo.toFixed(2)}
                  </td>
                </tr>
              )}
              {ingExtra > 0 && (
                <tr className="bg-emerald-50/20">
                  <td className="py-3 font-medium text-emerald-700">
                    (+) Otros Ingresos
                    <span className="block text-[10px] font-normal text-emerald-500 mt-0.5">
                      Anticipos, cargas de saldo, etc.
                    </span>
                  </td>
                  <td className="py-3 text-right font-mono font-bold text-emerald-600">
                    Q{ingExtra.toFixed(2)}
                  </td>
                </tr>
              )}
              {egTotal > 0 && (
                <tr className="bg-red-50/50">
                  <td className="py-3 font-bold text-red-800">
                    (-) Gastos / Salidas
                    <span className="block text-[10px] font-normal text-red-500 mt-0.5">
                      Retiros, pagos a proveedores, etc.
                    </span>
                  </td>
                  <td className="py-3 text-right font-mono font-bold text-red-600">
                    -Q{egTotal.toFixed(2)}
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-black">
                <td className="py-5 font-black text-black text-lg uppercase">
                  💵 Efectivo Esperado en Caja
                  <span className="block text-[10px] font-normal text-black mt-0.5">
                    Apertura + Efvo Ventas + Efvo Abonos + Ingresos − Egresos
                  </span>
                </td>
                <td className="py-5 text-right font-mono font-black text-black text-2xl">
                  Q{efEsperado.toFixed(2)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* ═══ B. INGRESOS BANCARIOS ═══ */}
        {tBancario > 0 && (
          <div className="mb-8">
            <h3 className="text-xs font-black uppercase text-blue-500 tracking-widest mb-4">
              B. Ingresos Bancarios (No afecta caja)
            </h3>
            <table className="w-full text-sm">
              <tbody className="divide-y divide-blue-100">
                {vDeposito > 0 && (
                  <tr className="bg-blue-50/30">
                    <td className="py-3 font-medium text-blue-700">
                      (+) Ventas por Depósito
                    </td>
                    <td className="py-3 text-right font-mono font-bold text-blue-700">
                      Q{vDeposito.toFixed(2)}
                    </td>
                  </tr>
                )}
                {abDeposito > 0 && (
                  <tr className="bg-blue-50/20">
                    <td className="py-3 font-medium text-blue-600">
                      (+) Abonos por Depósito
                    </td>
                    <td className="py-3 text-right font-mono font-bold text-blue-600">
                      Q{abDeposito.toFixed(2)}
                    </td>
                  </tr>
                )}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-blue-300">
                  <td className="py-4 font-black text-blue-800 uppercase">
                    🏦 Total Depósitos (Conciliación)
                  </td>
                  <td className="py-4 text-right font-mono font-black text-blue-800 text-xl">
                    Q{tBancario.toFixed(2)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        {/* ═══ C. DEVENGADO ═══ */}
        {(vCredito > 0 || sfAplicado > 0) && (
          <div className="mb-8">
            <h3 className="text-xs font-black uppercase text-black tracking-widest mb-4">
              C. Devengado — Sin flujo de dinero hoy
            </h3>
            <table className="w-full text-sm">
              <tbody className="divide-y divide-black">
                {sfAplicado > 0 && (
                  <tr className="bg-teal-50/30">
                    <td className="py-3 font-medium text-teal-700">
                      Saldo a Favor Aplicado
                      <span className="block text-[10px] font-normal text-teal-500 mt-0.5">
                        Dinero que entró en el pasado
                      </span>
                    </td>
                    <td className="py-3 text-right font-mono font-bold text-teal-700">
                      Q{sfAplicado.toFixed(2)}
                    </td>
                  </tr>
                )}
                {vCredito > 0 && (
                  <tr className="bg-purple-50/30">
                    <td className="py-3 font-medium text-purple-700">
                      Crédito Otorgado
                      <span className="block text-[10px] font-normal text-purple-500 mt-0.5">
                        Pendiente de cobro
                      </span>
                    </td>
                    <td className="py-3 text-right font-mono font-bold text-purple-700">
                      Q{vCredito.toFixed(2)}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* ═══ D. RESUMEN OPERATIVO ═══ */}
        <div className="mb-10 bg-white border-2 border-black rounded-lg p-6">
          <h3 className="text-xs font-black uppercase text-black tracking-widest mb-3">
            D. Resumen Operativo del Turno
          </h3>
          <div className="flex justify-between items-center py-2">
            <span className="font-black text-black text-lg uppercase">
              Ventas Totales del Día
            </span>
            <span className="font-mono font-black text-black text-2xl">
              Q{vBrutas.toFixed(2)}
            </span>
          </div>
          <p className="text-sm text-black">
            {numVentas} transacciones (todos los métodos de pago)
          </p>
        </div>

        {/* OBSERVACIONES */}
        <div className="mb-10 border border-black rounded-lg p-6">
          <h3 className="text-xs font-black uppercase text-black tracking-widest mb-3">
            Observaciones
          </h3>
          <div className="h-20 border-b border-dashed border-black" />
        </div>

        {/* FIRMAS */}
        <div className="grid grid-cols-2 gap-20 mt-16 text-center">
          <div>
            <div className="border-t border-black pt-2 w-3/4 mx-auto" />
            <p className="text-[10px] text-black uppercase font-black mt-1">
              Firma del Cajero
            </p>
          </div>
          <div>
            <div className="border-t border-black pt-2 w-3/4 mx-auto" />
            <p className="text-[10px] text-black uppercase font-black mt-1">
              Firma del Supervisor
            </p>
          </div>
        </div>

        {/* PIE */}
        <div className="absolute bottom-10 left-10 right-10 text-center text-[10px] text-black italic border-t border-black pt-3">
          Documento generado automáticamente por el sistema —{" "}
          {new Date().toLocaleString("es-GT")}
        </div>

        {/* BOTONES (no-print) */}
        <div className="fixed bottom-8 right-8 print:hidden flex gap-4">
          <button
            onClick={() => window.close()}
            className="bg-white0 hover:bg-slate-600 text-white font-bold py-3 px-6 rounded-full shadow-lg"
          >
            Cerrar
          </button>
          <button
            onClick={async () => {
              try {
                const res = await (window as any).electronAPI?.guardarPdf?.();
                if (res?.success) {
                  const btn = document.getElementById("btn-pdf-corte-carta");
                  if (btn) {
                    btn.textContent = "✅ Guardado";
                    setTimeout(() => (btn.textContent = "PDF"), 2000);
                  }
                }
              } catch {}
            }}
            id="btn-pdf-corte-carta"
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-6 rounded-full shadow-lg"
          >
            PDF
          </button>
          <button
            onClick={() => window.print()}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-full shadow-lg"
          >
            Imprimir
          </button>
        </div>

        <style>{`
          @media print {
            @page { margin: 15mm; size: letter; }
            body { background: white; -webkit-print-color-adjust: exact; }
            .print\\:hidden { display: none !important; }
            .bg-white { box-shadow: none !important; }
            table { page-break-inside: auto; }
            tr { page-break-inside: avoid; page-break-after: auto; }
            thead { display: table-header-group; }
            tfoot { display: table-footer-group; }
            * { color: #000000 !important; border-color: #000000 !important; }
          }
        `}</style>
      </div>
    </div>
  );
}
