import { useState, useEffect, useCallback, useRef } from "react";

export default function CategoriaGestion() {
  const [categorias, setCategorias] = useState<any[]>([]);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [nombre, setNombre] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Nuevos estados para funcionalidad avanzada
  const [busqueda, setBusqueda] = useState("");
  const [guardando, setGuardando] = useState(false);

  // 🔥 SOLUCIÓN 1: Toast notification en lugar de alert()
  const [notificacion, setNotificacion] = useState<string | null>(null);

  // 🔥 SOLUCIÓN 2: Modal de confirmación personalizado (reemplaza confirm())
  const [confirmacion, setConfirmacion] = useState<{
    visible: boolean;
    mensaje: string;
    onConfirm: () => void;
  }>({
    visible: false,
    mensaje: "",
    onConfirm: () => {},
  });

  // 🔥 SOLUCIÓN 3: Ref para el input
  const inputNombreRef = useRef<HTMLInputElement>(null);

  // 🔥 SOLUCIÓN 4: Función de toast no bloqueante
  const mostrarNotificacion = useCallback(
    (mensaje: string, tipo: "success" | "error" = "success") => {
      setNotificacion(mensaje);
      setTimeout(() => setNotificacion(null), 3000);
    },
    [],
  );

  // 🔥 SOLUCIÓN 5: Función de confirmación no bloqueante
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

  const cargarCategorias = useCallback(async () => {
    setLoading(true);
    const res = await (window as any).electronAPI.obtenerCategorias();
    if (res.success) {
      // 🔍 DEBUG: Ver qué datos llegan del backend
      console.log("📊 Categorías recibidas del backend:", res.data);
      console.log(
        "📊 IDs de categorías:",
        res.data.map((c: any) => c.id),
      );
      setCategorias(res.data);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    cargarCategorias();
  }, [cargarCategorias]);

  // Filtro inteligente
  const categoriasFiltradas = categorias.filter((c) =>
    c.nombre.toLowerCase().includes(busqueda.toLowerCase()),
  );

  // 🔍 DEBUG: Ver las categorías filtradas y ordenadas
  const categoriasOrdenadas = categoriasFiltradas.sort((a, b) => a.id - b.id);
  console.log(
    "📊 Categorías FILTRADAS:",
    categoriasFiltradas.map((c) => ({ id: c.id, nombre: c.nombre })),
  );
  console.log(
    "📊 Categorías ORDENADAS:",
    categoriasOrdenadas.map((c) => ({ id: c.id, nombre: c.nombre })),
  );

  const abrirModal = useCallback((cat: any = null) => {
    setError("");
    setGuardando(false);

    if (cat) {
      setEditandoId(cat.id);
      setNombre(cat.nombre);
    } else {
      setEditandoId(null);
      setNombre("");
    }
    setModalAbierto(true);

    requestAnimationFrame(() => {
      inputNombreRef.current?.focus();
    });
  }, []);

  const guardar = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (guardando) return;

      if (!nombre.trim()) {
        setError("Por favor escribe un nombre.");
        return;
      }

      setGuardando(true);
      setError("");

      try {
        let res;
        if (editandoId) {
          res = await (window as any).electronAPI.editarCategoria({
            id: editandoId,
            nombre,
          });
        } else {
          res = await (window as any).electronAPI.guardarCategoria(nombre);
        }

        if (res.success) {
          setModalAbierto(false);
          setNombre("");
          await cargarCategorias();
          mostrarNotificacion(
            editandoId
              ? "✅ Categoría actualizada"
              : "✅ Categoría creada exitosamente",
          );
        } else {
          setError(res.error);
        }
      } catch (err) {
        setError("Error inesperado.");
      } finally {
        setGuardando(false);
      }
    },
    [guardando, nombre, editandoId, cargarCategorias, mostrarNotificacion],
  );

  const eliminar = useCallback(
    async (categoria: any) => {
      mostrarConfirmacion(
        `¿Estás seguro de eliminar "${categoria.nombre}"?\n\nEsta acción no se puede deshacer.`,
        async () => {
          const res = await (window as any).electronAPI.eliminarCategoria(
            categoria.id,
          );

          if (res.success) {
            await cargarCategorias();
            mostrarNotificacion("✅ Categoría eliminada correctamente");
          } else {
            mostrarNotificacion("❌ " + res.error, "error");
          }
        },
      );
    },
    [mostrarConfirmacion, cargarCategorias, mostrarNotificacion],
  );

  return (
    <div className="bg-slate-900 rounded-2xl border border-slate-800 shadow-2xl overflow-hidden h-full flex flex-col">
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
          <div className="bg-slate-900 border border-slate-700 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-6 border-b border-slate-800 bg-amber-900/30">
              <h3 className="text-white font-black text-lg uppercase tracking-tight flex items-center gap-2">
                ⚠️ Confirmación
              </h3>
            </div>

            <div className="p-6">
              <p className="text-slate-300 whitespace-pre-line">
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
                  className="text-slate-400 hover:bg-slate-800 px-6 py-2 rounded-xl text-sm font-bold transition-colors"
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

      {/* Cabecera */}
      <div className="p-6 border-b border-slate-800 flex flex-col sm:flex-row justify-between items-center bg-slate-900/50 gap-4">
        <div>
          <h2 className="text-xl font-black text-white uppercase tracking-tighter flex items-center gap-2">
            <span className="text-blue-500">📁</span> Gestión de Categorías
          </h2>
          <p className="text-slate-500 text-xs mt-1">
            {categorias.length} categoría(s) registradas
          </p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          {/* BUSCADOR */}
          <div className="relative group w-full sm:w-64">
            <span className="absolute left-3 top-2.5 text-slate-500">🔍</span>
            <input
              type="text"
              placeholder="Buscar categoría..."
              className="w-full pl-10 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500 text-white placeholder-slate-600"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>

          <button
            onClick={() => abrirModal()}
            className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold py-3 px-6 rounded-xl transition-all shadow-lg shadow-blue-900/20 active:scale-95 whitespace-nowrap"
          >
            + Nueva Categoría
          </button>
        </div>
      </div>

      {/* Tabla */}
      <div className="overflow-x-auto flex-1">
        <table className="w-full text-left border-collapse">
          <thead className="sticky top-0 z-10 bg-slate-950 shadow-lg">
            <tr className="text-slate-400 text-[10px] uppercase tracking-widest font-black">
              <th className="p-4 border-b border-slate-800 w-20">#</th>
              <th className="p-4 border-b border-slate-800">
                Nombre de Categoría
              </th>
              <th className="p-4 border-b border-slate-800 text-right">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {categoriasFiltradas.length > 0 ? (
              categoriasFiltradas
                .sort((a, b) => a.id - b.id)
                .map((cat, index) => {
                  // 🔍 DEBUG: Ver qué se está renderizando
                  console.log(
                    `🎯 Renderizando fila ${index + 1}: ID=${cat.id}, Nombre=${cat.nombre}`,
                  );

                  return (
                    <tr
                      key={cat.id}
                      className="hover:bg-slate-800/30 transition-colors group"
                    >
                      <td className="p-4 text-slate-500 font-mono text-xs">
                        {/* 🔍 Aquí mostramos el index + 1 */}#{index + 1}
                        {/* 🔍 DEBUG TEMPORAL: Mostrar también el ID real */}
                        <span className="ml-2 text-[8px] text-red-400">
                          (ID: {cat.id})
                        </span>
                      </td>
                      <td className="p-4 text-slate-200 font-semibold">
                        {cat.nombre}
                      </td>

                      <td className="p-4 text-right">
                        <div className="flex justify-end gap-3">
                          <button
                            onClick={() => abrirModal(cat)}
                            className="p-2 hover:bg-blue-500/10 rounded-lg text-blue-400 transition-colors"
                            title="Editar"
                          >
                            ✏️
                          </button>
                          {cat.id !== 1 && (
                            <button
                              onClick={() => eliminar(cat)}
                              className="p-2 hover:bg-red-500/10 rounded-lg text-red-400 transition-colors"
                              title="Eliminar"
                            >
                              🗑️
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
            ) : (
              <tr>
                <td
                  colSpan={3}
                  className="p-10 text-center text-slate-500 italic"
                >
                  {busqueda
                    ? "No se encontraron categorías."
                    : "No hay categorías registradas."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {modalAbierto && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-6 border-b border-slate-800 bg-slate-900/50">
              <h3 className="text-white font-black text-lg uppercase tracking-tight">
                {editandoId ? "📝 Editar Categoría" : "🆕 Nueva Categoría"}
              </h3>
            </div>

            <form onSubmit={guardar} className="p-6 space-y-4">
              {error && (
                <div className="bg-red-900/30 text-red-400 text-xs font-bold p-3 rounded-lg border border-red-800 flex items-center gap-2 animate-pulse">
                  ⚠️ {error}
                </div>
              )}

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">
                  Nombre
                </label>
                <input
                  ref={inputNombreRef}
                  disabled={guardando}
                  className={`w-full bg-slate-950 border p-4 rounded-xl text-white outline-none focus:ring-2 mt-1 transition-all placeholder-slate-600 font-bold
                    ${error ? "border-red-700 focus:ring-red-500" : "border-slate-800 focus:ring-blue-500"}
                    ${guardando ? "opacity-50 cursor-wait" : ""}
                  `}
                  value={nombre}
                  onChange={(e) => {
                    setNombre(e.target.value);
                    setError("");
                  }}
                  placeholder="Ej: Herramientas Eléctricas"
                  required
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setModalAbierto(false)}
                  disabled={guardando}
                  className="text-slate-400 hover:text-white px-4 py-2 text-sm font-bold transition-colors disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardando}
                  className={`px-8 py-3 rounded-xl font-bold text-sm shadow-lg transition-all active:scale-95 flex items-center gap-2
                    ${guardando ? "bg-slate-700 cursor-wait" : "bg-blue-600 hover:bg-blue-500 text-white shadow-blue-900/20"}
                  `}
                >
                  {guardando && <span className="animate-spin">⏳</span>}
                  {guardando
                    ? "Guardando..."
                    : editandoId
                      ? "Actualizar"
                      : "Guardar Categoría"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
