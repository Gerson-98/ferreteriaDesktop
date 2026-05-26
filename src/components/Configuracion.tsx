import { useState, useEffect, useCallback } from "react";

export default function Configuracion() {
  const [formData, setFormData] = useState({
    nombre: "",
    direccion: "",
    telefono: "",
    nit: "",
    mensajeFinal: "",
  });
  const [loading, setLoading] = useState(false);

  // 🔥 SOLUCIÓN 1: Toast notification en lugar de alert()
  const [notificacion, setNotificacion] = useState<string | null>(null);

  // 🔥 SOLUCIÓN 2: Función de toast no bloqueante
  const mostrarNotificacion = useCallback(
    (mensaje: string, tipo: "success" | "error" = "success") => {
      setNotificacion(mensaje);
      setTimeout(() => setNotificacion(null), 3000);
    },
    [],
  );

  const cargarConfig = useCallback(async () => {
    const config = await (window as any).electronAPI.obtenerConfiguracion();
    if (config) setFormData(config);
  }, []);

  useEffect(() => {
    cargarConfig();
  }, [cargarConfig]);

  const handleChange = useCallback((e: any) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }, []);

  const handleSubmit = useCallback(
    async (e: any) => {
      e.preventDefault();
      if (loading) return;

      setLoading(true);

      try {
        const res = await (window as any).electronAPI.guardarConfiguracion(
          formData,
        );

        if (res.success) {
          mostrarNotificacion("✅ Configuración guardada con éxito");
        } else {
          mostrarNotificacion("❌ Error al guardar", "error");
        }
      } catch (error) {
        console.error(error);
        mostrarNotificacion("Error inesperado al guardar", "error");
      } finally {
        setLoading(false);
      }
    },
    [loading, formData, mostrarNotificacion],
  );

  return (
    <div className="p-6 max-w-4xl mx-auto animate-fade-in text-slate-800">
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

      <h2 className="text-3xl font-black text-slate-800 uppercase tracking-tighter mb-8 flex items-center gap-3">
        <span className="bg-blue-100 text-blue-600 p-2 rounded-lg text-2xl">
          ⚙️
        </span>
        Configuración de Empresa
      </h2>

      <form
        onSubmit={handleSubmit}
        className="bg-white p-8 rounded-2xl border border-slate-200 shadow-xl"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Nombre Empresa */}
          <div className="col-span-2">
            <label className="block text-slate-500 font-bold mb-2 text-xs uppercase">
              Nombre de la Ferretería
            </label>
            <input
              name="nombre"
              value={formData.nombre || ""}
              onChange={handleChange}
              disabled={loading}
              className="w-full bg-slate-50 border border-slate-300 p-4 rounded-xl text-slate-800 text-xl font-bold focus:ring-2 focus:ring-blue-500 outline-none placeholder-slate-400 disabled:opacity-60 disabled:cursor-not-allowed"
              placeholder="Ej: Ferretería El Martillo"
            />
          </div>

          {/* Dirección */}
          <div>
            <label className="block text-slate-500 font-bold mb-2 text-xs uppercase">
              Dirección
            </label>
            <input
              name="direccion"
              value={formData.direccion || ""}
              onChange={handleChange}
              disabled={loading}
              className="w-full bg-slate-50 border border-slate-300 p-3 rounded-xl text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none placeholder-slate-400 disabled:opacity-60 disabled:cursor-not-allowed"
            />
          </div>

          {/* Teléfono */}
          <div>
            <label className="block text-slate-500 font-bold mb-2 text-xs uppercase">
              Teléfono
            </label>
            <input
              name="telefono"
              value={formData.telefono || ""}
              onChange={handleChange}
              disabled={loading}
              className="w-full bg-slate-50 border border-slate-300 p-3 rounded-xl text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none placeholder-slate-400 disabled:opacity-60 disabled:cursor-not-allowed"
            />
          </div>

          {/* NIT */}
          <div>
            <label className="block text-slate-500 font-bold mb-2 text-xs uppercase">
              NIT / DPI
            </label>
            <input
              name="nit"
              value={formData.nit || ""}
              onChange={handleChange}
              disabled={loading}
              className="w-full bg-slate-50 border border-slate-300 p-3 rounded-xl text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none placeholder-slate-400 disabled:opacity-60 disabled:cursor-not-allowed"
            />
          </div>

          {/* Mensaje Final Ticket */}
          <div className="col-span-2">
            <label className="block text-slate-500 font-bold mb-2 text-xs uppercase">
              Mensaje al pie de factura
            </label>
            <textarea
              name="mensajeFinal"
              value={formData.mensajeFinal || ""}
              onChange={handleChange}
              disabled={loading}
              rows={3}
              className="w-full bg-slate-50 border border-slate-300 p-3 rounded-xl text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none placeholder-slate-400 disabled:opacity-60 disabled:cursor-not-allowed"
              placeholder="Ej: ¡Gracias por su compra! Vuelva pronto."
            />
          </div>
        </div>

        <div className="mt-8 flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 text-white font-black py-4 px-8 rounded-xl shadow-lg hover:shadow-blue-200 transition-all hover:scale-105 disabled:opacity-50 disabled:scale-100"
          >
            {loading ? "Guardando..." : "💾 GUARDAR CAMBIOS"}
          </button>
        </div>
      </form>
    </div>
  );
}
