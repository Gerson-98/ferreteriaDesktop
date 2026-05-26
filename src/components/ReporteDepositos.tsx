import { useState, useEffect, useCallback, useMemo } from "react";

// ─── Tipos ──────────────────────────────────────────────────────────────────
interface Deposito {
  id: number;
  fecha: string;
  tipo: "INGRESO" | "EGRESO";
  monto: number;
  referencia: string | null;
  banco: string | null;
  descripcion: string;
  usuario: string;
  turno: number;
  // Enriquecidos desde la venta/abono
  ventaId?: number;
  clienteNombre?: string;
  clienteId?: number;
  origen: "VENTA" | "ABONO" | "EGRESO";
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
const Q = (n: number) => `Q${n.toFixed(2)}`;
const fmt = (d: string) => new Date(d).toLocaleDateString("es-GT");

// ─── Componente principal ────────────────────────────────────────────────────
export default function ReporteDepositos({ usuario }: { usuario?: any }) {
  const [depositos, setDepositos] = useState<Deposito[]>([]);
  const [cargando, setCargando] = useState(false);
  const [fechaInicio, setFechaInicio] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return d.toISOString().slice(0, 10);
  });
  const [fechaFin, setFechaFin] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [busqueda, setBusqueda] = useState("");
  const [filtroOrigen, setFiltroOrigen] = useState<
    "TODOS" | "VENTA" | "ABONO" | "EGRESO"
  >("TODOS");
  const [tabActiva, setTabActiva] = useState<
    "lista" | "porCliente" | "porBanco"
  >("lista");

  const [totales, setTotales] = useState({ ingresos: 0, egresos: 0, neto: 0 });
  const [notificacion, setNotificacion] = useState<string | null>(null);
  // Estados para la edición
  const [editando, setEditando] = useState<Deposito | null>(null);
  const [nuevaRef, setNuevaRef] = useState("");
  const [nuevoBanco, setNuevoBanco] = useState("");
  const [guardandoEdicion, setGuardandoEdicion] = useState(false);

  const toast = (msg: string) => {
    setNotificacion(msg);
    setTimeout(() => setNotificacion(null), 3000);
  };

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const inicio = new Date(fechaInicio + "T00:00:00").toISOString();
      const fin = new Date(fechaFin + "T23:59:59").toISOString();
      const res = await (window as any).electronAPI.obtenerReporteDepositos({
        fechaInicio: inicio,
        fechaFin: fin,
      });
      if (res.success) {
        setDepositos(res.depositos || []);
        setTotales({
          ingresos: res.totalIngresos || 0,
          egresos: res.totalEgresos || 0,
          neto: res.neto || 0,
        });
      } else {
        toast("❌ Error al cargar: " + res.error);
      }
    } catch (e: any) {
      toast("❌ Error: " + e.message);
    } finally {
      setCargando(false);
    }
  }, [fechaInicio, fechaFin]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  // ── Filtrado ────────────────────────────────────────────────────────────────
  const depositosFiltrados = useMemo(() => {
    return depositos.filter((d) => {
      if (filtroOrigen !== "TODOS" && d.origen !== filtroOrigen) return false;
      if (!busqueda.trim()) return true;

      const q = busqueda.toLowerCase();
      // ✅ Agregamos el operador ?. y valores por defecto "" para evitar errores con null
      const ref = (d.referencia || "PENDIENTE").toLowerCase();
      const banco = (d.banco || "PENDIENTE").toLowerCase();
      const cliente = (d.clienteNombre || "").toLowerCase();
      const desc = (d.descripcion || "").toLowerCase();
      const vId = String(d.ventaId || "");

      return (
        ref.includes(q) ||
        banco.includes(q) ||
        cliente.includes(q) ||
        desc.includes(q) ||
        vId.includes(q)
      );
    });
  }, [depositos, busqueda, filtroOrigen]);

  const abrirEdicion = (d: Deposito) => {
    setEditando(d);
    setNuevaRef(d.referencia || "");
    setNuevoBanco(d.banco || "");
  };

  // Función para guardar en la BD
  const handleGuardarEdicion = async () => {
    if (!editando) return;
    setGuardandoEdicion(true);
    try {
      const res = await (window as any).electronAPI.actualizarDeposito({
        id: editando.id,
        origen: editando.origen,
        referencia: nuevaRef.trim().toUpperCase(),
        banco: nuevoBanco.trim(),
        ventaId: editando.ventaId,
      });

      if (res.success) {
        toast("✅ Depósito actualizado correctamente");
        setEditando(null);
        cargar(); // Recargar la lista
      } else {
        toast("❌ Error: " + res.error);
      }
    } catch (e: any) {
      toast("❌ Error de sistema: " + e.message);
    } finally {
      setGuardandoEdicion(false);
    }
  };

  // ── Agrupado por cliente ─────────────────────────────────────────────────────
  const porCliente = useMemo(() => {
    const map = new Map<
      string,
      { nombre: string; total: number; count: number; depositos: Deposito[] }
    >();
    depositosFiltrados
      .filter((d) => d.tipo === "INGRESO")
      .forEach((d) => {
        const key = d.clienteNombre || "Sin cliente";
        if (!map.has(key))
          map.set(key, { nombre: key, total: 0, count: 0, depositos: [] });
        const r = map.get(key)!;
        r.total += d.monto;
        r.count++;
        r.depositos.push(d);
      });
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [depositosFiltrados]);

  // ── Agrupado por banco ───────────────────────────────────────────────────────
  const porBanco = useMemo(() => {
    const map = new Map<
      string,
      { banco: string; total: number; count: number }
    >();
    depositosFiltrados
      .filter((d) => d.tipo === "INGRESO")
      .forEach((d) => {
        const key = d.banco || "Sin banco especificado";
        if (!map.has(key)) map.set(key, { banco: key, total: 0, count: 0 });
        const r = map.get(key)!;
        r.total += d.monto;
        r.count++;
      });
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [depositosFiltrados]);

  // ── Atajos de fecha ──────────────────────────────────────────────────────────
  const setRango = (tipo: string) => {
    const h = new Date();
    if (tipo === "hoy") {
      setFechaInicio(h.toISOString().slice(0, 10));
      setFechaFin(h.toISOString().slice(0, 10));
    } else if (tipo === "semana") {
      const ini = new Date(h);
      ini.setDate(h.getDate() - 6);
      setFechaInicio(ini.toISOString().slice(0, 10));
      setFechaFin(h.toISOString().slice(0, 10));
    } else if (tipo === "mes") {
      const ini = new Date(h.getFullYear(), h.getMonth(), 1);
      setFechaInicio(ini.toISOString().slice(0, 10));
      setFechaFin(h.toISOString().slice(0, 10));
    } else if (tipo === "mesAnt") {
      const ini = new Date(h.getFullYear(), h.getMonth() - 1, 1);
      const fin = new Date(h.getFullYear(), h.getMonth(), 0);
      setFechaInicio(ini.toISOString().slice(0, 10));
      setFechaFin(fin.toISOString().slice(0, 10));
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-50/50 overflow-hidden">
      {/* TOAST */}
      {notificacion && (
        <div
          className={`fixed top-4 right-4 z-[9999] px-5 py-3 rounded-xl shadow-2xl text-white text-sm font-bold ${notificacion.startsWith("❌") ? "bg-red-500" : "bg-emerald-500"}`}
        >
          {notificacion}
        </div>
      )}

      {/* HEADER FIJO */}
      <div className="bg-white border-b border-slate-200 px-6 py-4 shrink-0">
        <div className="flex flex-col md:flex-row justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-800 uppercase italic flex items-center gap-2">
              🏦 Reporte de Depósitos
            </h1>
            <p className="text-xs text-slate-400 font-bold mt-0.5">
              Trazabilidad completa de depósitos bancarios por venta y cliente
            </p>
          </div>

          {/* KPIs rápidos */}
          <div className="flex gap-3">
            <div className="bg-blue-50 border border-blue-200 rounded-2xl px-4 py-2 text-center">
              <p className="text-[10px] font-black text-blue-500 uppercase">
                Ingresos
              </p>
              <p className="text-xl font-black text-blue-700">
                {Q(totales.ingresos)}
              </p>
            </div>
            <div className="bg-red-50 border border-red-200 rounded-2xl px-4 py-2 text-center">
              <p className="text-[10px] font-black text-red-500 uppercase">
                Anulados
              </p>
              <p className="text-xl font-black text-red-700">
                {Q(totales.egresos)}
              </p>
            </div>
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl px-4 py-2 text-center">
              <p className="text-[10px] font-black text-emerald-500 uppercase">
                Neto
              </p>
              <p className="text-xl font-black text-emerald-700">
                {Q(totales.neto)}
              </p>
            </div>
          </div>
        </div>

        {/* FILTROS */}
        <div className="flex flex-wrap gap-3 mt-4 items-center">
          {/* Atajos */}
          {[
            ["hoy", "Hoy"],
            ["semana", "7 días"],
            ["mes", "Este mes"],
            ["mesAnt", "Mes ant."],
          ].map(([k, l]) => (
            <button
              key={k}
              onClick={() => setRango(k)}
              className="text-xs font-bold text-slate-600 hover:bg-blue-500 hover:text-white border border-slate-200 bg-white px-3 py-1.5 rounded-lg transition-all"
            >
              {l}
            </button>
          ))}

          <div className="flex items-center gap-2 border-l border-slate-200 pl-3">
            <input
              type="date"
              value={fechaInicio}
              onChange={(e) => setFechaInicio(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 focus:ring-2 focus:ring-blue-500 outline-none"
            />
            <span className="text-slate-400 text-xs">→</span>
            <input
              type="date"
              value={fechaFin}
              onChange={(e) => setFechaFin(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          {/* Busqueda */}
          <input
            type="text"
            placeholder="Buscar por cliente, banco, referencia, venta#..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="flex-1 min-w-[200px] text-xs border border-slate-200 rounded-xl px-3 py-1.5 outline-none focus:ring-2 focus:ring-blue-500"
          />

          {/* Filtro origen */}
          <select
            value={filtroOrigen}
            onChange={(e) => setFiltroOrigen(e.target.value as any)}
            className="text-xs border border-slate-200 rounded-xl px-3 py-1.5 outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          >
            <option value="TODOS">Todos los tipos</option>
            <option value="VENTA">Pago de Venta</option>
            <option value="ABONO">Abono a crédito</option>
            <option value="EGRESO">Anulaciones</option>
          </select>

          <button
            onClick={cargar}
            disabled={cargando}
            className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-black px-4 py-1.5 rounded-xl transition-all disabled:opacity-50 shadow-md shadow-blue-100"
          >
            {cargando ? "⏳" : "🔄"} Actualizar
          </button>
        </div>

        {/* TABS */}
        <div className="flex gap-1 mt-4 border-b border-slate-200">
          {[
            {
              id: "lista",
              label: "📋 Lista detallada",
              count: depositosFiltrados.length,
            },
            {
              id: "porCliente",
              label: "👤 Por cliente",
              count: porCliente.length,
            },
            { id: "porBanco", label: "🏦 Por banco", count: porBanco.length },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTabActiva(t.id as any)}
              className={`px-4 py-2 text-xs font-black uppercase rounded-t-lg border-b-2 transition-all ${tabActiva === t.id ? "border-blue-600 text-blue-700 bg-blue-50" : "border-transparent text-slate-400 hover:text-slate-600"}`}
            >
              {t.label}
              <span className="ml-1.5 bg-slate-200 text-slate-600 text-[10px] px-1.5 py-0.5 rounded-full">
                {t.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* BODY */}
      <div className="flex-1 overflow-y-auto p-6">
        {cargando ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mr-4" />
            <p className="text-slate-400 font-bold">Cargando depósitos...</p>
          </div>
        ) : depositosFiltrados.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400">
            <span className="text-5xl mb-3">🏦</span>
            <p className="font-bold">
              No hay depósitos en el período seleccionado
            </p>
          </div>
        ) : (
          <>
            {/* ══════════════ TAB: LISTA DETALLADA ══════════════ */}
            {tabActiva === "lista" && (
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[10px] text-slate-500 uppercase font-black">
                    <tr>
                      <th className="p-3 text-left">Fecha</th>
                      <th className="p-3 text-left">Tipo</th>
                      <th className="p-3 text-left">Venta / Abono</th>
                      <th className="p-3 text-left">Cliente</th>
                      <th className="p-3 text-left">Referencia</th>
                      <th className="p-3 text-left">Banco</th>
                      <th className="p-3 text-left">Observaciones</th>
                      <th className="p-3 text-left">Registrado por</th>
                      <th className="p-3 text-right">Monto</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {depositosFiltrados.map((d, i) => (
                      <tr
                        key={d.id + "-" + i}
                        className={`hover:bg-slate-50 transition-colors ${d.tipo === "EGRESO" ? "bg-red-50/50" : ""}`}
                      >
                        <td className="p-3 text-xs text-slate-500 font-mono whitespace-nowrap">
                          {fmt(d.fecha)}
                        </td>
                        <td className="p-3">
                          {/* Lógica para determinar si es Saldo a Favor */}
                          {(() => {
                            const desc = d.descripcion?.toLowerCase() || "";
                            const esSaldoFavor =
                              desc.includes("saldo a favor") ||
                              desc.includes("anticipo");

                            if (d.tipo === "EGRESO") {
                              return (
                                <span className="text-[10px] font-black px-2 py-0.5 rounded-full border bg-red-100 text-red-700 border-red-200">
                                  🚫 Anulación
                                </span>
                              );
                            }

                            if (esSaldoFavor) {
                              return (
                                <span className="text-[10px] font-black px-2 py-0.5 rounded-full border bg-amber-100 text-amber-700 border-amber-200 shadow-sm">
                                  ⭐ Saldo a Favor
                                </span>
                              );
                            }

                            if (d.origen === "ABONO") {
                              return (
                                <span className="text-[10px] font-black px-2 py-0.5 rounded-full border bg-purple-100 text-purple-700 border-purple-200">
                                  💰 Abono
                                </span>
                              );
                            }

                            return (
                              <span className="text-[10px] font-black px-2 py-0.5 rounded-full border bg-blue-100 text-blue-700 border-blue-200">
                                🏦 Venta
                              </span>
                            );
                          })()}
                        </td>
                        <td className="p-3">
                          {d.ventaId ? (
                            <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                              #{d.ventaId}
                            </span>
                          ) : (
                            <span className="text-slate-400 text-xs">—</span>
                          )}
                        </td>
                        <td className="p-3">
                          <span className="text-xs font-bold text-slate-700">
                            {d.clienteNombre ? (
                              d.clienteNombre
                            ) : (
                              <span className="text-slate-400 text-xs italic">
                                Sin asignar
                              </span>
                            )}
                          </span>
                        </td>
                        <td className="p-3">
                          <div className="flex items-center gap-2 group/ref">
                            {d.referencia ? (
                              <span
                                className={`font-mono text-xs px-2 py-0.5 rounded font-bold tracking-wider ${
                                  d.referencia === "PENDIENTE"
                                    ? "bg-amber-100 text-amber-700 border border-amber-200 animate-pulse"
                                    : "bg-slate-100 text-slate-800"
                                }`}
                              >
                                {d.referencia}
                              </span>
                            ) : (
                              <span className="text-slate-300 text-xs">—</span>
                            )}

                            {/* Botón de editar que aparece al pasar el mouse o siempre si es PENDIENTE */}
                            <button
                              onClick={() => abrirEdicion(d)}
                              className="p-1 hover:bg-blue-100 text-blue-500 rounded-md transition-all opacity-0 group-hover/ref:opacity-100"
                              title="Editar referencia/banco"
                            >
                              ✏️
                            </button>
                          </div>
                        </td>
                        <td className="p-3 text-xs text-slate-600">
                          {d.banco || <span className="text-slate-300">—</span>}
                        </td>
                        <td className="p-3 text-xs text-slate-500 max-w-[180px]">
                          {d.tipo === "EGRESO" ? (
                            // Anulaciones: descripción en rojo
                            <span className="text-red-500 italic">
                              {d.descripcion || "—"}
                            </span>
                          ) : d.descripcion ? (
                            // INGRESOs con descripción (ej. Saldo a Favor): mostrar en gris
                            <span className="text-slate-500 italic">
                              {d.descripcion}
                            </span>
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>
                        <td className="p-3 text-xs text-slate-500">
                          {d.usuario}
                        </td>
                        <td
                          className={`p-3 text-right font-black font-mono ${d.tipo === "EGRESO" ? "text-red-500" : "text-emerald-600"}`}
                        >
                          {d.tipo === "EGRESO" ? "-" : "+"}
                          {Q(d.monto)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-slate-800 text-white">
                    <tr>
                      <td
                        colSpan={8}
                        className="p-3 text-xs font-black uppercase"
                      >
                        Total período
                      </td>
                      <td className="p-3 text-right font-black font-mono text-emerald-300">
                        {Q(totales.neto)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}

            {/* ══════════════ TAB: POR CLIENTE ══════════════ */}
            {tabActiva === "porCliente" && (
              <div className="space-y-4">
                {porCliente.map((c, i) => (
                  <details
                    key={c.nombre + i}
                    className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm group"
                  >
                    <summary className="flex justify-between items-center p-4 cursor-pointer hover:bg-slate-50 transition-colors list-none">
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-sm font-black">
                          {i + 1}
                        </span>
                        <div>
                          <p className="font-bold text-slate-800">{c.nombre}</p>
                          <p className="text-xs text-slate-400">
                            {c.count} depósito{c.count !== 1 ? "s" : ""}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-xl font-black text-emerald-600">
                          {Q(c.total)}
                        </span>
                        <span className="text-slate-400 group-open:rotate-180 transition-transform">
                          ▼
                        </span>
                      </div>
                    </summary>
                    <div className="border-t border-slate-100">
                      <table className="w-full text-xs">
                        <thead className="bg-slate-50 text-[10px] text-slate-400 uppercase font-black">
                          <tr>
                            <th className="px-4 py-2 text-left">Fecha</th>
                            <th className="px-4 py-2 text-left">Venta</th>
                            <th className="px-4 py-2 text-left">Referencia</th>
                            <th className="px-4 py-2 text-left">Banco</th>
                            <th className="px-4 py-2 text-right">Monto</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                          {c.depositos.map((d, j) => (
                            <tr key={j} className="hover:bg-blue-50/30">
                              <td className="px-4 py-2 font-mono text-slate-500">
                                {fmt(d.fecha)}
                              </td>
                              <td className="px-4 py-2">
                                {d.ventaId ? (
                                  <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded font-bold">
                                    #{d.ventaId}
                                  </span>
                                ) : (
                                  "—"
                                )}
                              </td>
                              <td className="px-4 py-2 font-mono font-bold text-slate-700">
                                {d.referencia || "—"}
                              </td>
                              <td className="px-4 py-2 text-slate-600">
                                {d.banco || "—"}
                              </td>
                              <td
                                className={`px-4 py-2 text-right font-black ${d.tipo === "EGRESO" ? "text-red-500" : "text-emerald-600"}`}
                              >
                                {d.tipo === "EGRESO" ? "-" : "+"}
                                {Q(d.monto)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr className="bg-emerald-50">
                            <td
                              colSpan={4}
                              className="px-4 py-2 font-black text-emerald-700 uppercase text-[10px]"
                            >
                              Subtotal {c.nombre}
                            </td>
                            <td className="px-4 py-2 text-right font-black text-emerald-700">
                              {Q(c.total)}
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </details>
                ))}
              </div>
            )}

            {/* ══════════════ TAB: POR BANCO ══════════════ */}
            {tabActiva === "porBanco" && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {porBanco.map((b, i) => (
                  <div
                    key={b.banco + i}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-all"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <span className="text-2xl">🏦</span>
                        <span className="font-black text-slate-800 text-sm">
                          {b.banco}
                        </span>
                      </div>
                      <span className="bg-blue-100 text-blue-700 text-[10px] font-black px-2 py-0.5 rounded-full">
                        {b.count} dep.
                      </span>
                    </div>
                    <p className="text-3xl font-black text-emerald-600">
                      {Q(b.total)}
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      Promedio: {Q(b.total / b.count)} por depósito
                    </p>
                    {/* Mini barra visual */}
                    <div className="mt-3 bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-emerald-400 h-full rounded-full transition-all"
                        style={{
                          width: `${Math.min(100, (b.total / totales.ingresos) * 100)}%`,
                        }}
                      />
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1 text-right">
                      {totales.ingresos > 0
                        ? ((b.total / totales.ingresos) * 100).toFixed(1)
                        : 0}
                      % del total
                    </p>
                  </div>
                ))}

                {/* Tarjeta resumen total */}
                <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl p-5 shadow-xl text-white">
                  <p className="text-[10px] font-black uppercase text-slate-400 mb-2">
                    Total General
                  </p>
                  <p className="text-4xl font-black">{Q(totales.ingresos)}</p>
                  <div className="mt-3 space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Depósitos</span>
                      <span className="font-bold text-emerald-400">
                        {Q(totales.ingresos)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Anulaciones</span>
                      <span className="font-bold text-red-400">
                        -{Q(totales.egresos)}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-slate-700 pt-1 mt-1">
                      <span className="text-slate-300 font-bold">Neto</span>
                      <span className="font-black text-white">
                        {Q(totales.neto)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
        {/* MODAL DE EDICIÓN */}
        {editando && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[10000] p-4">
            <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in duration-200">
              <div className="p-6 border-b border-slate-100 bg-slate-50">
                <h3 className="text-slate-800 font-black text-lg uppercase flex items-center gap-2">
                  ✏️ Editar Información Bancaria
                </h3>
                <p className="text-xs text-slate-500 font-bold uppercase mt-1">
                  {editando.origen} #{editando.ventaId || editando.id} •{" "}
                  {Q(editando.monto)}
                </p>
              </div>

              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase mb-1 ml-1">
                    🔢 Número de Referencia
                  </label>
                  <input
                    type="text"
                    value={nuevaRef}
                    onChange={(e) => setNuevaRef(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-2xl focus:border-blue-500 focus:ring-0 outline-none font-mono text-lg transition-all"
                    placeholder="Ej: PENDIENTE o 123456"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase mb-1 ml-1">
                    🏦 Banco Destino
                  </label>
                  <input
                    type="text"
                    value={nuevoBanco}
                    onChange={(e) => setNuevoBanco(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-2xl focus:border-blue-500 focus:ring-0 outline-none transition-all font-bold"
                    placeholder="Nombre del banco"
                  />
                </div>
              </div>

              <div className="p-6 bg-slate-50 flex gap-3">
                <button
                  onClick={() => setEditando(null)}
                  className="flex-1 py-3 text-slate-500 font-bold hover:bg-slate-200 rounded-2xl transition-all"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleGuardarEdicion}
                  disabled={guardandoEdicion}
                  className="flex-[2] py-3 bg-blue-600 text-white font-black rounded-2xl shadow-lg shadow-blue-200 hover:bg-blue-700 active:scale-95 transition-all disabled:opacity-50"
                >
                  {guardandoEdicion ? "Guardando..." : "✅ Guardar Cambios"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
