import { useEffect, useState } from "react";

export default function TicketCorte() {
  const [datos, setDatos] = useState<any>(null);

  useEffect(() => {
    (window as any).electronAPI.onDatosCorte((data: any) => {
      setDatos(data);
    });
  }, []);

  if (!datos)
    return <div className="p-4 text-center font-bold">Generando Corte...</div>;

  // ── Solo extraer valores precalculados — NO recalcular nada ──
  const {
    config,
    fecha,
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

  return (
    <div className="min-h-screen bg-white flex justify-center p-4">
      <div className="bg-white w-full max-w-[80mm] shadow-xl p-4 text-black font-mono text-sm leading-tight">
        {/* ENCABEZADO */}
        <div className="text-center border-b border-dashed border-black pb-4 mb-4">
          <h2 className="text-xl font-black uppercase">
            {config?.nombre || "MI EMPRESA"}
          </h2>
          <p className="text-xs">CORTE DE CAJA (CIERRE)</p>
          <p className="text-xs mt-1">
            {new Date(fecha).toLocaleDateString()} -{" "}
            {new Date(fecha).toLocaleTimeString()}
          </p>
        </div>

        {/* ═══ A. EFECTIVO FÍSICO ═══ */}
        <div className="space-y-1 mb-3">
          <p className="text-[10px] font-black uppercase text-black">
            A. Efectivo Físico
          </p>
          <div className="flex justify-between">
            <span>(+) Apertura:</span>
            <span>Q{aperturaNum.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span>(+) Ventas Efvo:</span>
            <span>Q{vEfectivo.toFixed(2)}</span>
          </div>
          {abEfectivo > 0 && (
            <div className="flex justify-between">
              <span>(+) Abonos Efvo:</span>
              <span>Q{abEfectivo.toFixed(2)}</span>
            </div>
          )}
          {ingExtra > 0 && (
            <div className="flex justify-between">
              <span>(+) Otros Ingresos:</span>
              <span>Q{ingExtra.toFixed(2)}</span>
            </div>
          )}
          {egTotal > 0 && (
            <div className="flex justify-between text-black">
              <span>(-) Gastos/Salidas:</span>
              <span>-Q{egTotal.toFixed(2)}</span>
            </div>
          )}
        </div>

        {/* TOTAL EFECTIVO */}
        <div className="border-t-2 border-slate-900 pt-2 mb-4">
          <div className="flex justify-between text-lg font-black">
            <span>EN CAJA:</span>
            <span>Q{efEsperado.toFixed(2)}</span>
          </div>
          <p className="text-[10px] text-center mt-1 text-black">
            Solo efectivo físico (teórico)
          </p>
        </div>

        {/* ═══ B. BANCARIOS ═══ */}
        {tBancario > 0 && (
          <div className="mb-3 border-t border-dashed border-black pt-2">
            <p className="text-[10px] font-black uppercase text-black mb-1">
              B. Bancarios
            </p>
            {vDeposito > 0 && (
              <div className="flex justify-between text-xs text-black">
                <span>└ Ventas Depósito:</span>
                <span>Q{vDeposito.toFixed(2)}</span>
              </div>
            )}
            {abDeposito > 0 && (
              <div className="flex justify-between text-xs text-black">
                <span>└ Abonos Depósito:</span>
                <span>Q{abDeposito.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-black mt-1">
              <span>TOTAL BANCOS:</span>
              <span>Q{tBancario.toFixed(2)}</span>
            </div>
          </div>
        )}

        {/* ═══ C. DEVENGADO ═══ */}
        {(vCredito > 0 || sfAplicado > 0) && (
          <div className="mb-3 border-t border-dashed border-black pt-2">
            <p className="text-[10px] font-black uppercase text-black mb-1">
              C. Devengado
            </p>
            {sfAplicado > 0 && (
              <div className="flex justify-between text-xs text-black">
                <span>Saldo a Favor:</span>
                <span>Q{sfAplicado.toFixed(2)}</span>
              </div>
            )}
            {vCredito > 0 && (
              <div className="flex justify-between text-xs text-black">
                <span>Créditos:</span>
                <span>Q{vCredito.toFixed(2)}</span>
              </div>
            )}
          </div>
        )}

        {/* ═══ D. RESUMEN OPERATIVO ═══ */}
        <div className="border-t border-dashed border-black pt-2 mb-4">
          <p className="text-[10px] font-black uppercase text-black mb-1">
            D. Resumen Operativo
          </p>
          <div className="flex justify-between font-bold">
            <span>VENTAS TOTALES:</span>
            <span>Q{vBrutas.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-xs text-black">
            <span>* {numVentas} transacciones</span>
          </div>
        </div>

        {/* ESPACIO PARA FIRMA */}
        <div className="mt-8 border-t border-black pt-8 text-center">
          <div className="border-b border-slate-900 w-32 mx-auto mb-2"></div>
          <p className="text-xs">Firma del Cajero</p>
        </div>

        {/* BOTONES (No salen impresos) */}
        <div className="mt-6 flex flex-col gap-2 print:hidden">
          <button
            onClick={() => window.print()}
            className="bg-slate-900 text-white py-2 font-bold rounded"
          >
            🖨️ IMPRIMIR
          </button>
          <button
            onClick={async () => {
              try {
                const res = await (window as any).electronAPI?.guardarPdf?.();
                if (res?.success) {
                  const btn = document.getElementById("btn-pdf-corte");
                  if (btn) {
                    btn.textContent = "✅ Guardado";
                    setTimeout(() => {
                      btn.textContent = "📥 Descargar PDF";
                    }, 2000);
                  }
                }
              } catch {}
            }}
            id="btn-pdf-corte"
            className="bg-emerald-600 text-white py-2 font-bold rounded hover:bg-emerald-700 transition-colors"
          >
            📥 Descargar PDF
          </button>
          <button
            onClick={() => window.close()}
            className="bg-slate-300 py-2 font-bold rounded"
          >
            CERRAR
          </button>
        </div>

        {/* ESTILOS IMPRESIÓN */}
        <style>{`
  @media print {
    /* Forzamos el tamaño y eliminamos cualquier margen de la página */
    @page { 
      margin: 0; 
      size: 80mm auto; 
    }
    
    body { 
      background: white !important; 
      margin: 0 !important; 
      padding: 0 !important; 
    }

    /* ─── LA MAGIA NEGRA ─── */
    /* Forzamos que TODO (textos, bordes, líneas) sea negro puro */
    * {
      color: #000000 !important;
      border-color: #000000 !important;
      text-shadow: none !important;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    /* Limpiamos cualquier fondo gris o de color que ensucie la impresión */
    .bg-slate-100, .bg-slate-200, .bg-slate-50 {
      background-color: transparent !important;
    }

    /* Ajustes para contenedores: quitamos márgenes y sombras */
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

    /* Ocultamos los botones al imprimir */
    .print\\:hidden { 
      display: none !important; 
    }
  }
`}</style>
      </div>
    </div>
  );
}
