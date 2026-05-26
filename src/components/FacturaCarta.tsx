import { useEffect, useState } from "react";

export default function FacturaCarta() {
  const [datos, setDatos] = useState<any>(null);

  useEffect(() => {
    // Escuchar los datos que envía Electron
    (window as any).electronAPI.onDatosImpresion((data: any) => {
      setDatos(data);
      // Opcional: Lanzar el diálogo de imprimir automáticamente apenas cargue
      // setTimeout(() => window.print(), 500);
    });
  }, []);

  if (!datos)
    return (
      <div className="flex h-screen items-center justify-center bg-white text-black font-bold">
        ⏳ Cargando datos del Recibo...
      </div>
    );
  const { venta, config } = datos;

  const obtenerFechaFormateada = () => {
    // Intentamos leer 'fecha', 'createdAt' o usamos la fecha actual como respaldo
    const fechaRaw = venta.fecha || venta.createdAt || new Date();

    const fechaObj = new Date(fechaRaw);

    // Si la fecha es inválida (por algún error raro), usamos la fecha de hoy
    if (isNaN(fechaObj.getTime())) {
      return new Date().toLocaleDateString("es-GT", {
        day: "2-digit",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    }

    return fechaObj.toLocaleDateString("es-GT", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="min-h-screen bg-white p-8 flex justify-center overflow-auto">
      {/* --- HOJA CARTA FÍSICA --- */}
      <div className="bg-white shadow-2xl p-10 w-[216mm] min-h-[279mm] text-black relative">
        {/* CABECERA */}
        <header className="flex justify-between items-start border-b-2 border-black pb-6 mb-6">
          <div>
            <h1 className="text-4xl font-black uppercase tracking-tighter text-black">
              {config.nombre}
            </h1>
            <p className="text-sm font-medium text-black mt-1 max-w-xs">
              {config.direccion} <br />
              Tel: {config.telefono} <br />
              NIT: {config.nit || "C/F"}
            </p>
          </div>
          <div className="text-right">
            <h2 className="text-xl font-bold text-black uppercase">
              Recibo
            </h2>
            <div className="text-4xl font-mono font-bold text-red-500 mt-2">
              #{venta.id.toString().padStart(6, "0")}
            </div>

            {/* 🔥 AQUÍ USAMOS LA FUNCIÓN CORREGIDA 🔥 */}
            <p className="text-sm font-bold text-black mt-1 uppercase">
              {obtenerFechaFormateada()}
            </p>
          </div>
        </header>

        {/* INFO CLIENTE */}
        <div className="mb-8 bg-white p-4 rounded-lg border border-black">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <span className="block text-xs font-bold uppercase text-black">
                Cliente
              </span>
              <span className="text-lg font-bold text-black">
                {venta.cliente?.nombre || "Consumidor Final"}
              </span>
            </div>
            <div>
              <span className="block text-xs font-bold uppercase text-black">
                Dirección / Info
              </span>
              <span className="text-sm font-medium text-black">
                {venta.cliente?.direccion || "Ciudad"}
              </span>
            </div>
          </div>
        </div>

        {/* TABLA DE PRODUCTOS */}
        {(() => {
          const hayDescuento = venta.detalles.some(
            (d: any) => Number(d.descuento || 0) > 0,
          );
          return (
            <table className="w-full mb-8">
              <thead>
                <tr className="border-b-2 border-black text-xs uppercase font-bold text-black text-left">
                  <th className="py-2">Cant</th>
                  <th className="py-2">Descripción</th>
                  <th className="py-2 text-right">Precio U.</th>
                  {hayDescuento && <th className="py-2 text-right">Desc.</th>}
                  <th className="py-2 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="text-sm divide-y divide-black">
                {venta.detalles.map((d: any) => (
                  <tr key={d.id}>
                    <td className="py-3 font-bold">{d.cantidad}</td>
                    <td className="py-3">{d.producto.nombre}</td>
                    <td className="py-3 text-right">
                      Q{Number(d.precioUnitario).toFixed(2)}
                    </td>
                    {hayDescuento && (
                      <td className="py-3 text-right text-red-500">
                        {Number(d.descuento || 0) > 0
                          ? `-Q${Number(d.descuento).toFixed(2)}`
                          : "—"}
                      </td>
                    )}
                    <td className="py-3 text-right font-bold">
                      Q{Number(d.subtotal).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          );
        })()}

        {/* TOTALES */}
        {/* TOTALES Y DESGLOSE DE PAGO */}
        <div className="flex justify-end mb-12">
          <div className="w-80">
            {/* Subtotal */}
            <div className="flex justify-between text-sm text-black mb-2">
              <span>Subtotal:</span>
              <span>Q{Number(venta.total).toFixed(2)}</span>
            </div>

            {/* TOTAL */}
            <div className="flex justify-between text-2xl font-black text-black border-t-2 border-black pt-3 mb-4">
              <span>TOTAL:</span>
              <span>Q{Number(venta.total).toFixed(2)}</span>
            </div>

            {/* 🔥 NUEVO: DESGLOSE DE MÉTODO DE PAGO */}
            <div className="bg-white p-4 rounded-lg border border-black space-y-2 text-sm">
              <p className="text-xs font-bold text-black uppercase mb-2">
                Método de Pago
              </p>

              {Number(venta.pagoEfectivo || 0) > 0 && (
                <div className="flex justify-between items-center">
                  <span className="text-black">💵 Efectivo:</span>
                  <span className="font-bold text-emerald-600">
                    Q{Number(venta.pagoEfectivo).toFixed(2)}
                  </span>
                </div>
              )}

              {Number(venta.pagoDeposito || 0) > 0 && (
                <div className="space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="text-black">🏦 Depósito:</span>
                    <span className="font-bold text-blue-600">
                      Q{Number(venta.pagoDeposito).toFixed(2)}
                    </span>
                  </div>
                  {venta.referenciaBancaria && (
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-black">Ref:</span>
                      <span className="font-mono text-black">
                        {venta.referenciaBancaria}
                      </span>
                    </div>
                  )}
                  {venta.bancoDeposito && (
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-black">Banco:</span>
                      <span className="text-black">
                        {venta.bancoDeposito}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {Number(venta.pagoCredito || 0) > 0 && (
                <div className="flex justify-between items-center">
                  <span className="text-black">📝 Crédito:</span>
                  <span className="font-bold text-purple-600">
                    Q{Number(venta.pagoCredito).toFixed(2)}
                  </span>
                </div>
              )}

              {Number(venta.pagoSaldoFavor || 0) > 0 && (
                <div className="flex justify-between items-center">
                  <span className="text-black">💰 Saldo a Favor:</span>
                  <span className="font-bold text-teal-600">
                    Q{Number(venta.pagoSaldoFavor).toFixed(2)}
                  </span>
                </div>
              )}

              {Number(venta.cambio || 0) > 0 && (
                <div className="flex justify-between items-center border-t border-black pt-2">
                  <span className="text-black">💸 Cambio:</span>
                  <span className="font-bold text-amber-600">
                    Q{Number(venta.cambio).toFixed(2)}
                  </span>
                </div>
              )}
            </div>

            {/* Estado */}
            <div className="flex justify-between text-xs text-black pt-2">
              <span>Estado:</span>
              <span
                className={`uppercase font-bold ${
                  venta.estadoPago === "PAGADO"
                    ? "text-emerald-600"
                    : "text-red-600"
                }`}
              >
                {venta.estadoPago}
              </span>
            </div>
          </div>
        </div>

        {/* PIE DE PÁGINA */}
        <div className="absolute bottom-10 left-10 right-10 text-center border-t border-black pt-4">
          <p className="text-sm text-black italic">
            "{config.mensajeFinal}"
          </p>
        </div>

        {/* BOTÓN FLOTANTE PARA IMPRIMIR (NO SALE EN LA IMPRESIÓN) */}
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
                  const btn = document.getElementById("btn-pdf-factura");
                  if (btn) {
                    btn.textContent = "✅ Guardado";
                    setTimeout(() => {
                      btn.textContent = "📥 Descargar PDF";
                    }, 2000);
                  }
                }
              } catch {}
            }}
            id="btn-pdf-factura"
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-6 rounded-full shadow-lg flex items-center gap-2"
          >
            📥 Descargar PDF
          </button>
          <button
            onClick={() => window.print()}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-full shadow-lg flex items-center gap-2"
          >
            🖨️ Imprimir Factura
          </button>
        </div>

        {/* CSS PARA IMPRESIÓN PROFESIONAL */}
        <style>{`
            @media print {
                @page { margin: 10mm 15mm; size: letter; }
                body { background: white; -webkit-print-color-adjust: exact; }
                .print\\:hidden { display: none !important; }
                .bg-white { box-shadow: none !important; }
                /* Integridad de tablas largas */
                table { page-break-inside: auto; }
                tr { page-break-inside: avoid; page-break-after: auto; }
                thead { display: table-header-group; }
                tfoot { display: table-footer-group; }
                /* No cortar secciones importantes */
                .mb-8, .mb-12 { page-break-inside: avoid; }
                /* Pie de página no flota en impresión */
                .absolute.bottom-10 { position: relative !important; margin-top: 2rem; bottom: auto !important; left: auto !important; right: auto !important; }
                * { color: #000000 !important; border-color: #000000 !important; }
            }
        `}</style>
      </div>
    </div>
  );
}
