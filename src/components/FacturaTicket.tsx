import { useEffect, useState } from "react";

export default function FacturaTicket() {
  const [datos, setDatos] = useState<any>(null);

  useEffect(() => {
    (window as any).electronAPI.onDatosImpresion((data: any) => {
      setDatos(data);
    });
  }, []);

  if (!datos)
    return (
      <div className="flex h-screen items-center justify-center bg-white text-black font-bold animate-pulse">
        Preparando ticket...
      </div>
    );

  const { venta, config } = datos;

  const fechaStr = (() => {
    const raw = venta.fecha || venta.createdAt || new Date();
    const d = new Date(raw);
    if (isNaN(d.getTime())) return new Date().toLocaleString("es-GT");
    return d.toLocaleString("es-GT");
  })();

  const hayDescuento = venta.detalles.some(
    (d: any) => Number(d.descuento || 0) > 0,
  );

  return (
    <div className="min-h-screen bg-white flex justify-center p-2">
      <div className="bg-white w-full max-w-[80mm] shadow-xl px-3 py-4 text-black font-mono text-[11px] leading-tight">
        {/* ENCABEZADO */}
        <div className="text-center border-b border-dashed border-black pb-3 mb-3">
          <h1 className="text-base font-black uppercase tracking-tight">
            {config.nombre}
          </h1>
          <p className="text-[9px] text-black mt-0.5">{config.direccion}</p>
          {config.telefono && (
            <p className="text-[9px] text-black">Tel: {config.telefono}</p>
          )}
          {config.nit && (
            <p className="text-[9px] text-black">NIT: {config.nit}</p>
          )}
        </div>

        {/* RECIBO + FECHA */}
        <div className="flex justify-between mb-2 text-[10px]">
          <span className="font-bold">
            Recibo #{venta.id.toString().padStart(6, "0")}
          </span>
          <span className="text-black">{fechaStr}</span>
        </div>

        {/* CLIENTE */}
        <div className="border-b border-dashed border-black pb-2 mb-2 text-[10px]">
          <span className="font-bold">
            Cliente: {venta.cliente?.nombre || "Consumidor Final"}
          </span>
        </div>

        {/* PRODUCTOS */}
        <div className="border-b border-dashed border-black pb-2 mb-2">
          {venta.detalles.map((d: any, i: number) => (
            <div key={d.id || i} className="mb-1.5">
              <div className="font-bold text-[10px] truncate">
                {d.producto.nombre}
              </div>
              <div className="flex justify-between text-[10px]">
                <span>
                  {d.cantidad} x Q{Number(d.precioUnitario).toFixed(2)}
                  {Number(d.descuento || 0) > 0 && (
                    <span className="text-black ml-1">
                      -Q{Number(d.descuento).toFixed(2)}
                    </span>
                  )}
                </span>
                <span className="font-bold">
                  Q{Number(d.subtotal).toFixed(2)}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* TOTAL */}
        <div className="border-b border-dashed border-black pb-2 mb-2">
          <div className="flex justify-between text-sm font-black">
            <span>TOTAL:</span>
            <span>Q{Number(venta.total).toFixed(2)}</span>
          </div>
        </div>

        {/* DESGLOSE DE PAGO */}
        <div className="border-b border-dashed border-black pb-2 mb-2 space-y-0.5 text-[10px]">
          {Number(venta.pagoEfectivo || 0) > 0 && (
            <div className="flex justify-between">
              <span>Efectivo:</span>
              <span>Q{Number(venta.pagoEfectivo).toFixed(2)}</span>
            </div>
          )}
          {Number(venta.pagoDeposito || 0) > 0 && (
            <>
              <div className="flex justify-between">
                <span>Deposito:</span>
                <span>Q{Number(venta.pagoDeposito).toFixed(2)}</span>
              </div>
              {venta.referenciaBancaria && (
                <div className="text-[9px] text-black">
                  Ref: {venta.referenciaBancaria}
                  {venta.bancoDeposito && ` | ${venta.bancoDeposito}`}
                </div>
              )}
            </>
          )}
          {Number(venta.pagoCredito || 0) > 0 && (
            <div className="flex justify-between">
              <span>Credito:</span>
              <span>Q{Number(venta.pagoCredito).toFixed(2)}</span>
            </div>
          )}
          {Number(venta.pagoSaldoFavor || 0) > 0 && (
            <div className="flex justify-between">
              <span>Saldo a Favor:</span>
              <span>Q{Number(venta.pagoSaldoFavor).toFixed(2)}</span>
            </div>
          )}
          {Number(venta.cambio || 0) > 0 && (
            <div className="flex justify-between font-bold">
              <span>Cambio:</span>
              <span>Q{Number(venta.cambio).toFixed(2)}</span>
            </div>
          )}
        </div>

        {/* ESTADO */}
        <div className="text-center text-[10px] font-black uppercase mb-2">
          <span
            className={
              venta.estadoPago === "PAGADO" ? "text-black" : "text-black"
            }
          >
            {venta.estadoPago === "PAGADO"
              ? "*** PAGADO ***"
              : "*** PENDIENTE ***"}
          </span>
        </div>

        {/* MENSAJE FINAL */}
        <div className="text-center text-[9px] text-black border-t border-dashed border-black pt-2">
          {config.mensajeFinal || "Gracias por su compra!"}
        </div>

        {/* BOTONES (no-print) */}
        <div className="mt-4 flex flex-col gap-1.5 print:hidden">
          <button
            onClick={() => window.print()}
            className="bg-slate-900 text-white py-2 text-xs font-bold rounded"
          >
            IMPRIMIR TICKET
          </button>
          <button
            onClick={async () => {
              try {
                const res = await (window as any).electronAPI?.guardarPdf?.();
                if (res?.success) {
                  const btn = document.getElementById("btn-pdf-ticket");
                  if (btn) {
                    btn.textContent = "Guardado";
                    setTimeout(() => (btn.textContent = "PDF"), 2000);
                  }
                }
              } catch {}
            }}
            id="btn-pdf-ticket"
            className="bg-emerald-600 text-white py-2 text-xs font-bold rounded"
          >
            PDF
          </button>
          <button
            onClick={() => window.close()}
            className="bg-slate-300 py-2 text-xs font-bold rounded"
          >
            CERRAR
          </button>
        </div>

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
