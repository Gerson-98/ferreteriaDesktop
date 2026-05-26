import { useState } from "react";

export default function ConfiguracionRespaldo() {
  const [procesando, setProcesando] = useState(false);
  const [mensaje, setMensaje] = useState<{
    texto: string;
    tipo: "success" | "error";
  } | null>(null);

  const handleBackup = async () => {
    setProcesando(true);
    setMensaje(null);
    setTimeout(async () => {
      try {
        const res = await (window as any).electronAPI.crearRespaldo();
        if (res.success) {
          setMensaje({ texto: "✅ " + res.message, tipo: "success" });
        } else if (
          res.message !== "Cancelado por usuario" &&
          res.message !== "Cancelado"
        ) {
          setMensaje({
            texto: "❌ " + (res.error || res.message),
            tipo: "error",
          });
        }
      } catch (e) {
        setMensaje({
          texto: "❌ Error desconocido al respaldar",
          tipo: "error",
        });
      } finally {
        setProcesando(false);
      }
    }, 100);
  };

  const handleRestore = async () => {
    setProcesando(true);
    setMensaje(null);
    try {
      const res = await (window as any).electronAPI.restaurarRespaldo();
      if (!res.success && res.message !== "Cancelado") {
        setMensaje({
          texto: "❌ Error al restaurar: " + (res.error || res.message),
          tipo: "error",
        });
      }
    } catch (e: any) {
      setMensaje({
        texto: "❌ " + (e.message || "Error desconocido"),
        tipo: "error",
      });
    } finally {
      setProcesando(false);
    }
  };

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm max-w-2xl mx-auto mt-10">
      <h2 className="text-xl font-black text-slate-800 mb-4 uppercase flex items-center gap-2">
        💾 Copias de Seguridad
      </h2>

      <p className="text-slate-500 mb-6 text-sm">
        Protege tu información. Guarda una copia de tus ventas, clientes y
        productos (con fotos) en una memoria USB o en la nube regularmente.
      </p>

      {mensaje && (
        <div
          className={`mb-4 p-4 rounded-xl border font-bold text-sm ${mensaje.tipo === "success" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-red-50 text-red-700 border-red-200"}`}
        >
          {mensaje.texto}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* BOTÓN RESPALDAR */}
        <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 flex flex-col items-center text-center">
          <div className="text-4xl mb-2">📤</div>
          <h3 className="font-bold text-blue-800 mb-1">Exportar Datos</h3>
          <p className="text-xs text-blue-600/70 mb-4">
            Crea un archivo .ZIP con toda tu información actual.
          </p>
          <button
            onClick={handleBackup}
            disabled={procesando}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-lg shadow-lg transition-all active:scale-95 disabled:opacity-50"
          >
            {procesando ? "Generando ZIP..." : "Crear Respaldo Ahora"}
          </button>
        </div>

        {/* BOTÓN RESTAURAR */}
        <div className="bg-amber-50 p-4 rounded-xl border border-amber-100 flex flex-col items-center text-center">
          <div className="text-4xl mb-2">📥</div>
          <h3 className="font-bold text-amber-800 mb-1">Restaurar Datos</h3>
          <p className="text-xs text-amber-600/70 mb-4">
            Recupera tu información desde un archivo .ZIP anterior.
          </p>
          <button
            onClick={handleRestore}
            disabled={procesando}
            className="w-full bg-white border-2 border-amber-500 text-amber-700 hover:bg-amber-500 hover:text-white font-bold py-3 px-4 rounded-lg shadow-sm transition-all active:scale-95"
          >
            Restaurar Copia
          </button>
        </div>
      </div>
    </div>
  );
}
