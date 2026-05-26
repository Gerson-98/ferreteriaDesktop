import { useState, useEffect, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
// Importamos los modales
import ProductoFormModal from "./ProductoFormModal";
// CAMBIO AQUÍ: Importamos el nuevo modal específico para productos
import HistorialProductoModal from "./HistorialProductoModal";
import EntradaStockModal from "./EntradaStockModal";

export default function ProductoGestion() {
  const { usuario } = useAuth();
  const puedeVerCostos =
    usuario?.rol === "ADMIN" ||
    (usuario?.permisos?.includes("VER_COSTOS") ?? false);

  const [productos, setProductos] = useState<any[]>([]);
  const [busqueda, setBusqueda] = useState("");

  // Estados para los modales
  const [modalAbierto, setModalAbierto] = useState(false);
  const [productoAEditar, setProductoAEditar] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  // Estados independientes para cada modal secundario
  const [productoHistorial, setProductoHistorial] = useState<any | null>(null);
  const [productoEntrada, setProductoEntrada] = useState<any | null>(null);

  // 🔥 ESTADO: Para ver la información completa del producto (Modal "Ojo")
  const [productoInfo, setProductoInfo] = useState<any | null>(null);

  // 🔥 ZOOM: Preview de imagen en grande
  const [imagenZoom, setImagenZoom] = useState<string | null>(null);

  // Paginación
  const [paginaActual, setPaginaActual] = useState(1);
  const itemsPorPagina = 20;

  // 🔥 SOLUCIÓN 1: Toast notification
  const [notificacion, setNotificacion] = useState<string | null>(null);

  // 🔥 SOLUCIÓN 2: Modal de confirmación personalizado
  const [confirmacion, setConfirmacion] = useState<{
    visible: boolean;
    mensaje: string;
    onConfirm: () => void;
  }>({
    visible: false,
    mensaje: "",
    onConfirm: () => {},
  });

  // 🔥 SOLUCIÓN 3: Función de toast no bloqueante
  const mostrarNotificacion = useCallback(
    (mensaje: string, tipo: "success" | "error" = "success") => {
      setNotificacion(mensaje);
      setTimeout(() => setNotificacion(null), 3000);
    },
    [],
  );

  // 🔥 SOLUCIÓN 4: Función de confirmación no bloqueante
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

  const cargarProductos = useCallback(async () => {
    setLoading(true);
    try {
      const res = await (window as any).electronAPI.obtenerInventario();
      if (res.success) {
        setProductos(res.data);
      } else {
        console.error("Error cargando productos:", res.error);
      }
    } catch (error) {
      console.error("Error de conexión:", error);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    cargarProductos();
  }, [cargarProductos]);

  const productosFiltrados = productos.filter(
    (p) =>
      p.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
      (p.marca?.nombre || "").toLowerCase().includes(busqueda.toLowerCase()) ||
      (p.categoria?.nombre || "")
        .toLowerCase()
        .includes(busqueda.toLowerCase()), // <--- NUEVA LÍNEA
  );

  // Reset de página cuando cambia la búsqueda
  useEffect(() => {
    setPaginaActual(1);
  }, [busqueda]);
  const abrirNuevo = useCallback(() => {
    setProductoAEditar(null);
    setModalAbierto(true);
  }, []);

  const abrirEditar = useCallback((producto: any) => {
    setProductoAEditar(producto);
    setModalAbierto(true);
  }, []);

  const abrirHistorial = useCallback((producto: any) => {
    console.log("Abriendo historial para:", producto.nombre);
    setProductoHistorial(producto);
  }, []);

  // 🔥 CORRECCIÓN: Activar / Desactivar sin confirm() ni alert()
  const toggleEstado = useCallback(
    async (id: number, nombre: string, esActivo: boolean) => {
      const nuevoEstado = !esActivo;
      const accion = esActivo ? "DESACTIVAR" : "REACTIVAR";

      mostrarConfirmacion(
        `¿Deseas ${accion} el producto "${nombre}"?`,
        async () => {
          // ⭐ ENVIAMOS UN SOLO OBJETO (Esto evita que Electron pierda parámetros)
          const res = await (window as any).electronAPI.eliminarProducto({
            id,
            usuarioId: usuario?.id,
            nuevoEstado: nuevoEstado,
          });

          if (res.success) {
            await cargarProductos();
            mostrarNotificacion(
              `✅ Producto ${nuevoEstado ? "reactivado" : "desactivado"} correctamente`,
            );
          } else {
            mostrarNotificacion("❌ Error: " + res.error, "error");
          }
        },
      );
    },
    [mostrarConfirmacion, cargarProductos, mostrarNotificacion, usuario],
  );
  return (
    <div className="space-y-6">
      {/* 🔥 TOAST NOTIFICATION */}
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

      {/* 🔥 MODAL DE CONFIRMACIÓN PERSONALIZADO */}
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

      {/* HEADER Y BUSCADOR */}
      <div className="flex flex-col md:flex-row gap-4 justify-between items-center">
        <div className="relative w-full md:w-96">
          <span className="absolute inset-y-0 left-3 flex items-center text-slate-400">
            🔍
          </span>
          <input
            type="text"
            placeholder="Buscar producto, marca o categoría..." // <--- CAMBIO AQUÍ
            className="w-full bg-white border border-slate-300 p-3 pl-10 rounded-xl text-slate-800 outline-none focus:ring-2 focus:ring-blue-500 shadow-sm placeholder-slate-400"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>
        <button
          onClick={abrirNuevo}
          className="w-full md:w-auto bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-xl transition-all shadow-md hover:shadow-lg"
        >
          + Agregar Producto
        </button>
      </div>

      {/* TABLA DE PRODUCTOS */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-100 text-slate-500 text-[10px] uppercase tracking-widest font-black border-b border-slate-200">
              <th className="p-4">Producto</th>
              <th className="p-4">Categoría/Marca</th>
              <th className="p-4">Unidad Medida</th>
              <th className="p-4 text-right">Precio Venta</th>
              <th className="p-4 text-center">Stock</th>
              <th className="p-4 text-right">Acciones</th>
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

                return (
                  <tr
                    key={p.id}
                    className={`transition-colors group ${
                      esActivo
                        ? "hover:bg-blue-50"
                        : "bg-slate-50 opacity-60 grayscale-[0.8]"
                    }`}
                  >
                    <td className="p-4 flex items-center gap-3">
                      <div
                        className={`w-10 h-10 rounded bg-slate-100 overflow-hidden border border-slate-200 flex-shrink-0 relative ${p.imagen ? "cursor-pointer hover:ring-2 hover:ring-blue-400 transition-all" : ""}`}
                        onClick={() => p.imagen && setImagenZoom(p.imagen)}
                        title={p.imagen ? "Clic para ampliar" : ""}
                      >
                        {p.imagen ? (
                          // ✅ CORRECCIÓN 1: Usamos media:// en lugar de file://
                          <img
                            src={`media://${p.imagen}`}
                            className="w-full h-full object-cover"
                            alt={p.nombre}
                            onError={(e) => {
                              // Si falla la carga, ponemos una imagen por defecto
                              (e.target as HTMLImageElement).src =
                                "https://via.placeholder.com/40?text=Sin+Img";
                            }}
                          />
                        ) : (
                          // Si no tiene imagen en DB, mostramos icono
                          <div className="w-full h-full flex items-center justify-center text-gray-300 text-xs">
                            📷
                          </div>
                        )}
                      </div>
                      <div>
                        <div className="text-slate-800 font-bold text-sm group-hover:text-blue-700 transition-colors flex items-center gap-2">
                          {p.nombre}
                          {!esActivo && (
                            <span className="bg-red-100 text-red-600 text-[9px] px-1.5 py-0.5 rounded border border-red-200 uppercase font-black tracking-wider">
                              Inactivo
                            </span>
                          )}
                        </div>
                        <div className="text-slate-400 text-[10px] font-mono">
                          {p.codigoBarras || "S/N"}
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="text-slate-600 text-xs font-semibold">
                        {p.categoria?.nombre || "Sin cat."}
                      </div>
                      <div className="text-slate-400 text-[10px] uppercase">
                        {p.marca?.nombre || "Sin marca"}
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="text-slate-600 text-xs font-semibold">
                        {p.unidadMedida?.nombre || "N/A"}
                      </div>
                      <div className="text-slate-400 text-[10px] uppercase">
                        {p.unidadMedida?.abreviatura || ""}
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
                        className={`font-mono font-bold px-2 py-1 rounded text-xs ${
                          // ✅ Convertimos a número antes de comparar
                          Number(p.stock) <= Number(p.stockMinimo) && esActivo
                            ? "bg-red-100 text-red-600 border border-red-200"
                            : "text-slate-600"
                        }`}
                      >
                        {p.stock} {p.unidadMedida?.abreviatura || ""}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex justify-end gap-1">
                        {esActivo ? (
                          <>
                            {/* 🔥 BOTÓN VER DETALLE COMPLETO */}
                            <button
                              onClick={() => setProductoInfo(p)}
                              className="p-2 hover:bg-indigo-100 text-indigo-600 rounded-lg transition-colors"
                              title="Ver Información Completa"
                            >
                              👁️
                            </button>

                            <button
                              onClick={() => setProductoEntrada(p)}
                              className="p-2 hover:bg-blue-100 text-blue-600 rounded-lg transition-colors group relative"
                              title="Ajustar Stock (Entrada/Salida)"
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
                              onClick={() => abrirEditar(p)}
                              className="p-2 hover:bg-blue-100 text-blue-600 rounded-lg transition-colors"
                              title="Editar"
                            >
                              ✏️
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() =>
                              toggleEstado(p.id, p.nombre, esActivo)
                            }
                            className="p-2 hover:bg-emerald-100 text-emerald-600 rounded-lg transition-colors"
                            title="Reactivar Producto"
                          >
                            ♻️
                          </button>
                        )}

                        {esActivo && (
                          <button
                            onClick={() =>
                              toggleEstado(p.id, p.nombre, esActivo)
                            }
                            className="p-2 hover:bg-red-100 text-red-500 rounded-lg transition-colors"
                            title="Desactivar Producto"
                          >
                            🗑️
                          </button>
                        )}

                        <button
                          onClick={() => abrirHistorial(p)}
                          className="p-2 hover:bg-slate-100 text-slate-500 rounded-lg transition-colors"
                          title="Ver Historial"
                        >
                          📜
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>

      {/* PAGINACIÓN */}
      {productosFiltrados.length > itemsPorPagina && (
        <div className="flex items-center justify-center gap-4 py-4 bg-white border border-slate-200 rounded-2xl shadow-sm">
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

      {/* --- MODALES --- */}

      {modalAbierto && (
        <ProductoFormModal
          producto={productoAEditar}
          alCerrar={() => setModalAbierto(false)}
          alGuardar={() => {
            setModalAbierto(false);
            cargarProductos();
          }}
        />
      )}

      {productoHistorial && (
        <HistorialProductoModal
          key={productoHistorial.id}
          producto={productoHistorial}
          alCerrar={() => setProductoHistorial(null)}
        />
      )}

      {productoEntrada && (
        <EntradaStockModal
          key={productoEntrada.id}
          producto={productoEntrada}
          alCerrar={() => setProductoEntrada(null)}
          alGuardar={() => {
            setProductoEntrada(null);
            cargarProductos();
          }}
        />
      )}

      {/* 🔥 NUEVO MODAL: INFORMACIÓN COMPLETA DEL PRODUCTO (CORREGIDO) */}
      {productoInfo && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[10000] p-4">
          <div className="bg-white border border-slate-200 w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            {/* Cabecera */}
            <div className="p-4 border-b border-slate-200 bg-gradient-to-r from-indigo-50 to-slate-50">
              <h3 className="text-slate-800 font-black text-xl uppercase tracking-tight flex items-center gap-2">
                👁️ Detalle de Producto
              </h3>
            </div>

            {/* Cuerpo */}
            <div className="p-5 space-y-3">
              {/* Imagen y Nombre */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex gap-4 items-center">
                <div className="w-16 h-16 bg-white rounded-lg border border-slate-200 overflow-hidden flex-shrink-0">
                  {productoInfo.imagen ? (
                    <img
                      src={`media://${productoInfo.imagen}`}
                      className="w-full h-full object-cover"
                      alt={productoInfo.nombre}
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          "https://via.placeholder.com/64?text=IMG";
                      }}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-300 text-xl">
                      📷
                    </div>
                  )}
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-1">
                    Producto / Código
                  </label>
                  <p className="text-slate-800 font-bold text-base leading-tight">
                    {productoInfo.nombre}
                  </p>
                  <p className="text-slate-500 font-mono text-xs mt-1">
                    {productoInfo.codigoBarras || "Sin Código de Barras"}
                  </p>
                </div>
              </div>

              {/* Grid: Marca y Categoría */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-1">
                    Categoría
                  </label>
                  <p className="text-slate-800 font-semibold text-sm">
                    {productoInfo.categoria?.nombre || "N/A"}
                  </p>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-1">
                    Marca
                  </label>
                  <p className="text-slate-800 font-semibold text-sm">
                    {productoInfo.marca?.nombre || "N/A"}
                  </p>
                </div>
              </div>

              {/* Grid: Precios (Venta y Compra) - CORREGIDO AQUÍ */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-200">
                  <label className="text-[10px] font-black text-emerald-700 uppercase tracking-wider block mb-1">
                    💲 Precio Venta
                  </label>
                  <p className="text-emerald-800 font-black text-lg font-mono">
                    {new Intl.NumberFormat("es-GT", {
                      style: "currency",
                      currency: "GTQ",
                    }).format(productoInfo.precioVenta)}
                  </p>
                </div>
                {/* Precio Costo — solo visible con permiso VER_COSTOS */}
                {puedeVerCostos && (
                  <div className="bg-amber-50 p-3 rounded-xl border border-amber-200">
                    <label className="text-[10px] font-black text-amber-700 uppercase tracking-wider block mb-1">
                      📦 Precio Costo
                    </label>
                    <p className="text-amber-800 font-black text-lg font-mono">
                      {new Intl.NumberFormat("es-GT", {
                        style: "currency",
                        currency: "GTQ",
                      }).format(Number(productoInfo.precioCompra || 0))}
                    </p>
                  </div>
                )}
              </div>

              {/* Grid: Stock y Minimo */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-blue-50 p-3 rounded-xl border border-blue-200">
                  <label className="text-[10px] font-black text-blue-700 uppercase tracking-wider block mb-1">
                    📊 Stock Actual
                  </label>
                  <p className="text-blue-800 font-black text-lg font-mono">
                    {productoInfo.stock}{" "}
                    {productoInfo.unidadMedida?.abreviatura}
                  </p>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-1">
                    ⚠️ Stock Mínimo
                  </label>
                  <p className="text-slate-800 font-black text-lg font-mono">
                    {productoInfo.stockMinimo}{" "}
                    {productoInfo.unidadMedida?.abreviatura}
                  </p>
                </div>
              </div>

              {/* Grid: Estado y Fecha Creación (NUEVO) */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex flex-col justify-center">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-1">
                    Estado
                  </label>
                  <div>
                    <span
                      className={`inline-block px-3 py-1 rounded-md font-bold text-xs ${
                        productoInfo.activo
                          ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
                          : "bg-red-100 text-red-700 border border-red-200"
                      }`}
                    >
                      {productoInfo.activo ? "✅ Activo" : "❌ Inactivo"}
                    </span>
                  </div>
                </div>

                {/* 👇 AGREGADO: Fecha de Creación */}
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-1">
                    📅 Fecha Creación
                  </label>
                  <p className="text-slate-800 font-mono text-xs font-semibold">
                    {new Date(productoInfo.createdAt).toLocaleDateString(
                      "es-GT",
                      {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      },
                    )}
                  </p>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 bg-slate-100 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setProductoInfo(null)}
                className="bg-slate-800 hover:bg-slate-900 text-white font-bold py-2 px-6 rounded-lg text-sm transition-all shadow-md active:scale-95"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 🔥 LIGHTBOX: Imagen ampliada */}
      {imagenZoom && (
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-[9999] p-4 cursor-pointer"
          onClick={() => setImagenZoom(null)}
        >
          <div
            className="relative max-w-2xl max-h-[80vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={`media://${imagenZoom}`}
              className="max-w-full max-h-[80vh] rounded-2xl shadow-2xl object-contain"
              alt="Preview"
              onError={(e) => {
                (e.target as HTMLImageElement).src =
                  "https://via.placeholder.com/400?text=Error";
              }}
            />
            <button
              onClick={() => setImagenZoom(null)}
              className="absolute -top-3 -right-3 w-8 h-8 bg-white rounded-full shadow-lg flex items-center justify-center text-slate-600 hover:bg-red-500 hover:text-white transition-colors font-bold text-sm"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
