import { useState, useEffect, useCallback } from "react";
import ProductoFormModal from "./ProductoFormModal.tsx";

export default function RecepcionMercaderia({
  alFinalizar,
}: {
  alFinalizar: () => void;
}) {
  const [busqueda, setBusqueda] = useState("");
  const [productosBusqueda, setProductosBusqueda] = useState<any[]>([]);
  const [carritoEntrada, setCarritoEntrada] = useState<any[]>([]);
  const [motivo, setMotivo] = useState("Ingreso de camión / Factura");
  const [cargando, setCargando] = useState(false);
  const [inventarioCompleto, setInventarioCompleto] = useState<any[]>([]);
  const [mostrarNuevoProd, setMostrarNuevoProd] = useState(false);

  // Soluciones UI (Toast y Confirmación)
  const [notificacion, setNotificacion] = useState<string | null>(null);
  const [confirmacion, setConfirmacion] = useState<{
    visible: boolean;
    mensaje: string;
    onConfirm: () => void;
  }>({
    visible: false,
    mensaje: "",
    onConfirm: () => {},
  });

  const mostrarNotificacion = useCallback(
    (mensaje: string, tipo: "success" | "error" = "success") => {
      setNotificacion(mensaje);
      setTimeout(() => setNotificacion(null), 3000);
    },
    [],
  );

  const mostrarConfirmacion = useCallback(
    (mensaje: string, onConfirm: () => void) => {
      setConfirmacion({
        visible: true,
        mensaje,
        onConfirm,
      });
    },
    [],
  );

  // Buscador y Carga inicial
  useEffect(() => {
    if (busqueda.length > 1) {
      const buscar = async () => {
        const res = await (window as any).electronAPI.obtenerInventario();
        if (res.success) {
          const filtrados = res.data.filter(
            (p: any) =>
              p.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
              p.codigoBarras?.includes(busqueda),
          );
          setProductosBusqueda(filtrados);
        }
      };
      buscar();
    } else {
      setProductosBusqueda([]);
    }
  }, [busqueda]);

  useEffect(() => {
    const cargar = async () => {
      const res = await (window as any).electronAPI.obtenerInventario();
      if (res.success) setInventarioCompleto(res.data);
    };
    cargar();
  }, []);

  useEffect(() => {
    if (busqueda.length > 1) {
      const filtrados = inventarioCompleto.filter(
        (p: any) =>
          p.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
          p.codigoBarras?.includes(busqueda),
      );
      setProductosBusqueda(filtrados);
    } else {
      setProductosBusqueda([]);
    }
  }, [busqueda, inventarioCompleto]);

  const agregarAlCarrito = useCallback((producto: any) => {
    setCarritoEntrada((prev) => {
      const existe = prev.find((item) => item.id === producto.id);
      if (existe) return prev;
      return [...prev, { ...producto, cantidadEntrada: 1 }];
    });
    setBusqueda("");
    setProductosBusqueda([]);
  }, []);

  // 🔥 CORRECCIÓN APLICADA AQUÍ EN EL NOMBRE DEL STORAGE
  const procesarTodo = useCallback(async () => {
    if (carritoEntrada.length === 0) {
      mostrarNotificacion("⚠️ No hay productos en el carrito", "error");
      return;
    }

    setCargando(true);
    try {
      // 1. OBTENER USUARIO ACTUAL (Con el nombre correcto)
      // 🔥 AQUÍ ESTABA EL ERROR: Usamos "usuario_ferreteria" igual que en el Login
      const usuarioStr = localStorage.getItem("usuario_ferreteria");
      const usuarioObj = usuarioStr ? JSON.parse(usuarioStr) : null;
      const usuarioId = usuarioObj?.id;

      const listaLimpia = carritoEntrada.map((item) => ({
        id: item.id,
        cantidad: Number(item.cantidadEntrada),
      }));

      // 2. ENVIAR AL BACKEND
      const res = await (window as any).electronAPI.registrarIngresoMasivo({
        listaProductos: listaLimpia,
        motivoGeneral: motivo,
        usuarioId: usuarioId, // Ahora sí enviará el ID correcto (ej: el de Nohemy)
      });

      if (res.success) {
        mostrarNotificacion(
          `✅ ¡Éxito! Se actualizaron ${res.count} productos.`,
        );
        setTimeout(() => {
          alFinalizar();
        }, 1500);
      } else {
        mostrarNotificacion("❌ Error al procesar: " + res.error, "error");
      }
    } catch (error) {
      console.error(error);
      mostrarNotificacion("❌ Error inesperado al procesar", "error");
    } finally {
      setCargando(false);
    }
  }, [carritoEntrada, motivo, alFinalizar, mostrarNotificacion]);

  const limpiarCarrito = useCallback(() => {
    if (carritoEntrada.length === 0) return;
    mostrarConfirmacion(
      `¿Limpiar todo el carrito? (${carritoEntrada.length} productos)`,
      () => {
        setCarritoEntrada([]);
        mostrarNotificacion("🗑️ Carrito limpiado");
      },
    );
  }, [carritoEntrada, mostrarConfirmacion, mostrarNotificacion]);

  const actualizarInventario = useCallback(async () => {
    setMostrarNuevoProd(false);
    const res = await (window as any).electronAPI.obtenerInventario();
    if (res.success) {
      setInventarioCompleto(res.data);
      mostrarNotificacion("✅ Producto agregado");
    }
  }, [mostrarNotificacion]);

  return (
    <div className="fixed inset-0 z-[100] bg-slate-200/80 backdrop-blur-md flex items-center justify-center p-2 md:p-4">
      {/* TOAST */}
      {notificacion && (
        <div
          className={`fixed top-4 right-4 z-[9999] px-6 py-3 rounded-xl shadow-2xl animate-in slide-in-from-top-5 duration-300 ${
            notificacion.includes("Error") ||
            notificacion.includes("❌") ||
            notificacion.includes("⚠️")
              ? "bg-red-500 text-white"
              : "bg-emerald-500 text-white"
          }`}
        >
          <p className="font-bold text-sm">{notificacion}</p>
        </div>
      )}

      {/* CONFIRMACIÓN */}
      {confirmacion.visible && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
          <div className="bg-white border border-slate-200 w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-4 border-b border-slate-200 bg-amber-50">
              <h3 className="text-slate-800 font-black text-base uppercase flex items-center gap-2">
                ⚠️ Confirmación
              </h3>
            </div>
            <div className="p-4">
              <p className="text-slate-700 text-sm whitespace-pre-line">
                {confirmacion.mensaje}
              </p>
              <div className="flex justify-end gap-2 mt-4">
                <button
                  onClick={() =>
                    setConfirmacion({
                      visible: false,
                      mensaje: "",
                      onConfirm: () => {},
                    })
                  }
                  className="text-slate-500 hover:bg-slate-100 px-4 py-2 rounded-lg text-xs font-bold"
                >
                  Cancelar
                </button>
                <button
                  onClick={() => {
                    confirmacion.onConfirm();
                    setConfirmacion({
                      visible: false,
                      mensaje: "",
                      onConfirm: () => {},
                    });
                  }}
                  className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-bold text-xs shadow-md"
                >
                  Confirmar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CONTENEDOR PRINCIPAL - Ajustado con h-[90vh] fijo */}
      <div className="bg-white border border-slate-200 w-full max-w-6xl h-[90vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in duration-200">
        {/* HEADER COMPACTO */}
        <header className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex justify-between items-center shrink-0">
          <div>
            <h1 className="text-xl font-black uppercase italic text-blue-600 flex items-center gap-2">
              <span>🚚</span> Recepción Mercadería
            </h1>
          </div>
          <button
            onClick={alFinalizar}
            className="bg-slate-100 hover:bg-red-100 hover:text-red-600 text-slate-500 w-8 h-8 rounded-full flex items-center justify-center font-bold border border-slate-200 transition-colors"
          >
            ✕
          </button>
        </header>

        {/* CUERPO DEL MODAL */}
        <div className="flex-1 overflow-hidden grid grid-cols-1 md:grid-cols-3 gap-0 min-h-0">
          {/* COLUMNA IZQUIERDA: BUSCADOR */}
          <div className="p-4 border-r border-slate-200 bg-white flex flex-col h-full overflow-hidden">
            <div className="shrink-0">
              <div className="flex gap-2 items-center">
                <div className="flex-1">
                  <label className="text-[10px] font-black text-slate-500 uppercase ml-1">
                    Buscar Producto
                  </label>
                  <input
                    type="text"
                    autoFocus
                    className="w-full bg-slate-50 border border-slate-200 p-3 rounded-xl mt-1 outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                    placeholder="Código o nombre..."
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                  />
                </div>
                <button
                  onClick={() => setMostrarNuevoProd(true)}
                  className="bg-blue-600 text-white h-11 w-11 rounded-xl mt-5 flex items-center justify-center text-xl font-black shadow-lg hover:bg-blue-700"
                  title="Nuevo"
                >
                  +
                </button>
              </div>
            </div>

            {/* Resultados de búsqueda */}
            <div className="mt-2 flex-1 overflow-y-auto custom-scrollbar pr-1">
              <div className="space-y-2">
                {productosBusqueda.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => agregarAlCarrito(p)}
                    className="p-2 bg-white border border-slate-200 hover:bg-blue-50 hover:border-blue-300 rounded-lg cursor-pointer transition-all flex justify-between items-center group shadow-sm"
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-800 truncate max-w-[120px]">
                        {p.nombre}
                      </p>
                      <p className="text-[9px] text-slate-500">
                        {p.marca.nombre}
                      </p>
                    </div>
                    <span className="text-[9px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-600 font-bold border border-slate-200">
                      Stock: {p.stock}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 shrink-0">
              <label className="text-[10px] font-black text-slate-500 uppercase ml-1">
                Nota Recepción
              </label>
              <textarea
                className="w-full bg-slate-50 border border-slate-200 p-3 rounded-xl mt-1 outline-none h-20 text-xs text-slate-700 resize-none focus:ring-2 focus:ring-blue-500"
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
              />
            </div>
          </div>

          {/* COLUMNA DERECHA: CARRITO (Ocupa 2 col) */}
          <div className="md:col-span-2 flex flex-col bg-slate-50/50 h-full overflow-hidden">
            {/* Header Lista */}
            <div className="px-4 py-2 border-b border-slate-200 flex justify-between items-center bg-slate-50 shrink-0">
              <h2 className="font-bold text-sm text-slate-700">
                Lista del Camión ({carritoEntrada.length})
              </h2>
              {carritoEntrada.length > 0 && (
                <button
                  onClick={limpiarCarrito}
                  className="text-[10px] text-red-500 hover:text-red-700 hover:underline uppercase font-bold"
                >
                  Limpiar todo
                </button>
              )}
            </div>

            {/* LISTA SCROLLEABLE */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar bg-slate-100/50 min-h-0">
              {carritoEntrada.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center text-slate-400 opacity-60">
                  <span className="text-4xl mb-2 grayscale">🛒</span>
                  <p className="font-bold uppercase text-[10px] tracking-widest">
                    Vacío
                  </p>
                </div>
              )}
              {carritoEntrada.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 bg-white p-2 px-3 rounded-xl border border-slate-200 shadow-sm hover:border-blue-300 transition-all"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm text-slate-800 truncate">
                      {item.nombre}
                    </p>
                    <p className="text-[9px] text-slate-500 uppercase font-black truncate">
                      {item.marca.nombre} • Stock: {item.stock}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex flex-col items-end">
                      <label className="text-[8px] font-black text-slate-400 uppercase mr-1">
                        Cant.
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        className="w-16 bg-slate-50 p-1.5 rounded-lg text-center font-black text-sm text-emerald-600 border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none"
                        value={
                          item.cantidadEntrada === 0
                            ? ""
                            : String(item.cantidadEntrada)
                        }
                        onChange={(e) => {
                          const raw = e.target.value.replace(/[^0-9]/g, "");
                          const val = raw === "" ? 0 : parseInt(raw, 10);
                          setCarritoEntrada(
                            carritoEntrada.map((i) =>
                              i.id === item.id
                                ? { ...i, cantidadEntrada: val }
                                : i,
                            ),
                          );
                        }}
                        onFocus={(e) => e.target.select()}
                        onBlur={(e) => {
                          if (
                            !e.target.value ||
                            parseInt(e.target.value, 10) < 1
                          ) {
                            setCarritoEntrada(
                              carritoEntrada.map((i) =>
                                i.id === item.id
                                  ? { ...i, cantidadEntrada: 1 }
                                  : i,
                              ),
                            );
                          }
                        }}
                        onKeyDown={(e) =>
                          ["-", "e", "E", "."].includes(e.key) &&
                          e.preventDefault()
                        }
                        placeholder="1"
                      />
                    </div>
                    <button
                      onClick={() =>
                        setCarritoEntrada(
                          carritoEntrada.filter((i) => i.id !== item.id),
                        )
                      }
                      className="text-slate-400 hover:text-red-500 p-1.5 transition-colors"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* FOOTER FIJO */}
            <div className="p-3 bg-white border-t border-slate-200 shrink-0 z-10">
              <button
                onClick={procesarTodo}
                disabled={carritoEntrada.length === 0 || cargando}
                className="w-full bg-blue-600 hover:bg-blue-500 text-white disabled:bg-slate-300 disabled:text-slate-500 py-3 rounded-xl font-black uppercase tracking-widest shadow-md hover:shadow-xl transition-all flex items-center justify-center gap-2 text-sm disabled:cursor-not-allowed"
              >
                {cargando ? (
                  "Procesando..."
                ) : (
                  <>
                    <span>📥</span> Confirmar Ingreso
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL NUEVO PRODUCTO */}
      {mostrarNuevoProd && (
        <ProductoFormModal
          alCerrar={() => setMostrarNuevoProd(false)}
          alGuardar={actualizarInventario}
        />
      )}
    </div>
  );
}
