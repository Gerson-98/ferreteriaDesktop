import { useState } from "react";
import { Lock, User, Store, ShieldAlert } from "lucide-react";

export default function Login({ onLogin }: { onLogin: (user: any) => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // --- LÓGICA SECRETA (RESCATE) ---
  const [clickCount, setClickCount] = useState(0);
  const [showRescuePanel, setShowRescuePanel] = useState(false);
  const [masterKey, setMasterKey] = useState("");
  const [rescueMessage, setRescueMessage] = useState({ text: "", type: "" });

  const handleVersionClick = () => {
    const newCount = clickCount + 1;
    setClickCount(newCount);

    if (newCount >= 5) {
      setShowRescuePanel(true);
      setClickCount(0);
    }
  };

  const handleEmergencyReset = async () => {
    if (!masterKey) return;
    setLoading(true);
    setRescueMessage({ text: "Procesando rescate...", type: "info" });

    try {
      const res = await (window as any).electronAPI.resetAdminEmergency(
        masterKey,
      );

      if (res.success) {
        setRescueMessage({
          text: "✅ ÉXITO: Admin restaurado (admin / admin123)",
          type: "success",
        });
        setMasterKey("");
        // Ocultar panel automáticamente tras 5 segundos de éxito
        setTimeout(() => setShowRescuePanel(false), 5000);
      } else {
        setRescueMessage({
          text: "❌ Clave maestra incorrecta",
          type: "error",
        });
      }
    } catch (err) {
      setRescueMessage({
        text: "❌ Error de conexión con Main",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };
  // --------------------------------

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await (window as any).electronAPI.login({
        username,
        password,
      });

      if (res.success) {
        onLogin(res.usuario);
      } else {
        setError(res.error);
      }
    } catch (err) {
      setError("Error al conectar con el sistema");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen w-full bg-slate-900 flex items-center justify-center p-4 font-sans">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="w-full p-8 md:p-10">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-blue-100 text-blue-600 mb-4">
              <Store size={32} />
            </div>
            <h1 className="text-2xl font-black text-slate-800 uppercase tracking-tight">
              Ferretería App
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              Ingresa tus credenciales de acceso
            </p>
          </div>

          {/* Formulario Estándar */}
          {!showRescuePanel ? (
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="bg-red-50 text-red-600 text-sm p-3 rounded-xl text-center font-bold border border-red-100 animate-bounce">
                  ⚠️ {error}
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-slate-500 text-xs font-bold uppercase ml-1">
                  Usuario
                </label>
                <div className="relative">
                  <User
                    className="absolute left-3 top-3.5 text-slate-400"
                    size={18}
                  />
                  <input
                    type="text"
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all font-semibold text-slate-700"
                    placeholder="admin"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-slate-500 text-xs font-bold uppercase ml-1">
                  Contraseña
                </label>
                <div className="relative">
                  <Lock
                    className="absolute left-3 top-3.5 text-slate-400"
                    size={18}
                  />
                  <input
                    type="password"
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all font-semibold text-slate-700"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-xl shadow-lg shadow-blue-200 transition-all active:scale-95 disabled:opacity-50 uppercase tracking-widest"
              >
                {loading ? "Verificando..." : "INICIAR SESIÓN"}
              </button>
            </form>
          ) : (
            /* Panel de Rescate Secreto */
            <div className="space-y-4 p-4 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200 animate-in fade-in zoom-in duration-300">
              <div className="flex items-center gap-2 text-amber-600 justify-center">
                <ShieldAlert size={20} />
                <span className="font-black text-xs uppercase">
                  Modo Rescate Técnico
                </span>
              </div>

              <input
                type="password"
                autoFocus
                className="w-full p-3 bg-white border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 text-center font-mono"
                placeholder="CLAVE MAESTRA"
                value={masterKey}
                onChange={(e) => setMasterKey(e.target.value)}
              />

              <div className="flex gap-2">
                <button
                  onClick={handleEmergencyReset}
                  disabled={loading}
                  className="flex-1 bg-amber-500 hover:bg-amber-600 text-white font-bold py-2 rounded-lg text-xs transition-colors"
                >
                  EJECUTAR RESET
                </button>
                <button
                  onClick={() => {
                    setShowRescuePanel(false);
                    setRescueMessage({ text: "", type: "" });
                  }}
                  className="flex-1 bg-slate-200 text-slate-600 font-bold py-2 rounded-lg text-xs"
                >
                  CANCELAR
                </button>
              </div>

              {rescueMessage.text && (
                <p
                  className={`text-[10px] text-center font-black uppercase ${
                    rescueMessage.type === "success"
                      ? "text-green-600"
                      : rescueMessage.type === "error"
                        ? "text-red-500"
                        : "text-blue-500"
                  }`}
                >
                  {rescueMessage.text}
                </p>
              )}
            </div>
          )}

          <div className="mt-8 text-center">
            <p
              onClick={handleVersionClick}
              className="text-[10px] text-slate-400 cursor-default select-none hover:text-slate-600 transition-colors font-medium"
            >
              Sistema de Control de Inventario v1.0
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
