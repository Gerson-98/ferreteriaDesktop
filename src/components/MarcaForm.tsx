import { useState, useEffect, useCallback, useRef } from "react";

export default function MarcaGestion() {
  const [marcas, setMarcas] = useState<any[]>([]);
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

  const cargarMarcas = useCallback(async () => {
    setLoading(true);
    const res = await (window as any).electronAPI.obtenerMarcas();
    if (res.success) setMarcas(res.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    cargarMarcas();
  }, [cargarMarcas]);

  // Filtro inteligente
  const marcasFiltradas = marcas.filter((m) =>
    m.nombre.toLowerCase().includes(busqueda.toLowerCase()),
  );

  const abrirModal = useCallback((marca: any = null) => {
    setError("");
    setGuardando(false);

    if (marca) {
      setEditandoId(marca.id);
      setNombre(marca.nombre);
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
          res = await (window as any).electronAPI.editarMarca({
            id: editandoId,
            nombre,
          });
        } else {
          res = await (window as any).electronAPI.guardarMarca(nombre);
        }

        if (res.success) {
          setModalAbierto(false);
          setNombre("");
          await cargarMarcas();
          mostrarNotificacion(
            editandoId
              ? "✅ Marca actualizada"
              : "✅ Marca creada exitosamente",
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
    [guardando, nombre, editandoId, cargarMarcas, mostrarNotificacion],
  );

  const eliminar = useCallback(
    async (marca: any) => {
      if (!marca.activo) return;

      // 🔥 Usamos modal de confirmación en lugar de confirm()
      mostrarConfirmacion(
        `¿Deseas eliminar "${marca.nombre}"? \n\nSi tiene productos, se archivará.`,
        async () => {
          const res = await (window as any).electronAPI.eliminarMarca(marca.id);

          if (res.success) {
            if (res.tipo === "archivado") {
              mostrarNotificacion("⚠️ AVISO: " + res.mensaje, "error");
            } else {
              mostrarNotificacion("✅ Marca eliminada correctamente");
            }
            await cargarMarcas();
          } else {
            mostrarNotificacion("❌ " + res.error, "error");
          }
        },
      );
    },
    [mostrarConfirmacion, cargarMarcas, mostrarNotificacion],
  );

  const reactivar = useCallback(
    async (id: number) => {
      // 🔥 Usamos modal de confirmación en lugar de confirm()
      mostrarConfirmacion("¿Reactivar esta marca?", async () => {
        const res = await (window as any).electronAPI.reactivarMarca(id);
        if (res.success) {
          await cargarMarcas();
          mostrarNotificacion("✅ Marca reactivada");
        } else {
          mostrarNotificacion("❌ " + res.error, "error");
        }
      });
    },
    [mostrarConfirmacion, cargarMarcas, mostrarNotificacion],
  );

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden h-full flex flex-col">
      {/* 🔥 TOAST NOTIFICATION */}
      {notificacion && (
        <div
          className={`fixed top-4 right-4 z-[9999] px-6 py-4 rounded-xl shadow-2xl animate-in slide-in-from-top-5 duration-300 ${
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
            <span className="text-orange-600">🏷️</span> Gestión de Marcas
          </h2>
          <p className="text-slate-500 text-xs mt-1">
            {marcas.filter((m) => m.activo).length} activas / {marcas.length}{" "}
            total
          </p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          {/* BUSCADOR */}
          <div className="relative group w-full sm:w-64">
            <span className="absolute left-3 top-2.5 text-slate-400">🔍</span>
            <input
              type="text"
              placeholder="Buscar marca..."
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-orange-500"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>

          <button
            onClick={() => abrirModal()}
            className="bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold py-3 px-6 rounded-xl transition-all shadow-md hover:shadow-lg active:scale-95 whitespace-nowrap"
          >
            + Nueva Marca
          </button>
        </div>
      </div>

      {/* Tabla */}
      <div className="overflow-x-auto flex-1">
        <table className="w-full text-left border-collapse">
          <thead className="sticky top-0 z-10 bg-slate-100 shadow-sm">
            <tr className="text-slate-500 text-[10px] uppercase tracking-widest font-black">
              <th className="p-4 border-b w-20">ID</th>
              <th className="p-4 border-b">Nombre del Fabricante</th>
              <th className="p-4 border-b w-32 text-center">Estado</th>
              <th className="p-4 border-b text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {marcasFiltradas.length > 0 ? (
              // 👇 Agregamos el parámetro 'index' aquí
              marcasFiltradas.map((m, index) => (
                <tr
                  key={m.id}
                  className={`transition-colors group ${
                    !m.activo ? "bg-slate-50 opacity-60" : "hover:bg-orange-50"
                  }`}
                >
                  <td className="p-4 text-slate-400 font-mono text-xs">
                    {/* 👇 Mostramos el número consecutivo (1, 2, 3...) en lugar del ID de BD */}
                    #{index + 1}
                  </td>
                  <td
                    className={`p-4 font-bold uppercase ${
                      !m.activo
                        ? "line-through text-slate-400"
                        : "text-slate-700"
                    }`}
                  >
                    {m.nombre}
                  </td>
                  <td className="p-4 text-center">
                    {m.activo ? (
                      <span className="bg-green-100 text-green-700 py-1 px-3 rounded-full text-[10px] font-bold border border-green-200">
                        ACTIVO
                      </span>
                    ) : (
                      <span className="bg-slate-200 text-slate-500 py-1 px-3 rounded-full text-[10px] font-bold border border-slate-300">
                        INACTIVO
                      </span>
                    )}
                  </td>
                  <td className="p-4 text-right">
                    <div className="flex justify-end gap-3">
                      <button
                        onClick={() => abrirModal(m)}
                        className="p-2 hover:bg-blue-100 rounded-lg text-blue-600 transition-colors"
                        title="Editar"
                      >
                        ✏️
                      </button>

                      {m.activo ? (
                        <button
                          onClick={() => eliminar(m)}
                          className="p-2 hover:bg-red-100 rounded-lg text-red-500 transition-colors"
                          title="Eliminar o Archivar"
                        >
                          🗑️
                        </button>
                      ) : (
                        <button
                          onClick={() => reactivar(m.id)}
                          className="p-2 hover:bg-green-100 rounded-lg text-green-600 transition-colors"
                          title="Reactivar Marca"
                        >
                          ♻️
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={4}
                  className="p-10 text-center text-slate-400 italic"
                >
                  {busqueda
                    ? "No se encontraron marcas."
                    : "No hay marcas registradas."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* MODAL */}
      {modalAbierto && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-slate-200 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-6 border-b border-slate-200 bg-slate-50">
              <h3 className="text-slate-800 font-black text-lg uppercase tracking-tight">
                {editandoId ? "📝 Editar Marca" : "🆕 Nueva Marca"}
              </h3>
            </div>

            <form onSubmit={guardar} className="p-6 space-y-4">
              {error && (
                <div className="bg-red-50 text-red-600 text-xs font-bold p-3 rounded-lg border border-red-100 flex items-center gap-2 animate-pulse">
                  ⚠️ {error}
                </div>
              )}

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">
                  Nombre del Fabricante
                </label>
                <input
                  ref={inputNombreRef}
                  disabled={guardando}
                  className={`w-full bg-slate-50 border p-4 rounded-xl text-slate-800 outline-none focus:ring-2 mt-1 transition-all placeholder-slate-400 font-bold
                    ${error ? "border-red-300 focus:ring-red-200" : "border-slate-300 focus:ring-orange-500"}
                    ${guardando ? "opacity-50 cursor-wait" : ""}
                  `}
                  value={nombre}
                  onChange={(e) => {
                    setNombre(e.target.value);
                    setError("");
                  }}
                  placeholder="Ej: Truper, Stanley..."
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setModalAbierto(false)}
                  disabled={guardando}
                  className="text-slate-500 hover:text-slate-700 px-4 py-2 text-sm font-bold disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardando}
                  className={`px-8 py-3 rounded-xl font-bold text-sm shadow-md transition-all active:scale-95 flex items-center gap-2
                    ${guardando ? "bg-slate-400 cursor-wait" : "bg-orange-600 hover:bg-orange-700 text-white"}
                  `}
                >
                  {guardando && <span className="animate-spin">⏳</span>}
                  {guardando
                    ? "Guardando..."
                    : editandoId
                      ? "Actualizar"
                      : "Guardar Marca"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
