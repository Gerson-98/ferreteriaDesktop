import { useEffect, useState, useCallback } from "react";
import RecepcionMercaderia from "./RecepcionMercaderia";
import EntradaStockModal from "./EntradaStockModal";
import HistorialProductoModal from "./HistorialProductoModal";
import { useAuth } from "../context/AuthContext";

export default function InventarioTable() {
  const [productos, setProductos] = useState<any[]>([]);
  const [productosFiltrados, setProductosFiltrados] = useState<any[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [loading, setLoading] = useState(true);
  const [modoRecepcion, setModoRecepcion] = useState(false);
  const { usuario } = useAuth();

  // 🔥 CORRECCIÓN 1: Faltaba esta variable de estado para guardar la ruta
  const [rutaBase, setRutaBase] = useState("");

  // --- FILTROS ---
  const [filtroEstado, setFiltroEstado] = useState<
    "TODOS" | "ACTIVOS" | "INACTIVOS"
  >("ACTIVOS");
  const [filtroStock, setFiltroStock] = useState<"TODOS" | "BAJO">("TODOS");

  // Paginación
  const [paginaActual, setPaginaActual] = useState(1);
  const itemsPorPagina = 20;

  // Modales
  const [productoEntrada, setProductoEntrada] = useState<any | null>(null);
  // --- EXPORTAR EXCEL INVENTARIO ---
  const [modalExcel, setModalExcel] = useState(false);
  const [excelDesde, setExcelDesde] = useState("");
  const [excelHasta, setExcelHasta] = useState("");
  const [exportando, setExportando] = useState(false);
  const [productoHistorial, setProductoHistorial] = useState<any | null>(null);

  // Notificaciones
  const [notificacion, setNotificacion] = useState<string | null>(null);

  // Confirmación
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

  const cargarInventario = useCallback(async () => {
    setLoading(true);

    // 1. Pedimos la ruta de la carpeta al sistema (main.ts)
    try {
      const ruta = await (window as any).electronAPI.obtenerRutaImagenes();
      if (ruta) {
        // Normalizamos las barras para Windows (\ -> /)
        setRutaBase(ruta.replace(/\\/g, "/"));
      }
    } catch (error) {
      console.error("Error ruta imagenes:", error);
    }

    // 2. Cargamos los productos
    const res = await (window as any).electronAPI.obtenerInventario();
    if (res.success) {
      setProductos(res.data);
    }
    setLoading(false);
  }, []);

  const toggleEstado = useCallback(
    async (id: number, nombre: string, estadoActual: number | boolean) => {
      const esActivo = estadoActual === 1 || estadoActual === true;
      const nuevoEstado = !esActivo;

      mostrarConfirmacion(
        nuevoEstado
          ? `¿Deseas REACTIVAR el producto "${nombre}"?`
          : `¿Deseas DESACTIVAR el producto "${nombre}"?`,
        async () => {
          // 🔥 CAMBIO CLAVE: Usar eliminarProducto enviando el objeto con el usuarioId
          const res = await (window as any).electronAPI.eliminarProducto({
            id,
            usuarioId: usuario?.id, // <-- Para que deje de decir "Sistema"
            nuevoEstado: nuevoEstado,
          });

          if (res.success) {
            await cargarInventario();
            mostrarNotificacion(
              `✅ Producto ${nuevoEstado ? "reactivado" : "desactivado"} correctamente`,
            );
          } else {
            mostrarNotificacion("❌ Error: " + res.error, "error");
          }
        },
      );
    },
    [mostrarConfirmacion, cargarInventario, mostrarNotificacion, usuario], // <-- No olvides agregar usuario aquí
  );

  const exportarInventarioExcel = useCallback(async () => {
    if (!excelDesde || !excelHasta) {
      mostrarNotificacion("⚠️ Selecciona ambas fechas", "error");
      return;
    }
    setExportando(true);
    try {
      const res = await (window as any).electronAPI.exportarInventarioExcel({
        desde: excelDesde,
        hasta: excelHasta,
      });
      if (res.success) {
        mostrarNotificacion("✅ Inventario exportado correctamente");
        setModalExcel(false);
      } else if (res.error !== "Cancelado") {
        mostrarNotificacion("❌ Error: " + res.error, "error");
      }
    } catch (e: any) {
      mostrarNotificacion("❌ Error inesperado: " + e.message, "error");
    }
    setExportando(false);
  }, [excelDesde, excelHasta, mostrarNotificacion]);

  useEffect(() => {
    cargarInventario();
  }, [cargarInventario]);

  // --- EFECTO DE FILTRADO UNIFICADO ---
  useEffect(() => {
    const query = busqueda.toLowerCase();

    const filtrados = productos.filter((p) => {
      // 1. Normalizar estado
      const esActivo = p.activo === 1 || p.activo === true;

      // 2. Filtro de Texto
      const matchTexto =
        p.nombre.toLowerCase().includes(query) ||
        p.categoria.nombre.toLowerCase().includes(query) ||
        p.marca.nombre.toLowerCase().includes(query) ||
        (p.codigoBarras && p.codigoBarras.toLowerCase().includes(query));

      // 3. Filtro de Estado (Activo/Inactivo)
      let matchEstado = true;
      if (filtroEstado === "ACTIVOS") matchEstado = esActivo;
      if (filtroEstado === "INACTIVOS") matchEstado = !esActivo;

      // 4. Filtro de Stock Bajo
      let matchStock = true;
      if (filtroStock === "BAJO") {
        matchStock = Number(p.stock) <= Number(p.stockMinimo);
      }

      return matchTexto && matchEstado && matchStock;
    });

    setProductosFiltrados(filtrados);
    setPaginaActual(1);
  }, [busqueda, productos, filtroEstado, filtroStock]);

  if (modoRecepcion) {
    return (
      <RecepcionMercaderia
        alFinalizar={() => {
          setModoRecepcion(false);
          cargarInventario();
        }}
      />
    );
  }

  if (loading)
    return (
      <div className="text-slate-400 p-10 text-center animate-pulse flex flex-col items-center gap-4">
        <div className="text-4xl">📦</div>
        <div>Cargando almacén...</div>
      </div>
    );

  return (
    <div className="space-y-4 h-full flex flex-col">
      {/* NOTIFICACION */}
      {notificacion && (
        <div
          className={`fixed top-4 right-4 z-[9999] px-6 py-4 rounded-xl shadow-2xl animate-in slide-in-from-top-5 duration-300 ${
            notificacion.includes("Error") || notificacion.includes("❌")
              ? "bg-red-500 text-white"
              : "bg-emerald-500 text-white"
          }`}
        >
          <p className="font-bold text-sm">{notificacion}</p>
        </div>
      )}

      {/* CONFIRMACIÓN */}
      {confirmacion.visible && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[9998] p-4">
          <div className="bg-white border border-slate-200 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-6 border-b border-slate-200 bg-amber-50">
              <h3 className="text-slate-800 font-black text-lg uppercase tracking-tight flex items-center gap-2">
                ⚠️ Confirmación
              </h3>
            </div>
            <div className="p-6">
              <p className="text-slate-700 whitespace-pre-line">
                {confirmacion.mensaje}
              </p>
              <div className="flex justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() =>
                    setConfirmacion({
                      visible: false,
                      mensaje: "",
                      onConfirm: () => {},
                    })
                  }
                  className="text-slate-500 hover:bg-slate-100 px-6 py-2 rounded-xl text-sm font-bold transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    confirmacion.onConfirm();
                    setConfirmacion({
                      visible: false,
                      mensaje: "",
                      onConfirm: () => {},
                    });
                  }}
                  className="bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-xl font-bold text-sm shadow-md transition-all active:scale-95"
                >
                  Confirmar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BARRA DE HERRAMIENTAS */}
      <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center shrink-0">
        <div className="relative group flex-1">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <span className="text-slate-400 group-focus-within:text-blue-600 transition-colors">
              🔍
            </span>
          </div>
          <input
            type="text"
            placeholder="Buscar producto..."
            className="w-full bg-white border border-slate-300 text-slate-800 pl-11 pr-4 py-3 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all shadow-sm placeholder-slate-400"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
          {busqueda && (
            <button
              onClick={() => setBusqueda("")}
              className="absolute inset-y-0 right-4 text-slate-400 hover:text-slate-700 transition-colors"
            >
              ✕
            </button>
          )}
        </div>

        <div className="relative">
          <select
            value={filtroEstado}
            onChange={(e) => setFiltroEstado(e.target.value as any)}
            className="appearance-none bg-white border border-slate-300 text-slate-700 py-3 pl-4 pr-10 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 shadow-sm font-bold text-sm cursor-pointer hover:bg-slate-50"
          >
            <option value="TODOS">🌎 Todos</option>
            <option value="ACTIVOS">✅ Productos Activos</option>
            <option value="INACTIVOS">⛔ Productos Inactivos</option>
          </select>
          <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-slate-500">
            ▼
          </div>
        </div>

        <div className="relative">
          <select
            value={filtroStock}
            onChange={(e) => setFiltroStock(e.target.value as any)}
            className={`appearance-none border py-3 pl-4 pr-10 rounded-2xl outline-none focus:ring-2 shadow-sm font-bold text-sm cursor-pointer transition-colors ${
              filtroStock === "BAJO"
                ? "bg-red-50 border-red-300 text-red-600 focus:ring-red-500"
                : "bg-white border-slate-300 text-slate-700 focus:ring-blue-500 hover:bg-slate-50"
            }`}
          >
            <option value="TODOS">📦 Todo Stock</option>
            <option value="BAJO">⚠️ Stock Bajo</option>
          </select>
          <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-slate-500">
            ▼
          </div>
        </div>
        <button
          onClick={() => setModalExcel(true)}
          className="bg-blue-600 hover:bg-blue-500 text-white font-black py-3 px-5 rounded-2xl transition-all shadow-lg shadow-blue-200 flex items-center gap-2 whitespace-nowrap active:scale-95 justify-center"
        >
          <span className="text-xl">📊</span>
          <span className="hidden lg:inline">EXPORTAR EXCEL</span>
        </button>
        <button
          onClick={() => setModoRecepcion(true)}
          className="bg-emerald-600 hover:bg-emerald-500 text-white font-black py-3 px-6 rounded-2xl transition-all shadow-lg shadow-emerald-200 flex items-center gap-2 whitespace-nowrap active:scale-95 justify-center"
        >
          <span className="text-xl">🚚</span>
          <span className="hidden lg:inline">ENTRADA MASIVA</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 flex flex-col flex-1 overflow-hidden shadow-sm">
        <div className="p-6 border-b border-slate-200 flex justify-between items-center bg-slate-50 shrink-0">
          <h2 className="text-xl font-black text-slate-800 uppercase tracking-tighter">
            📋 Inventario
          </h2>
          <div className="flex gap-2">
            <span className="bg-white text-slate-600 text-[10px] font-bold px-3 py-1 rounded-full border border-slate-200 shadow-sm">
              Mostrando: {productosFiltrados.length}
            </span>
          </div>
        </div>

        <div className="overflow-auto flex-1 custom-scrollbar">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 z-10 bg-slate-100 shadow-sm">
              <tr className="text-slate-500 text-[10px] uppercase tracking-widest font-black">
                <th className="p-4 border-b border-slate-200">Imagen</th>
                <th className="p-4 border-b border-slate-200">Producto</th>
                <th className="p-4 border-b border-slate-200">
                  Categoría / Marca
                </th>
                <th className="p-4 border-b border-slate-200 text-right">
                  Precio
                </th>
                <th className="p-4 border-b border-slate-200 text-center">
                  Stock
                </th>
                <th className="p-4 border-b border-slate-200 text-center">
                  Estado Stock
                </th>
                <th className="p-4 border-b border-slate-200 text-right">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {productosFiltrados
                .slice(
                  (paginaActual - 1) * itemsPorPagina,
                  paginaActual * itemsPorPagina,
                )
                .map((p) => {
                  const esActivo = p.activo === 1 || p.activo === true;
                  const stockVal = Number(p.stock);
                  const stockMinVal = Number(p.stockMinimo);
                  const stockBajo = stockVal <= stockMinVal;

                  // 🔥 CORRECCIÓN 2: Construcción de la ruta COMPLETA
                  // Si existe imagen y tenemos la ruta base, las unimos.
                  const rutaImagenCompleta =
                    p.imagen && rutaBase
                      ? `file://${rutaBase}/${p.imagen}`
                      : null;

                  return (
                    <tr
                      key={p.id}
                      className={`transition-colors group ${
                        esActivo
                          ? "hover:bg-blue-50 bg-white"
                          : "bg-slate-50 opacity-60 grayscale-[80%]"
                      }`}
                    >
                      <td className="p-4">
                        <div className="w-12 h-12 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden relative">
                          {rutaImagenCompleta ? (
                            <img
                              src={rutaImagenCompleta}
                              className="w-full h-full object-cover"
                              alt="Producto"
                              onError={(e) => {
                                (e.target as HTMLImageElement).style.display =
                                  "none";
                                (
                                  e.target as HTMLImageElement
                                ).parentElement!.innerText = "N/A";
                              }}
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[10px] text-slate-400">
                              N/A
                            </div>
                          )}
                          {!esActivo && (
                            <div className="absolute inset-0 bg-slate-200/50 flex items-center justify-center">
                              <span className="text-xs">🚫</span>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="p-4">
                        <div
                          className={`font-bold text-sm ${esActivo ? "text-slate-800" : "text-slate-500"}`}
                        >
                          {p.nombre} {esActivo ? "" : "(Inactivo)"}
                        </div>
                        <div className="text-slate-500 text-xs font-mono">
                          {p.codigoBarras || "Sin código"}
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="text-slate-600 text-xs font-semibold">
                          {p.categoria?.nombre || "N/A"}
                        </div>
                        <div className="text-slate-400 text-[10px] uppercase">
                          {p.marca?.nombre || "N/A"}
                        </div>
                      </td>
                      <td className="p-4 text-right text-emerald-600 font-mono font-bold">
                        {new Intl.NumberFormat("es-GT", {
                          style: "currency",
                          currency: "GTQ",
                        }).format(p.precioVenta)}
                      </td>
                      <td className="p-4 text-center">
                        <span
                          className={`font-mono font-bold ${
                            !esActivo
                              ? "text-slate-400"
                              : stockBajo
                                ? "text-red-500"
                                : "text-slate-800"
                          }`}
                        >
                          {p.stock}
                        </span>
                      </td>
                      <td className="p-4 text-center">
                        {!esActivo ? (
                          <span className="bg-slate-200 text-slate-500 text-[9px] font-black px-2 py-1 rounded uppercase border border-slate-300">
                            Inactivo
                          </span>
                        ) : stockBajo ? (
                          <span className="bg-red-100 text-red-600 text-[9px] font-black px-2 py-1 rounded uppercase border border-red-200">
                            Reordenar
                          </span>
                        ) : (
                          <span className="bg-emerald-100 text-emerald-600 text-[9px] font-black px-2 py-1 rounded uppercase border border-emerald-200">
                            Excelente
                          </span>
                        )}
                      </td>
                      <td className="p-4 text-right">
                        <div className="flex justify-end gap-1">
                          <button
                            onClick={() => esActivo && setProductoEntrada(p)}
                            disabled={!esActivo}
                            className={`p-2 rounded-lg transition-colors border border-transparent group relative ${
                              esActivo
                                ? "hover:bg-blue-100 text-blue-600 hover:border-blue-200 cursor-pointer"
                                : "text-slate-300 cursor-not-allowed"
                            }`}
                            title={
                              esActivo
                                ? "Ajustar Stock (Entrada/Salida)"
                                : "Producto Inactivo"
                            }
                          >
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              fill="none"
                              viewBox="0 0 24 24"
                              strokeWidth={2}
                              stroke="currentColor"
                              className="w-5 h-5"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M3 7.5L7.5 3m0 0L12 7.5M7.5 3v13.5m13.5 0L16.5 21m0 0L12 16.5m4.5 4.5V7.5"
                              />
                            </svg>
                          </button>

                          <button
                            onClick={() => setProductoHistorial(p)}
                            className="p-2 hover:bg-slate-100 text-slate-400 hover:text-slate-600 rounded-lg transition-colors border border-transparent hover:border-slate-200"
                            title="Ver Historial"
                          >
                            📜
                          </button>

                          <button
                            onClick={() =>
                              toggleEstado(p.id, p.nombre, p.activo)
                            }
                            className={`p-2 rounded-lg transition-colors border border-transparent ${
                              esActivo
                                ? "hover:bg-red-50 text-red-400 hover:text-red-600 hover:border-red-200"
                                : "hover:bg-blue-50 text-blue-500 hover:text-blue-700 hover:border-blue-200"
                            }`}
                            title={
                              esActivo
                                ? "Desactivar Producto"
                                : "Reactivar Producto"
                            }
                          >
                            {esActivo ? "⛔" : "♻️"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>

          {productosFiltrados.length === 0 && (
            <div className="p-20 text-center">
              <div className="text-4xl mb-4 opacity-30">📭</div>
              <p className="text-slate-400">
                No se encontraron productos con los filtros seleccionados.
              </p>
            </div>
          )}
        </div>

        {/* PAGINACIÓN */}
        {productosFiltrados.length > itemsPorPagina && (
          <div className="flex items-center justify-center gap-4 py-4 border-t border-slate-200 bg-white">
            <button
              onClick={() => setPaginaActual((p) => Math.max(p - 1, 1))}
              disabled={paginaActual === 1}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              ← Anterior
            </button>
            <span className="text-sm font-bold text-slate-500">
              Página {paginaActual} de{" "}
              {Math.ceil(productosFiltrados.length / itemsPorPagina)}
            </span>
            <button
              onClick={() =>
                setPaginaActual((p) =>
                  Math.min(
                    p + 1,
                    Math.ceil(productosFiltrados.length / itemsPorPagina),
                  ),
                )
              }
              disabled={
                paginaActual ===
                Math.ceil(productosFiltrados.length / itemsPorPagina)
              }
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Siguiente →
            </button>
          </div>
        )}
      </div>

      {productoEntrada && (
        <EntradaStockModal
          producto={productoEntrada}
          alCerrar={() => setProductoEntrada(null)}
          alGuardar={() => {
            setProductoEntrada(null);
            cargarInventario();
          }}
        />
      )}

      {productoHistorial && (
        <HistorialProductoModal
          producto={productoHistorial}
          alCerrar={() => setProductoHistorial(null)}
        />
      )}
      {/* MODAL — EXPORTAR INVENTARIO EXCEL */}
      {modalExcel && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[9997] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden border border-slate-200 animate-in fade-in zoom-in duration-200">
            {/* Cabecera */}
            <div className="p-5 border-b border-slate-200 bg-blue-50 flex items-center gap-3">
              <span className="text-2xl">📊</span>
              <div>
                <h3 className="text-slate-800 font-black text-base uppercase tracking-tight">
                  Exportar Inventario
                </h3>
                <p className="text-slate-500 text-xs mt-0.5">
                  Rango de fechas para el reporte
                </p>
              </div>
            </div>

            {/* Cuerpo */}
            <div className="p-6 space-y-4">
              <div className="space-y-1">
                <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest">
                  Desde
                </label>
                <input
                  type="date"
                  value={excelDesde}
                  onChange={(e) => setExcelDesde(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-700 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest">
                  Hasta
                </label>
                <input
                  type="date"
                  value={excelHasta}
                  onChange={(e) => setExcelHasta(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-700 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all"
                />
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Incluye: código, nombre, stock inicial, entradas, salidas, stock
                final, mínimo y precios de cada producto.
              </p>
            </div>

            {/* Botones */}
            <div className="px-6 pb-6 flex gap-3">
              <button
                onClick={() => setModalExcel(false)}
                className="flex-1 py-3 rounded-xl font-bold text-slate-500 hover:bg-slate-100 transition-colors text-sm"
              >
                Cancelar
              </button>
              <button
                onClick={exportarInventarioExcel}
                disabled={exportando || !excelDesde || !excelHasta}
                className={`flex-1 py-3 rounded-xl font-black text-white text-sm transition-all shadow-lg ${
                  exportando || !excelDesde || !excelHasta
                    ? "bg-slate-300 cursor-not-allowed shadow-none"
                    : "bg-blue-600 hover:bg-blue-700 shadow-blue-200 active:scale-95"
                }`}
              >
                {exportando ? "Exportando..." : "📥 Exportar Excel"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
