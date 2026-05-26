import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";

// 🔥 Interfaz de Auditoría basada en el modelo de Prisma
interface Auditoria {
  id: number;
  accion: string;
  entidad: string;
  entidadId: number | null;
  descripcion: string;
  usuarioId: number | null;
  usuario: {
    id: number;
    nombre: string;
  } | null;
  createdAt: string;
}

interface HistorialProductoModalProps {
  producto: any;
  alCerrar: () => void;
}

export default function HistorialProductoModal({
  producto,
  alCerrar,
}: HistorialProductoModalProps) {
  const { usuario } = useAuth();

  // 🔥 DETERMINAR PERMISOS
  const esAdmin = usuario?.rol === "ADMIN";

  const [movimientos, setMovimientos] = useState<any[]>([]);
  const [auditorias, setAuditorias] = useState<Auditoria[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"movimientos" | "auditoria">("movimientos");

  useEffect(() => {
    const cargarHistorial = async () => {
      if (!producto?.id) return;
      setLoading(true);
      try {
        const res = await (window as any).electronAPI.obtenerHistorialProducto(
          producto.id,
        );
        if (res.success) setMovimientos(res.data);

        try {
          const auditRes = await (
            window as any
          ).electronAPI.obtenerAuditoriaProducto(producto.id);
          if (auditRes?.success && auditRes.data) setAuditorias(auditRes.data);
        } catch {
          /* Auditoría no disponible */
        }
      } catch (error) {
        console.error("Error cargando historial:", error);
      } finally {
        setLoading(false);
      }
    };
    cargarHistorial();
  }, [producto]);

  const getBadgeInfo = (accion: string) => {
    switch (accion) {
      case "PRODUCTO_DESACTIVADO":
        return {
          label: "DESACTIVADO",
          color: "bg-red-100 text-red-700 border-red-200",
        };
      case "PRECIO_MODIFICADO":
        return {
          label: "CAMBIO PRECIO",
          color: "bg-purple-100 text-purple-700 border-purple-200",
        };
      case "PRODUCTO_EDITADO":
        return {
          label: "EDITADO",
          color: "bg-blue-100 text-blue-700 border-blue-200",
        };
      default:
        return {
          label: accion.replace("PRODUCTO_", ""),
          color: "bg-slate-100 text-slate-700 border-slate-200",
        };
    }
  };

  const ETIQUETAS_CAMPOS: Record<string, string> = {
    nombre: "Nombre",
    descripcion: "Descripción",
    codigoBarras: "Código de Barras",
    precioCompra: "Precio Costo",
    precioVenta: "Precio Venta",
    stock: "Existencias",
    stockMinimo: "Stock Mínimo",
    categoria: "Categoría",
    marca: "Marca",
    unidadMedida: "Unidad",
  };
  const renderDescripcionAuditoria = (descripcion: string) => {
    try {
      const datos = JSON.parse(descripcion);
      // Si el backend envió el objeto de cambios directamente:
      const cambios = datos.cambios || datos;

      // Obtener las llaves que realmente son cambios (tienen anterior y nuevo)
      const camposCambiados = Object.entries(cambios).filter(
        ([_, info]: [string, any]) =>
          info &&
          typeof info === "object" &&
          ("anterior" in info || "nuevo" in info),
      );

      if (camposCambiados.length === 0) {
        // Si es un JSON pero no tiene el formato de cambios, mostrar como texto bonito
        return (
          <span className="text-slate-600 italic">
            {typeof datos === "string" ? datos : "Actualización de datos"}
          </span>
        );
      }

      return (
        <div className="flex flex-col gap-1">
          {camposCambiados.map(([campo, info]: [string, any]) => (
            <div
              key={campo}
              className="text-[10px] leading-tight border-l-2 border-purple-200 pl-2 py-0.5"
            >
              <span className="font-bold text-slate-700 block">
                {ETIQUETAS_CAMPOS[campo] || campo}:
              </span>
              <div className="flex items-center gap-1 flex-wrap">
                <span className="text-red-500 line-through decoration-red-300">
                  {String(info.anterior ?? "N/A")}
                </span>
                <span className="text-slate-400">→</span>
                <span className="text-green-600 font-medium">
                  {String(info.nuevo ?? "N/A")}
                </span>
              </div>
            </div>
          ))}
        </div>
      );
    } catch (e) {
      // Si no es JSON (registros viejos), mostrar el texto tal cual
      return <span className="text-slate-600">{descripcion}</span>;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl flex flex-col max-h-[85vh]">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50 rounded-t-2xl">
          <div>
            <h2 className="text-xl font-bold text-slate-800">
              Historial Completo
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Producto:{" "}
              <span className="font-semibold text-blue-600">
                {producto.nombre}
              </span>
            </p>
          </div>
          <button
            onClick={alCerrar}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-200 text-slate-600 hover:bg-red-100 hover:text-red-600 transition-colors"
          >
            ✕
          </button>
        </div>

        <div className="flex border-b border-slate-200">
          <button
            onClick={() => setTab("movimientos")}
            className={`flex-1 py-3 text-sm font-bold transition-colors ${tab === "movimientos" ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50/50" : "text-slate-400 hover:text-slate-600"}`}
          >
            📦 Movimientos ({movimientos.length})
          </button>
          {/* 🔥 TAB DE AUDITORÍA: SOLO PARA ADMIN */}
          {esAdmin && (
            <button
              onClick={() => setTab("auditoria")}
              className={`flex-1 py-3 text-sm font-bold transition-colors ${tab === "auditoria" ? "text-purple-600 border-b-2 border-purple-600 bg-purple-50/50" : "text-slate-400 hover:text-slate-600"}`}
            >
              🔍 Auditoría ({auditorias.length})
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-10 text-slate-400">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-2"></div>
              <p>Cargando historial...</p>
            </div>
          ) : tab === "movimientos" ? (
            movimientos.length === 0 ? (
              <div className="text-center py-12 bg-slate-50 rounded-xl border border-dashed border-slate-300">
                <p className="text-4xl mb-2">📭</p>
                <p className="text-slate-500 font-medium">
                  No hay movimientos registrados.
                </p>
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="text-xs text-slate-400 uppercase font-bold border-b border-slate-200">
                  <tr>
                    <th className="pb-3 pl-2">Fecha / Hora</th>
                    <th className="pb-3">Tipo</th>
                    <th className="pb-3">Motivo</th>
                    <th className="pb-3">Usuario</th>
                    <th className="pb-3 text-right pr-2">Cantidad</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {movimientos.map((m) => {
                    const esEntrada = m.tipo === "ENTRADA";
                    return (
                      <tr
                        key={m.id}
                        className="hover:bg-slate-50 transition-colors"
                      >
                        <td className="py-3 pl-2 text-slate-600 font-mono text-xs">
                          {new Date(m.createdAt).toLocaleString("es-GT", {
                            day: "2-digit",
                            month: "2-digit",
                            year: "2-digit",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>
                        <td className="py-3">
                          <span
                            className={`px-2 py-1 rounded text-[10px] font-black tracking-wider border ${esEntrada ? "bg-emerald-100 text-emerald-700 border-emerald-200" : "bg-orange-100 text-orange-700 border-orange-200"}`}
                          >
                            {m.tipo}
                          </span>
                        </td>
                        <td
                          className="py-3 text-slate-700 text-xs max-w-[200px] truncate"
                          title={m.motivo || "Sin motivo"}
                        >
                          {m.motivo || "Sin motivo"}
                        </td>
                        <td className="py-3 text-slate-500 text-xs">
                          {m.usuario?.nombre || "Sistema"}
                        </td>
                        <td
                          className={`py-3 pr-2 text-right font-bold font-mono ${esEntrada ? "text-emerald-600" : "text-orange-600"}`}
                        >
                          {esEntrada ? "+" : "-"}
                          {m.cantidad}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )
          ) : auditorias.length === 0 ? (
            <div className="text-center py-12 bg-slate-50 rounded-xl border border-dashed border-slate-300">
              <p className="text-4xl mb-2">🔍</p>
              <p className="text-slate-500 font-medium">
                No hay registros de auditoría.
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Las ediciones futuras quedarán registradas aquí.
              </p>
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-slate-400 uppercase font-bold border-b border-slate-200">
                <tr>
                  <th className="pb-3 pl-2">Fecha / Hora</th>
                  <th className="pb-3">Acción</th>
                  <th className="pb-3">Detalle</th>
                  <th className="pb-3">Usuario</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditorias.map((a) => {
                  const badge = getBadgeInfo(a.accion);
                  return (
                    <tr
                      key={a.id}
                      className="hover:bg-slate-50 transition-colors"
                    >
                      <td className="py-3 pl-2 text-slate-600 font-mono text-xs">
                        {new Date(a.createdAt).toLocaleString("es-GT", {
                          day: "2-digit",
                          month: "2-digit",
                          year: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                      <td className="py-3">
                        <span
                          className={`px-2 py-1 rounded text-[10px] font-black tracking-wider border ${badge.color}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-3 text-slate-700 text-xs max-w-[250px]">
                        {renderDescripcionAuditoria(a.descripcion)}
                      </td>
                      <td className="py-3 text-slate-500 text-xs">
                        {a.usuario?.nombre || "Sistema"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <div className="p-4 border-t border-slate-100 flex justify-between items-center">
          <span className="text-xs text-slate-400">
            {tab === "movimientos"
              ? `${movimientos.length} movimiento${movimientos.length !== 1 ? "s" : ""}`
              : `${auditorias.length} evento${auditorias.length !== 1 ? "s" : ""}`}
          </span>
          <button
            onClick={alCerrar}
            className="px-6 py-2 bg-slate-800 text-white rounded-lg hover:bg-slate-900 transition-colors font-medium text-sm"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
