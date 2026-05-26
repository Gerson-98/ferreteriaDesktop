import { useState, useEffect, useCallback, useRef } from "react";

export default function CategoriaGestion() {
  const [categorias, setCategorias] = useState<any[]>([]);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [nombre, setNombre] = useState("");
  const [loading, setLoading] = useState(true);
  const [busqueda, setBusqueda] = useState("");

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
    if (res.success) setCategorias(res.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    cargarCategorias();
  }, [cargarCategorias]);

  // 🔥 LÓGICA DE ORDENAMIENTO (Intacta)
  const categoriasFiltradas = categorias.filter((c) =>
    c.nombre.toLowerCase().includes(busqueda.toLowerCase()),
  );
  const categoriasOrdenadas = [...categoriasFiltradas].sort(
    (a, b) => a.id - b.id,
  );

  const abrirModal = useCallback((cat: any = null) => {
    if (cat) {
      setEditandoId(cat.id);
      setNombre(cat.nombre);
    } else {
      setEditandoId(null);
      setNombre("");
    }
    setModalAbierto(true);

    // 🔥 Enfocamos el input después de que el modal se renderice
    requestAnimationFrame(() => {
      inputNombreRef.current?.focus();
    });
  }, []);

  const guardar = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!nombre.trim()) return;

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
        mostrarNotificacion("❌ Error: " + res.error, "error");
      }
    },
    [nombre, editandoId, cargarCategorias, mostrarNotificacion],
  );

  const eliminar = useCallback(
    async (id: number) => {
      // 🔥 Usamos modal de confirmación en lugar de confirm()
      mostrarConfirmacion(
        "¿Estás seguro de eliminar esta categoría?",
        async () => {
          const res = await (window as any).electronAPI.eliminarCategoria(id);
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
    // 1. Fondo blanco y bordes claros
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden h-full flex flex-col">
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

      {/* Cabecera */}
      <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-center bg-slate-50 gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-800 uppercase tracking-tighter flex items-center gap-2">
            <span className="text-blue-600">📁</span> Gestión de Categorías
          </h2>
          <p className="text-slate-500 text-xs mt-1">
            Administra las clasificaciones de tus productos
          </p>
        </div>
        <button
          onClick={() => abrirModal()}
          className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-3 px-6 rounded-xl transition-all shadow-md hover:shadow-lg active:scale-95"
        >
          + Nueva Categoría
        </button>
      </div>

      {/* Buscador */}
      <div className="px-6 py-3 border-b border-slate-200">
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
            🔍
          </span>
          <input
            type="text"
            placeholder="Buscar categoría..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 font-medium text-slate-700 text-sm"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>
      </div>

      {/* Tabla */}
      <div className="overflow-x-auto flex-1">
        <table className="w-full text-left border-collapse">
          {/* Cabecera de la tabla clara */}
          <thead className="sticky top-0 z-10 bg-slate-100 shadow-sm">
            <tr className="text-slate-500 text-[10px] uppercase tracking-widest font-black">
              <th className="p-4 border-b border-slate-200 w-20">#</th>
              <th className="p-4 border-b border-slate-200">
                Nombre de Categoría
              </th>
              <th className="p-4 border-b border-slate-200 text-right">
                Acciones
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {categoriasOrdenadas.map((cat, index) => (
              <tr
                key={cat.id}
                className="hover:bg-blue-50/50 transition-colors group"
              >
                <td className="p-4 text-slate-400 font-mono text-xs">
                  {/* Contador visual */}#{index + 1}
                </td>
                {/* Texto oscuro */}
                <td className="p-4 text-slate-700 font-bold uppercase">
                  {cat.nombre}
                </td>
                <td className="p-4 text-right">
                  <div className="flex justify-end gap-3">
                    <button
                      onClick={() => abrirModal(cat)}
                      className="p-2 hover:bg-blue-100 rounded-lg text-blue-600 transition-colors"
                      title="Editar"
                    >
                      ✏️
                    </button>
                    <button
                      onClick={() => eliminar(cat.id)}
                      className="p-2 hover:bg-red-100 rounded-lg text-red-500 transition-colors"
                      title="Eliminar"
                    >
                      🗑️
                    </button>
                  </div>
                </td>
              </tr>
            ))}

            {categorias.length === 0 && !loading && (
              <tr>
                <td
                  colSpan={3}
                  className="p-10 text-center text-slate-400 italic"
                >
                  No hay categorías registradas.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal - Versión Clara */}
      {modalAbierto && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-slate-200 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-6 border-b border-slate-200 bg-slate-50">
              <h3 className="text-slate-800 font-black text-lg uppercase tracking-tight">
                {editandoId ? "📝 Editar Categoría" : "🆕 Nueva Categoría"}
              </h3>
            </div>

            <form onSubmit={guardar} className="p-6 space-y-4">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">
                  Nombre
                </label>
                <input
                  ref={inputNombreRef}
                  className="w-full bg-slate-50 border border-slate-300 p-4 rounded-xl text-slate-800 outline-none focus:ring-2 focus:ring-blue-500 mt-1 transition-all placeholder-slate-400 font-bold"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Ej: Herramientas Eléctricas"
                  required
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setModalAbierto(false)}
                  className="text-slate-500 hover:bg-slate-100 px-4 py-2 rounded-xl text-sm font-bold transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-xl font-bold text-sm shadow-md transition-all active:scale-95"
                >
                  {editandoId ? "Actualizar" : "Guardar Categoría"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
