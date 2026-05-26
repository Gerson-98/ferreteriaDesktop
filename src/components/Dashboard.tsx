import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

export default function Dashboard() {
  const { usuario } = useAuth();
  const puedeVerCostos =
    usuario?.rol === "ADMIN" ||
    (usuario?.permisos?.includes("VER_COSTOS") ?? false);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // ESTADOS PARA FILTROS DE FECHA
  const [filtroRango, setFiltroRango] = useState("HOY");
  const [fechaInicio, setFechaInicio] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [fechaFin, setFechaFin] = useState(
    new Date().toISOString().split("T")[0],
  );

  const aplicarFiltroRapido = (tipo: string) => {
    const hoy = new Date();
    let inicio = new Date();
    let fin = new Date();

    // Resetear horas para comparaciones precisas
    inicio.setHours(0, 0, 0, 0);
    fin.setHours(23, 59, 59, 999);

    switch (tipo) {
      case "HOY":
        break;
      case "AYER":
        inicio.setDate(hoy.getDate() - 1);
        fin.setDate(hoy.getDate() - 1);
        fin.setHours(23, 59, 59, 999);
        break;
      case "SEMANA":
        inicio.setDate(hoy.getDate() - 6);
        break;
      case "MES":
        inicio = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
        break;
      case "MES_ANTERIOR":
        inicio = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1);
        fin = new Date(hoy.getFullYear(), hoy.getMonth(), 0);
        break;
    }

    setFiltroRango(tipo);
    setFechaInicio(inicio.toISOString().split("T")[0]);
    setFechaFin(fin.toISOString().split("T")[0]);

    cargarStats(inicio, fin);
  };

  useEffect(() => {
    if (usuario?.id) {
      aplicarFiltroRapido("HOY");
    }
  }, [usuario?.id]);

  const handleCustomSearch = () => {
    setFiltroRango("CUSTOM");
    const inicio = new Date(fechaInicio);
    inicio.setMinutes(inicio.getMinutes() + inicio.getTimezoneOffset());
    const fin = new Date(fechaFin);
    fin.setMinutes(fin.getMinutes() + fin.getTimezoneOffset());
    fin.setHours(23, 59, 59, 999);

    cargarStats(inicio, fin);
  };

  const cargarStats = async (inicio: Date, fin: Date) => {
    setLoading(true);

    try {
      const data = await (window as any).electronAPI.obtenerStatsDashboard({
        fechaInicio: inicio,
        fechaFin: fin,
        usuarioId: usuario?.id,
      });
      if (data) setStats(data);
    } catch (error) {
      console.error("Error cargando dashboard", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading && !stats)
    return (
      <div className="flex items-center justify-center h-screen bg-slate-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="p-8 text-slate-500 font-bold uppercase tracking-widest text-xs">
            Calculando métricas reales...
          </p>
        </div>
      </div>
    );

  if (!stats)
    return (
      <div className="p-8 text-red-500 flex flex-col items-center justify-center h-screen">
        <span className="text-4xl mb-2">❌</span>
        <p className="font-bold">Error al cargar datos del servidor.</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-4 text-blue-600 underline"
        >
          Reintentar
        </button>
      </div>
    );

  return (
    <div className="flex-1 bg-slate-100 p-6 overflow-auto h-screen pb-24 font-sans">
      {/* --- HEADER Y FILTROS --- */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 mb-6 flex flex-col md:flex-row justify-between items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">
            Tablero Financiero
          </h1>
          <p className="text-[10px] text-slate-400 font-bold uppercase">
            Período:{" "}
            <span className="text-blue-600">
              {new Date(stats.periodo.inicio).toLocaleDateString()}
            </span>{" "}
            al{" "}
            <span className="text-blue-600">
              {new Date(stats.periodo.fin).toLocaleDateString()}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap gap-2 items-center justify-end">
          <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
            {[
              { label: "Hoy", val: "HOY" },
              { label: "Ayer", val: "AYER" },
              { label: "7 Días", val: "SEMANA" },
              { label: "Mes", val: "MES" },
            ].map((btn) => (
              <button
                key={btn.val}
                onClick={() => aplicarFiltroRapido(btn.val)}
                className={`px-4 py-1.5 text-xs font-black rounded-lg transition-all ${
                  filtroRango === btn.val
                    ? "bg-white text-blue-600 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 border-l border-slate-200 pl-4 ml-2">
            <input
              type="date"
              value={fechaInicio}
              onChange={(e) => setFechaInicio(e.target.value)}
              className="text-xs font-bold border border-slate-200 rounded-lg p-2 text-slate-600 outline-none focus:ring-2 focus:ring-blue-500/20"
            />
            <span className="text-slate-300 font-bold">to</span>
            <input
              type="date"
              value={fechaFin}
              onChange={(e) => setFechaFin(e.target.value)}
              className="text-xs font-bold border border-slate-200 rounded-lg p-2 text-slate-600 outline-none focus:ring-2 focus:ring-blue-500/20"
            />
            <button
              onClick={handleCustomSearch}
              className="bg-slate-800 text-white p-2 rounded-lg hover:bg-black transition-colors shadow-md shadow-slate-200"
              title="Filtrar rango"
            >
              🔍
            </button>
          </div>
        </div>
      </div>

      {/* --- KPIs (TARJETAS) --- */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {/* Ventas Netas (Sin anuladas) */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 group hover:border-blue-500 transition-colors">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
            Ventas Netas
          </p>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-2xl font-black text-slate-800">
              Q{(stats.totalVendido || 0).toFixed(2)}
            </span>
          </div>
          <div className="flex justify-between mt-2 text-[10px] font-bold uppercase">
            <span className="text-blue-500">
              {stats.ventasCount} Transacciones
            </span>
            <span className="text-slate-400">{stats.itemsVendidos} Items</span>
          </div>
        </div>

        {/* Ganancia Neta — solo visible con VER_COSTOS */}
        {puedeVerCostos && (
          <div className="bg-emerald-500 p-5 rounded-2xl shadow-lg shadow-emerald-100 border border-emerald-400">
            <p className="text-[10px] font-black text-emerald-100 uppercase tracking-widest">
              Ganancia Real
            </p>
            <div className="mt-1">
              <span className="text-2xl font-black text-white">
                Q{(stats.totalGanancia || 0).toFixed(2)}
              </span>
            </div>
            <p className="text-xs font-bold text-emerald-100 mt-2">
              Margen:{" "}
              {stats.totalVendido > 0
                ? ((stats.totalGanancia / stats.totalVendido) * 100).toFixed(1)
                : 0}
              %
            </p>
          </div>
        )}

        {/* Crédito Global */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-[10px] font-black text-blue-500 uppercase tracking-widest">
            Por Cobrar (Créditos)
          </p>
          <div className="mt-1">
            <span className="text-2xl font-black text-blue-600">
              Q{(stats.totalCredito || 0).toFixed(2)}
            </span>
          </div>
          <p className="text-[10px] font-bold text-slate-400 mt-2 uppercase">
            Cartera de Clientes Activa
          </p>
        </div>

        {/* Alertas Stock */}
        <div
          className={`p-5 rounded-2xl shadow-sm border transition-colors ${stats.productosBajos > 0 ? "bg-red-50 border-red-100" : "bg-white border-slate-200"}`}
        >
          <p
            className={`text-[10px] font-black uppercase tracking-widest ${stats.productosBajos > 0 ? "text-red-500" : "text-slate-400"}`}
          >
            Alertas de Inventario
          </p>
          <div className="mt-1">
            <span
              className={`text-2xl font-black ${stats.productosBajos > 0 ? "text-red-600" : "text-slate-800"}`}
            >
              {stats.productosBajos}
            </span>
          </div>
          <p className="text-[10px] font-bold text-slate-400 mt-2 uppercase">
            Existencias críticas
          </p>
        </div>
      </div>

      {/* --- GRÁFICA Y DETALLES --- */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col h-[450px]">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-black text-slate-800 text-sm uppercase tracking-tighter flex items-center gap-2">
              <span className="bg-blue-100 p-1.5 rounded-lg text-blue-600">
                📊
              </span>
              Evolución de Ingresos vs Ganancia
            </h3>
          </div>

          <div className="flex-1 min-h-0">
            {stats.dataGrafica && stats.dataGrafica.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={stats.dataGrafica}
                  margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#f1f5f9"
                  />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#94a3b8", fontSize: 10, fontWeight: "bold" }}
                    dy={10}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#94a3b8", fontSize: 10, fontWeight: "bold" }}
                    tickFormatter={(val) => `Q${val}`}
                  />
                  <Tooltip
                    cursor={{ fill: "#f8fafc" }}
                    contentStyle={{
                      borderRadius: "16px",
                      border: "1px solid #e2e8f0",
                      boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)",
                      fontSize: "12px",
                      fontWeight: "bold",
                    }}
                  />
                  <Legend
                    iconType="circle"
                    wrapperStyle={{
                      paddingTop: "25px",
                      fontSize: "11px",
                      fontWeight: "bold",
                      textTransform: "uppercase",
                    }}
                  />
                  <Bar
                    name="Ventas Netas"
                    dataKey="venta"
                    fill="#3b82f6"
                    radius={[6, 6, 0, 0]}
                    barSize={16}
                  />
                  {puedeVerCostos && (
                    <Bar
                      name="Ganancia Real"
                      dataKey="ganancia"
                      fill="#10b981"
                      radius={[6, 6, 0, 0]}
                      barSize={16}
                    />
                  )}
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-300">
                <p className="text-5xl mb-4">🏜️</p>
                <p className="text-xs font-black uppercase">
                  Sin datos para este período
                </p>
              </div>
            )}
          </div>
        </div>

        {/* LISTA LATERAL */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
            <h3 className="font-black text-slate-800 mb-4 text-xs uppercase tracking-widest flex items-center justify-between">
              📢 Top Deudores
              <span className="bg-red-100 text-red-600 px-2 py-0.5 rounded-full text-[9px]">
                Urgente
              </span>
            </h3>
            <div className="space-y-4">
              {stats.topDeudores?.length === 0 ? (
                <p className="text-slate-400 text-xs italic">
                  No hay saldos pendientes.
                </p>
              ) : (
                stats.topDeudores?.map((c: any) => (
                  <div
                    key={c.id}
                    className="flex justify-between items-center group"
                  >
                    <div className="flex flex-col">
                      <span className="font-black text-slate-700 text-sm group-hover:text-blue-600 transition-colors">
                        {c.nombre}
                      </span>
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter">
                        📞 {c.telefono || "Sin contacto"}
                      </span>
                    </div>
                    <span className="bg-slate-100 text-slate-800 font-mono font-black px-3 py-1.5 rounded-xl text-xs group-hover:bg-red-600 group-hover:text-white transition-all">
                      Q{c.saldoActual.toFixed(2)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-slate-800 rounded-2xl shadow-xl p-6 h-[235px] overflow-hidden flex flex-col">
            <h3 className="font-black text-white mb-4 text-xs uppercase tracking-widest">
              📑 Cierre de Período
            </h3>
            <div className="flex-1 overflow-auto custom-scrollbar pr-2">
              <table className="w-full text-[10px] text-left">
                <thead className="text-slate-400 border-b border-slate-700">
                  <tr>
                    <th className="py-2 uppercase">Fecha</th>
                    <th className="py-2 text-right uppercase">Venta</th>
                    {puedeVerCostos && (
                      <th className="py-2 text-right uppercase">Utilidad</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/50">
                  {stats.dataGrafica?.map((d: any) => (
                    <tr
                      key={d.name}
                      className="hover:bg-slate-700/30 transition-colors"
                    >
                      <td className="py-2 text-slate-300 font-bold">
                        {d.name}
                      </td>
                      <td className="py-2 text-right font-mono text-blue-400 font-bold">
                        Q{d.venta.toFixed(0)}
                      </td>
                      {puedeVerCostos && (
                        <td className="py-2 text-right font-mono text-emerald-400 font-black">
                          Q{d.ganancia.toFixed(0)}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
