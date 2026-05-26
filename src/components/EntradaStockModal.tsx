import { useState, useEffect } from "react";

export default function EntradaStockModal({
  producto,
  alCerrar,
  alGuardar,
}: {
  producto: any;
  alCerrar: () => void;
  alGuardar: () => void;
}) {
  const [tipoMovimiento, setTipoMovimiento] = useState<"ENTRADA" | "SALIDA">(
    "ENTRADA",
  );
  const [cantidad, setCantidad] = useState("");
  const [motivo, setMotivo] = useState("");
  const [cargando, setCargando] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmNegativo, setConfirmNegativo] = useState(false);
  const [confirmAccion, setConfirmAccion] = useState(false);

  // Cambiar el motivo por defecto según el tipo
  useEffect(() => {
    if (tipoMovimiento === "ENTRADA") {
      setMotivo("Compra de mercadería");
    } else {
      setMotivo("Ajuste de inventario / Merma");
    }
    // Resetear confirmaciones al cambiar tipo
    setConfirmAccion(false);
    setConfirmNegativo(false);
  }, [tipoMovimiento]);

  const handleCantidadChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const valor = e.target.value;
    if (valor === "" || /^\d+$/.test(valor)) {
      setCantidad(valor);
      // Si cambia la cantidad, resetear confirmaciones
      setConfirmAccion(false);
      setConfirmNegativo(false);
    }
  };

  const ejecutarMovimiento = async () => {
    if (cargando) return; // ← AGREGAR GUARD
    setCargando(true);
    setConfirmNegativo(false);
    setConfirmAccion(false);

    const usuarioStr = localStorage.getItem("usuario_ferreteria");
    let usuario: any = null;
    try {
      usuario = usuarioStr ? JSON.parse(usuarioStr) : null;
    } catch {}
    const usuarioId = usuario?.id;

    // @ts-ignore
    const res = await window.electronAPI.registrarMovimientoStock({
      productoId: producto.id,
      cantidad: Number(cantidad),
      motivo: motivo,
      tipo: tipoMovimiento,
      usuarioId: usuarioId,
    });

    if (res.success) {
      alGuardar();
    } else {
      setErrorMsg("Error: " + res.error);
      setCargando(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!cantidad || Number(cantidad) <= 0) {
      setErrorMsg("Ingresa una cantidad válida");
      return;
    }

    // Si ya confirmaron la acción principal, proceder directamente
    if (confirmAccion) {
      // Validación extra para salidas con stock negativo
      if (
        tipoMovimiento === "SALIDA" &&
        Number(cantidad) > producto.stock &&
        !confirmNegativo
      ) {
        setConfirmNegativo(true);
        return;
      }
      await ejecutarMovimiento();
      return;
    }

    // Mostrar confirmación de acción
    setConfirmAccion(true);
  };

  // --- CORRECCIÓN DE COLORES PARA TAILWIND ---
  const isEntrada = tipoMovimiento === "ENTRADA";
  const colorTexto = isEntrada ? "text-emerald-600" : "text-rose-600";
  const inputFocusClass = isEntrada
    ? "focus:ring-emerald-100 focus:border-emerald-500"
    : "focus:ring-rose-100 focus:border-rose-500";
  const botonClass = isEntrada
    ? "bg-emerald-500 hover:bg-emerald-600 shadow-emerald-200"
    : "bg-rose-500 hover:bg-rose-600 shadow-rose-200";
  const textoAccion = isEntrada ? "Ingresar (+)" : "Retirar (-)";

  return (
    <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center z-[70] p-4">
      <div className="bg-white border border-gray-200 w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
        {/* Encabezado */}
        <div className="p-6 border-b border-gray-100 bg-gray-50/80 flex justify-between items-center">
          <div>
            <h3 className="text-gray-800 font-black uppercase text-sm tracking-wide">
              📋 Ajuste de Inventario
            </h3>
            <p className={`${colorTexto} text-sm font-bold mt-1`}>
              {producto.nombre} (Stock: {producto.stock})
            </p>
          </div>
          <button
            onClick={alCerrar}
            className="text-gray-400 hover:text-gray-600 hover:bg-gray-200 rounded-full w-8 h-8 flex items-center justify-center transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* SWITCH ENTRADA / SALIDA */}
          <div className="flex bg-gray-100 p-1 rounded-2xl">
            <button
              type="button"
              onClick={() => setTipoMovimiento("ENTRADA")}
              className={`flex-1 py-2 rounded-xl text-sm font-black transition-all ${
                tipoMovimiento === "ENTRADA"
                  ? "bg-white text-emerald-600 shadow-sm"
                  : "text-gray-400 hover:text-gray-600"
              }`}
            >
              📥 ENTRADA
            </button>
            <button
              type="button"
              onClick={() => setTipoMovimiento("SALIDA")}
              className={`flex-1 py-2 rounded-xl text-sm font-black transition-all ${
                tipoMovimiento === "SALIDA"
                  ? "bg-white text-rose-600 shadow-sm"
                  : "text-gray-400 hover:text-gray-600"
              }`}
            >
              📤 SALIDA
            </button>
          </div>

          {/* Input Cantidad */}
          <div>
            <label className="block text-xs font-black text-gray-400 uppercase ml-1 mb-1">
              Cantidad
            </label>
            <input
              autoFocus
              type="number"
              inputMode="numeric"
              pattern="[0-9]*"
              min="1"
              required
              className={`w-full bg-gray-50 border border-gray-200 p-4 rounded-2xl text-gray-900 text-3xl font-black outline-none transition-all text-center placeholder:text-gray-300 focus:ring-4 ${inputFocusClass}`}
              placeholder="0"
              value={cantidad}
              onChange={handleCantidadChange}
              onKeyDown={(e) => {
                if (["e", "E", "+", "-", "."].includes(e.key))
                  e.preventDefault();
              }}
            />
          </div>

          {/* Input Motivo */}
          <div>
            <label className="block text-xs font-black text-gray-400 uppercase ml-1 mb-1">
              Motivo / Nota
            </label>
            <input
              type="text"
              className={`w-full bg-gray-50 border border-gray-200 p-4 rounded-2xl text-gray-700 font-medium outline-none transition-all focus:ring-4 ${inputFocusClass}`}
              value={motivo}
              onChange={(e) => {
                setMotivo(e.target.value);
                setConfirmAccion(false);
              }}
            />
          </div>

          {/* Error message */}
          {errorMsg && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm font-bold p-3 rounded-xl">
              {errorMsg}
            </div>
          )}

          {/* Confirm acción principal (¿estás seguro?) */}
          {confirmAccion && !confirmNegativo && (
            <div
              className={`border-2 p-4 rounded-xl space-y-3 ${
                isEntrada
                  ? "bg-emerald-50 border-emerald-300"
                  : "bg-rose-50 border-rose-300"
              }`}
            >
              <p
                className={`text-sm font-bold ${
                  isEntrada ? "text-emerald-800" : "text-rose-800"
                }`}
              >
                {isEntrada ? "📥" : "📤"} ¿Confirmas{" "}
                {isEntrada ? "ingresar" : "retirar"}{" "}
                <span className="underline underline-offset-2">
                  {cantidad} {Number(cantidad) === 1 ? "unidad" : "unidades"}
                </span>{" "}
                de{" "}
                <span className="underline underline-offset-2">
                  {producto.nombre}
                </span>
                ?
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmAccion(false)}
                  className="flex-1 bg-white border border-slate-300 text-slate-600 font-bold py-2 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className={`flex-1 text-white font-bold py-2 rounded-lg transition-colors ${botonClass}`}
                >
                  Sí, confirmar
                </button>
              </div>
            </div>
          )}

          {/* Confirm negative stock */}
          {confirmNegativo && (
            <div className="bg-amber-50 border-2 border-amber-300 p-4 rounded-xl space-y-3">
              <p className="text-sm font-bold text-amber-800">
                ⚠️ Vas a sacar más de lo que hay ({producto.stock}). ¿Stock en
                negativo?
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmNegativo(false)}
                  className="flex-1 bg-white border border-slate-300 text-slate-600 font-bold py-2 rounded-lg"
                >
                  No
                </button>
                <button
                  type="button"
                  onClick={ejecutarMovimiento}
                  className="flex-1 bg-amber-500 text-white font-bold py-2 rounded-lg"
                >
                  Sí, continuar
                </button>
              </div>
            </div>
          )}

          {/* Botones de Acción — se ocultan mientras se pide confirmación */}
          {!confirmAccion && !confirmNegativo && (
            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={alCerrar}
                className="flex-1 text-gray-500 font-bold py-4 hover:bg-gray-50 rounded-2xl transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={cargando}
                className={`flex-1 text-white font-black py-4 rounded-2xl shadow-lg transition-all transform active:scale-95 disabled:opacity-50 ${botonClass}`}
              >
                {cargando ? "Procesando..." : textoAccion}
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
