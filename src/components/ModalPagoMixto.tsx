import { useState, useEffect, useRef } from "react";

type Metodo = "EFECTIVO" | "DEPOSITO" | "CREDITO" | "MIXTO" | "SALDO_FAVOR";

interface ModalPagoMixtoProps {
  visible: boolean;
  totalVenta: number;
  cliente: any;
  presetMetodo?: "EFECTIVO" | "DEPOSITO" | "CREDITO" | "MIXTO" | "SALDO_FAVOR"; // hint desde PuntoVenta
  onClose: () => void;
  onConfirmar: (datosPago: {
    pagoEfectivo: number;
    pagoDeposito: number;
    pagoCredito: number;
    pagoSaldoFavor: number;
    efectivoRecibido: number;
    referenciaDeposito?: string;
    bancoDeposito?: string;
  }) => void;
}

export default function ModalPagoMixto({
  visible,
  totalVenta,
  cliente,
  presetMetodo = "EFECTIVO",
  onClose,
  onConfirmar,
}: ModalPagoMixtoProps) {
  // ── Tabs ──────────────────────────────────────────────────────────────────
  const [tab, setTab] = useState<string>("EFECTIVO");

  // ── Campos ───────────────────────────────────────────────────────────────
  const [efectivoRecibido, setEfectivoRecibido] = useState("");
  const [montoDeposito, setMontoDeposito] = useState("");
  const [referenciaDeposito, setReferenciaDeposito] = useState("");
  const [bancoDeposito, setBancoDeposito] = useState("");
  const [usarCredito, setUsarCredito] = useState(false);
  const [usarSaldoFavor, setUsarSaldoFavor] = useState(false);

  // 🔥 Banco select + crear nuevo
  const [bancosLista, setBancosLista] = useState<any[]>([]);
  const [mostrarNuevoBanco, setMostrarNuevoBanco] = useState(false);
  const [nuevoBancoNombre, setNuevoBancoNombre] = useState("");
  const [mostrarConfirmacion, setMostrarConfirmacion] = useState(false);
  const procesandoVentaRef = useRef(false); // 🛡️ Semáforo anti-doble-clic

  // ── Saldo a favor del cliente ──────────────────────────────────────────────
  // 🔥 MOVIDO AQUÍ PARA EVITAR EL ERROR DE REFERENCIA
  const saldoFavorDisponible =
    cliente && Number(cliente.saldoActual) < 0
      ? Math.abs(Number(cliente.saldoActual))
      : 0;

  // 🔥 AHORA ESTA LÍNEA PUEDE USAR saldoFavorDisponible SIN ERROR
  const forzarUsoSaldoFavor = tab === "CREDITO" && saldoFavorDisponible > 0;

  // ── Sincronizar tab con preset ────────────────────────────────────────────
  useEffect(() => {
    // Cargar lista de bancos
    (window as any).electronAPI
      ?.obtenerBancos?.()
      .then((res: any) => {
        if (res?.success) setBancosLista(res.data || []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!visible) return;
    procesandoVentaRef.current = false;
    // Resetear campos al abrir
    setEfectivoRecibido("");
    setMontoDeposito("");
    setReferenciaDeposito("");
    setBancoDeposito("");
    setUsarCredito(false);
    setUsarSaldoFavor(false);

    if (presetMetodo === "EFECTIVO") {
      setTab("EFECTIVO");
      setEfectivoRecibido(totalVenta.toFixed(2));
    } else if (presetMetodo === "DEPOSITO") {
      setTab("DEPOSITO");
      setMontoDeposito(totalVenta.toFixed(2));
    } else if (presetMetodo === "CREDITO") {
      setTab("CREDITO");
      setUsarCredito(true);
    } else if (presetMetodo === "SALDO_FAVOR") {
      setTab("SALDO_FAVOR");
      setUsarSaldoFavor(true);
    } else if (presetMetodo === "MIXTO") {
      setTab("MIXTO");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, presetMetodo]);

  const saldoFavorNum =
    usarSaldoFavor || forzarUsoSaldoFavor
      ? Math.min(saldoFavorDisponible, totalVenta)
      : 0;

  // ── Cálculos ──────────────────────────────────────────────────────────────
  const efectivoNum = Math.max(0, Number(efectivoRecibido) || 0);
  const depositoNum = Math.max(0, Number(montoDeposito) || 0);

  const totalDespuesSaldo = Math.max(0, totalVenta - saldoFavorNum);
  const pagado = efectivoNum + depositoNum;
  const restante = Math.max(0, totalDespuesSaldo - pagado);
  const creditoNum =
    (usarCredito || tab === "CREDITO") && restante > 0 ? restante : 0;

  const montoEfectivoNecesario = Math.max(
    0,
    totalVenta - saldoFavorNum - depositoNum - creditoNum,
  );
  const cambio =
    efectivoNum > montoEfectivoNecesario
      ? efectivoNum - montoEfectivoNecesario
      : 0;
  const efectivoReal = Math.min(efectivoNum, montoEfectivoNecesario);
  const depositoRequiereCliente = depositoNum > 0 && !cliente;
  // ── Validaciones ──────────────────────────────────────────────────────────
  //const depositoRequiereRef = depositoNum > 0 && !referenciaDeposito.trim();
  const faltaReferencia = depositoNum > 0 && !referenciaDeposito.trim();

  const creditoSinCliente = creditoNum > 0 && !cliente;
  const totalCubierto = efectivoReal + depositoNum + creditoNum + saldoFavorNum;
  const totalNoCuadra = Math.abs(totalCubierto - totalVenta) > 0.01;
  // ModalPagoMixto.tsx, líneas 129-131
  const hayAlgunPago =
    efectivoNum > 0 || depositoNum > 0 || creditoNum > 0 || saldoFavorNum > 0;
  // 🔥 FIX BLINDAJE: Bloquear crédito a Consumidor Final (CF) - detección ampliada
  const nombreUpper = (cliente?.nombre || "").toUpperCase().trim();
  const nitUpper = (cliente?.nit || "").toUpperCase().trim();

  const nombreEsCF =
    nombreUpper === "CONSUMIDOR FINAL" ||
    nombreUpper.startsWith("CONSUMIDOR F");

  const soloNitCF =
    (nitUpper === "CF" ||
      nitUpper === "C/F" ||
      nitUpper === "C.F." ||
      nitUpper === "C-F") &&
    !nombreEsCF &&
    !nombreUpper; // NIT=CF pero sin nombre real → sí es CF

  const esCF = cliente && (nombreEsCF || soloNitCF);

  const creditoConCF = esCF && (creditoNum > 0 || tab === "CREDITO");

  const puedeConfirmar =
    !creditoSinCliente &&
    !creditoConCF &&
    !totalNoCuadra &&
    !depositoRequiereCliente &&
    hayAlgunPago;

  const handleConfirmar = () => {
    if (!puedeConfirmar) return;
    setMostrarConfirmacion(true);
  };

  const handleConfirmarFinal = () => {
    // 🛡️ BARRERA DURA: useRef no es asíncrono, bloquea instantáneamente
    if (procesandoVentaRef.current) return;
    procesandoVentaRef.current = true;

    setMostrarConfirmacion(false);

    // Preparamos la referencia: si está vacía, ponemos "PENDIENTE"
    const refFinal =
      referenciaDeposito.trim() === ""
        ? "PENDIENTE"
        : referenciaDeposito.trim().toUpperCase();

    onConfirmar({
      pagoEfectivo: efectivoReal,
      pagoDeposito: depositoNum,
      pagoCredito: creditoNum,
      pagoSaldoFavor: saldoFavorNum,
      efectivoRecibido: efectivoNum,
      referenciaDeposito: refFinal,
      bancoDeposito: bancoDeposito.trim() || null,
    });
  };

  if (!visible) return null;

  // ── Configuración de tabs ─────────────────────────────────────────────────
  const baseTabs: { id: Metodo; icon: string; label: string }[] = [
    { id: "EFECTIVO", icon: "💵", label: "Efectivo" },
    { id: "DEPOSITO", icon: "🏦", label: "Depósito" },
    { id: "CREDITO", icon: "📝", label: "Crédito" },
    { id: "MIXTO", icon: "✨", label: "Mixto" },
  ];
  // Solo mostrar pestaña Saldo a Favor si el cliente tiene saldo disponible
  const tabs =
    saldoFavorDisponible > 0
      ? [
          { id: "SALDO_FAVOR" as Metodo, icon: "💰", label: "Saldo" },
          ...baseTabs,
        ]
      : baseTabs;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[200] p-4">
      <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden relative">
        {/* ── HEADER ──────────────────────────────────────────────────────── */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-6 text-white">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-xl font-black uppercase tracking-tight">
                💳 Método de Pago
              </h2>
              <p className="text-blue-100 text-sm mt-1">
                Total:{" "}
                <span className="text-2xl font-black">
                  Q{totalVenta.toFixed(2)}
                </span>
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-blue-200 hover:text-white text-2xl font-black transition-colors leading-none"
            >
              ✕
            </button>
          </div>

          {/* TABS */}
          <div className="flex gap-1 mt-4 bg-blue-700/40 p-1 rounded-xl">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex-1 px-3 py-2.5 rounded-lg font-bold text-xs uppercase transition-all ${
                  tab === t.id
                    ? "bg-white text-blue-700 shadow-lg"
                    : "text-blue-100 hover:text-white hover:bg-blue-600/40"
                }`}
              >
                <span className="block text-base mb-0.5">{t.icon}</span>
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* ── CONTENT ─────────────────────────────────────────────────────── */}
        <div className="p-5 max-h-[60vh] overflow-y-auto space-y-4">
          {/* 🔥 FIX BLINDAJE: Alerta ROJA cuando se requiere cliente y no hay ninguno */}
          {(tab === "CREDITO" || tab === "MIXTO") && !cliente && (
            <div className="bg-red-600 text-white rounded-2xl p-5 flex items-start gap-3 shadow-2xl border-2 border-red-700 animate-pulse">
              <span className="text-3xl shrink-0">⚠️</span>
              <div>
                <p className="font-black text-base uppercase tracking-wide">
                  Debe seleccionar un cliente registrado antes de usar Pago
                  Mixto o Crédito
                </p>
                <p className="text-red-100 text-sm mt-1">
                  Cierra este modal, selecciona un cliente en la pantalla de
                  venta y vuelve a intentar.
                </p>
              </div>
            </div>
          )}

          {/* 🔥 FIX BLINDAJE: Alerta ROJA cuando cliente es Consumidor Final (CF) */}
          {(tab === "CREDITO" || tab === "MIXTO") && esCF && (
            <div className="bg-red-600 text-white rounded-2xl p-5 flex items-start gap-3 shadow-2xl border-2 border-red-700 animate-pulse">
              <span className="text-3xl shrink-0">⚠️</span>
              <div>
                <p className="font-black text-base uppercase tracking-wide">
                  Consumidor Final (CF) no puede recibir crédito
                </p>
                <p className="text-red-100 text-sm mt-1">
                  Seleccione un cliente registrado con nombre real o cambie a
                  pago en Efectivo / Depósito.
                </p>
              </div>
            </div>
          )}

          {/* ── TAB: SALDO A FAVOR ─────────────────────────────────────────── */}
          {tab === "SALDO_FAVOR" && (
            <div className="space-y-3">
              {saldoFavorDisponible > 0 ? (
                <div className="bg-gradient-to-br from-teal-50 to-teal-100 p-4 rounded-2xl border-2 border-teal-300">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-teal-600 uppercase">
                        💰 Saldo a Favor Disponible
                      </p>
                      <p className="text-3xl font-black text-teal-700">
                        Q{saldoFavorDisponible.toFixed(2)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <input
                      type="checkbox"
                      id="usarSaldoFavor"
                      checked={usarSaldoFavor}
                      onChange={(e) => setUsarSaldoFavor(e.target.checked)}
                      className="w-5 h-5 accent-teal-600"
                    />
                    <label
                      htmlFor="usarSaldoFavor"
                      className="flex-1 cursor-pointer"
                    >
                      <span className="block text-sm font-bold text-teal-700 uppercase">
                        ✅ Usar Saldo a Favor
                      </span>
                      <span className="block text-xs text-teal-600">
                        Se usarán Q{saldoFavorNum.toFixed(2)} para esta venta
                      </span>
                    </label>
                  </div>
                  {usarSaldoFavor && saldoFavorNum < totalVenta && (
                    <div className="mt-3 bg-white rounded-lg p-3 border border-teal-200">
                      <p className="text-xs font-bold text-slate-500 uppercase">
                        Restante a pagar
                      </p>
                      <p className="text-xl font-black text-slate-700">
                        Q{(totalVenta - saldoFavorNum).toFixed(2)}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Cambia a otra pestaña para completar el pago
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-red-50 border-2 border-red-200 rounded-xl p-4">
                  <p className="text-sm text-red-600 font-bold">
                    ⛔ Este cliente no tiene saldo a favor
                  </p>
                </div>
              )}
            </div>
          )}

          {/* ── TAB: EFECTIVO ──────────────────────────────────────────────── */}
          {tab === "EFECTIVO" && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">
                  💵 Efectivo Recibido
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={efectivoRecibido}
                  onChange={(e) => setEfectivoRecibido(e.target.value)}
                  placeholder="0.00"
                  className="w-full px-4 py-3 text-2xl font-black border-2 border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                />
                <button
                  onClick={() => setEfectivoRecibido(totalVenta.toFixed(2))}
                  className="mt-2 w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2 rounded-lg transition-colors text-sm"
                >
                  Exacto: Q{totalVenta.toFixed(2)}
                </button>
              </div>
              {cambio > 0 && (
                <div className="bg-emerald-50 border-2 border-emerald-300 rounded-xl p-3">
                  <p className="text-xs font-bold text-emerald-600 uppercase">
                    💰 Cambio
                  </p>
                  <p className="text-2xl font-black text-emerald-700">
                    Q{cambio.toFixed(2)}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* ── TAB: DEPÓSITO ──────────────────────────────────────────────── */}
          {tab === "DEPOSITO" && (
            <div className="space-y-3 animate-in fade-in duration-300">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">
                  🏦 Monto del Depósito
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={montoDeposito}
                  onChange={(e) => setMontoDeposito(e.target.value)}
                  placeholder="0.00"
                  className="w-full px-4 py-3 text-2xl font-black border-2 border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                <button
                  onClick={() => setMontoDeposito(totalVenta.toFixed(2))}
                  className="mt-2 w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2 rounded-lg transition-colors text-sm"
                >
                  Total: Q{totalVenta.toFixed(2)}
                </button>
              </div>

              <div>
                <label className="flex justify-between items-center mb-2">
                  <span className="text-xs font-bold text-slate-500 uppercase">
                    🔢 Número de Referencia
                  </span>
                  {/* Etiqueta dinámica: si está vacío avisa que es pendiente */}
                  {!referenciaDeposito ? (
                    <span className="text-[10px] bg-amber-100 text-amber-600 px-2 py-0.5 rounded-md font-bold animate-pulse">
                      ⚠️ SE GUARDARÁ COMO PENDIENTE
                    </span>
                  ) : (
                    <span className="text-[10px] bg-emerald-100 text-emerald-600 px-2 py-0.5 rounded-md font-bold">
                      ✅ REFERENCIA LISTA
                    </span>
                  )}
                </label>
                <input
                  type="text"
                  value={referenciaDeposito}
                  onChange={(e) => setReferenciaDeposito(e.target.value)}
                  placeholder="Ej: 123456789 (Opcional)"
                  className={`w-full px-4 py-2 border-2 rounded-xl focus:outline-none transition-all font-mono ${
                    !referenciaDeposito
                      ? "border-slate-200 bg-slate-50"
                      : "border-blue-300 focus:ring-2 focus:ring-blue-500"
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">
                  🏦 Banco
                </label>
                {!mostrarNuevoBanco ? (
                  <div className="space-y-2">
                    <select
                      value={bancoDeposito}
                      onChange={(e) => {
                        if (e.target.value === "__NUEVO__") {
                          setMostrarNuevoBanco(true);
                          setBancoDeposito("");
                        } else {
                          setBancoDeposito(e.target.value);
                        }
                      }}
                      className="w-full px-4 py-2 border-2 border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Seleccionar banco...</option>
                      {bancosLista.map((b) => (
                        <option key={b.id} value={b.nombre}>
                          {b.nombre}
                        </option>
                      ))}
                      <option value="__NUEVO__">➕ Crear nuevo banco</option>
                    </select>
                  </div>
                ) : (
                  <div className="space-y-2 animate-in zoom-in-95 duration-200">
                    <input
                      type="text"
                      value={nuevoBancoNombre}
                      onChange={(e) => setNuevoBancoNombre(e.target.value)}
                      placeholder="Nombre del nuevo banco"
                      className="w-full px-4 py-2 border-2 border-blue-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={async () => {
                          if (!nuevoBancoNombre.trim()) return;
                          const res = await (
                            window as any
                          ).electronAPI?.crearBanco?.(nuevoBancoNombre.trim());
                          if (res?.success) {
                            setBancoDeposito(nuevoBancoNombre.trim());
                            setMostrarNuevoBanco(false);
                            setNuevoBancoNombre("");
                            const res2 = await (
                              window as any
                            ).electronAPI?.obtenerBancos?.();
                            if (res2?.success) setBancosLista(res2.data || []);
                          }
                        }}
                        className="flex-1 bg-blue-600 text-white font-bold py-2 rounded-lg hover:bg-blue-700"
                      >
                        ✅ Guardar
                      </button>
                      <button
                        onClick={() => {
                          setMostrarNuevoBanco(false);
                          setNuevoBancoNombre("");
                        }}
                        className="flex-1 bg-slate-200 text-slate-700 font-bold py-2 rounded-lg hover:bg-slate-300"
                      >
                        ✕ Cancelar
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {faltaReferencia && (
                <div className="bg-amber-50 border-2 border-amber-200 rounded-xl p-3">
                  <p className="text-sm text-amber-700 font-bold">
                    ⚠️ Se guardará como PENDIENTE si no ingresas referencia
                  </p>
                </div>
              )}

              {depositoRequiereCliente && (
                <div className="bg-red-50 border-2 border-red-200 rounded-xl p-3">
                  <p className="text-sm text-red-600 font-bold">
                    ⛔ Selecciona un cliente para registrar depósitos
                  </p>
                </div>
              )}
            </div>
          )}

          {/* ── TAB: CRÉDITO ───────────────────────────────────────────────── */}
          {tab === "CREDITO" && (
            <div className="space-y-3">
              {cliente ? (
                <>
                  <div className="bg-purple-50 border-2 border-purple-200 rounded-xl p-4">
                    <p className="text-xs font-bold text-purple-600 uppercase">
                      👤 Cliente
                    </p>
                    <p className="text-lg font-black text-purple-700">
                      {cliente.nombre}
                    </p>
                  </div>
                  {saldoFavorDisponible > 0 && (
                    <div className="bg-gradient-to-br from-teal-50 to-teal-100 p-4 rounded-2xl border-2 border-teal-300">
                      <p className="text-xs font-bold text-teal-600 uppercase mb-2">
                        💰 Saldo a Favor Detectado
                      </p>
                      <p className="text-2xl font-black text-teal-700">
                        Q{saldoFavorDisponible.toFixed(2)}
                      </p>
                      <p className="text-xs text-teal-600 mt-2">
                        ℹ️ Este saldo se usará automáticamente y solo la
                        diferencia será a crédito
                      </p>
                    </div>
                  )}
                  {cliente && (
                    <div className="bg-purple-50 border-2 border-purple-200 rounded-xl p-4">
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          id="usarCredito"
                          checked={
                            tab === "CREDITO"
                              ? true
                              : usarCredito || Number(cliente.saldoActual) < 0
                          } // Auto-marcar si tiene saldo a favor para forzar el "ajuste"
                          onChange={(e) => setUsarCredito(e.target.checked)}
                          disabled={
                            tab === "CREDITO" || Number(cliente.saldoActual) < 0
                          } // Bloqueado pero marcado si tiene saldo favor, para que el sistema haga la resta
                          className="w-5 h-5 accent-purple-600"
                        />
                        <label
                          htmlFor="usarCredito"
                          className="flex-1 cursor-pointer"
                        >
                          <span className="block text-sm font-bold text-purple-700 uppercase">
                            {Number(cliente.saldoActual) < 0
                              ? "🔄 Ajustar saldo y pasar a crédito"
                              : "📝 Asignar saldo a crédito"}
                          </span>
                          <span className="block text-xs text-purple-600">
                            {saldoFavorDisponible > 0 && tab === "CREDITO"
                              ? `Se usarán Q${saldoFavorNum.toFixed(2)} de saldo a favor y la diferencia (Q${creditoNum.toFixed(2)}) será crédito.`
                              : tab === "CREDITO"
                                ? `100% al crédito: Q${totalVenta.toFixed(2)}`
                                : `Restante a crédito: Q${creditoNum.toFixed(2)}`}
                          </span>
                        </label>
                        <span className="text-2xl font-black text-purple-600">
                          Q{creditoNum.toFixed(2)}
                        </span>
                      </div>

                      {/* Info del cliente */}
                      <div className="mt-3 pt-3 border-t border-purple-200 grid grid-cols-2 gap-2 text-xs font-bold">
                        {/* Bloque: Saldo Actual */}
                        <div className="bg-white rounded-lg p-2 border border-purple-100">
                          <p className="text-slate-400 uppercase">
                            Saldo Actual
                          </p>
                          <p
                            className={`text-base ${Number(cliente.saldoActual) < 0 ? "text-emerald-600" : "text-red-600"}`}
                          >
                            {Number(cliente.saldoActual) < 0
                              ? `A Favor: Q${Math.abs(Number(cliente.saldoActual)).toFixed(2)}`
                              : `Debe: Q${Number(cliente.saldoActual).toFixed(2)}`}
                          </p>
                        </div>

                        {/* Bloque: Nueva Deuda Final */}
                        <div className="bg-purple-600 rounded-lg p-2 text-white">
                          <p className="opacity-80 uppercase text-[10px]">
                            Nueva Deuda Final
                          </p>
                          <p className="text-base">
                            Q
                            {(Number(cliente.saldoActual) < 0
                              ? Math.max(
                                  0,
                                  Number(totalVenta) -
                                    Math.abs(Number(cliente.saldoActual)) -
                                    efectivoReal -
                                    depositoNum,
                                )
                              : Number(cliente.saldoActual) + creditoNum
                            ).toFixed(2)}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="bg-red-50 border-2 border-red-200 rounded-xl p-4">
                  <p className="text-sm text-red-600 font-bold">
                    ⛔ Selecciona un cliente
                  </p>
                </div>
              )}
            </div>
          )}

          {/* ── TAB: MIXTO ─────────────────────────────────────────────────── */}
          {tab === "MIXTO" && (
            <div className="space-y-4">
              {/* Efectivo */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">
                  💵 Efectivo
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={efectivoRecibido}
                  onChange={(e) => setEfectivoRecibido(e.target.value)}
                  placeholder="0.00"
                  className="w-full px-4 py-2 text-lg font-bold border-2 border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                />
              </div>

              {/* Depósito */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">
                  🏦 Depósito
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={montoDeposito}
                  onChange={(e) => setMontoDeposito(e.target.value)}
                  placeholder="0.00"
                  className="w-full px-4 py-2 text-lg font-bold border-2 border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                {depositoNum > 0 && (
                  <div className="mt-2 space-y-2">
                    <input
                      type="text"
                      value={referenciaDeposito}
                      onChange={(e) => setReferenciaDeposito(e.target.value)}
                      placeholder="Número de referencia"
                      className="w-full px-3 py-2 text-sm border-2 border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                    />
                    {!mostrarNuevoBanco ? (
                      <select
                        value={bancoDeposito}
                        onChange={(e) => {
                          if (e.target.value === "__NUEVO__") {
                            setMostrarNuevoBanco(true);
                            setBancoDeposito("");
                          } else {
                            setBancoDeposito(e.target.value);
                          }
                        }}
                        className="w-full px-3 py-2 text-sm border-2 border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Seleccionar banco...</option>
                        {bancosLista.map((b) => (
                          <option key={b.id} value={b.nombre}>
                            {b.nombre}
                          </option>
                        ))}
                        <option value="__NUEVO__">➕ Crear nuevo banco</option>
                      </select>
                    ) : (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={nuevoBancoNombre}
                          onChange={(e) => setNuevoBancoNombre(e.target.value)}
                          placeholder="Nombre del nuevo banco"
                          className="w-full px-3 py-2 text-sm border-2 border-blue-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={async () => {
                              if (!nuevoBancoNombre.trim()) return;
                              const res = await (
                                window as any
                              ).electronAPI?.crearBanco?.(
                                nuevoBancoNombre.trim(),
                              );
                              if (res?.success) {
                                setBancoDeposito(nuevoBancoNombre.trim());
                                setMostrarNuevoBanco(false);
                                setNuevoBancoNombre("");
                                const res2 = await (
                                  window as any
                                ).electronAPI?.obtenerBancos?.();
                                if (res2?.success)
                                  setBancosLista(res2.data || []);
                              }
                            }}
                            className="flex-1 bg-blue-600 text-white text-xs font-bold py-1.5 rounded hover:bg-blue-700"
                          >
                            ✅
                          </button>
                          <button
                            onClick={() => {
                              setMostrarNuevoBanco(false);
                              setNuevoBancoNombre("");
                            }}
                            className="flex-1 bg-slate-200 text-slate-700 text-xs font-bold py-1.5 rounded hover:bg-slate-300"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Crédito */}
              {cliente && (
                <div className="bg-purple-50 border-2 border-purple-200 rounded-xl p-4">
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      id="usarCreditoMixto"
                      checked={usarCredito || Number(cliente.saldoActual) < 0}
                      onChange={(e) => setUsarCredito(e.target.checked)}
                      disabled={Number(cliente.saldoActual) < 0}
                      className="w-5 h-5 accent-purple-600"
                    />
                    <label
                      htmlFor="usarCreditoMixto"
                      className="flex-1 cursor-pointer"
                    >
                      <span className="block text-sm font-bold text-purple-700 uppercase">
                        {Number(cliente.saldoActual) < 0
                          ? "🔄 Ajustar saldo y pasar a crédito"
                          : "📝 Asignar saldo a crédito"}
                      </span>
                      <span className="block text-xs text-purple-600">
                        {`Restante a crédito: Q${creditoNum.toFixed(2)}`}
                      </span>
                    </label>
                    <span className="text-2xl font-black text-purple-600">
                      Q{creditoNum.toFixed(2)}
                    </span>
                  </div>
                </div>
              )}

              {creditoSinCliente && (
                <div className="bg-red-50 border-2 border-red-200 rounded-xl p-3">
                  <p className="text-sm text-red-600 font-bold">
                    ⛔ Selecciona un cliente
                  </p>
                </div>
              )}
              {creditoConCF && (
                <div className="bg-red-50 border-2 border-red-200 rounded-xl p-3">
                  <p className="text-sm text-red-600 font-bold">
                    ⛔ No se puede otorgar crédito a Consumidor Final (CF).
                    Seleccione un cliente registrado.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* ── DESGLOSE FINAL ───────────────────────────────────────────── */}
          {(efectivoReal > 0 ||
            depositoNum > 0 ||
            creditoNum > 0 ||
            saldoFavorNum > 0 ||
            (tab === "CREDITO" && cliente)) && (
            <div className="bg-gradient-to-br from-slate-50 to-slate-100 p-4 rounded-2xl border-2 border-slate-200">
              <p className="text-[10px] font-black text-slate-400 uppercase mb-3">
                Desglose del Pago
              </p>
              <div className="space-y-2 text-sm">
                {saldoFavorNum > 0 && (
                  <div className="flex justify-between items-center">
                    <span className="text-slate-600 flex items-center gap-1">
                      💰 Saldo a Favor:
                    </span>
                    <span className="font-bold text-teal-600">
                      Q{saldoFavorNum.toFixed(2)}
                    </span>
                  </div>
                )}
                {efectivoReal > 0 && (
                  <div className="flex justify-between items-center">
                    <span className="text-slate-600 flex items-center gap-1">
                      💵 Efectivo:
                    </span>
                    <span className="font-bold text-emerald-600">
                      Q{efectivoReal.toFixed(2)}
                    </span>
                  </div>
                )}
                {depositoNum > 0 && (
                  <div className="space-y-0.5">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-600 flex items-center gap-1">
                        🏦 Depósito:
                      </span>
                      <span className="font-bold text-blue-600">
                        Q{depositoNum.toFixed(2)}
                      </span>
                    </div>
                    {referenciaDeposito && (
                      <p className="text-[10px] text-slate-500 pl-5">
                        Ref:{" "}
                        <span className="font-mono font-bold">
                          {referenciaDeposito}
                        </span>
                        {bancoDeposito && ` • ${bancoDeposito}`}
                      </p>
                    )}
                  </div>
                )}
                {(creditoNum > 0 || tab === "CREDITO") && cliente && (
                  <div className="flex justify-between items-center">
                    <span className="text-slate-600 flex items-center gap-1">
                      📝 Crédito:
                    </span>
                    <span className="font-bold text-purple-600">
                      Q
                      {(tab === "CREDITO" ? totalVenta : creditoNum).toFixed(2)}
                    </span>
                  </div>
                )}
                <div className="border-t-2 border-slate-300 pt-2 mt-2 flex justify-between items-center">
                  <span className="font-black text-slate-700">TOTAL:</span>
                  <span className="text-xl font-black text-slate-900">
                    Q
                    {tab === "CREDITO" && cliente
                      ? totalVenta.toFixed(2)
                      : (
                          efectivoReal +
                          depositoNum +
                          creditoNum +
                          saldoFavorNum
                        ).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ── ALERTA CONFIRMACIÓN ─────────────────────────────────────────── */}
        {mostrarConfirmacion && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center rounded-3xl z-10">
            <div className="bg-white rounded-2xl shadow-2xl p-6 mx-6 text-center">
              <p className="text-2xl mb-2">🛒</p>
              <p className="text-lg font-black text-slate-800 mb-1">
                ¿Confirmar venta?
              </p>
              <p className="text-sm text-slate-500 mb-5">
                Total:{" "}
                <span className="font-bold text-emerald-600">
                  Q{totalVenta.toFixed(2)}
                </span>
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setMostrarConfirmacion(false)}
                  className="flex-1 bg-white border-2 border-slate-300 text-slate-600 font-bold py-3 rounded-xl hover:bg-slate-100 transition-all"
                >
                  No
                </button>
                <button
                  onClick={handleConfirmarFinal}
                  disabled={procesandoVentaRef.current}
                  className="flex-[2] bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-black py-3 rounded-xl shadow-lg active:scale-95 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  ✅ Sí, realizar venta
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── FOOTER ──────────────────────────────────────────────────────── */}
        <div className="p-5 bg-slate-50 border-t border-slate-200 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 bg-white border-2 border-slate-300 text-slate-600 font-bold py-4 rounded-2xl hover:bg-slate-100 transition-all"
          >
            Cancelar
          </button>
          <button
            onClick={handleConfirmar}
            // El botón se deshabilita si falta algo o si hay depósito sin cliente
            disabled={!puedeConfirmar}
            className={`flex-[2] font-black py-4 rounded-2xl uppercase tracking-wide transition-all ${
              puedeConfirmar
                ? "bg-gradient-to-r from-emerald-500 to-emerald-600 text-white shadow-lg active:scale-95"
                : "bg-slate-200 text-slate-400 cursor-not-allowed"
            }`}
          >
            ✅ Confirmar Pago
          </button>
        </div>
      </div>
    </div>
  );
}
