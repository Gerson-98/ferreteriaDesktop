import React, { useEffect, useState } from "react";

interface DatosRecibo {
  fecha: string;
  cliente: string;
  idVenta: string | number;
  montoOriginal: number;
  deudaAnterior: number;
  montoAbonado: number;
  nuevoSaldo: number;
  pagoEfectivo?: number;
  pagoDeposito?: number;
  referenciaBancaria?: string;
  bancoDeposito?: string;
  empresaNombre: string;
  empresaDireccion: string;
  empresaTel: string;
  empresaNit: string;
}

const formatoMoneda = (valor: any) => `Q${(Number(valor) || 0).toFixed(2)}`;

const PagoAbonoTicket = () => {
  const [datos, setDatos] = useState<DatosRecibo | null>(null);

  useEffect(() => {
    let ipcRenderer: any;
    try {
      ipcRenderer = (window as any).require("electron").ipcRenderer;
    } catch (error) {
      console.error("Error cargando ipcRenderer", error);
      return;
    }

    const recibirDatos = (event: any, data: any) => {
      setDatos(data);
    };

    ipcRenderer.on("datos-para-imprimir", recibirDatos);
    ipcRenderer.send("ventana-ticket-lista");

    return () => {
      ipcRenderer.removeListener("datos-para-imprimir", recibirDatos);
    };
  }, []);

  if (!datos)
    return (
      <div className="flex h-screen items-center justify-center bg-white text-sm font-bold text-black">
        Cargando...
      </div>
    );

  return (
    <div className="ticket-container bg-white text-black font-mono text-[11px] leading-tight p-2 max-w-[80mm] mx-auto">
      {/* ENCABEZADO */}
      <div className="text-center border-b border-dashed border-black pb-2 mb-2">
        <div className="font-black text-sm uppercase">
          {datos.empresaNombre || "MI EMPRESA"}
        </div>
        <div className="text-[9px]">
          {datos.empresaDireccion || ""}
          {datos.empresaTel ? ` | Tel: ${datos.empresaTel}` : ""}
        </div>
        <div className="text-[9px]">NIT: {datos.empresaNit || "C/F"}</div>
        <div className="font-bold mt-1 text-[10px] uppercase tracking-wider">
          Recibo de Abono
        </div>
        <div className="text-[9px]">{datos.fecha}</div>
      </div>

      {/* INFO */}
      <div className="border-b border-dashed border-black pb-2 mb-2 space-y-0.5">
        <div className="flex justify-between">
          <span>Cliente:</span>
          <span className="font-bold text-right max-w-[55%] truncate">
            {datos.cliente}
          </span>
        </div>
        <div className="flex justify-between">
          <span>Venta #:</span>
          <span className="font-bold">{datos.idVenta}</span>
        </div>
      </div>

      {/* DETALLE FINANCIERO */}
      <div className="border-b border-dashed border-black pb-2 mb-2 space-y-0.5">
        <div className="flex justify-between">
          <span>Deuda Original:</span>
          <span className="font-bold">
            {formatoMoneda(datos.montoOriginal)}
          </span>
        </div>
        <div className="flex justify-between">
          <span>Saldo Anterior:</span>
          <span>{formatoMoneda(datos.deudaAnterior)}</span>
        </div>
        <div className="flex justify-between font-black text-xs border-t border-dotted border-black pt-1 mt-1">
          <span>ABONO RECIBIDO:</span>
          <span>{formatoMoneda(datos.montoAbonado)}</span>
        </div>

        {/* Desglose de método de pago */}
        {Number(datos.pagoEfectivo || 0) > 0 && (
          <div className="flex justify-between pl-2 text-[10px]">
            <span>💵 Efectivo:</span>
            <span>{formatoMoneda(datos.pagoEfectivo)}</span>
          </div>
        )}
        {Number(datos.pagoDeposito || 0) > 0 && (
          <>
            <div className="flex justify-between pl-2 text-[10px]">
              <span>🏦 Depósito:</span>
              <span>{formatoMoneda(datos.pagoDeposito)}</span>
            </div>
            {datos.referenciaBancaria && (
              <div className="pl-4 text-[9px] text-black">
                Ref: {datos.referenciaBancaria}
                {datos.bancoDeposito ? ` | ${datos.bancoDeposito}` : ""}
              </div>
            )}
          </>
        )}

        <div className="flex justify-between font-black text-xs border-t border-black pt-1 mt-1">
          <span>NUEVO SALDO:</span>
          <span>{formatoMoneda(datos.nuevoSaldo)}</span>
        </div>
      </div>

      {/* ESTADO */}
      {Number(datos.nuevoSaldo) <= 0.01 && (
        <div className="text-center font-black text-xs border border-black py-1 mb-2 uppercase">
          *** CUENTA CANCELADA ***
        </div>
      )}

      {/* FOOTER */}
      <div className="text-center border-t border-dashed border-black pt-2 text-[9px]">
        <p>Conserve este comprobante</p>
      </div>

      {/* BOTONES */}
      <div className="flex gap-2 mt-4 print:hidden justify-center flex-wrap">
        <button
          onClick={() => window.close()}
          className="bg-slate-500 text-white font-bold py-2 px-4 rounded text-xs"
        >
          Cerrar
        </button>
        <button
          onClick={() => window.print()}
          className="bg-blue-600 text-white font-bold py-2 px-4 rounded text-xs"
        >
          Imprimir
        </button>
        <button
          onClick={async () => {
            try {
              const { ipcRenderer } = (window as any).require("electron");
              const res = await ipcRenderer.invoke("guardar-pdf-abono");
              if (res?.success) {
                const btn = document.getElementById("btn-pdf-abono");
                if (btn) {
                  btn.textContent = "✅ Guardado";
                  setTimeout(() => {
                    btn.textContent = "📥 Descargar PDF";
                  }, 2000);
                }
              }
            } catch (err) {
              console.error("Error al guardar PDF:", err);
            }
          }}
          id="btn-pdf-abono"
          className="bg-emerald-600 text-white font-bold py-2 px-4 rounded text-xs hover:bg-emerald-700 transition-colors"
        >
          📥 Descargar PDF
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
  );
};

export default PagoAbonoTicket;
