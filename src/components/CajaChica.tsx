import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import PrintFormatModal from "./PrintFormatModal";

export default function CajaChica({ usuario }: { usuario: any }) {
  const [tab, setTab] = useState("actual");
  const [modalDetalleHistorial, setModalDetalleHistorial] = useState(false);
  const [detalleSeleccionado, setDetalleSeleccionado] = useState<any>(null);

  // Selector de formato de impresión
  const [selectorCorteVisible, setSelectorCorteVisible] = useState(false);
  const [datosReimpresion, setDatosReimpresion] = useState<any>(null);
  const [mostrarVentasHistorial, setMostrarVentasHistorial] = useState(false);
  const [mostrarAbonosHistorial, setMostrarAbonosHistorial] = useState(false);
  const [mostrarMovimientosHistorial, setMostrarMovimientosHistorial] =
    useState(false);
  const [cajaSesionActiva, setCajaSesionActiva] = useState(false);
  const [mostrarDetalleExtras, setMostrarDetalleExtras] = useState(false);
  const [cargandoCierre, setCargandoCierre] = useState(false);
  // 🔥 NUEVO: Confirmación de cierre de caja (no bloqueante)
  const [confirmaCierre, setConfirmaCierre] = useState(false);

  // 🔥 NUEVO: Toggle para tabla COMPLETA de movimientos (todos, no solo extras)
  const [mostrarMovimientosSesionCierre, setMostrarMovimientosSesionCierre] =
    useState(false);
  const [
    mostrarMovimientosTodosHistorial,
    setMostrarMovimientosTodosHistorial,
  ] = useState(false);

  // ESTADOS DE DATOS
  const [movimientos, setMovimientos] = useState<any[]>([]);
  const [resumen, setResumen] = useState<any>({
    apertura: 0,
    totalVentas: 0, // 🔥 NUEVO: Total real de ventas (venta.total)
    ventasEfectivo: 0,
    ventasDeposito: 0, // 🔥 DEBE EXISTIR
    ventasCredito: 0,
    ingresosExtras: 0,
    egresos: 0,
    egresosAnulaciones: 0, // 🔥 NUEVO: Anulaciones separadas
    saldoEnCaja: 0,
    depositosBancarios: 0, // 🔥 DEBE EXISTIR
  });
  const [historial, setHistorial] = useState<any[]>([]);

  const [ventasSesion, setVentasSesion] = useState<any[]>([]);
  const [mostrarDetalleVentas, setMostrarDetalleVentas] = useState(false);

  const [abonosSesion, setAbonosSesion] = useState<any[]>([]);
  const [mostrarDetalleAbonos, setMostrarDetalleAbonos] = useState(false);

  // MODALES
  const [modalAbierto, setModalAbierto] = useState(false);
  const [modalCierreAbierto, setModalCierreAbierto] = useState(false);

  // FORMULARIO MOVIMIENTOS
  const [tipoAccion, setTipoAccion] = useState("EGRESO");
  const [monto, setMonto] = useState("");
  const [descripcion, setDescripcion] = useState("");

  // 🔥 SOLUCIÓN 1: Toast notification
  const [notificacion, setNotificacion] = useState<string | null>(null);

  // 🔥 SOLUCIÓN 2: Modal de confirmación
  const [confirmacion, setConfirmacion] = useState<{
    visible: boolean;
    mensaje: string;
    onConfirm: () => void;
  }>({
    visible: false,
    mensaje: "",
    onConfirm: () => {},
  });

  // 🔥 SOLUCIÓN 3: Ref para el input de monto
  const inputMontoRef = useRef<HTMLInputElement>(null);
  const procesandoMovimientoRef = useRef(false); // 🛡️ Semáforo anti-doble-clic
  const procesandoCierreRef = useRef(false); // 🛡️ Semáforo anti-doble-cierre// 🛡️ NUEVO: Semáforo anti-doble-clic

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

  const cargarDatos = useCallback(async () => {
    const movs = await (window as any).electronAPI.obtenerMovimientosCaja();
    const res = await (window as any).electronAPI.obtenerResumenCaja();
    setMovimientos(movs);
    setResumen(res);

    // ✅ Obtener estado de caja aquí, dentro de la función async
    const estadoCaja = await (window as any).electronAPI.obtenerEstadoCaja();
    setCajaSesionActiva(estadoCaja?.abierta === true);

    const ventas = await (
      window as any
    ).electronAPI.obtenerVentasSesionActual();
    setVentasSesion(ventas);
    const abonos = await (
      window as any
    ).electronAPI.obtenerAbonosSesionActual();
    setAbonosSesion(abonos);
  }, []);

  const cargarHistorial = useCallback(async () => {
    const data = await (window as any).electronAPI.obtenerHistorialCierres();
    setHistorial(data);
  }, []);

  useEffect(() => {
    if (tab === "historial") {
      cargarHistorial();
    } else {
      cargarDatos();
    }
  }, [tab, cargarDatos, cargarHistorial]);

  const abrirModal = useCallback((tipo: string) => {
    setTipoAccion(tipo);
    setMonto("");
    setDescripcion(tipo === "APERTURA" ? "Apertura de Caja" : "");
    setModalAbierto(true);

    requestAnimationFrame(() => {
      inputMontoRef.current?.focus();
    });
  }, []);

  // 🔥 CORRECCIÓN: guardarMovimiento sin alert()
  // 🔥 CORRECCIÓN: guardarMovimiento sin alert()
  const guardarMovimiento = useCallback(
    async (e: any) => {
      e.preventDefault();
      // 🛡️ Barrera dura: useRef es síncrono, bloquea antes que el estado de React
      if (procesandoMovimientoRef.current) return;
      procesandoMovimientoRef.current = true;

      if (!monto || Number(monto) <= 0) {
        mostrarNotificacion("Ingrese un monto válido", "error");
        procesandoMovimientoRef.current = false;
        return;
      }

      let resultado;

      try {
        if (tipoAccion === "APERTURA") {
          resultado = await (window as any).electronAPI.abrirCaja({
            montoInicial: Number(monto),
            usuario: usuario ? usuario.nombre : "Desconocido",
            usuarioId: usuario?.id,
          });
        } else {
          resultado = await (window as any).electronAPI.crearMovimientoCaja({
            tipo: tipoAccion,
            monto: Number(monto),
            descripcion,
            usuarioId: usuario?.id,
          });
        }

        if (resultado.success) {
          setModalAbierto(false);
          await cargarDatos();
          mostrarNotificacion("✅ Movimiento registrado correctamente");
        } else {
          mostrarNotificacion("❌ Error: " + resultado.error, "error");
        }
      } finally {
        procesandoMovimientoRef.current = false; // 🛡️ Siempre desbloquear
      }
    },
    [monto, tipoAccion, usuario, descripcion, cargarDatos, mostrarNotificacion],
  );

  const iniciarCierre = useCallback(async () => {
    const ventas = await (
      window as any
    ).electronAPI.obtenerVentasSesionActual();
    setVentasSesion(ventas);
    setMostrarDetalleVentas(false);

    const abonos = await (
      window as any
    ).electronAPI.obtenerAbonosSesionActual();
    setAbonosSesion(abonos);
    setMostrarDetalleAbonos(false);
    setMostrarMovimientosSesionCierre(false); // 🔥 NUEVO: Reset toggle
    setConfirmaCierre(false); // 🔥 Reset confirmación

    setModalCierreAbierto(true);
  }, []);

  // 🔥 CORRECCIÓN: confirmarCierre sin confirm() ni alert()
  const confirmarCierre = useCallback(async () => {
    // 🛡️ PROTECCIÓN CRÍTICA: Un cierre de caja duplicado rompe la contabilidad
    if (procesandoCierreRef.current) return;
    procesandoCierreRef.current = true;
    setCargandoCierre(true);
    try {
      const nombreParaCierre = usuario ? usuario.nombre : "Desconocido";
      const datosParaGuardar = {
        usuarioCierre: nombreParaCierre,
        listaVentas: ventasSesion,
        listaAbonos: abonosSesion,
        listaMovimientos: movimientos,
        resumenCierre: resumen,
      };

      const res = await (window as any).electronAPI.guardarCierreDia(
        datosParaGuardar,
      );

      if (res.success) {
        setModalCierreAbierto(false);

        // ✅ CLAVE: marcar caja como cerrada ANTES de todo lo demás
        setCajaSesionActiva(false);

        // Limpieza de estado
        setResumen({
          apertura: 0,
          totalVentas: 0,
          ventasEfectivo: 0,
          ventasDeposito: 0,
          ventasCredito: 0,
          ingresosExtras: 0,
          egresos: 0,
          egresosAnulaciones: 0,
          saldoEnCaja: 0,
        });
        setMovimientos([]);
        setVentasSesion([]);
        setAbonosSesion([]);

        // Recargar datos desde el backend para sincronizar estado real
        await cargarDatos();

        // Mostrar selector de formato para imprimir corte
        mostrarConfirmacion(
          "Caja cerrada correctamente. ¿Deseas imprimir el comprobante?",
          () => {
            setDatosReimpresion(null);
            setSelectorCorteVisible(true);
          },
        );
      } else {
        mostrarNotificacion("❌ Error al cerrar caja: " + res.error, "error");
      }
    } catch (error: any) {
      mostrarNotificacion("❌ Error inesperado al cerrar caja", "error");
    } finally {
      procesandoCierreRef.current = false; // 🛡️ Siempre desbloquear
    }
    setCargandoCierre(false);
  }, [
    usuario,
    ventasSesion,
    abonosSesion,
    movimientos,
    resumen,
    mostrarConfirmacion,
    mostrarNotificacion,
  ]);

  // Y usar:
  const hayCajaAbierta = cajaSesionActiva;

  const movimientosExtrasSesion = movimientos.filter(
    (m) =>
      m.tipo !== "APERTURA" &&
      !(m.tipo === "INGRESO" && m.ventaId) &&
      !(m.descripcion && m.descripcion.toLowerCase().includes("venta")) &&
      !(m.descripcion && m.descripcion.toLowerCase().includes("abono")),
  );

  const verDetalleHistorial = useCallback(
    async (id: number) => {
      const resultado = await (
        window as any
      ).electronAPI.obtenerDetalleHistorial(id);
      if (resultado.success) {
        setDetalleSeleccionado(resultado.datos);
        setModalDetalleHistorial(true);
        setMostrarMovimientosTodosHistorial(false); // 🔥 NUEVO: Reset
        setMostrarVentasHistorial(false);
        setMostrarAbonosHistorial(false);
        setMostrarMovimientosHistorial(false);
      } else {
        mostrarNotificacion("❌ Error al cargar detalle", "error");
      }
    },
    [mostrarNotificacion],
  ); // 🔥 CAMBIO: Agregar dependencia

  // 🔥 NUEVO: Helper para generar descripción enriquecida de movimientos
  // Si el movimiento es de una venta con pago mixto, muestra el contexto completo
  const renderDescripcionMovimiento = useCallback((m: any) => {
    const desc = m.descripcion || "";
    const venta = m.venta || null;

    // Si tiene venta asociada y hay contexto de pago mixto
    if (venta && m.ventaId) {
      const totalVenta = Number(venta.total || 0);
      const pagoEf = Number(venta.pagoEfectivo || 0);
      const pagoDep = Number(venta.pagoDeposito || 0);
      const pagoCred = Number(venta.pagoCredito || 0);
      const saldoFavor = Number(venta.saldoFavorUsado || 0);
      const montoMov = Number(m.monto || 0);

      // Detectar si fue pago mixto (más de un método o usó saldo a favor)
      const metodos = [
        pagoEf > 0,
        pagoDep > 0,
        pagoCred > 0,
        saldoFavor > 0,
      ].filter(Boolean).length;
      const esMixto = metodos > 1 || (saldoFavor > 0 && montoMov < totalVenta);

      if (esMixto) {
        const partes: string[] = [];
        if (saldoFavor > 0)
          partes.push(`Saldo Favor: Q${saldoFavor.toFixed(2)}`);
        if (pagoEf > 0 && m.metodoPago === "DEPOSITO")
          partes.push(`Efectivo: Q${pagoEf.toFixed(2)}`);
        if (pagoDep > 0 && m.metodoPago === "EFECTIVO")
          partes.push(`Depósito: Q${pagoDep.toFixed(2)}`);
        if (pagoCred > 0) partes.push(`Crédito: Q${pagoCred.toFixed(2)}`);

        return (
          <div>
            <span className="font-bold text-slate-700">{desc}</span>
            {(totalVenta !== montoMov || partes.length > 0) && (
              <span className="block text-[9px] text-amber-600 mt-0.5 leading-tight">
                Total Venta: Q{totalVenta.toFixed(2)}
                {partes.length > 0 && ` | ${partes.join(" | ")}`}
              </span>
            )}
          </div>
        );
      }
    }

    return <span className="font-bold text-slate-700">{desc}</span>;
  }, []);

  // 🔥 NUEVO: Componente reutilizable para la tabla de TODOS los movimientos de la sesión
  const TablaMovimientosCompleta = useCallback(
    ({
      movs,
      accentColor = "slate",
    }: {
      movs: any[];
      accentColor?: string;
    }) => {
      if (!movs || movs.length === 0) {
        return (
          <div className="mt-2 bg-white rounded-xl border border-slate-200 p-4 text-center text-xs italic text-slate-400">
            No hay movimientos registrados.
          </div>
        );
      }

      const colorMap: Record<
        string,
        { header: string; headerText: string; divider: string; hoverBg: string }
      > = {
        slate: {
          header: "bg-slate-100",
          headerText: "text-slate-600",
          divider: "divide-slate-100",
          hoverBg: "hover:bg-slate-50/50",
        },
        indigo: {
          header: "bg-indigo-50",
          headerText: "text-indigo-600",
          divider: "divide-indigo-50",
          hoverBg: "hover:bg-indigo-50/30",
        },
      };
      const c = colorMap[accentColor] || colorMap.slate;

      return (
        <div className="mt-2 bg-white rounded-xl border border-slate-200 overflow-hidden animate-fade-in shadow-sm max-h-72 overflow-y-auto custom-scrollbar">
          <table className="w-full text-left text-xs text-slate-600">
            <thead
              className={`${c.header} ${c.headerText} uppercase sticky top-0 z-10`}
            >
              <tr>
                <th className="p-3 w-[70px]">Hora</th>
                <th className="p-3 w-[70px]">Tipo</th>
                <th className="p-3">Descripción</th>
                <th className="p-3 w-[90px]">Usuario</th>
                <th className="p-3 w-[60px] text-center">Método</th>
                <th className="p-3 w-[100px] text-right">Monto</th>
              </tr>
            </thead>
            <tbody className={`${c.divider} divide-y`}>
              {movs.map((m: any, index: number) => {
                const horaMov = m.fecha || m.createdAt;
                const horaStr = horaMov
                  ? new Date(horaMov).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : "--:--";

                const esApertura = m.tipo === "APERTURA";
                const esEgreso = m.tipo === "EGRESO";
                const esIngreso = m.tipo === "INGRESO";
                const descMov = (m.descripcion || m.nota || "").toLowerCase();
                const metodo =
                  m.metodoPago ||
                  (descMov.includes("depósito") || descMov.includes("deposito")
                    ? "DEPOSITO"
                    : "EFECTIVO");

                // Colores por tipo
                let tipoClasses =
                  "bg-slate-100 text-slate-500 border-slate-200";
                if (esApertura)
                  tipoClasses = "bg-amber-50 text-amber-600 border-amber-200";
                else if (esIngreso)
                  tipoClasses =
                    "bg-emerald-50 text-emerald-600 border-emerald-200";
                else if (esEgreso)
                  tipoClasses = "bg-red-50 text-red-600 border-red-200";

                // Color monto
                let montoColor = "text-slate-700";
                let montoPrefix = "";
                if (esApertura) {
                  montoColor = "text-amber-600";
                  montoPrefix = "+";
                } else if (esIngreso) {
                  montoColor = "text-emerald-600";
                  montoPrefix = "+";
                } else if (esEgreso) {
                  montoColor = "text-red-600";
                  montoPrefix = "-";
                }

                // Badge método de pago
                let metodoBadge = null;
                if (metodo === "DEPOSITO") {
                  metodoBadge = (
                    <span className="text-[8px] px-1 py-0.5 rounded font-bold bg-blue-50 text-blue-600 border border-blue-200">
                      🏦 DEP
                    </span>
                  );
                } else if (metodo === "EFECTIVO") {
                  metodoBadge = (
                    <span className="text-[8px] px-1 py-0.5 rounded font-bold bg-emerald-50 text-emerald-600 border border-emerald-200">
                      💵 EF
                    </span>
                  );
                } else {
                  metodoBadge = (
                    <span className="text-[8px] px-1 py-0.5 rounded font-bold bg-slate-50 text-slate-500 border border-slate-200">
                      {metodo}
                    </span>
                  );
                }

                return (
                  <tr
                    key={m.id || index}
                    className={`${c.hoverBg} transition-colors`}
                  >
                    <td className="p-3 font-mono text-slate-400 align-top text-[11px]">
                      {horaStr}
                    </td>
                    <td className="p-3 align-top">
                      <span
                        className={`text-[9px] px-1.5 py-0.5 rounded font-black border ${tipoClasses}`}
                      >
                        {m.tipo}
                      </span>
                    </td>
                    <td className="p-3 align-top">
                      {renderDescripcionMovimiento(m)}
                    </td>
                    <td className="p-3 align-top">
                      <span className="text-[10px] font-bold uppercase bg-slate-100 px-1.5 py-0.5 rounded text-slate-500 border border-slate-200">
                        {m.usuario?.nombre || m.usuario || "Sistema"}
                      </span>
                    </td>
                    <td className="p-3 align-top text-center">
                      {!esApertura && metodoBadge}
                    </td>
                    <td
                      className={`p-3 text-right font-bold align-top ${montoColor}`}
                    >
                      {montoPrefix}Q{Number(m.monto).toFixed(2)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      );
    },
    [renderDescripcionMovimiento],
  );

  // ═══════════════════════════════════════════════════════════════════
  // 🧮 CÁLCULO CONTABLE CENTRAL — reutilizado en cierre, historial e impresión
  // Separa flujo de efectivo REAL vs devengado (créditos, saldo a favor)
  // ═══════════════════════════════════════════════════════════════════
  const calcularResumenContable = useCallback(
    (ventas: any[], abonos: any[], movs: any[], datosResumen: any) => {
      const toCents = (v: any) => Math.round(Number(v || 0) * 100);
      const fromCents = (c: number) => Number((c / 100).toFixed(2));

      // ── 1. VENTAS (solo no anuladas) ──
      const ventasActivas = ventas.filter((v: any) => !v.anulada);
      const ventasAnuladas = ventas.filter((v: any) => v.anulada);
      let cVentasTotal = 0;
      let cVentasEfectivo = 0;
      let cVentasDeposito = 0;
      let cVentasCredito = 0;
      let cVentasSaldoFavor = 0;

      for (const v of ventasActivas) {
        cVentasTotal += toCents(v.total);
        cVentasEfectivo += toCents(v.pagoEfectivo);
        cVentasDeposito += toCents(v.pagoDeposito);
        cVentasCredito += toCents(v.pagoCredito);

        // Detectar saldo a favor consumido (abono con nota "saldo a favor")
        const abonosSF = (v.abonos || []).filter((a: any) => {
          const nota = (a.nota || "").toLowerCase();
          return (
            nota.includes("saldo a favor") || nota.includes("consumo de saldo")
          );
        });
        for (const a of abonosSF) cVentasSaldoFavor += toCents(a.monto);
      }

      // Fallback: inferir saldo a favor por diferencia aritmética
      if (cVentasSaldoFavor === 0) {
        for (const v of ventasActivas) {
          const dif =
            toCents(v.total) -
            toCents(v.pagoEfectivo) -
            toCents(v.pagoDeposito) -
            toCents(v.pagoCredito);
          if (dif > 1) cVentasSaldoFavor += dif;
        }
      }

      // ── 2. ABONOS (solo no anulados, sin saldo a favor) ──
      // ── 2. ABONOS (solo no anulados, sin saldo a favor) ──
      // 🔥 FIX: Excluir anticipos "Consumido en Venta" — son consumos internos,
      // no anulaciones reales. Su INGRESO ya quedó en caja (no se revirtió).
      const abonosAnulados = abonos.filter((a: any) => {
        if (!a.anulado) return false;
        const motivo = (a.motivoAnulacion || "").toLowerCase();
        return !motivo.includes("consumido en venta");
      });
      let cAbonosEfectivo = 0;
      let cAbonosDeposito = 0;
      for (const a of abonos) {
        if (a.anulado) continue;
        const desc = (a.descripcion || a.nota || "").toLowerCase();

        // 🔥 FIX BUG #4a: Excluir anticipos (saldo a favor, ventaId=null).
        // Estos ya son contabilizados por el loop de movimientos (sección 3)
        // como cIngresosExtraSaldoFavor o cIngresosExtraSaldoFavorDeposito.
        // Si los sumamos aquí TAMBIÉN se produce un doble conteo.
        if (a.ventaId === null) continue;

        const esConsumoSaldoFavor =
          (desc.includes("saldo a favor") ||
            desc.includes("consumo de saldo")) &&
          a.ventaId != null;
        if (esConsumoSaldoFavor) continue;

        // 🔥 FIX BUG #3: El modelo Abono NO tiene campo `metodoPago`.
        // Usar directamente pagoDeposito y pagoEfectivo (campos reales del schema).
        // Si pagoDeposito > 0 → bolsa depósitos. Si pagoEfectivo > 0 → bolsa efectivo.
        // Si ambos > 0 (abono mixto), distribuir cada parte a su bolsa correcta.
        const montoDeposito = Number(a.pagoDeposito || 0);
        const montoEfectivo = Number(a.pagoEfectivo || 0);

        if (montoDeposito > 0 && montoEfectivo === 0) {
          // Abono puro depósito
          cAbonosDeposito += toCents(a.monto);
        } else if (montoEfectivo > 0 && montoDeposito === 0) {
          // Abono puro efectivo
          cAbonosEfectivo += toCents(a.monto);
        } else if (montoDeposito > 0 && montoEfectivo > 0) {
          // Abono mixto: distribuir cada parte a su bolsa
          cAbonosDeposito += toCents(montoDeposito);
          cAbonosEfectivo += toCents(montoEfectivo);
        } else {
          // Fallback: sin campos numéricos, usar metodoPago derivado por el backend
          if (a.metodoPago === "DEPOSITO") {
            cAbonosDeposito += toCents(a.monto);
          } else {
            cAbonosEfectivo += toCents(a.monto);
          }
        }
      }

      // ── 3. MOVIMIENTOS EXTRAS — Separar egresos reales de anulaciones ──
      const cApertura = toCents(
        datosResumen.apertura ?? datosResumen.saldoInicial ?? 0,
      );

      // 🔥 FIX BUG #1: Calcular egresos DIRECTAMENTE desde la lista de movimientos.
      // NO depender del backend (datosResumen.egresos) porque filtraba
      // egresos de anulaciones y devolvía 0 cuando sí había egresos reales.
      let cEgresosReales = 0; // egresos manuales (gastos, retiros)
      let cEgresosAnulaciones = 0; // egresos por devolución de anulaciones (informativo)

      // Sub-clasificar ingresos extras por tipo (solo para desglose visual)
      let cIngresosExtraSaldoFavor = 0;
      let cIngresosExtraSaldoFavorDeposito = 0;
      let cIngresosExtraOtros = 0;
      // 🔥 FIX BUG #4b: Acumular egresos de anulación de depósitos por separado.
      // Los anticipos depósito anulados generan: INGRESO depósito + EGRESO depósito
      // con desc "ANULACIÓN". El EGRESO va a cEgresosAnulaciones (informativo), pero
      // el INGRESO ya sumó en cIngresosExtraSaldoFavorDeposito → bancario queda inflado.
      // Solución: restar los egresos de anulación de depósitos del bancario.
      let cEgresosAnulacionesDeposito = 0;

      const movsArray = Array.isArray(movs) ? movs : [];
      for (const m of movsArray) {
        const desc = (m.descripcion || "").toLowerCase();
        const montoC = toCents(m.monto);

        // 🔥 FIX BUG #2: Excluir APERTURA ANTES de cualquier clasificación.
        // El movimiento de apertura tiene tipo "INGRESO" y no tiene ventaId,
        // por lo que antes caía en la bolsa de ingresosExtra. La apertura
        // ya está contabilizada en cApertura — NUNCA debe sumarse de nuevo.
        if (m.tipo === "APERTURA") continue;
        const esAperturaPorDesc =
          desc.includes("apertura") && desc.includes("caja");
        if (esAperturaPorDesc) continue;

        if (m.tipo === "INGRESO") {
          const esVentaOAbono =
            m.ventaId || desc.includes("venta") || desc.includes("abono");
          if (!esVentaOAbono) {
            // Solo sumar al efectivo si el método de pago es EFECTIVO.
            // Los ingresos por DEPOSITO van a la conciliación bancaria.
            if (m.metodoPago === "DEPOSITO") {
              cIngresosExtraSaldoFavorDeposito += montoC;
            } else {
              if (
                desc.includes("saldo a favor") ||
                desc.includes("consumo de saldo")
              ) {
                cIngresosExtraSaldoFavor += montoC;
              } else {
                cIngresosExtraOtros += montoC;
              }
            }
          }
        }

        // 🔥 FIX BUG #1: Acumular TODOS los egresos desde movimientos.
        // Separar egresos manuales de egresos por anulación (solo informativo).
        if (m.tipo === "EGRESO") {
          const esAnulacion =
            desc.includes("anulación") ||
            desc.includes("anulacion") ||
            desc.includes("devolución") ||
            desc.includes("devolucion");
          if (esAnulacion) {
            // Egresos por devolución/anulación: informativo, NO restan del efectivo
            // porque el INGRESO original de esa venta/abono anulado ya fue excluido
            // al filtrar ventasActivas y abonosAnulados arriba.
            cEgresosAnulaciones += montoC;
            // 🔥 FIX BUG #4b (CORREGIDO): Solo restar del bancario si el egreso de
            // anulación es DEPOSITO Y corresponde a un ANTICIPO (ventaId nulo).
            // Los reversas de abonos-depósito a ventas (desc "abono") NO deben restarse
            // porque su INGRESO original nunca sumó en cIngresosExtraSaldoFavorDeposito
            // (fue bloqueado por el filtro esVentaOAbono). Restarlos sin haberlos sumado
            // producía un bancario negativo neto (−Q300 con AB02).
            const esReversoAnticipo = !desc.includes("abono") && !m.ventaId;
            if (m.metodoPago === "DEPOSITO" && esReversoAnticipo) {
              cEgresosAnulacionesDeposito += montoC;
            }
          } else {
            // Egresos manuales reales (gastos, retiros): SÍ restan del efectivo
            cEgresosReales += montoC;
          }
        }
      }

      // 🔥 FIX BUG #2 FRONTEND: El frontend ya calculó correctamente los ingresos
      // extras desde los movimientos (excluyendo apertura). NO usar el valor del
      // backend como fallback porque puede contener la apertura incorrectamente.
      // Si el frontend calculó 0, es porque realmente no hay ingresos extras.
      const cIngresosExtraTotal =
        cIngresosExtraSaldoFavor + cIngresosExtraOtros;

      // ── 4. AUDITORÍA: Totales de anulaciones (INFORMATIVO, no afecta cálculo) ──
      let cAnulVentasEfectivo = 0;
      let cAnulVentasDeposito = 0;
      let cAnulAbonosEfectivo = 0;
      let cAnulAbonosDeposito = 0;

      for (const v of ventasAnuladas) {
        cAnulVentasEfectivo += toCents(v.pagoEfectivo);
        cAnulVentasDeposito += toCents(v.pagoDeposito);
      }
      for (const a of abonosAnulados) {
        // 🔥 FIX BUG #5: El modelo Abono NO tiene campo metodoPago.
        // Igual que en la sección 2, usar pagoDeposito y pagoEfectivo directamente.
        const montoDepAnul = Number(a.pagoDeposito || 0);
        const montoEfAnul = Number(a.pagoEfectivo || 0);
        if (montoDepAnul > 0) {
          cAnulAbonosDeposito += toCents(montoDepAnul);
        }
        if (montoEfAnul > 0) {
          cAnulAbonosEfectivo += toCents(montoEfAnul);
        }
      }

      // ── 5. CÁLCULOS FINALES ──
      // 🔥 FIX BUG #1: Usar cEgresosReales (calculado desde movimientos)
      // en lugar de cEgresos del backend. Los egresos de anulaciones NO restan
      // porque el ingreso original ya fue excluido en las secciones 1 y 2.
      const cEfectivoEsperado =
        cApertura +
        cVentasEfectivo +
        cAbonosEfectivo +
        cIngresosExtraTotal -
        cEgresosReales;
      const cTotalBancario =
        cVentasDeposito +
        cAbonosDeposito +
        // 🔥 FIX BUG #4b: Restar los egresos de anulación de depósitos para netear
        // los anticipos depósito que fueron anulados (INGRESO - EGRESO = 0).
        (cIngresosExtraSaldoFavorDeposito - cEgresosAnulacionesDeposito);

      return {
        apertura: fromCents(cApertura),
        ventasEfectivo: fromCents(cVentasEfectivo),
        abonosEfectivo: fromCents(cAbonosEfectivo),
        ingresosExtra: fromCents(cIngresosExtraTotal),
        ingresosExtraSaldoFavor: fromCents(cIngresosExtraSaldoFavor),
        ingresosExtraOtros: fromCents(cIngresosExtraOtros),
        egresos: fromCents(cEgresosReales), // 🔥 FIX BUG #1: egresos reales
        egresosAnulaciones: fromCents(cEgresosAnulaciones), // informativo
        efectivoEsperado: fromCents(cEfectivoEsperado),
        ventasDeposito: fromCents(cVentasDeposito),
        abonosDeposito: fromCents(cAbonosDeposito),
        totalBancario: fromCents(cTotalBancario),
        creditoOtorgado: fromCents(cVentasCredito),
        saldoFavorAplicado: fromCents(cVentasSaldoFavor),
        ventasBrutas: fromCents(cVentasTotal),
        totalVentasActivas: ventasActivas.length,
        totalVentasAnuladas: ventasAnuladas.length,
        anulVentasEfectivo: fromCents(cAnulVentasEfectivo),
        anulVentasDeposito: fromCents(cAnulVentasDeposito),
        anulAbonosEfectivo: fromCents(cAnulAbonosEfectivo),
        anulAbonosDeposito: fromCents(cAnulAbonosDeposito),
        totalAbonosAnulados: abonosAnulados.length,
      };
    },
    [],
  );

  // Resumen para SESIÓN ACTUAL (modal de cierre + cards)
  const resumenCierre = useMemo(
    () =>
      calcularResumenContable(ventasSesion, abonosSesion, movimientos, resumen),
    [ventasSesion, abonosSesion, movimientos, resumen, calcularResumenContable],
  );

  // Resumen para DETALLE HISTORIAL — usa valores precalculados por el backend.
  // El backend (obtener-detalle-historial) clasifica todo desde MovimientoCaja:
  //   ventasEfectivo = ventas directas + abonos FIFO + abonos directos (todo el efectivo real)
  //   abonosEfectivo = 0 (ya incluido en ventasEfectivo, evita doble conteo)
  //   ingresosExtras = anticipos/carga saldo/otros (sin ventas ni abonos)
  // El frontend solo mapea esos valores al formato que espera ResumenContableBlock.
  const resumenHistorial = useMemo(() => {
    if (!detalleSeleccionado) return null;
    const d = detalleSeleccionado;
    const ventasEfectivo = Number(d.ventasEfectivo || 0);
    const abonosEfectivo = Number(d.abonosEfectivo || 0);
    const ingresosExtras = Number(d.ingresosExtras || 0);
    const egresos = Number(d.egresos || 0);
    const ventasDeposito = Number(d.ventasDeposito || 0);
    const abonosDeposito = Number(d.abonosDeposito || 0);
    const apertura = Number(d.saldoInicial || 0);
    const efectivoEsperado = Number(d.saldoFinal || 0);

    // Calcular auditoría desde las listas
    const listaVentas = d.listaVentas || [];
    const listaAbonos = d.listaAbonos || [];
    const ventasAnuladas = listaVentas.filter((v: any) => v.anulada);
    const abonosAnulados = listaAbonos.filter((a: any) => {
      if (!a.anulado) return false;
      const motivo = (a.motivoAnulacion || "").toLowerCase();
      return !motivo.includes("consumido en venta");
    });
    let anulVentasEfectivo = 0,
      anulVentasDeposito = 0;
    let anulAbonosEfectivo = 0,
      anulAbonosDeposito = 0;
    for (const v of ventasAnuladas) {
      anulVentasEfectivo += Number(v.pagoEfectivo || 0);
      anulVentasDeposito += Number(v.pagoDeposito || 0);
    }
    for (const a of abonosAnulados) {
      anulAbonosEfectivo += Number(a.pagoEfectivo || 0);
      anulAbonosDeposito += Number(a.pagoDeposito || 0);
    }

    return {
      apertura,
      ventasEfectivo,
      abonosEfectivo,
      ingresosExtra: ingresosExtras,
      ingresosExtraSaldoFavor: 0,
      ingresosExtraOtros: ingresosExtras,
      egresos,
      egresosAnulaciones: Number(d.egresosAnulaciones || 0),
      efectivoEsperado,
      ventasDeposito,
      abonosDeposito,
      totalBancario: Number(d.totalBancario || ventasDeposito + abonosDeposito),
      creditoOtorgado: Number(d.ventasCredito || 0),
      saldoFavorAplicado: Number(d.saldoFavorAplicado || 0),
      ventasBrutas: Number(d.ventasBrutas || 0),
      totalVentasActivas: Number(d.totalVentasActivas || 0),
      totalVentasAnuladas: ventasAnuladas.length,
      totalAbonosAnulados: abonosAnulados.length,
      anulVentasEfectivo,
      anulVentasDeposito,
      anulAbonosEfectivo,
      anulAbonosDeposito,
    };
  }, [detalleSeleccionado]);

  const handleReimprimirTicket = useCallback(() => {
    if (detalleSeleccionado && resumenHistorial) {
      const datosHistorialParaImpresion = {
        id: detalleSeleccionado.id,
        fechaInicio: detalleSeleccionado.fechaInicio,
        fechaFin: detalleSeleccionado.fechaFin,
        usuario: detalleSeleccionado.usuario,
        saldoInicial: resumenHistorial.apertura,
        ventasEfectivo: resumenHistorial.ventasEfectivo,
        ventasDeposito: resumenHistorial.ventasDeposito,
        ventasCredito: resumenHistorial.creditoOtorgado,
        abonosEfectivo: resumenHistorial.abonosEfectivo,
        abonosDeposito: resumenHistorial.abonosDeposito,
        ingresosExtras: resumenHistorial.ingresosExtra,
        egresos: resumenHistorial.egresos,
        egresosAnulaciones: resumenHistorial.egresosAnulaciones, // 🔥 NUEVO
        saldoFinal: resumenHistorial.efectivoEsperado,
        saldoFavorAplicado: resumenHistorial.saldoFavorAplicado,
        totalBancario: resumenHistorial.totalBancario,
        ventasBrutas: resumenHistorial.ventasBrutas,
        totalVentasActivas: resumenHistorial.totalVentasActivas,
        listaVentas: detalleSeleccionado.listaVentas || [],
        listaAbonos: detalleSeleccionado.listaAbonos || [],
        listaMovimientos: detalleSeleccionado.movimientos || [],
      };
      setDatosReimpresion(datosHistorialParaImpresion);
      setSelectorCorteVisible(true);
    }
  }, [detalleSeleccionado, resumenHistorial]);

  // ═══════════════════════════════════════════════════════════════════
  // 🧾 BLOQUE JSX REUTILIZABLE — Resumen tipo ticket de auditoría
  // ═══════════════════════════════════════════════════════════════════
  const ResumenContableBlock = useCallback(({ datos }: { datos: any }) => {
    if (!datos) return null;

    // Calcular total anulaciones para la sección de auditoría
    const totalAnulVentas =
      (datos.anulVentasEfectivo || 0) + (datos.anulVentasDeposito || 0);
    const totalAnulAbonos =
      (datos.anulAbonosEfectivo || 0) + (datos.anulAbonosDeposito || 0);
    const hayAnulaciones =
      datos.totalVentasAnuladas > 0 || datos.totalAbonosAnulados > 0;

    return (
      <div className="bg-white border-2 border-slate-300 rounded-2xl overflow-hidden shadow-md">
        <div className="bg-slate-800 px-5 py-3 flex items-center justify-between">
          <span className="text-white text-xs font-black uppercase tracking-widest">
            🧾 Resumen General de Cierre
          </span>
          <span className="text-slate-400 text-[10px] font-mono">
            {new Date().toLocaleDateString("es-GT", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}
          </span>
        </div>
        <div className="p-5 space-y-4 font-mono text-sm">
          {/* ═══ SECCIÓN A: RESUMEN DE FLUJO (EFECTIVO REAL) ═══ */}
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-emerald-600 mb-2 font-sans flex items-center gap-1">
              <span className="bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded text-[9px] border border-emerald-200">
                A
              </span>
              Efectivo Físico Esperado
              <span className="text-[8px] text-emerald-400 font-normal ml-1">
                (Flujo Real)
              </span>
            </p>
            <div className="space-y-1.5 pl-1">
              <div className="flex justify-between text-slate-600">
                <span>(+) Apertura de Caja</span>
                <span className="font-bold">Q{datos.apertura.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-emerald-700">
                <span>(+) Ventas en Efectivo</span>
                <span className="font-bold">
                  Q{datos.ventasEfectivo.toFixed(2)}
                </span>
              </div>
              {datos.abonosEfectivo > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>(+) Abonos en Efectivo</span>
                  <span className="font-bold">
                    Q{datos.abonosEfectivo.toFixed(2)}
                  </span>
                </div>
              )}
              {datos.ingresosExtra > 0 && (
                <div>
                  <div className="flex justify-between text-emerald-600">
                    <span>(+) Ingresos Extras</span>
                    <span className="font-bold">
                      Q{datos.ingresosExtra.toFixed(2)}
                    </span>
                  </div>
                  {/* 🔥 NUEVO: Desglose de ingresos extras */}
                  {(datos.ingresosExtraSaldoFavor > 0 ||
                    datos.ingresosExtraOtros > 0) && (
                    <div className="pl-4 mt-1 space-y-0.5">
                      {datos.ingresosExtraSaldoFavor > 0 && (
                        <div className="flex justify-between text-teal-500 text-[11px]">
                          <span className="font-sans">
                            ↳ Saldo a Favor de Clientes
                          </span>
                          <span className="font-bold">
                            Q{datos.ingresosExtraSaldoFavor.toFixed(2)}
                          </span>
                        </div>
                      )}
                      {datos.ingresosExtraOtros > 0 && (
                        <div className="flex justify-between text-emerald-500 text-[11px]">
                          <span className="font-sans">
                            ↳ Otros Ingresos a Caja
                          </span>
                          <span className="font-bold">
                            Q{datos.ingresosExtraOtros.toFixed(2)}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
              {datos.egresos > 0 && (
                <div className="flex justify-between text-red-600">
                  <span>(-) Gastos / Retiros</span>
                  <span className="font-bold">
                    -Q{datos.egresos.toFixed(2)}
                  </span>
                </div>
              )}
            </div>
            <div className="border-t-2 border-dashed border-slate-300 mt-2 pt-2 flex justify-between items-center">
              <span className="font-black text-slate-800 text-sm font-sans uppercase">
                💵 Debe haber en caja
              </span>
              <span className="font-black text-xl text-emerald-700 bg-emerald-50 px-3 py-1 rounded-lg border border-emerald-200">
                Q{datos.efectivoEsperado.toFixed(2)}
              </span>
            </div>
          </div>

          {/* ═══ SECCIÓN B: INGRESOS BANCARIOS ═══ */}
          {datos.totalBancario > 0 && (
            <div className="border-t border-slate-200 pt-3">
              <p className="text-[10px] font-black uppercase tracking-widest text-blue-500 mb-2 font-sans flex items-center gap-1">
                <span className="bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded text-[9px] border border-blue-200">
                  B
                </span>
                Ingresos Bancarios
                <span className="text-[8px] text-blue-400 font-normal ml-1">
                  (No afecta caja)
                </span>
              </p>
              <div className="space-y-1.5 pl-1">
                <div className="flex justify-between text-blue-700">
                  <span>(+) Ventas por Depósito</span>
                  <span className="font-bold">
                    Q{datos.ventasDeposito.toFixed(2)}
                  </span>
                </div>
                {datos.abonosDeposito > 0 && (
                  <div className="flex justify-between text-blue-600">
                    <span>(+) Abonos por Depósito</span>
                    <span className="font-bold">
                      Q{datos.abonosDeposito.toFixed(2)}
                    </span>
                  </div>
                )}
              </div>
              <div className="border-t border-dashed border-blue-200 mt-2 pt-2 flex justify-between items-center">
                <span className="font-black text-blue-800 text-xs font-sans uppercase">
                  🏦 Total Depósitos (Conciliación)
                </span>
                <span className="font-black text-lg text-blue-700 bg-blue-50 px-3 py-1 rounded-lg border border-blue-200">
                  Q{datos.totalBancario.toFixed(2)}
                </span>
              </div>
            </div>
          )}

          {/* ═══ SECCIÓN C: DEVENGADO ═══ */}
          {(datos.saldoFavorAplicado > 0 || datos.creditoOtorgado > 0) && (
            <div className="border-t border-slate-200 pt-3">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 font-sans flex items-center gap-1">
                <span className="bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded text-[9px] border border-slate-300">
                  C
                </span>
                Devengado — Sin flujo de dinero hoy
              </p>
              <div className="space-y-1.5 pl-1">
                {datos.saldoFavorAplicado > 0 && (
                  <div className="flex justify-between text-teal-700">
                    <span>
                      <span className="text-teal-500">●</span> Saldo a Favor
                      Aplicado
                      <span className="text-[9px] text-teal-500 ml-1 font-sans">
                        (dinero del pasado)
                      </span>
                    </span>
                    <span className="font-bold">
                      Q{datos.saldoFavorAplicado.toFixed(2)}
                    </span>
                  </div>
                )}
                {datos.creditoOtorgado > 0 && (
                  <div className="flex justify-between text-purple-700">
                    <span>
                      <span className="text-purple-500">●</span> Crédito
                      Otorgado
                      <span className="text-[9px] text-purple-500 ml-1 font-sans">
                        (pendiente de cobro)
                      </span>
                    </span>
                    <span className="font-bold">
                      Q{datos.creditoOtorgado.toFixed(2)}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ═══ SECCIÓN D: AUDITORÍA — ANULACIONES (INFORMATIVO) ═══ */}
          {hayAnulaciones && (
            <div className="border-t-2 border-orange-200 pt-3">
              <p className="text-[10px] font-black uppercase tracking-widest text-orange-500 mb-2 font-sans flex items-center gap-1">
                <span className="bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded text-[9px] border border-orange-200">
                  D
                </span>
                Auditoría — Anulaciones
                <span className="text-[8px] text-orange-400 font-normal ml-1">
                  (NO afecta el cálculo de caja)
                </span>
              </p>
              <div className="bg-orange-50 rounded-xl p-3 space-y-1.5 border border-orange-100">
                {datos.totalVentasAnuladas > 0 && (
                  <div className="flex justify-between text-orange-700 text-xs">
                    <span className="font-sans">
                      ⊘ Ventas anuladas ({datos.totalVentasAnuladas})
                    </span>
                    <span className="font-bold">
                      Q{totalAnulVentas.toFixed(2)}
                    </span>
                  </div>
                )}
                {(datos.anulVentasEfectivo || 0) > 0 && (
                  <div className="flex justify-between text-orange-600 text-[11px] pl-3">
                    <span className="font-sans">↳ Efectivo revertido</span>
                    <span className="font-bold">
                      Q{datos.anulVentasEfectivo.toFixed(2)}
                    </span>
                  </div>
                )}
                {(datos.anulVentasDeposito || 0) > 0 && (
                  <div className="flex justify-between text-orange-600 text-[11px] pl-3">
                    <span className="font-sans">↳ Depósito revertido</span>
                    <span className="font-bold">
                      Q{datos.anulVentasDeposito.toFixed(2)}
                    </span>
                  </div>
                )}
                {datos.totalAbonosAnulados > 0 && (
                  <div className="flex justify-between text-orange-700 text-xs">
                    <span className="font-sans">
                      ⊘ Abonos anulados ({datos.totalAbonosAnulados})
                    </span>
                    <span className="font-bold">
                      Q{totalAnulAbonos.toFixed(2)}
                    </span>
                  </div>
                )}
                {(datos.anulAbonosEfectivo || 0) > 0 && (
                  <div className="flex justify-between text-orange-600 text-[11px] pl-3">
                    <span className="font-sans">↳ Efectivo revertido</span>
                    <span className="font-bold">
                      Q{datos.anulAbonosEfectivo.toFixed(2)}
                    </span>
                  </div>
                )}
                {(datos.anulAbonosDeposito || 0) > 0 && (
                  <div className="flex justify-between text-orange-600 text-[11px] pl-3">
                    <span className="font-sans">↳ Depósito revertido</span>
                    <span className="font-bold">
                      Q{datos.anulAbonosDeposito.toFixed(2)}
                    </span>
                  </div>
                )}
                <div className="border-t border-orange-200 mt-1 pt-1">
                  <p className="text-[9px] text-orange-400 font-sans text-center italic">
                    Estos montos ya están excluidos del flujo real. Se muestran
                    solo para control.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ═══ SECCIÓN E: RESUMEN OPERATIVO ═══ */}
          <div className="border-t-2 border-slate-300 pt-3">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 font-sans flex items-center gap-1">
              <span className="bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded text-[9px] border border-slate-300">
                {hayAnulaciones ? "E" : "D"}
              </span>
              Resumen Operativo del Turno
            </p>
            <div className="bg-slate-50 rounded-xl p-3 space-y-1.5">
              <div className="flex justify-between text-slate-800">
                <span className="font-sans font-bold text-xs">
                  Ventas Totales del Día
                </span>
                <span className="font-black text-lg">
                  Q{datos.ventasBrutas.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-slate-500 text-xs">
                <span className="font-sans">Transacciones realizadas</span>
                <span>
                  {datos.totalVentasActivas} venta
                  {datos.totalVentasActivas !== 1 ? "s" : ""}
                </span>
              </div>
              <div className="flex gap-3 text-[10px] flex-wrap">
                {datos.ventasEfectivo > 0 && (
                  <span className="text-emerald-600 font-bold">
                    💵 Efvo: Q{datos.ventasEfectivo.toFixed(2)}
                  </span>
                )}
                {datos.ventasDeposito > 0 && (
                  <span className="text-blue-600 font-bold">
                    🏦 Dep: Q{datos.ventasDeposito.toFixed(2)}
                  </span>
                )}
                {datos.creditoOtorgado > 0 && (
                  <span className="text-purple-600 font-bold">
                    📝 Créd: Q{datos.creditoOtorgado.toFixed(2)}
                  </span>
                )}
              </div>
              {datos.totalVentasAnuladas > 0 && (
                <div className="flex justify-between text-red-500 text-xs">
                  <span className="font-sans">Ventas anuladas</span>
                  <span>{datos.totalVentasAnuladas}</span>
                </div>
              )}
              {datos.totalAbonosAnulados > 0 && (
                <div className="flex justify-between text-red-500 text-xs">
                  <span className="font-sans">Abonos anulados</span>
                  <span>{datos.totalAbonosAnulados}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }, []);

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* 🔥 TOAST DE NOTIFICACIÓN */}
      {notificacion && (
        <div className="fixed top-4 right-4 bg-slate-800 text-white px-6 py-4 rounded-xl shadow-2xl z-[100] animate-slide-in border border-slate-600">
          <div className="flex items-center gap-3">
            <span className="text-2xl">
              {notificacion.includes("❌") ? "❌" : "✅"}
            </span>
            <p className="font-bold">{notificacion}</p>
          </div>
        </div>
      )}

      {/* 🔥 MODAL DE CONFIRMACIÓN */}
      {confirmacion.visible && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <div className="bg-white p-8 rounded-3xl shadow-2xl max-w-md w-full border-2 border-slate-200 animate-scale-in">
            <div className="text-center mb-6">
              <div className="text-6xl mb-4">✅</div>
              <h3 className="text-xl font-black text-slate-800 mb-2">
                {confirmacion.mensaje}
              </h3>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  confirmacion.onConfirm();
                  setConfirmacion({ ...confirmacion, visible: false });
                }}
                className="flex-1 bg-slate-800 text-white font-bold py-3 px-6 rounded-xl hover:bg-slate-700 transition-colors"
              >
                Sí, Imprimir
              </button>
              <button
                onClick={() =>
                  setConfirmacion({ ...confirmacion, visible: false })
                }
                className="flex-1 bg-slate-200 text-slate-700 font-bold py-3 px-6 rounded-xl hover:bg-slate-300 transition-colors"
              >
                No
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ENCABEZADO */}
      <div className="mb-6">
        <h1 className="text-4xl font-black text-slate-800 uppercase tracking-tight mb-1">
          💰 Caja Chica
        </h1>
        <p className="text-slate-500">Control de ingresos, egresos y turnos</p>
      </div>

      {/* TABS */}
      <div className="mb-6 flex gap-2 bg-slate-100 p-1 rounded-xl border border-slate-200 shadow-inner">
        <button
          onClick={() => setTab("actual")}
          className={`flex-1 py-3 px-6 rounded-lg font-bold text-sm uppercase tracking-wide transition-all ${
            tab === "actual"
              ? "bg-white text-slate-800 shadow-md"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          📊 Sesión Actual
        </button>
        <button
          onClick={() => setTab("historial")}
          className={`flex-1 py-3 px-6 rounded-lg font-bold text-sm uppercase tracking-wide transition-all ${
            tab === "historial"
              ? "bg-white text-slate-800 shadow-md"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          📜 Historial de Cierres
        </button>
      </div>

      {/* SESIÓN ACTUAL */}
      {tab === "actual" && (
        <div>
          {!hayCajaAbierta ? (
            <div className="bg-gradient-to-br from-slate-50 to-slate-100 border-2 border-dashed border-slate-300 rounded-3xl p-12 text-center">
              <div className="text-8xl mb-6">🔐</div>
              <h2 className="text-3xl font-black text-slate-800 mb-4">
                Caja Cerrada
              </h2>
              <p className="text-slate-600 mb-8 max-w-md mx-auto">
                No hay una sesión activa. Haz clic en el botón de abajo para
                registrar la apertura de caja.
              </p>
              <button
                onClick={() => abrirModal("APERTURA")}
                className="bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-black py-4 px-10 rounded-2xl hover:from-emerald-600 hover:to-emerald-700 transition-all transform active:scale-95 text-lg uppercase tracking-wide shadow-lg"
              >
                💵 Abrir Caja
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* RESUMEN FINANCIERO */}
              {/* RESUMEN FINANCIERO CON SEPARACIÓN DE MÉTODOS */}
              <div className="bg-gradient-to-br from-slate-50 to-slate-100 p-8 rounded-3xl border-2 border-slate-200 shadow-xl">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                    <p className="text-slate-500 text-xs font-bold uppercase mb-2">
                      Apertura
                    </p>
                    <p className="text-3xl font-black text-slate-700">
                      Q{resumenCierre.apertura.toFixed(2)}
                    </p>
                  </div>

                  {/* Total Ventas Real */}
                  <div className="bg-white p-6 rounded-2xl border-2 border-indigo-200 shadow-sm">
                    <p className="text-indigo-600 text-xs font-bold uppercase mb-2">
                      🧾 Ventas Totales
                    </p>
                    <p className="text-3xl font-black text-indigo-700">
                      Q{resumenCierre.ventasBrutas.toFixed(2)}
                    </p>
                    <p className="text-[10px] text-indigo-400 mt-1">
                      ({resumenCierre.totalVentasActivas} transacciones)
                    </p>
                  </div>

                  <div className="bg-white p-6 rounded-2xl border border-emerald-200 shadow-sm">
                    <p className="text-emerald-600 text-xs font-bold uppercase mb-2">
                      💵 Efectivo (Ventas + Abonos)
                    </p>
                    <p className="text-3xl font-black text-emerald-600">
                      Q
                      {(
                        resumenCierre.ventasEfectivo +
                        resumenCierre.abonosEfectivo
                      ).toFixed(2)}
                    </p>
                    <p className="text-[10px] text-emerald-400 mt-1">
                      Ventas efvo: Q{resumenCierre.ventasEfectivo.toFixed(2)}
                      {resumenCierre.abonosEfectivo > 0 && (
                        <>
                          {" "}
                          + Abonos efvo: Q
                          {resumenCierre.abonosEfectivo.toFixed(2)}
                        </>
                      )}
                    </p>
                    {resumenCierre.abonosDeposito > 0 && (
                      <p className="text-[10px] text-blue-400 mt-0.5">
                        (Abonos depósito: Q
                        {resumenCierre.abonosDeposito.toFixed(2)} → en
                        Depósitos)
                      </p>
                    )}
                  </div>

                  {/* Depósitos */}
                  <div className="bg-white p-6 rounded-2xl border border-blue-200 shadow-sm">
                    <p className="text-blue-600 text-xs font-bold uppercase mb-2">
                      🏦 Depósitos
                    </p>
                    <p className="text-3xl font-black text-blue-600">
                      Q{resumenCierre.totalBancario.toFixed(2)}
                    </p>
                    <p className="text-[10px] text-blue-400 mt-1">
                      Ventas: Q{resumenCierre.ventasDeposito.toFixed(2)}
                      {resumenCierre.abonosDeposito > 0 && (
                        <>
                          {" "}
                          + Abonos: Q{resumenCierre.abonosDeposito.toFixed(2)}
                        </>
                      )}
                    </p>
                    <p className="text-[10px] text-blue-300 mt-0.5">
                      (Conciliación bancaria)
                    </p>
                  </div>

                  <div className="bg-white p-6 rounded-2xl border border-purple-200 shadow-sm">
                    <p className="text-purple-600 text-xs font-bold uppercase mb-2">
                      📝 Créditos
                    </p>
                    <p className="text-3xl font-black text-purple-600">
                      Q{resumenCierre.creditoOtorgado.toFixed(2)}
                    </p>
                  </div>

                  <div className="bg-white p-6 rounded-2xl border border-emerald-200 shadow-sm">
                    <p className="text-emerald-600 text-xs font-bold uppercase mb-2">
                      Ingresos Extra
                    </p>
                    <p className="text-3xl font-black text-emerald-600">
                      Q{resumenCierre.ingresosExtra.toFixed(2)}
                    </p>
                  </div>

                  <div className="bg-white p-6 rounded-2xl border border-red-200 shadow-sm">
                    <p className="text-red-600 text-xs font-bold uppercase mb-2">
                      Egresos
                    </p>
                    <p className="text-3xl font-black text-red-600">
                      -Q{resumenCierre.egresos.toFixed(2)}
                    </p>
                  </div>

                  {/* Saldo en caja SOLO efectivo — usa resumenCierre para consistencia */}
                  <div className="bg-gradient-to-br from-slate-800 to-slate-900 p-6 rounded-2xl shadow-lg col-span-2">
                    <p className="text-slate-300 text-xs font-bold uppercase mb-2">
                      💰 Efectivo en Caja
                    </p>
                    <p className="text-4xl font-black text-white">
                      Q{resumenCierre.efectivoEsperado.toFixed(2)}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-1">
                      (Solo efectivo físico)
                    </p>
                  </div>
                </div>

                {/* Nota informativa sobre depósitos */}
                {resumenCierre.totalBancario > 0 && (
                  <div className="mt-4 bg-blue-50 border-2 border-blue-200 rounded-xl p-4">
                    <p className="text-sm text-blue-700 font-bold">
                      ℹ️ Los depósitos bancarios (Q
                      {resumenCierre.totalBancario.toFixed(2)}) no suman al
                      efectivo físico de caja.
                    </p>
                    <p className="text-xs text-blue-600 mt-1">
                      Verifica que el total depositado coincida con tus
                      comprobantes bancarios.
                    </p>
                  </div>
                )}
              </div>

              {/* BOTONES DE ACCIONES */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <button
                  onClick={() => abrirModal("INGRESO")}
                  className="bg-emerald-500 text-white font-bold py-4 rounded-2xl hover:bg-emerald-600 transition-all transform active:scale-95 shadow-lg border-2 border-emerald-600 uppercase tracking-wide"
                >
                  ➕ Registrar Ingreso
                </button>

                <button
                  onClick={() => abrirModal("EGRESO")}
                  className="bg-red-500 text-white font-bold py-4 rounded-2xl hover:bg-red-600 transition-all transform active:scale-95 shadow-lg border-2 border-red-600 uppercase tracking-wide"
                >
                  ➖ Registrar Egreso
                </button>

                <button
                  onClick={iniciarCierre}
                  className="bg-gradient-to-r from-slate-700 to-slate-900 text-white font-black py-4 rounded-2xl hover:from-slate-800 hover:to-slate-900 transition-all transform active:scale-95 shadow-xl border-2 border-slate-800 uppercase tracking-wide"
                >
                  🔒 Cerrar Caja
                </button>
              </div>

              {/* MOVIMIENTOS */}
              {/* MOVIMIENTOS — incluye ventas al crédito integradas */}
              <div className="bg-white p-6 rounded-3xl border-2 border-slate-200 shadow-xl">
                <h3 className="text-xl font-black text-slate-800 mb-4 uppercase tracking-tight">
                  📋 Movimientos de Hoy
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-100 text-slate-600 uppercase text-xs tracking-wider">
                      <tr>
                        <th className="p-4 rounded-tl-xl">Hora</th>
                        <th className="p-4">Tipo</th>
                        <th className="p-4">Descripción / Cliente</th>
                        <th className="p-4">Usuario</th>
                        <th className="p-4 text-center">Método</th>
                        <th className="p-4 rounded-tr-xl text-right">Monto</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {movimientos.length === 0 &&
                      ventasSesion.filter(
                        (v: any) =>
                          !v.anulada && Number(v.pagoCredito || 0) > 0,
                      ).length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="p-6 text-center text-slate-400 italic"
                          >
                            No hay movimientos registrados aún.
                          </td>
                        </tr>
                      ) : (
                        <>
                          {movimientos.map((m: any) => {
                            const esRealmenteEgreso =
                              m.tipo === "EGRESO" &&
                              m.descripcion !== "APERTURA";
                            const esApertura = m.tipo === "APERTURA";
                            const metodo = m.metodoPago || null;
                            let metodoBadge = null;
                            if (!esApertura && metodo === "DEPOSITO") {
                              metodoBadge = (
                                <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-bold bg-blue-100 text-blue-700 border border-blue-200">
                                  🏦 Depósito
                                </span>
                              );
                            } else if (!esApertura && metodo === "EFECTIVO") {
                              metodoBadge = (
                                <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-100 text-emerald-700 border border-emerald-200">
                                  💵 Efectivo
                                </span>
                              );
                            } else if (!esApertura) {
                              metodoBadge = (
                                <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-bold bg-slate-100 text-slate-500 border border-slate-200">
                                  {metodo || "—"}
                                </span>
                              );
                            }
                            return (
                              <tr
                                key={m.id}
                                className="hover:bg-slate-50 transition-colors"
                              >
                                <td className="p-4 font-mono text-slate-400 text-xs">
                                  {new Date(m.fecha).toLocaleTimeString([], {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </td>
                                <td className="p-4">
                                  <span
                                    className={`px-3 py-1 rounded-lg text-xs font-bold uppercase tracking-wide ${
                                      esApertura
                                        ? "bg-slate-100 text-slate-600 border border-slate-300"
                                        : esRealmenteEgreso
                                          ? "bg-red-100 text-red-600 border border-red-300"
                                          : "bg-emerald-100 text-emerald-600 border border-emerald-300"
                                    }`}
                                  >
                                    {m.tipo}
                                  </span>
                                </td>
                                <td className="p-4 text-slate-700 font-medium">
                                  {m.descripcion}
                                </td>
                                <td className="p-4">
                                  <span className="bg-slate-100 px-3 py-1 rounded text-xs font-bold text-slate-600 border border-slate-200 uppercase">
                                    {m.usuario?.nombre || "Sistema"}
                                  </span>
                                </td>
                                <td className="p-4 text-center">
                                  {metodoBadge}
                                </td>
                                <td
                                  className={`p-4 text-right font-black text-lg ${
                                    esRealmenteEgreso
                                      ? "text-red-600"
                                      : "text-emerald-600"
                                  }`}
                                >
                                  {esRealmenteEgreso ? "-" : "+"}Q
                                  {Number(m.monto).toFixed(2)}
                                </td>
                              </tr>
                            );
                          })}
                          {/* Filas de Ventas al Crédito integradas — informativas, NO suman a efectivo */}
                          {ventasSesion
                            .filter(
                              (v: any) =>
                                !v.anulada && Number(v.pagoCredito || 0) > 0,
                            )
                            .map((v: any) => (
                              <tr
                                key={`credito-${v.id}`}
                                className="hover:bg-purple-50/40 transition-colors bg-purple-50/20"
                              >
                                <td className="p-4 font-mono text-purple-400 text-xs">
                                  {new Date(v.createdAt).toLocaleTimeString(
                                    [],
                                    {
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    },
                                  )}
                                </td>
                                <td className="p-4">
                                  <span className="px-3 py-1 rounded-lg text-xs font-bold uppercase tracking-wide bg-purple-100 text-purple-700 border border-purple-300">
                                    CRÉDITO
                                  </span>
                                </td>
                                <td className="p-4 text-slate-700 font-medium">
                                  <span className="font-bold">
                                    {v.cliente?.nombre || "Cliente Final"}
                                  </span>
                                  <span className="block text-[10px] text-purple-400 mt-0.5">
                                    Venta #{v.id} — pendiente de cobro
                                  </span>
                                </td>
                                <td className="p-4">
                                  <span className="bg-slate-100 px-3 py-1 rounded text-xs font-bold text-slate-600 border border-slate-200 uppercase">
                                    {v.usuario?.nombre || "Sistema"}
                                  </span>
                                </td>
                                <td className="p-4 text-center">
                                  <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-bold bg-purple-100 text-purple-700 border border-purple-200">
                                    📝 Crédito
                                  </span>
                                </td>
                                <td className="p-4 text-right font-black text-lg text-purple-600">
                                  Q{Number(v.pagoCredito).toFixed(2)}
                                </td>
                              </tr>
                            ))}
                        </>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* HISTORIAL DE CIERRES */}
      {tab === "historial" && (
        <div className="bg-white p-6 rounded-3xl border-2 border-slate-200 shadow-xl">
          <h3 className="text-2xl font-black text-slate-800 mb-6 uppercase tracking-tight">
            📜 Historial de Cierres
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-100 text-slate-600 uppercase text-xs tracking-wider">
                <tr>
                  <th className="p-4 rounded-tl-xl">Fecha</th>
                  <th className="p-4">Usuario</th>
                  <th className="p-4">Apertura</th>
                  <th className="p-4">💵 Debe Haber en Caja</th>
                  <th className="p-4 rounded-tr-xl text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {historial.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="p-6 text-center text-slate-400 italic"
                    >
                      No hay cierres registrados aún.
                    </td>
                  </tr>
                ) : (
                  historial.map((h: any) => {
                    // Debe Haber en Caja = saldoFinal (registrado al cerrar)
                    const debeHaberEnCaja = Number(h.saldoFinal || 0);
                    return (
                      <tr
                        key={h.id}
                        className="hover:bg-slate-50 transition-colors"
                      >
                        <td className="p-4 font-mono text-slate-500 text-xs">
                          {new Date(h.fechaInicio).toLocaleDateString("es-GT", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </td>
                        <td className="p-4">
                          <span className="bg-slate-100 px-3 py-1 rounded text-xs font-bold text-slate-600 border border-slate-200 uppercase">
                            {h.usuario}
                          </span>
                        </td>
                        <td className="p-4 font-bold text-slate-700">
                          Q{Number(h.saldoInicial).toFixed(2)}
                        </td>
                        <td className="p-4">
                          <span className="px-3 py-1 rounded-lg font-bold text-sm bg-emerald-100 text-emerald-700 border border-emerald-300">
                            Q{debeHaberEnCaja.toFixed(2)}
                          </span>
                        </td>
                        <td className="p-4 text-center">
                          <button
                            onClick={() => verDetalleHistorial(h.id)}
                            className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors font-bold text-xs uppercase tracking-wide border border-blue-600"
                          >
                            👁️ Ver Detalle
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL APERTURA/INGRESO/EGRESO */}
      {modalAbierto && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white p-8 rounded-3xl shadow-2xl max-w-md w-full border-2 border-slate-200 animate-scale-in">
            <h2 className="text-2xl font-black text-slate-800 mb-6 uppercase tracking-tight text-center">
              {tipoAccion === "APERTURA"
                ? "🔓 Apertura de Caja"
                : tipoAccion === "INGRESO"
                  ? "➕ Ingreso Extra"
                  : "➖ Egreso"}
            </h2>
            <form onSubmit={guardarMovimiento} className="space-y-4">
              <div>
                <label className="block text-slate-600 font-bold mb-2 text-sm uppercase tracking-wide">
                  💵 Monto (Q)
                </label>
                <input
                  ref={inputMontoRef}
                  type="number"
                  step="0.01"
                  value={monto}
                  onChange={(e) => setMonto(e.target.value)}
                  className="w-full border-2 border-slate-300 rounded-xl p-4 text-xl font-bold text-slate-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all"
                  placeholder="0.00"
                  required
                />
              </div>

              {tipoAccion !== "APERTURA" && (
                <div>
                  <label className="block text-slate-600 font-bold mb-2 text-sm uppercase tracking-wide">
                    📝 Descripción
                  </label>
                  <textarea
                    value={descripcion}
                    onChange={(e) => setDescripcion(e.target.value)}
                    className="w-full border-2 border-slate-300 rounded-xl p-4 text-slate-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all resize-none"
                    rows={3}
                    placeholder="Ej: Pago de proveedor, Gasto de transporte..."
                  />
                </div>
              )}

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  disabled={procesandoMovimientoRef.current}
                  className="flex-1 bg-gradient-to-r from-blue-500 to-blue-600 text-white font-black py-4 rounded-xl hover:from-blue-600 hover:to-blue-700 transition-all transform active:scale-95 uppercase tracking-wide shadow-lg disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  ✅ Guardar
                </button>
                <button
                  type="button"
                  onClick={() => setModalAbierto(false)}
                  className="flex-1 bg-slate-200 text-slate-700 font-bold py-4 rounded-xl hover:bg-slate-300 transition-all transform active:scale-95 uppercase tracking-wide"
                >
                  ❌ Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL PRE-CIERRE CON DETALLE */}
      {modalCierreAbierto && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-white w-full max-w-2xl rounded-3xl border border-slate-200 shadow-2xl overflow-hidden animate-scale-in flex flex-col max-h-[90vh]">
            <div className="bg-slate-50 p-6 border-b border-slate-200 text-center flex-shrink-0">
              <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tight">
                ⚠️ Confirmar Cierre
              </h2>
              <p className="text-slate-500 text-sm mt-1">
                Verifica ventas, abonos y movimientos antes de cerrar.
              </p>
            </div>

            <div className="p-6 overflow-y-auto custom-scrollbar">
              {/* RESUMEN GENERAL DE CIERRE */}
              <ResumenContableBlock datos={resumenCierre} />

              {/* SECCIÓN 1: DETALLE DE VENTAS */}
              <div className="mt-6">
                <button
                  onClick={() => setMostrarDetalleVentas(!mostrarDetalleVentas)}
                  className="w-full flex justify-between items-center bg-slate-100 hover:bg-slate-200 p-3 rounded-xl text-xs font-bold uppercase tracking-wider text-slate-600 transition-colors"
                >
                  <span>{mostrarDetalleVentas ? "🔽" : "▶️"} Ventas</span>
                  <span className="bg-white border border-slate-300 px-2 py-0.5 rounded">
                    {ventasSesion.length}
                  </span>
                </button>

                {mostrarDetalleVentas && (
                  <div className="mt-2 bg-white rounded-xl border border-slate-200 overflow-hidden animate-fade-in">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-slate-50 text-slate-600 uppercase">
                        <tr>
                          <th className="p-3">Hora</th>
                          <th className="p-3">Cliente</th>
                          <th className="p-3">Tipo</th>
                          <th className="p-3">Vendedor</th>
                          <th className="p-3 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50 text-slate-600">
                        {ventasSesion.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="p-4 text-center italic">
                              Sin ventas registradas.
                            </td>
                          </tr>
                        ) : (
                          ventasSesion.map((v: any) => (
                            <tr
                              key={v.id}
                              className={`hover:bg-slate-50/50 ${v.anulada ? "bg-red-50" : ""}`}
                            >
                              <td
                                className={`p-3 font-mono text-slate-400 ${v.anulada ? "line-through" : ""}`}
                              >
                                {new Date(v.createdAt).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </td>
                              <td
                                className={`p-3 font-medium ${v.anulada ? "line-through text-red-600" : "text-slate-700"}`}
                              >
                                <div className="flex flex-col">
                                  <span>
                                    {v.cliente?.nombre || "Cliente Final"}
                                  </span>
                                  {/* 🟢 NUEVO: Desglose de montos debajo del cliente para ventas mixtas */}
                                  {!v.anulada && (
                                    <div className="flex gap-2 mt-1">
                                      {Number(v.pagoEfectivo) > 0 && (
                                        <span className="text-[9px] text-emerald-600 font-bold bg-emerald-50 px-1 rounded border border-emerald-100">
                                          EF: Q
                                          {Number(v.pagoEfectivo).toFixed(2)}
                                        </span>
                                      )}
                                      {Number(v.pagoDeposito) > 0 && (
                                        <span className="text-[9px] text-blue-600 font-bold bg-blue-50 px-1 rounded border border-blue-100">
                                          DEP: Q
                                          {Number(v.pagoDeposito).toFixed(2)}
                                        </span>
                                      )}
                                      {Number(v.pagoCredito) > 0 && (
                                        <span className="text-[9px] text-purple-600 font-bold bg-purple-50 px-1 rounded border border-purple-100">
                                          CRÉD: Q
                                          {Number(v.pagoCredito).toFixed(2)}
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </td>
                              <td className="p-3">
                                {/* Tu lógica de etiquetas (Efectivo, Deposito, Mixto) se queda igual o puedes simplificarla */}
                                {Number(v.pagoEfectivo) > 0 &&
                                Number(v.pagoDeposito) === 0 &&
                                Number(v.pagoCredito) === 0 ? (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded font-bold border bg-emerald-50 text-emerald-600 border-emerald-200">
                                    💵 Efectivo
                                  </span>
                                ) : Number(v.pagoDeposito) > 0 &&
                                  Number(v.pagoEfectivo) === 0 &&
                                  Number(v.pagoCredito) === 0 ? (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded font-bold border bg-blue-50 text-blue-600 border-blue-200">
                                    🏦 Depósito
                                  </span>
                                ) : (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded font-bold border bg-orange-50 text-orange-600 border-orange-200">
                                    🔀 Mixto
                                  </span>
                                )}
                              </td>
                              <td className="p-3 uppercase text-slate-400 text-[10px]">
                                {v.usuario?.nombre || "---"}
                              </td>
                              <td
                                className={`p-3 text-right font-bold ${v.anulada ? "line-through text-red-500" : "text-slate-900"}`}
                              >
                                <div className="flex flex-col items-end">
                                  <span className="text-sm">
                                    Q{Number(v.total).toFixed(2)}
                                  </span>
                                  {/* 🟢 Mini recordatorio del monto que afecta a la caja física */}
                                  {!v.anulada && Number(v.pagoEfectivo) > 0 && (
                                    <span className="text-[9px] text-slate-400 font-normal">
                                      (Caja: Q
                                      {Number(v.pagoEfectivo).toFixed(2)})
                                    </span>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* SECCIÓN 2: DETALLE DE ABONOS - 🔥 ACTUALIZADO */}
              <div className="mt-3">
                <button
                  onClick={() => setMostrarDetalleAbonos(!mostrarDetalleAbonos)}
                  className="w-full flex justify-between items-center bg-emerald-50 hover:bg-emerald-100 p-3 rounded-xl text-xs font-bold uppercase tracking-wider text-emerald-700 transition-colors border border-emerald-100"
                >
                  <span>
                    {mostrarDetalleAbonos ? "🔽" : "▶️"} Abonos Recibidos
                  </span>
                  <span className="bg-white border border-emerald-200 px-2 py-0.5 rounded">
                    {abonosSesion.length}
                  </span>
                </button>

                {mostrarDetalleAbonos && (
                  <div className="mt-2 bg-white rounded-xl border border-emerald-200 overflow-hidden animate-fade-in">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-emerald-50 text-emerald-600 uppercase">
                        <tr>
                          <th className="p-3">Hora</th>
                          <th className="p-3">Descripción / Cliente</th>
                          <th className="p-3">Usuario</th>
                          <th className="p-3">Método</th>
                          <th className="p-3 text-right">Monto</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-emerald-50 text-slate-600">
                        {abonosSesion.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="p-4 text-center italic">
                              Sin abonos.
                            </td>
                          </tr>
                        ) : (
                          abonosSesion.map((m: any) => {
                            const clienteNombre =
                              m.venta?.cliente?.nombre || null;
                            const ventaId = m.venta?.id || m.ventaId || null;
                            const concepto =
                              m.nota ||
                              m.descripcion ||
                              (ventaId ? `Abono a Venta #${ventaId}` : "Abono");
                            const descripcionCompleta = clienteNombre
                              ? `${concepto} — ${clienteNombre}`
                              : concepto;
                            const descAbono = (
                              m.nota ||
                              m.descripcion ||
                              ""
                            ).toLowerCase();
                            const esDeposito =
                              m.metodoPago === "DEPOSITO" ||
                              (!m.metodoPago &&
                                (descAbono.includes("depósito") ||
                                  descAbono.includes("deposito") ||
                                  descAbono.includes("dep")));

                            return (
                              <tr
                                key={m.id}
                                className={`hover:bg-emerald-50/50 ${m.anulado ? "bg-red-50" : ""}`}
                              >
                                <td
                                  className={`p-3 font-mono ${m.anulado ? "line-through text-red-400" : "text-slate-400"}`}
                                >
                                  {new Date(m.fecha).toLocaleTimeString([], {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </td>
                                <td
                                  className={`p-3 font-medium ${m.anulado ? "line-through text-red-600" : "text-slate-700"}`}
                                >
                                  <span className="font-bold">
                                    {descripcionCompleta}
                                  </span>
                                  {m.anulado && (
                                    <span className="block text-[10px] text-red-500 font-normal mt-1">
                                      ❌ ANULADO:{" "}
                                      {m.motivoAnulacion || "Sin motivo"}
                                    </span>
                                  )}
                                </td>
                                <td className="p-3 uppercase text-[10px]">
                                  {m.usuario?.nombre || "---"}
                                </td>
                                <td className="p-3">
                                  {esDeposito ? (
                                    <span className="text-[9px] px-1.5 py-0.5 rounded font-bold bg-blue-50 text-blue-600 border border-blue-200">
                                      🏦 Depósito
                                    </span>
                                  ) : (
                                    <span className="text-[9px] px-1.5 py-0.5 rounded font-bold bg-emerald-50 text-emerald-600 border border-emerald-200">
                                      💵 Efectivo
                                    </span>
                                  )}
                                </td>
                                <td
                                  className={`p-3 text-right font-bold ${m.anulado ? "line-through text-red-500" : "text-emerald-600"}`}
                                >
                                  {m.anulado ? "" : "+"}Q
                                  {Number(m.monto).toFixed(2)}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* 🔥 P10 FIX: SECCIÓN VENTAS AL CRÉDITO — Visibilidad total */}
              {ventasSesion.filter(
                (v: any) => Number(v.pagoCredito) > 0 && !v.anulada,
              ).length > 0 && (
                <div className="mt-3">
                  <button
                    onClick={() =>
                      setMostrarDetalleVentas(!mostrarDetalleVentas)
                    }
                    className="w-full flex justify-between items-center bg-purple-50 hover:bg-purple-100 p-3 rounded-xl text-xs font-bold uppercase tracking-wider text-purple-700 transition-colors border border-purple-100"
                  >
                    <span>
                      {mostrarDetalleVentas ? "🔽" : "▶️"} Ventas al Crédito
                    </span>
                    <span className="bg-white border border-purple-200 px-2 py-0.5 rounded">
                      {
                        ventasSesion.filter(
                          (v: any) => Number(v.pagoCredito) > 0 && !v.anulada,
                        ).length
                      }
                    </span>
                  </button>

                  {mostrarDetalleVentas && (
                    <div className="mt-2 bg-white rounded-xl border border-purple-200 overflow-hidden animate-fade-in">
                      <table className="w-full text-left text-[11px]">
                        <thead className="bg-purple-50 text-purple-600 uppercase">
                          <tr>
                            <th className="p-3">Hora</th>
                            <th className="p-3">Cliente</th>
                            <th className="p-3 text-right">Total Venta</th>
                            <th className="p-3 text-right">Crédito</th>
                            <th className="p-3">Estado</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-purple-50 text-slate-600">
                          {ventasSesion
                            .filter(
                              (v: any) =>
                                Number(v.pagoCredito) > 0 && !v.anulada,
                            )
                            .map((v: any) => (
                              <tr key={v.id} className="hover:bg-purple-50/50">
                                <td className="p-3 font-mono text-slate-400">
                                  {new Date(v.createdAt).toLocaleTimeString(
                                    [],
                                    { hour: "2-digit", minute: "2-digit" },
                                  )}
                                </td>
                                <td className="p-3 font-medium text-slate-700">
                                  {v.cliente?.nombre || "Cliente Final"}
                                </td>
                                <td className="p-3 text-right font-bold text-slate-800">
                                  Q{Number(v.total).toFixed(2)}
                                </td>
                                <td className="p-3 text-right font-bold text-purple-700">
                                  Q{Number(v.pagoCredito).toFixed(2)}
                                </td>
                                <td className="p-3">
                                  <span
                                    className={`text-[10px] px-1.5 py-0.5 rounded font-bold border ${
                                      v.estadoPago === "PAGADO"
                                        ? "bg-emerald-50 text-emerald-600 border-emerald-200"
                                        : "bg-amber-50 text-amber-600 border-amber-200"
                                    }`}
                                  >
                                    {v.estadoPago}
                                  </span>
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                      <div className="bg-purple-50 p-3 text-right border-t border-purple-200">
                        <span className="text-xs text-purple-600 font-bold">
                          Total Crédito Otorgado: Q
                          {ventasSesion
                            .filter(
                              (v: any) =>
                                Number(v.pagoCredito) > 0 && !v.anulada,
                            )
                            .reduce(
                              (sum: number, v: any) =>
                                sum + Number(v.pagoCredito),
                              0,
                            )
                            .toFixed(2)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* SECCIÓN 3: 🔥 NUEVO — MOVIMIENTOS COMPLETOS DE LA SESIÓN */}
              <div className="mt-3">
                <button
                  onClick={() =>
                    setMostrarMovimientosSesionCierre(
                      !mostrarMovimientosSesionCierre,
                    )
                  }
                  className="w-full flex justify-between items-center bg-indigo-50 hover:bg-indigo-100 p-3 rounded-xl text-xs font-bold uppercase tracking-wider text-indigo-700 transition-colors border border-indigo-200"
                >
                  <span className="flex items-center gap-2">
                    {mostrarMovimientosSesionCierre ? "🔽" : "▶️"} Movimientos
                    de la Sesión (Todos)
                  </span>
                  <span className="bg-white border border-indigo-200 px-2 py-0.5 rounded text-indigo-700">
                    {movimientos.length}
                  </span>
                </button>

                {mostrarMovimientosSesionCierre && (
                  <TablaMovimientosCompleta
                    movs={movimientos}
                    accentColor="indigo"
                  />
                )}
              </div>

              {/* SECCIÓN 4: MOVIMIENTOS DE CAJA (EXTRAS) */}
              <div className="mt-3">
                <button
                  onClick={() => setMostrarDetalleExtras(!mostrarDetalleExtras)}
                  className="w-full flex justify-between items-center bg-amber-50 hover:bg-amber-100 p-3 rounded-xl text-xs font-bold uppercase tracking-wider text-amber-700 transition-colors border border-amber-100"
                >
                  <span>
                    {mostrarDetalleExtras ? "🔽" : "▶️"} Movimientos de Caja
                    (Extras)
                  </span>
                  <span className="bg-white border border-amber-200 px-2 py-0.5 rounded">
                    {movimientosExtrasSesion.length}
                  </span>
                </button>

                {mostrarDetalleExtras && (
                  <div className="mt-2 bg-white rounded-xl border border-slate-200 overflow-hidden animate-fade-in">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-amber-50 text-amber-600 uppercase">
                        <tr>
                          <th className="p-3">Hora</th>
                          <th className="p-3">Descripción</th>
                          <th className="p-3">Usuario</th>
                          <th className="p-3">Tipo</th>
                          <th className="p-3 text-right">Monto</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-amber-50 text-slate-600">
                        {movimientosExtrasSesion.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="p-4 text-center italic">
                              No hay movimientos extras en esta sesión.
                            </td>
                          </tr>
                        ) : (
                          movimientosExtrasSesion.map((m: any) => {
                            const esRealmenteEgreso =
                              m.tipo === "EGRESO" &&
                              m.descripcion !== "APERTURA";
                            return (
                              <tr key={m.id} className="hover:bg-amber-50/50">
                                <td className="p-3 font-mono text-slate-400">
                                  {new Date(m.fecha).toLocaleTimeString([], {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </td>
                                <td className="p-3 font-medium">
                                  {m.descripcion}
                                </td>
                                <td className="p-3 uppercase">
                                  {m.usuario?.nombre || "---"}
                                </td>
                                <td className="p-3">
                                  <span
                                    className={`text-[9px] px-1.5 py-0.5 rounded font-black border ${esRealmenteEgreso ? "bg-red-50 text-red-600 border-red-100" : "bg-emerald-50 text-emerald-600 border-emerald-100"}`}
                                  >
                                    {m.tipo}
                                  </span>
                                </td>
                                <td
                                  className={`p-3 text-right font-bold ${esRealmenteEgreso ? "text-red-600" : "text-emerald-600"}`}
                                >
                                  {esRealmenteEgreso ? "-" : "+"}Q
                                  {Number(m.monto).toFixed(2)}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* TOTALES FINALES */}
              <div className="mt-6 p-6 bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl shadow-xl">
                <div className="flex justify-between items-center text-white mb-2">
                  <span className="font-bold text-sm uppercase tracking-wider">
                    💵 Efectivo Esperado en Caja
                  </span>
                  <span className="text-4xl font-black">
                    Q{resumenCierre.efectivoEsperado.toFixed(2)}
                  </span>
                </div>
                <p className="text-slate-300 text-xs text-center mt-2">
                  Este monto debe coincidir con el efectivo físico en caja.
                </p>
                {resumenCierre.totalBancario > 0 && (
                  <div className="flex justify-between items-center text-blue-300 mt-3 pt-3 border-t border-slate-600 text-xs">
                    <span>🏦 Depósitos (no incluidos arriba)</span>
                    <span className="font-bold text-base">
                      Q{resumenCierre.totalBancario.toFixed(2)}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="p-6 pt-2 bg-slate-50 flex-shrink-0">
              {/* 🔥 Alerta de confirmación (no bloqueante) */}
              {confirmaCierre && (
                <div className="mb-3 bg-amber-50 border-2 border-amber-300 rounded-xl p-4 animate-fade-in">
                  <p className="text-amber-800 font-bold text-sm text-center mb-3">
                    ⚠️ ¿Estás seguro que vas a cerrar esta caja?
                  </p>
                  {/* 🔥 P12 FIX: Mostrar total anulado en el turno */}
                  {resumenCierre.egresosAnulaciones > 0 && (
                    <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 mb-3">
                      <p className="text-xs text-orange-700 font-bold text-center">
                        Total anulado en este turno: Q
                        {resumenCierre.egresosAnulaciones.toFixed(2)}
                      </p>
                    </div>
                  )}
                  <div className="flex gap-3">
                    <button
                      onClick={() => {
                        setConfirmaCierre(false);
                        confirmarCierre();
                      }}
                      disabled={cargandoCierre}
                      className="flex-1 bg-red-600 text-white font-black py-3 rounded-xl hover:bg-red-700 transition-all transform active:scale-95 uppercase tracking-wide shadow-lg disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {cargandoCierre ? "Cerrando..." : "✅ Sí, Cerrar"}
                    </button>
                    <button
                      onClick={() => setConfirmaCierre(false)}
                      className="flex-1 bg-white border-2 border-amber-300 text-amber-700 font-bold py-3 rounded-xl hover:bg-amber-50 transition-all transform active:scale-95 uppercase tracking-wide"
                    >
                      ❌ No, Volver
                    </button>
                  </div>
                </div>
              )}
              <div className="flex gap-3">
                <button
                  onClick={() => setConfirmaCierre(true)}
                  className="flex-1 bg-gradient-to-r from-red-500 to-red-600 text-white font-black py-4 rounded-xl hover:from-red-600 hover:to-red-700 transition-all transform active:scale-95 uppercase tracking-wide shadow-lg"
                >
                  🔒 CERRAR CAJA
                </button>
                <button
                  onClick={() => setModalCierreAbierto(false)}
                  className="flex-1 bg-white border-2 border-slate-300 text-slate-700 font-bold py-4 rounded-xl hover:bg-slate-100 transition-all transform active:scale-95 uppercase tracking-wide"
                >
                  ❌ Cancelar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DETALLE HISTORIAL - 🔥 ACTUALIZADO */}
      {modalDetalleHistorial && detalleSeleccionado && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-white w-full max-w-4xl rounded-3xl border border-slate-200 shadow-2xl overflow-hidden animate-scale-in flex flex-col max-h-[90vh]">
            <div className="bg-gradient-to-r from-slate-800 to-slate-900 p-6 border-b border-slate-700 flex-shrink-0">
              <h2 className="text-2xl font-black text-white uppercase tracking-tight mb-2">
                📋 Detalle de Cierre
              </h2>
              <div className="grid grid-cols-3 gap-4 text-white text-xs">
                <div>
                  <p className="text-slate-300 font-bold uppercase tracking-wide">
                    Fecha Inicio
                  </p>
                  <p className="font-mono text-sm mt-1">
                    {new Date(detalleSeleccionado.fechaInicio).toLocaleString(
                      "es-GT",
                    )}
                  </p>
                </div>
                <div>
                  <p className="text-slate-300 font-bold uppercase tracking-wide">
                    Fecha Cierre
                  </p>
                  <p className="font-mono text-sm mt-1">
                    {detalleSeleccionado.fechaFin
                      ? new Date(detalleSeleccionado.fechaFin).toLocaleString(
                          "es-GT",
                        )
                      : "---"}
                  </p>
                </div>
                <div>
                  <p className="text-slate-300 font-bold uppercase tracking-wide">
                    Responsable
                  </p>
                  <p className="font-bold text-sm mt-1">
                    {detalleSeleccionado.usuario}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-6 overflow-y-auto custom-scrollbar">
              {/* 🔥 RESUMEN FINANCIERO DEL CIERRE — Espejo del Confirmar Cierre */}
              <div className="mb-5">
                <ResumenContableBlock datos={resumenHistorial} />
              </div>

              {/* HISTORIAL DE VENTAS */}
              <div className="mb-3">
                <button
                  onClick={() =>
                    setMostrarVentasHistorial(!mostrarVentasHistorial)
                  }
                  className="w-full flex justify-between items-center bg-white border border-blue-200 hover:bg-blue-50 p-3 rounded-xl text-xs font-bold uppercase tracking-wider text-blue-700 transition-colors shadow-sm"
                >
                  <span className="flex items-center gap-2">
                    {mostrarVentasHistorial ? "🔽" : "▶️"} Ver Ventas
                  </span>
                  <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded border border-blue-200">
                    {(detalleSeleccionado.listaVentas || []).length} Ventas
                  </span>
                </button>

                {mostrarVentasHistorial && (
                  <div className="mt-2 bg-white rounded-xl border border-blue-200 overflow-hidden animate-fade-in shadow-sm max-h-60 overflow-y-auto custom-scrollbar">
                    <table className="w-full text-left text-xs text-slate-600">
                      <thead className="bg-blue-50 text-blue-600 uppercase sticky top-0 z-10">
                        <tr>
                          <th className="p-3">Hora</th>
                          <th className="p-3">Cliente</th>
                          <th className="p-3">Tipo</th>
                          <th className="p-3">Vendedor</th>
                          <th className="p-3 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-blue-50">
                        {(() => {
                          const ventas = detalleSeleccionado.listaVentas || [];
                          return ventas.length === 0 ? (
                            <tr>
                              <td
                                colSpan={5}
                                className="p-4 text-center italic text-slate-400"
                              >
                                No hubo ventas en este turno.
                              </td>
                            </tr>
                          ) : (
                            ventas.map((v: any, index: number) => (
                              <tr
                                key={v.id || index}
                                className={`hover:bg-blue-50/50 transition-colors ${
                                  v.anulada ? "bg-red-50" : ""
                                }`}
                              >
                                <td
                                  className={`p-3 font-mono text-slate-400 align-top ${
                                    v.anulada ? "line-through text-red-400" : ""
                                  }`}
                                >
                                  {v.hora
                                    ? new Date(v.hora).toLocaleTimeString([], {
                                        hour: "2-digit",
                                        minute: "2-digit",
                                      })
                                    : "--:--"}
                                </td>
                                <td
                                  className={`p-3 font-medium align-top ${
                                    v.anulada
                                      ? "line-through text-red-600"
                                      : "text-slate-700"
                                  }`}
                                >
                                  {v.cliente}
                                  {v.anulada && (
                                    <span className="block text-[10px] text-red-500 font-normal mt-1">
                                      ❌ ANULADA:{" "}
                                      {v.motivoAnulacion || "Sin motivo"}
                                    </span>
                                  )}
                                </td>
                                <td className="p-3 align-top">
                                  {(() => {
                                    const ef = Number(v.pagoEfectivo || 0);
                                    const dep = Number(v.pagoDeposito || 0);
                                    const cred = Number(v.pagoCredito || 0);
                                    const tot = Number(v.total || 0);
                                    if (
                                      ef >= tot - 0.01 &&
                                      dep === 0 &&
                                      cred === 0
                                    )
                                      return (
                                        <span className="text-[10px] px-1.5 py-0.5 rounded font-bold border bg-emerald-50 text-emerald-600 border-emerald-200">
                                          💵 Efectivo
                                        </span>
                                      );
                                    if (
                                      dep >= tot - 0.01 &&
                                      ef === 0 &&
                                      cred === 0
                                    )
                                      return (
                                        <span className="text-[10px] px-1.5 py-0.5 rounded font-bold border bg-blue-50 text-blue-600 border-blue-200">
                                          🏦 Depósito
                                        </span>
                                      );
                                    if (
                                      cred >= tot - 0.01 &&
                                      ef === 0 &&
                                      dep === 0
                                    )
                                      return (
                                        <span className="text-[10px] px-1.5 py-0.5 rounded font-bold border bg-red-50 text-red-600 border-red-200">
                                          📝 Crédito
                                        </span>
                                      );
                                    const p = [];
                                    if (ef > 0) p.push(`💵Q${ef.toFixed(2)}`);
                                    if (dep > 0) p.push(`🏦Q${dep.toFixed(2)}`);
                                    if (cred > 0)
                                      p.push(`📝Q${cred.toFixed(2)}`);
                                    return (
                                      <div>
                                        <span className="text-[10px] px-1.5 py-0.5 rounded font-bold border bg-orange-50 text-orange-600 border-orange-200">
                                          Mixto
                                        </span>
                                        <span className="block text-[9px] text-slate-400 mt-0.5">
                                          {p.join(" | ")}
                                        </span>
                                      </div>
                                    );
                                  })()}
                                  {Number(v.pagoDeposito || 0) > 0 &&
                                    v.referenciaBancaria && (
                                      <span className="block text-[9px] text-blue-500 mt-0.5 font-mono">
                                        Ref: {v.referenciaBancaria}
                                      </span>
                                    )}
                                </td>
                                <td className="p-3 align-top">
                                  <span className="text-[10px] font-bold uppercase bg-slate-100 px-1.5 py-0.5 rounded text-slate-500 border border-slate-200">
                                    {v.vendedor}
                                  </span>
                                </td>
                                <td
                                  className={`p-3 text-right font-bold align-top ${
                                    v.anulada
                                      ? "line-through text-red-500"
                                      : "text-slate-900"
                                  }`}
                                >
                                  Q{Number(v.total || 0).toFixed(2)}
                                </td>
                              </tr>
                            ))
                          );
                        })()}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* HISTORIAL DE ABONOS - 🔥 ACTUALIZADO */}
              <div className="mt-3">
                <button
                  onClick={() =>
                    setMostrarAbonosHistorial(!mostrarAbonosHistorial)
                  }
                  className="w-full flex justify-between items-center bg-white border border-emerald-200 hover:bg-emerald-50 p-3 rounded-xl text-xs font-bold uppercase tracking-wider text-emerald-700 transition-colors shadow-sm"
                >
                  <span className="flex items-center gap-2">
                    {mostrarAbonosHistorial ? "🔽" : "▶️"} Ver Abonos
                  </span>
                  <span className="bg-emerald-100 text-emerald-700 px-2 py-1 rounded border border-emerald-200">
                    {(detalleSeleccionado.listaAbonos || []).length} Reg.
                  </span>
                </button>

                {mostrarAbonosHistorial && (
                  <div className="mt-2 bg-white rounded-xl border border-emerald-200 overflow-hidden animate-fade-in shadow-sm max-h-60 overflow-y-auto custom-scrollbar">
                    <table className="w-full text-left text-xs text-slate-600">
                      <thead className="bg-emerald-50 text-emerald-600 uppercase sticky top-0 z-10">
                        <tr>
                          <th className="p-3">Hora</th>
                          <th className="p-3">Descripción</th>
                          <th className="p-3">Usuario</th>
                          <th className="p-3 text-right">Monto</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-emerald-50">
                        {(() => {
                          const abonos = detalleSeleccionado.listaAbonos || [];
                          return abonos.length === 0 ? (
                            <tr>
                              <td
                                colSpan={4}
                                className="p-4 text-center italic text-slate-400"
                              >
                                No hubo abonos en este turno.
                              </td>
                            </tr>
                          ) : (
                            abonos.map((a: any, index: number) => (
                              <tr
                                key={a.id || index}
                                className={`hover:bg-emerald-50/50 transition-colors ${
                                  a.anulado ? "bg-red-50" : ""
                                }`}
                              >
                                <td
                                  className={`p-3 font-mono text-slate-400 align-top ${
                                    a.anulado ? "line-through text-red-400" : ""
                                  }`}
                                >
                                  {a.fecha
                                    ? new Date(a.fecha).toLocaleTimeString([], {
                                        hour: "2-digit",
                                        minute: "2-digit",
                                      })
                                    : "--:--"}
                                </td>
                                <td
                                  className={`p-3 font-medium align-top ${
                                    a.anulado
                                      ? "line-through text-red-600"
                                      : "text-slate-700"
                                  }`}
                                >
                                  {a.descripcion}
                                  {a.anulado && (
                                    <span className="block text-[10px] text-red-500 font-normal mt-1">
                                      ❌ ANULADO:{" "}
                                      {a.motivoAnulacion || "Sin motivo"}
                                    </span>
                                  )}
                                </td>
                                <td className="p-3 align-top">
                                  <span className="text-[10px] font-bold uppercase bg-slate-100 px-1.5 py-0.5 rounded text-slate-500 border border-slate-200">
                                    {a.usuario || "Sistema"}
                                  </span>
                                </td>
                                <td
                                  className={`p-3 text-right font-bold align-top ${
                                    a.anulado
                                      ? "line-through text-red-500"
                                      : "text-emerald-600"
                                  }`}
                                >
                                  {a.anulado ? "" : "+"}Q
                                  {Number(a.monto || 0).toFixed(2)}
                                </td>
                              </tr>
                            ))
                          );
                        })()}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* 🔥 NUEVO: MOVIMIENTOS COMPLETOS DE LA SESIÓN (HISTORIAL) */}
              <div className="mt-3">
                <button
                  onClick={() =>
                    setMostrarMovimientosTodosHistorial(
                      !mostrarMovimientosTodosHistorial,
                    )
                  }
                  className="w-full flex justify-between items-center bg-white border border-indigo-200 hover:bg-indigo-50 p-3 rounded-xl text-xs font-bold uppercase tracking-wider text-indigo-700 transition-colors shadow-sm"
                >
                  <span className="flex items-center gap-2">
                    {mostrarMovimientosTodosHistorial ? "🔽" : "▶️"} Movimientos
                    de la Sesión (Todos)
                  </span>
                  <span className="bg-indigo-100 text-indigo-700 px-2 py-1 rounded border border-indigo-200">
                    {
                      (
                        detalleSeleccionado.movimientos ||
                        detalleSeleccionado.listaMovimientos ||
                        []
                      ).length
                    }{" "}
                    Reg.
                  </span>
                </button>

                {mostrarMovimientosTodosHistorial && (
                  <TablaMovimientosCompleta
                    movs={
                      detalleSeleccionado.movimientos ||
                      detalleSeleccionado.listaMovimientos ||
                      []
                    }
                    accentColor="indigo"
                  />
                )}
              </div>

              {/* HISTORIAL DE GASTOS / INGRESOS EXTRA */}
              <div className="mt-3">
                <button
                  onClick={() =>
                    setMostrarMovimientosHistorial(!mostrarMovimientosHistorial)
                  }
                  className="w-full flex justify-between items-center bg-white border border-red-200 hover:bg-red-50 p-3 rounded-xl text-xs font-bold uppercase tracking-wider text-red-700 transition-colors shadow-sm"
                >
                  <span className="flex items-center gap-2">
                    {mostrarMovimientosHistorial ? "🔽" : "▶️"} Ver Gastos e
                    Ingresos Extra
                  </span>
                  <span className="bg-red-100 text-red-700 px-2 py-1 rounded border border-red-200">
                    {
                      (
                        detalleSeleccionado.listaMovimientos ||
                        detalleSeleccionado.movimientos ||
                        []
                      ).length
                    }{" "}
                    Reg.
                  </span>
                </button>

                {mostrarMovimientosHistorial && (
                  <div className="mt-2 bg-white rounded-xl border border-red-200 overflow-hidden animate-fade-in shadow-sm max-h-60 overflow-y-auto custom-scrollbar">
                    <table className="w-full text-left text-xs text-slate-600">
                      <thead className="bg-red-50 text-red-600 uppercase sticky top-0 z-10">
                        <tr>
                          <th className="p-3">Hora</th>
                          <th className="p-3">Descripción</th>
                          <th className="p-3">Usuario</th>
                          <th className="p-3">Tipo</th>
                          <th className="p-3 text-right">Monto</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-red-50">
                        {(() => {
                          const movs =
                            detalleSeleccionado.listaMovimientos ||
                            detalleSeleccionado.movimientos ||
                            [];
                          return movs.length === 0 ? (
                            <tr>
                              <td
                                colSpan={5}
                                className="p-4 text-center italic text-slate-400"
                              >
                                No hubo movimientos extras en este turno.
                              </td>
                            </tr>
                          ) : (
                            movs.map((m: any, index: number) => {
                              const horaMov = m.fecha
                                ? new Date(m.fecha).toLocaleTimeString([], {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })
                                : "--:--";

                              const esRealmenteEgreso =
                                m.tipo === "EGRESO" &&
                                m.descripcion !== "APERTURA";

                              return (
                                <tr
                                  key={m.id || index}
                                  className="hover:bg-red-50/50 transition-colors"
                                >
                                  <td className="p-3 font-mono text-slate-400 align-top">
                                    {horaMov}
                                  </td>
                                  <td className="p-3 align-top font-bold text-slate-700">
                                    {m.descripcion}
                                  </td>
                                  <td className="p-3 align-top">
                                    <span className="text-[10px] font-bold uppercase bg-slate-100 px-1.5 py-0.5 rounded text-slate-500 border border-slate-200">
                                      {m.usuario?.nombre ||
                                        m.usuario ||
                                        "Sistema"}
                                    </span>
                                  </td>
                                  <td className="p-3 align-top">
                                    <span
                                      className={`text-[9px] px-1.5 py-0.5 rounded font-black border ${esRealmenteEgreso ? "bg-red-50 text-red-600 border-red-100" : "bg-emerald-50 text-emerald-600 border-emerald-100"}`}
                                    >
                                      {m.tipo}
                                    </span>
                                  </td>
                                  <td
                                    className={`p-3 text-right font-bold align-top ${esRealmenteEgreso ? "text-red-600" : "text-emerald-600"}`}
                                  >
                                    {esRealmenteEgreso ? "-" : "+"}Q
                                    {Number(m.monto).toFixed(2)}
                                  </td>
                                </tr>
                              );
                            })
                          );
                        })()}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* SALDO FINAL REGISTRADO POR EL SISTEMA */}
              <div className="mt-4 p-5 bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl shadow-xl">
                <div className="flex justify-between items-center text-white mb-1">
                  <span className="font-bold text-sm uppercase tracking-wider">
                    💵 Efectivo Esperado en Caja
                  </span>
                  <span className="text-3xl font-black">
                    Q
                    {resumenHistorial
                      ? resumenHistorial.efectivoEsperado.toFixed(2)
                      : Number(detalleSeleccionado.saldoFinal || 0).toFixed(2)}
                  </span>
                </div>
                <p className="text-slate-400 text-[10px] text-center">
                  Apertura + Ventas Efvo + Abonos Efvo + Ingresos − Egresos (sin
                  depósitos)
                </p>
                {resumenHistorial && resumenHistorial.totalBancario > 0 && (
                  <div className="flex justify-between items-center text-blue-300 mt-3 pt-3 border-t border-slate-600 text-xs">
                    <span>🏦 Depósitos bancarios (no incluidos arriba)</span>
                    <span className="font-bold text-base">
                      Q{resumenHistorial.totalBancario.toFixed(2)}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="p-6 pt-2 bg-slate-50 shrink-0">
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={handleReimprimirTicket}
                  className="flex items-center justify-center gap-2 bg-slate-800 text-white font-bold py-3 rounded-xl hover:bg-slate-700 transition-colors shadow-lg active:scale-95 transform duration-200"
                >
                  <span>🖨️</span>
                  <span>Imprimir Ticket</span>
                </button>
                <button
                  onClick={() => setModalDetalleHistorial(false)}
                  className="bg-white border border-slate-300 text-slate-600 font-bold py-3 rounded-xl hover:bg-slate-100 transition-colors active:scale-95 transform duration-200"
                >
                  Cerrar Detalle
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Selector de formato de impresión para corte de caja */}
      <PrintFormatModal
        visible={selectorCorteVisible}
        titulo="Imprimir Corte de Caja"
        onSeleccionar={async (formato) => {
          setSelectorCorteVisible(false);
          try {
            if (datosReimpresion) {
              // Reimprimir cierre histórico
              await (window as any).electronAPI.reimprimirCierre(
                datosReimpresion,
                formato,
              );
            } else {
              // Corte actual
              await (window as any).electronAPI.imprimirCorte(formato);
            }
            mostrarNotificacion("Enviado a impresion");
          } catch (e) {
            mostrarNotificacion("Error al imprimir");
          }
          setDatosReimpresion(null);
        }}
        onCerrar={() => {
          setSelectorCorteVisible(false);
          setDatosReimpresion(null);
        }}
      />
    </div>
  );
}
