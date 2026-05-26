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

const PagoAbonoCarta = () => {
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
      <div className="flex h-screen items-center justify-center bg-white text-black font-bold animate-pulse">
        Preparando recibo...
      </div>
    );

  return (
    <div className="min-h-screen bg-white p-8 flex flex-col items-center font-sans text-black">
      <div className="recibo-hoja bg-white shadow-2xl p-10 max-w-3xl w-full relative border border-black">
        {/* ENCABEZADO */}
        <div className="flex justify-between items-start border-b-2 border-black pb-6 mb-6">
          <div>
            <h1 className="text-3xl font-black text-black uppercase tracking-tight">
              {datos.empresaNombre || "SISTEMA DE VENTAS"}
            </h1>
            <p className="text-black mt-1 text-sm max-w-xs leading-relaxed">
              {datos.empresaDireccion} <br />
              Tel: {datos.empresaTel} <br />
              NIT: {datos.empresaNit}
            </p>
          </div>

          <div className="text-right">
            <div className="bg-white p-4 rounded-lg border border-black">
              <h2 className="text-xl font-bold text-black">RECIBO DE CAJA</h2>
              <p className="text-sm text-black mt-1">Fecha de Emisión</p>
              <p className="text-lg font-mono font-bold text-black">
                {datos.fecha}
              </p>
            </div>
          </div>
        </div>

        {/* CUERPO */}
        <div className="grid grid-cols-2 gap-10 mb-8">
          <div>
            <h3 className="text-xs font-bold text-black uppercase tracking-wider mb-2">
              Recibimos de:
            </h3>
            <div className="text-xl font-bold text-black border-b border-dashed border-black pb-1">
              {datos.cliente}
            </div>
          </div>
          <div>
            <h3 className="text-xs font-bold text-black uppercase tracking-wider mb-2">
              Concepto / Referencia:
            </h3>
            <div className="text-lg text-black">
              Abono a Venta <span className="font-bold">#{datos.idVenta}</span>
            </div>
          </div>
        </div>

        {/* TABLA FINANCIERA */}
        <div className="mb-12">
          <div className="bg-slate-800 text-white rounded-t-lg px-6 py-3 flex justify-between font-bold text-sm uppercase">
            <span>Descripción del Movimiento</span>
            <span>Importe</span>
          </div>

          <div className="border-x border-b border-black rounded-b-lg overflow-hidden">
            {/* DEUDA ORIGINAL */}
            <div className="flex justify-between px-6 py-4 border-b border-black text-black bg-white">
              <span className="font-semibold italic">
                Deuda Original de la Venta
              </span>
              <span className="font-mono font-bold">
                Q {Number(datos.montoOriginal || 0).toFixed(2)}
              </span>
            </div>

            {/* SALDO ANTERIOR */}
            <div className="flex justify-between px-6 py-4 border-b border-black text-black">
              <span>Saldo Pendiente anterior</span>
              <span className="font-mono">
                Q {Number(datos.deudaAnterior).toFixed(2)}
              </span>
            </div>

            {/* ABONO ACTUAL CON DESGLOSE */}
            <div className="border-b border-black">
              <div className="flex justify-between px-6 py-4 bg-emerald-50 text-emerald-900 font-bold text-lg">
                <div className="flex flex-col">
                  <span>Abono Recibido Hoy</span>
                </div>
                <span>Q {Number(datos.montoAbonado).toFixed(2)}</span>
              </div>

              {/* DESGLOSE DE MÉTODO DE PAGO */}
              <div className="bg-white px-6 py-3 space-y-1.5 text-sm">
                {Number(datos.pagoEfectivo || 0) > 0 && (
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2 text-emerald-700">
                      <span className="text-lg">💵</span>
                      <span className="font-bold">Efectivo:</span>
                    </div>
                    <span className="font-mono font-bold text-emerald-800">
                      Q{Number(datos.pagoEfectivo).toFixed(2)}
                    </span>
                  </div>
                )}

                {Number(datos.pagoDeposito || 0) > 0 && (
                  <div className="space-y-1">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2 text-blue-700">
                        <span className="text-lg">🏦</span>
                        <span className="font-bold">Depósito Bancario:</span>
                      </div>
                      <span className="font-mono font-bold text-blue-800">
                        Q{Number(datos.pagoDeposito).toFixed(2)}
                      </span>
                    </div>

                    {datos.referenciaBancaria && (
                      <div className="pl-8 text-xs text-black">
                        <span className="font-bold">Ref:</span>{" "}
                        <span className="font-mono bg-white px-2 py-0.5 rounded">
                          {datos.referenciaBancaria}
                        </span>
                        {datos.bancoDeposito && (
                          <span className="ml-2">
                            <span className="font-bold">Banco:</span>{" "}
                            {datos.bancoDeposito}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* NUEVO SALDO */}
            <div className="flex justify-between px-6 py-4 text-black font-black bg-white/50 uppercase text-sm tracking-widest">
              <span>Nuevo Saldo Pendiente</span>
              <span
                className={
                  datos.nuevoSaldo > 0 ? "text-red-600" : "text-emerald-600"
                }
              >
                Q {Number(datos.nuevoSaldo).toFixed(2)}
              </span>
            </div>
          </div>
        </div>

        {/* ESTADO DE PAGO */}
        {Number(datos.nuevoSaldo) <= 0.01 && (
          <div className="mb-10 text-center">
            <span className="inline-block px-8 py-3 border-4 border-double border-emerald-600 font-black text-emerald-600 uppercase tracking-[0.2em] rounded-lg rotate-[-2deg]">
              ¡CUENTA CANCELADA!
            </span>
          </div>
        )}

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

        <div className="mt-12 text-center text-[10px] text-black italic">
          Este documento es un comprobante de abono oficial. Consérvelo para
          cualquier aclaración.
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
          🖨️ Imprimir Recibo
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
                    btn.textContent = "📥 PDF";
                  }, 2000);
                }
              }
            } catch (err) {
              console.error("Error al guardar PDF:", err);
            }
          }}
          id="btn-pdf-abono"
          className="bg-emerald-600 text-white font-bold py-3 px-6 rounded-full shadow-lg flex items-center gap-2 hover:bg-emerald-700 transition-colors"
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
          .mb-12, .mb-10 { page-break-inside: avoid; }
          table { page-break-inside: auto; }
          tr { page-break-inside: avoid; }
          * { color: #000000 !important; border-color: #000000 !important; }
        }
      `}</style>
    </div>
  );
};

export default PagoAbonoCarta;
