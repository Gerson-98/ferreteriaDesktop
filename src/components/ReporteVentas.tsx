import { useState, useEffect, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  Cell,
} from "recharts";
import * as XLSX from "xlsx";

// ── helpers ──────────────────────────────────────────────────────────
const Q = (n: number) =>
  new Intl.NumberFormat("es-GT", {
    style: "currency",
    currency: "GTQ",
    minimumFractionDigits: 2,
  }).format(n);

const pct = (n: number) => `${n.toFixed(1)}%`;

const RANGOS = [
  { label: "Hoy", val: "HOY" },
  { label: "Ayer", val: "AYER" },
  { label: "7 días", val: "SEMANA" },
  { label: "Este mes", val: "MES" },
  { label: "Mes ant.", val: "MES_ANT" },
];

function calcularRango(tipo: string) {
  const hoy = new Date();
  let inicio = new Date();
  let fin = new Date();
  inicio.setHours(0, 0, 0, 0);
  fin.setHours(23, 59, 59, 999);
  switch (tipo) {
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
    case "MES_ANT":
      inicio = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1);
      fin = new Date(hoy.getFullYear(), hoy.getMonth(), 0);
      fin.setHours(23, 59, 59, 999);
      break;
  }
  return { inicio, fin };
}

// ── KPI card ─────────────────────────────────────────────────────────
function KPI({
  label,
  value,
  sub,
  color = "slate",
}: {
  label: string;
  value: string;
  sub?: string;
  color?: string;
}) {
  const ring: Record<string, string> = {
    emerald: "border-l-4 border-l-emerald-500 bg-white",
    blue: "border-l-4 border-l-blue-500 bg-white",
    amber: "border-l-4 border-l-amber-400 bg-white",
    red: "border-l-4 border-l-red-500 bg-white",
    slate: "bg-white",
  };
  return (
    <div
      className={`${ring[color] ?? ring.slate} rounded-xl shadow-sm border border-slate-200 p-5`}
    >
      <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
        {label}
      </p>
      <p className="text-2xl font-black text-slate-800 mt-1 leading-none">
        {value}
      </p>
      {sub && <p className="text-xs text-slate-400 font-bold mt-1">{sub}</p>}
    </div>
  );
}

// ── tooltip custom ────────────────────────────────────────────────────
const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-2xl p-4 text-xs font-bold min-w-[160px]">
      <p className="text-slate-500 uppercase tracking-widest mb-2">{label}</p>
      {payload.map((p: any) => (
        <div key={p.dataKey} className="flex justify-between gap-4">
          <span style={{ color: p.color }}>{p.name}</span>
          <span className="text-slate-800">Q{Number(p.value).toFixed(2)}</span>
        </div>
      ))}
    </div>
  );
};

// ═════════════════════════════════════════════════════════════════════
export default function ReporteVentas() {
  const { usuario } = useAuth();
  const puedeVerCostos =
    usuario?.rol === "ADMIN" ||
    (usuario?.permisos?.includes("VER_COSTOS") ?? false);

  const hoyStr = new Date().toISOString().split("T")[0];

  const [rango, setRango] = useState("HOY");
  const [fechaInicio, setFechaInicio] = useState(hoyStr);
  const [fechaFin, setFechaFin] = useState(hoyStr);
  const [skuBusqueda, setSkuBusqueda] = useState("");
  const [datos, setDatos] = useState<any>(null);
  const [cargando, setCargando] = useState(true);
  const [tabActiva, setTabActiva] = useState<
    "grafica" | "productos" | "trazabilidad"
  >("grafica");
  const [exportando, setExportando] = useState(false);
  const [busqTabla, setBusqTabla] = useState("");

  // ── carga de datos ─────────────────────────────────────────────
  const cargar = useCallback(
    async (inicio: Date, fin: Date, sku = "") => {
      setCargando(true);
      try {
        const res = await (
          window as any
        ).electronAPI.obtenerReporteRentabilidad({
          fechaInicio: inicio,
          fechaFin: fin,
          sku: sku || undefined,
          usuarioId: usuario?.id, // ← NUEVO: enviar ID del usuario logueado
        });
        if (res?.success) setDatos(res);
      } catch (e) {
        console.error("Error cargando reporte:", e);
      } finally {
        setCargando(false);
      }
    },
    [usuario?.id],
  ); // ← agregar usuario?.id a las dependencias

  const aplicarRango = useCallback(
    (tipo: string) => {
      setRango(tipo);
      const { inicio, fin } = calcularRango(tipo);
      setFechaInicio(inicio.toISOString().split("T")[0]);
      setFechaFin(fin.toISOString().split("T")[0]);
      cargar(inicio, fin, skuBusqueda);
    },
    [cargar, skuBusqueda],
  );

  const buscarCustom = () => {
    setRango("CUSTOM");
    const ini = new Date(fechaInicio);
    ini.setMinutes(ini.getMinutes() + ini.getTimezoneOffset());
    const fi = new Date(fechaFin);
    fi.setMinutes(fi.getMinutes() + fi.getTimezoneOffset());
    fi.setHours(23, 59, 59, 999);
    cargar(ini, fi, skuBusqueda);
  };

  useEffect(() => {
    aplicarRango("HOY");
  }, []);

  // ── exportar Excel ─────────────────────────────────────────────
  const exportarExcel = async () => {
    if (!datos) return;
    setExportando(true);
    try {
      const wb = XLSX.utils.book_new();

      // Hoja 1: Resumen
      const resumen = datos.resumen;
      const resumenRows: any[][] = [
        ["REPORTE DE RENTABILIDAD — Nohemy's"],
        ["Período", `${fechaInicio}  al  ${fechaFin}`],
        [],
        ["INDICADOR", "VALOR"],
        ["Total Ventas (ingresos)", resumen.totalVentas],
        ...(puedeVerCostos
          ? [
              ["Total Costo (mercancía)", resumen.totalCosto],
              ["Utilidad Neta", resumen.totalUtilidad],
              ["Margen Global (%)", resumen.margenGlobal],
            ]
          : []),
        ["Ítems vendidos", resumen.totalItems],
        ["Transacciones", resumen.totalTransacciones],
      ];
      const wsResumen = XLSX.utils.aoa_to_sheet(resumenRows);
      wsResumen["!cols"] = [{ wch: 32 }, { wch: 20 }];
      XLSX.utils.book_append_sheet(wb, wsResumen, "Resumen");

      // Hoja 2: Evolución diaria
      const grafData = datos.dataGrafica.map((d: any) => {
        const row: any = { Fecha: d.name, "Ventas (Q)": d.venta };
        if (puedeVerCostos) {
          row["Costo (Q)"] = d.costo;
          row["Utilidad (Q)"] = d.utilidad;
          row["Margen (%)"] =
            d.venta > 0 ? Number(((d.utilidad / d.venta) * 100).toFixed(1)) : 0;
        }
        return row;
      });
      const wsGraf = XLSX.utils.json_to_sheet(grafData);
      wsGraf["!cols"] = puedeVerCostos
        ? [{ wch: 16 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 12 }]
        : [{ wch: 16 }, { wch: 14 }];
      XLSX.utils.book_append_sheet(wb, wsGraf, "Evolución Diaria");

      // Hoja 3: Rentabilidad por producto
      const prods = datos.productosRentabilidad.map((p: any) => {
        const row: any = {
          "ID Producto": p.id,
          Nombre: p.nombre,
          "SKU / Código": p.sku,
          "Cant. Vendida": p.cantidadVendida,
          "Ingresos (Q)": p.ingresos,
        };
        if (puedeVerCostos) {
          row["Costo Total (Q)"] = p.costoTotal;
          row["Utilidad (Q)"] = p.utilidad;
          row["Margen (%)"] = p.margen;
        }
        return row;
      });
      const wsProds = XLSX.utils.json_to_sheet(prods);
      wsProds["!cols"] = puedeVerCostos
        ? [
            { wch: 12 },
            { wch: 30 },
            { wch: 16 },
            { wch: 14 },
            { wch: 14 },
            { wch: 16 },
            { wch: 14 },
            { wch: 12 },
          ]
        : [{ wch: 12 }, { wch: 30 }, { wch: 16 }, { wch: 14 }, { wch: 14 }];
      XLSX.utils.book_append_sheet(wb, wsProds, "Por Producto");

      // Hoja 4: Trazabilidad completa
      const traz = datos.trazabilidad.map((r: any) => {
        const row: any = {
          "Venta #": r.ventaId,
          Fecha: r.fecha,
          Cliente: r.cliente,
          Vendedor: r.vendedor,
          "ID Producto": r.productoId,
          Producto: r.producto,
          "SKU / Código": r.sku,
          Cantidad: r.cantidad,
          "P. Venta Unit. (Q)": r.precioVenta,
          "Subtotal Venta (Q)": r.subtotalVenta,
        };
        if (puedeVerCostos) {
          row["P. Costo Unit. (Q)"] = r.precioCompra;
          row["Subtotal Costo (Q)"] = r.subtotalCosto;
          row["Utilidad (Q)"] = r.utilidad;
          row["Margen (%)"] = r.margen;
        }
        return row;
      });
      const wsTraz = XLSX.utils.json_to_sheet(traz);
      wsTraz["!cols"] = [
        { wch: 10 },
        { wch: 20 },
        { wch: 22 },
        { wch: 16 },
        { wch: 12 },
        { wch: 28 },
        { wch: 16 },
        { wch: 10 },
        { wch: 18 },
        { wch: 18 },
        { wch: 18 },
        { wch: 18 },
        { wch: 14 },
        { wch: 12 },
      ];
      XLSX.utils.book_append_sheet(wb, wsTraz, "Trazabilidad");

      const nombreArchivo = `Reporte_Rentabilidad_${fechaInicio}_${fechaFin}.xlsx`;
      XLSX.writeFile(wb, nombreArchivo);
    } catch (e) {
      console.error("Error exportando:", e);
    } finally {
      setExportando(false);
    }
  };

  // ── trazabilidad filtrada ─────────────────────────────────────
  const trazFiltrada =
    datos?.trazabilidad?.filter((r: any) => {
      if (!busqTabla) return true;
      const t = busqTabla.toLowerCase();
      return (
        r.producto.toLowerCase().includes(t) ||
        r.sku.toLowerCase().includes(t) ||
        r.cliente.toLowerCase().includes(t)
      );
    }) ?? [];

  // ── colores Pareto ─────────────────────────────────────────────
  const colorPareto = (idx: number, total: number) => {
    const ratio = idx / Math.max(total - 1, 1);
    if (ratio < 0.33) return "#10b981";
    if (ratio < 0.66) return "#f59e0b";
    return "#ef4444";
  };

  // ══════════════════════════════════════════════════════════════
  return (
    <div className="h-full flex flex-col bg-slate-100 overflow-auto pb-10 font-sans">
      {/* ── HEADER ─────────────────────────────────────────────── */}
      <div className="bg-white border-b border-slate-200 px-6 py-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 sticky top-0 z-20 shadow-sm">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight leading-none">
            📈 Reporte de Rentabilidad
          </h1>
          <p className="text-[11px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">
            Utilidad neta real · Precio Venta − Costo
          </p>
        </div>

        {/* Controles de filtro */}
        <div className="flex flex-wrap gap-2 items-center">
          {/* Rangos rápidos */}
          <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
            {RANGOS.map((r) => (
              <button
                key={r.val}
                onClick={() => aplicarRango(r.val)}
                className={`px-3 py-1.5 text-xs font-black rounded-lg transition-all ${rango === r.val ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
              >
                {r.label}
              </button>
            ))}
          </div>

          {/* Fechas custom */}
          <div className="flex items-center gap-2 border-l border-slate-200 pl-3">
            <input
              type="date"
              value={fechaInicio}
              onChange={(e) => setFechaInicio(e.target.value)}
              className="text-xs font-bold border border-slate-200 rounded-lg p-2 text-slate-600 outline-none focus:ring-2 focus:ring-blue-400/30"
            />
            <span className="text-slate-300 text-xs">→</span>
            <input
              type="date"
              value={fechaFin}
              onChange={(e) => setFechaFin(e.target.value)}
              className="text-xs font-bold border border-slate-200 rounded-lg p-2 text-slate-600 outline-none focus:ring-2 focus:ring-blue-400/30"
            />
          </div>

          {/* Buscador SKU */}
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs">
              🔍
            </span>
            <input
              placeholder="SKU o nombre..."
              value={skuBusqueda}
              onChange={(e) => setSkuBusqueda(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && buscarCustom()}
              className="pl-8 pr-3 py-2 text-xs font-bold border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-400/30 w-40"
            />
          </div>

          <button
            onClick={buscarCustom}
            className="bg-slate-800 hover:bg-black text-white text-xs font-black px-4 py-2 rounded-lg transition-colors shadow-md"
          >
            Aplicar
          </button>

          <button
            onClick={exportarExcel}
            disabled={!datos || exportando || cargando}
            className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-black px-4 py-2 rounded-lg transition-all shadow-md shadow-emerald-100 flex items-center gap-1.5"
          >
            {exportando ? "⏳" : "📥"} Excel
          </button>
        </div>
      </div>

      {/* ── CONTENIDO ──────────────────────────────────────────── */}
      {cargando ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-emerald-600 mx-auto mb-3" />
            <p className="text-xs font-black uppercase text-slate-400 tracking-widest">
              Calculando utilidades...
            </p>
          </div>
        </div>
      ) : !datos ? (
        <div className="flex-1 flex items-center justify-center text-slate-400">
          <p className="font-bold">Error al cargar datos</p>
        </div>
      ) : (
        <div className="p-6 space-y-6">
          {/* ── KPIs ─────────────────────────────────────────── */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <KPI
              label="Ingresos Totales"
              value={Q(datos.resumen.totalVentas)}
              sub={`${datos.resumen.totalTransacciones} transacciones`}
              color="blue"
            />
            {puedeVerCostos && (
              <KPI
                label="Costo Mercancía"
                value={Q(datos.resumen.totalCosto)}
                sub="Precio compra × cantidad"
                color="amber"
              />
            )}
            {puedeVerCostos && (
              <KPI
                label="Utilidad Neta Real"
                value={Q(datos.resumen.totalUtilidad)}
                sub={`Margen: ${pct(datos.resumen.margenGlobal)}`}
                color="emerald"
              />
            )}
            {puedeVerCostos && (
              <KPI
                label="Margen Global"
                value={pct(datos.resumen.margenGlobal)}
                sub="(Utilidad / Ventas)"
                color={
                  datos.resumen.margenGlobal >= 20
                    ? "emerald"
                    : datos.resumen.margenGlobal >= 10
                      ? "amber"
                      : "red"
                }
              />
            )}
            <KPI
              label="Ítems Vendidos"
              value={datos.resumen.totalItems.toLocaleString("es-GT")}
              sub={`${datos.productosRentabilidad.length} SKU distintos`}
              color="slate"
            />
          </div>

          {/* ── TABS ─────────────────────────────────────────── */}
          <div className="flex gap-1 bg-slate-200/60 p-1 rounded-xl w-fit">
            {[
              { id: "grafica", label: "📊 Evolución Diaria" },
              { id: "productos", label: "🏆 Por Producto" },
              { id: "trazabilidad", label: "🔍 Trazabilidad" },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTabActiva(t.id as any)}
                className={`px-5 py-2 text-xs font-black rounded-lg transition-all ${tabActiva === t.id ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* ── TAB: GRÁFICA EVOLUCIÓN ───────────────────────── */}
          {tabActiva === "grafica" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Gráfico principal */}
              <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 h-[400px] flex flex-col">
                <h3 className="text-xs font-black uppercase text-slate-500 tracking-widest mb-4">
                  {puedeVerCostos
                    ? "Ventas · Costo · Utilidad por Día"
                    : "Ventas por Día"}
                </h3>
                {datos.dataGrafica.length > 0 ? (
                  <div className="flex-1 min-h-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart
                        data={datos.dataGrafica}
                        margin={{ top: 5, right: 10, left: -10, bottom: 5 }}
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
                          tick={{
                            fill: "#94a3b8",
                            fontSize: 10,
                            fontWeight: "bold",
                          }}
                          dy={8}
                        />
                        <YAxis
                          axisLine={false}
                          tickLine={false}
                          tick={{
                            fill: "#94a3b8",
                            fontSize: 10,
                            fontWeight: "bold",
                          }}
                          tickFormatter={(v) => `Q${v}`}
                        />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend
                          iconType="circle"
                          wrapperStyle={{
                            fontSize: 10,
                            fontWeight: "bold",
                            textTransform: "uppercase",
                            paddingTop: 16,
                          }}
                        />
                        <Bar
                          name="Ventas"
                          dataKey="venta"
                          fill="#3b82f6"
                          radius={[5, 5, 0, 0]}
                          barSize={18}
                        />
                        {puedeVerCostos && (
                          <Bar
                            name="Costo"
                            dataKey="costo"
                            fill="#f59e0b"
                            radius={[5, 5, 0, 0]}
                            barSize={18}
                          />
                        )}
                        {puedeVerCostos && (
                          <Bar
                            name="Utilidad"
                            dataKey="utilidad"
                            fill="#10b981"
                            radius={[5, 5, 0, 0]}
                            barSize={18}
                          />
                        )}
                        {puedeVerCostos && (
                          <Line
                            name="Margen%"
                            dataKey={(d: any) =>
                              d.venta > 0
                                ? Number(
                                    ((d.utilidad / d.venta) * 100).toFixed(1),
                                  )
                                : 0
                            }
                            stroke="#8b5cf6"
                            strokeWidth={2}
                            dot={{ r: 3, fill: "#8b5cf6" }}
                            type="monotone"
                            yAxisId={0}
                          />
                        )}
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="flex-1 flex items-center justify-center text-slate-300 flex-col gap-2">
                    <span className="text-4xl">🏜️</span>
                    <p className="text-xs font-black uppercase">
                      Sin datos para este período
                    </p>
                  </div>
                )}
              </div>

              {/* Tabla resumen diario */}
              <div className="bg-slate-800 rounded-2xl shadow-xl p-5 flex flex-col h-[400px]">
                <h3 className="text-xs font-black uppercase text-slate-400 tracking-widest mb-4">
                  Resumen Diario
                </h3>
                <div className="flex-1 overflow-auto">
                  <table className="w-full text-[10px]">
                    <thead>
                      <tr className="text-slate-500 border-b border-slate-700">
                        <th className="pb-2 text-left uppercase">Fecha</th>
                        <th className="pb-2 text-right uppercase">Ventas</th>
                        {puedeVerCostos && (
                          <th className="pb-2 text-right uppercase">
                            Utilidad
                          </th>
                        )}
                        {puedeVerCostos && (
                          <th className="pb-2 text-right uppercase">%</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-700/50">
                      {datos.dataGrafica.map((d: any) => (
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
                              Q{d.utilidad.toFixed(0)}
                            </td>
                          )}
                          {puedeVerCostos && (
                            <td className="py-2 text-right font-mono text-purple-400 font-bold">
                              {d.venta > 0
                                ? ((d.utilidad / d.venta) * 100).toFixed(0)
                                : 0}
                              %
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ── TAB: PARETO PRODUCTOS ────────────────────────── */}
          {tabActiva === "productos" && (
            <div
              className={`grid grid-cols-1 ${puedeVerCostos ? "lg:grid-cols-2" : ""} gap-6`}
            >
              {/* Gráfico Pareto — solo con VER_COSTOS */}
              {puedeVerCostos && (
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 h-[440px] flex flex-col">
                  <h3 className="text-xs font-black uppercase text-slate-500 tracking-widest mb-1">
                    Pareto de Utilidad por Producto
                  </h3>
                  <p className="text-[10px] text-slate-400 mb-4">
                    🟢 mayor · 🟡 medio · 🔴 menor rentabilidad
                  </p>
                  {datos.productosRentabilidad.length > 0 ? (
                    <div className="flex-1 min-h-0">
                      <ResponsiveContainer width="100%" height="100%">
                        <ComposedChart
                          data={datos.productosRentabilidad.slice(0, 15)}
                          layout="vertical"
                          margin={{ top: 0, right: 50, left: 0, bottom: 0 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            horizontal={false}
                            stroke="#f1f5f9"
                          />
                          <XAxis
                            type="number"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: "#94a3b8", fontSize: 9 }}
                            tickFormatter={(v) => `Q${v}`}
                          />
                          <YAxis
                            type="category"
                            dataKey="nombre"
                            axisLine={false}
                            tickLine={false}
                            width={110}
                            tick={{
                              fill: "#64748b",
                              fontSize: 9,
                              fontWeight: "bold",
                            }}
                            tickFormatter={(v) =>
                              v.length > 14 ? v.slice(0, 13) + "…" : v
                            }
                          />
                          <Tooltip content={<CustomTooltip />} />
                          <Bar
                            dataKey="utilidad"
                            name="Utilidad"
                            radius={[0, 4, 4, 0]}
                            barSize={14}
                          >
                            {datos.productosRentabilidad
                              .slice(0, 15)
                              .map((_: any, i: number) => (
                                <Cell
                                  key={i}
                                  fill={colorPareto(
                                    i,
                                    Math.min(
                                      datos.productosRentabilidad.length,
                                      15,
                                    ),
                                  )}
                                />
                              ))}
                          </Bar>
                        </ComposedChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <div className="flex-1 flex items-center justify-center text-slate-300">
                      <p className="text-xs font-black uppercase">Sin datos</p>
                    </div>
                  )}
                </div>
              )}

              {/* Tabla de productos */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[440px]">
                <div className="px-5 py-4 border-b border-slate-100">
                  <h3 className="text-xs font-black uppercase text-slate-500 tracking-widest">
                    Tabla de Rentabilidad
                  </h3>
                </div>
                <div className="flex-1 overflow-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 sticky top-0">
                      <tr className="text-[10px] font-black uppercase text-slate-400">
                        <th className="px-4 py-3 text-left">Producto</th>
                        <th className="px-3 py-3 text-right">Qty</th>
                        <th className="px-3 py-3 text-right">Ingresos</th>
                        {puedeVerCostos && (
                          <th className="px-3 py-3 text-right">Costo</th>
                        )}
                        {puedeVerCostos && (
                          <th className="px-3 py-3 text-right">Utilidad</th>
                        )}
                        {puedeVerCostos && (
                          <th className="px-3 py-3 text-right">%</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {datos.productosRentabilidad.map((p: any, i: number) => (
                        <tr
                          key={p.id}
                          className="hover:bg-slate-50 transition-colors"
                        >
                          <td className="px-4 py-2.5">
                            <div className="font-bold text-slate-700 leading-tight">
                              {p.nombre}
                            </div>
                            <div className="text-[9px] text-slate-400 font-mono">
                              {p.sku}
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono font-bold text-slate-600">
                            {p.cantidadVendida}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono text-blue-600 font-bold">
                            Q{p.ingresos.toFixed(2)}
                          </td>
                          {puedeVerCostos && (
                            <td className="px-3 py-2.5 text-right font-mono text-amber-600 font-bold">
                              Q{p.costoTotal.toFixed(2)}
                            </td>
                          )}
                          {puedeVerCostos && (
                            <td
                              className={`px-3 py-2.5 text-right font-mono font-black ${p.utilidad >= 0 ? "text-emerald-600" : "text-red-500"}`}
                            >
                              Q{p.utilidad.toFixed(2)}
                            </td>
                          )}
                          {puedeVerCostos && (
                            <td className="px-3 py-2.5 text-right">
                              <span
                                className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                                  p.margen >= 20
                                    ? "bg-emerald-100 text-emerald-700"
                                    : p.margen >= 10
                                      ? "bg-amber-100 text-amber-700"
                                      : "bg-red-100 text-red-600"
                                }`}
                              >
                                {p.margen}%
                              </span>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ── TAB: TRAZABILIDAD ───────────────────────────── */}
          {tabActiva === "trazabilidad" && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
              <div className="px-5 py-4 border-b border-slate-100 flex justify-between items-center gap-4">
                <h3 className="text-xs font-black uppercase text-slate-500 tracking-widest">
                  Trazabilidad completa — {trazFiltrada.length} registros
                </h3>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs">
                    🔍
                  </span>
                  <input
                    placeholder="Filtrar producto, cliente, SKU..."
                    value={busqTabla}
                    onChange={(e) => setBusqTabla(e.target.value)}
                    className="pl-8 pr-3 py-2 text-xs font-bold border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-400/30 w-60"
                  />
                </div>
              </div>
              <div className="overflow-auto max-h-[520px]">
                <table className="w-full text-xs min-w-[900px]">
                  <thead className="bg-slate-50 sticky top-0 z-10">
                    <tr className="text-[10px] font-black uppercase text-slate-400 border-b border-slate-200">
                      <th className="px-4 py-3 text-left whitespace-nowrap">
                        Venta #
                      </th>
                      <th className="px-3 py-3 text-left whitespace-nowrap">
                        Fecha
                      </th>
                      <th className="px-3 py-3 text-left whitespace-nowrap">
                        Cliente
                      </th>
                      <th className="px-3 py-3 text-left whitespace-nowrap">
                        Vendedor
                      </th>
                      <th className="px-3 py-3 text-left whitespace-nowrap">
                        Producto
                      </th>
                      <th className="px-3 py-3 text-right whitespace-nowrap">
                        Qty
                      </th>
                      <th className="px-3 py-3 text-right whitespace-nowrap">
                        P.Venta
                      </th>
                      {puedeVerCostos && (
                        <th className="px-3 py-3 text-right whitespace-nowrap">
                          P.Costo
                        </th>
                      )}
                      <th className="px-3 py-3 text-right whitespace-nowrap">
                        Subtotal
                      </th>
                      {puedeVerCostos && (
                        <th className="px-3 py-3 text-right whitespace-nowrap">
                          Costo T.
                        </th>
                      )}
                      {puedeVerCostos && (
                        <th className="px-3 py-3 text-right whitespace-nowrap">
                          Utilidad
                        </th>
                      )}
                      {puedeVerCostos && (
                        <th className="px-3 py-3 text-right whitespace-nowrap">
                          %
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {trazFiltrada.length > 0 ? (
                      trazFiltrada.map((r: any, i: number) => (
                        <tr
                          key={i}
                          className="hover:bg-slate-50 transition-colors"
                        >
                          <td className="px-4 py-2.5 font-mono font-bold text-slate-400">
                            #{r.ventaId}
                          </td>
                          <td className="px-3 py-2.5 text-slate-500 whitespace-nowrap">
                            {r.fecha}
                          </td>
                          <td className="px-3 py-2.5 font-bold text-slate-700">
                            {r.cliente}
                          </td>
                          <td className="px-3 py-2.5 text-slate-500 italic">
                            {r.vendedor}
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="font-bold text-slate-700">
                              {r.producto}
                            </div>
                            <div className="text-[9px] text-slate-400 font-mono">
                              {r.sku}
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono font-bold text-slate-600">
                            {r.cantidad}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono text-slate-600">
                            Q{r.precioVenta.toFixed(2)}
                          </td>
                          {puedeVerCostos && (
                            <td className="px-3 py-2.5 text-right font-mono text-amber-600">
                              Q{r.precioCompra.toFixed(2)}
                            </td>
                          )}
                          <td className="px-3 py-2.5 text-right font-mono font-bold text-blue-600">
                            Q{r.subtotalVenta.toFixed(2)}
                          </td>
                          {puedeVerCostos && (
                            <td className="px-3 py-2.5 text-right font-mono text-amber-500">
                              Q{r.subtotalCosto.toFixed(2)}
                            </td>
                          )}
                          {puedeVerCostos && (
                            <td
                              className={`px-3 py-2.5 text-right font-mono font-black ${r.utilidad >= 0 ? "text-emerald-600" : "text-red-500"}`}
                            >
                              Q{r.utilidad.toFixed(2)}
                            </td>
                          )}
                          {puedeVerCostos && (
                            <td className="px-3 py-2.5 text-right">
                              <span
                                className={`text-[9px] font-black px-1.5 py-0.5 rounded-full ${
                                  r.margen >= 20
                                    ? "bg-emerald-100 text-emerald-700"
                                    : r.margen >= 10
                                      ? "bg-amber-100 text-amber-700"
                                      : "bg-red-100 text-red-600"
                                }`}
                              >
                                {r.margen}%
                              </span>
                            </td>
                          )}
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan={puedeVerCostos ? 12 : 8}
                          className="py-12 text-center text-slate-400"
                        >
                          <p className="text-3xl mb-2">🔍</p>
                          <p className="font-bold text-sm">
                            Sin registros para este filtro
                          </p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pie de totales */}
              {trazFiltrada.length > 0 && (
                <div className="px-4 py-3 bg-slate-800 text-xs flex gap-6 justify-end font-mono font-bold">
                  <span className="text-slate-400 uppercase tracking-wider">
                    {trazFiltrada.length} ítems
                  </span>
                  <span className="text-blue-400">
                    Ventas: Q
                    {trazFiltrada
                      .reduce((s: number, r: any) => s + r.subtotalVenta, 0)
                      .toFixed(2)}
                  </span>
                  {puedeVerCostos && (
                    <span className="text-amber-400">
                      Costo: Q
                      {trazFiltrada
                        .reduce((s: number, r: any) => s + r.subtotalCosto, 0)
                        .toFixed(2)}
                    </span>
                  )}
                  {puedeVerCostos && (
                    <span className="text-emerald-400">
                      Utilidad: Q
                      {trazFiltrada
                        .reduce((s: number, r: any) => s + r.utilidad, 0)
                        .toFixed(2)}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
