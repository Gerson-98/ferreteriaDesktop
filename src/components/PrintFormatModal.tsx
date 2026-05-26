import { useState } from "react";

interface Props {
  visible: boolean;
  titulo?: string;
  onSeleccionar: (formato: "ticket" | "carta") => void;
  onCerrar: () => void;
}

export default function PrintFormatModal({
  visible,
  titulo = "Formato de Impresion",
  onSeleccionar,
  onCerrar,
}: Props) {
  if (!visible) return null;

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden animate-in">
        {/* Header */}
        <div className="bg-slate-800 px-6 py-4">
          <h3 className="text-white font-black text-sm uppercase tracking-widest">
            {titulo}
          </h3>
          <p className="text-slate-400 text-xs mt-0.5">
            Selecciona el formato antes de imprimir
          </p>
        </div>

        {/* Opciones */}
        <div className="p-6 grid grid-cols-2 gap-4">
          {/* Ticket 80mm */}
          <button
            onClick={() => onSeleccionar("ticket")}
            className="group flex flex-col items-center gap-3 p-5 rounded-xl border-2 border-slate-200 hover:border-blue-500 hover:bg-blue-50 transition-all duration-200 cursor-pointer"
          >
            <div className="text-4xl group-hover:scale-110 transition-transform">
              🧾
            </div>
            <div className="text-center">
              <p className="font-black text-slate-800 text-sm">Ticket</p>
              <p className="text-[10px] text-slate-400 font-bold uppercase mt-0.5">
                80mm · Termica
              </p>
            </div>
            <div className="w-8 h-12 border-2 border-slate-300 rounded group-hover:border-blue-400 transition-colors" />
          </button>

          {/* Carta A4 */}
          <button
            onClick={() => onSeleccionar("carta")}
            className="group flex flex-col items-center gap-3 p-5 rounded-xl border-2 border-slate-200 hover:border-emerald-500 hover:bg-emerald-50 transition-all duration-200 cursor-pointer"
          >
            <div className="text-4xl group-hover:scale-110 transition-transform">
              📄
            </div>
            <div className="text-center">
              <p className="font-black text-slate-800 text-sm">Carta</p>
              <p className="text-[10px] text-slate-400 font-bold uppercase mt-0.5">
                A4 · Formal
              </p>
            </div>
            <div className="w-10 h-12 border-2 border-slate-300 rounded group-hover:border-emerald-400 transition-colors" />
          </button>
        </div>

        {/* Footer */}
        <div className="px-6 pb-5">
          <button
            onClick={onCerrar}
            className="w-full py-2.5 text-xs font-bold text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors uppercase tracking-wider"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}
