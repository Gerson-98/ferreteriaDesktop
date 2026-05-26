import { useEffect, useState, useCallback, useRef } from "react";
import HistorialModal from "./HistorialModal";
import PrintFormatModal from "./PrintFormatModal";

// 🔥 HELPER: Determinar tipo de pago y generar badge
function obtenerBadgePago(venta: any) {
  const efectivo = Number(venta.pagoEfectivo || 0);
  const deposito = Number(venta.pagoDeposito || 0);
  const credito = Number(venta.pagoCredito || 0);
  const total = Number(venta.total || 0);

  // Saldo a favor = lo que no cubren los otros métodos
  const saldoFavor = Math.max(0, total - efectivo - deposito - credito);

  // Caso 1: 100% Saldo a Favor
  if (
    saldoFavor >= total - 0.01 &&
    efectivo === 0 &&
    deposito === 0 &&
    credito === 0
  ) {
    return {
      tipo: "saldo_favor",
      label: "Saldo a Favor",
      color: "bg-teal-100 text-teal-700 border-teal-200",
      icon: "💰",
      desglose: `Q${saldoFavor.toFixed(2)}`,
    };
  }

  // Caso 2: 100% Efectivo
  if (
    efectivo >= total - 0.01 &&
    deposito === 0 &&
    credito === 0 &&
    saldoFavor < 0.01
  ) {
    return {
      tipo: "efectivo",
      label: "Efectivo",
      color: "bg-emerald-100 text-emerald-700 border-emerald-200",
      icon: "💵",
      desglose: `Q${efectivo.toFixed(2)}`,
    };
  }

  // Caso 3: 100% Depósito
  if (
    deposito >= total - 0.01 &&
    efectivo === 0 &&
    credito === 0 &&
    saldoFavor < 0.01
  ) {
    return {
      tipo: "deposito",
      label: "Depósito",
      color: "bg-blue-100 text-blue-700 border-blue-200",
      icon: "🏦",
      desglose: `Q${deposito.toFixed(2)}${venta.referenciaBancaria ? ` • Ref: ${venta.referenciaBancaria}` : ""}`,
    };
  }

  // Caso 4: 100% Crédito
  if (
    credito >= total - 0.01 &&
    efectivo === 0 &&
    deposito === 0 &&
    saldoFavor < 0.01
  ) {
    return {
      tipo: "credito",
      label: "Crédito",
      color: "bg-red-100 text-red-700 border-red-200",
      icon: "📝",
      desglose: `Q${credito.toFixed(2)}`,
    };
  }

  // Caso 5: Pago Mixto (con o sin saldo a favor)
  const partes = [];
  if (saldoFavor > 0.01) partes.push(`SF: Q${saldoFavor.toFixed(2)}`);
  if (efectivo > 0) partes.push(`E: Q${efectivo.toFixed(2)}`);
  if (deposito > 0) partes.push(`D: Q${deposito.toFixed(2)}`);
  if (credito > 0) partes.push(`C: Q${credito.toFixed(2)}`);

  return {
    tipo: "mixto",
    label: saldoFavor > 0.01 ? "Mixto (S. Favor)" : "Mixto",
    color:
      saldoFavor > 0.01
        ? "bg-teal-50 text-teal-700 border-teal-200"
        : "bg-orange-100 text-orange-700 border-orange-200",
    icon: saldoFavor > 0.01 ? "💰" : "🔀",
    desglose: partes.join(" | "),
  };
}

export default function VentasHistorial() {
  const [ventas, setVentas] = useState<any[]>([]);
  const [productos, setProductos] = useState<any[]>([]);
  const [cargando, setCargando] = useState(true);

  // --- ESTADOS PARA FILTROS ---
  const [filtroBusqueda, setFiltroBusqueda] = useState("");
  const [filtroEstadoEntrega, setFiltroEstadoEntrega] = useState("TODOS");
  const [filtroEstadoPago, setFiltroEstadoPago] = useState("TODOS");
  const [filtroTipoPago, setFiltroTipoPago] = useState("TODOS");
  const [fechaFiltro, setFechaFiltro] = useState("");

  // --- ESTADOS DE MODALES ---
  const [ventaDetalle, setVentaDetalle] = useState<any | null>(null);
  const [ventaAbono, setVentaAbono] = useState<any | null>(null);
  const [montoAbono, setMontoAbono] = useState("");
  const [marcarPagado, setMarcarPagado] = useState(false);
  const [imprimirTicket, setImprimirTicket] = useState(true);

  // Selector de formato de impresión para reimprimir
  const [selectorFormatoVisible, setSelectorFormatoVisible] = useState(false);
  const [ventaIdReimprimir, setVentaIdReimprimir] = useState<number | null>(
    null,
  );

  // --- ESTADOS EDICION ---
  const [ventaAEditar, setVentaAEditar] = useState<any>(null);
  const [carritoEdit, setCarritoEdit] = useState<any[]>([]);
  const [busqueda, setBusqueda] = useState("");

  // --- ESTADO HISTORIAL ---
  const [ventaHistorial, setVentaHistorial] = useState<any | null>(null);

  // --- ESTADOS ENTREGA PARCIAL ---
  const [ventaEntrega, setVentaEntrega] = useState<any | null>(null);
  const [entregasCantidades, setEntregasCantidades] = useState<
    Record<number, number>
  >({});
  const [procesandoEntrega, setProcesandoEntrega] = useState(false);

  const [notificacion, setNotificacion] = useState<string | null>(null);

  // --- ESTADOS PARA ANULACIÓN ---
  const [ventaAAnular, setVentaAAnular] = useState<any | null>(null);
  const [motivoAnulacion, setMotivoAnulacion] = useState("");
  const [procesandoAnulacion, setProcesandoAnulacion] = useState(false);
  const [procesandoEdicion, setProcesandoEdicion] = useState(false); // 🛡️ NUEVO

  const [confirmacion, setConfirmacion] = useState<{
    visible: boolean;
    mensaje: string;
    onConfirm: () => void;
  }>({ visible: false, mensaje: "", onConfirm: () => {} });
  const [modalExcelVentas, setModalExcelVentas] = useState(false);
  const [excelVDesde, setExcelVDesde] = useState("");
  const [excelVHasta, setExcelVHasta] = useState("");
  const [exportandoVentas, setExportandoVentas] = useState(false);
  const [procesandoAbono, setProcesandoAbono] = useState(false);

  // Paginación
  const [paginaActual, setPaginaActual] = useState(1);
  const itemsPorPagina = 20;

  // --- ESTADOS PARA MODAL ABONO MEJORADO ---
  const [abonoMetodo, setAbonoMetodo] = useState<
    "EFECTIVO" | "DEPOSITO" | "MIXTO"
  >("EFECTIVO");
  const [abonoEfectivo, setAbonoEfectivo] = useState("");
  const [abonoDeposito, setAbonoDeposito] = useState("");
  const [abonoReferencia, setAbonoReferencia] = useState("");
  const [abonoBanco, setAbonoBanco] = useState("");
  const [bancosLista, setBancosLista] = useState<any[]>([]);
  const [mostrarNuevoBanco, setMostrarNuevoBanco] = useState(false);
  const [nuevoBancoNombre, setNuevoBancoNombre] = useState("");

  // --- ESTADO PARA FORMATO DE IMPRESIÓN DE ABONO ---
  const [mostrarFormatoAbono, setMostrarFormatoAbono] = useState(false);
  const [datosAbonoParaImprimir, setDatosAbonoParaImprimir] =
    useState<any>(null);
  const [configuracion, setConfiguracion] = useState<any>(null);

  const inputMontoRef = useRef<HTMLInputElement>(null);

  const mostrarNotificacion = useCallback(
    (mensaje: string, tipo: "success" | "error" = "success") => {
      setNotificacion(mensaje);
      setTimeout(() => setNotificacion(null), 3000);
    },
    [],
  );

  const mostrarConfirmacion = useCallback(
    (mensaje: string, onConfirm: () => void) => {
      setConfirmacion({ visible: true, mensaje, onConfirm });
    },
    [],
  );

  const cargarDatos = useCallback(async () => {
    setCargando(true);
    const resVentas = await (window as any).electronAPI.obtenerVentas({
      page: 1,
      limit: 500,
    });
    if (resVentas.success) setVentas(resVentas.data);
    const resProductos = await (window as any).electronAPI.obtenerProductos();
    if (resProductos.success) setProductos(resProductos.data);

    // ✅ A2 FIX: cargar configuración de empresa
    const resConfig = await (window as any).electronAPI.obtenerConfiguracion();
    if (resConfig) setConfiguracion(resConfig);

    setCargando(false);
  }, []);

  const cargarBancos = useCallback(async () => {
    try {
      const res = await (window as any).electronAPI.obtenerBancos();
      if (res.success) setBancosLista(res.data);
    } catch {}
  }, []);

  useEffect(() => {
    cargarDatos();
    cargarBancos();
  }, [cargarDatos, cargarBancos]);

  const handleEntregar = useCallback((venta: any) => {
    // Abrir modal de entrega parcial
    setVentaEntrega(venta);
    const iniciales: Record<number, number> = {};
    (venta.detalles || []).forEach((d: any) => {
      const pendiente = Number(d.cantidad) - Number(d.cantidadEntregada || 0);
      iniciales[d.id] = pendiente > 0 ? pendiente : 0;
    });
    setEntregasCantidades(iniciales);
  }, []);

  const confirmarEntrega = useCallback(async () => {
    if (!ventaEntrega || procesandoEntrega) return;
    setProcesandoEntrega(true);
    try {
      const entregas = Object.entries(entregasCantidades)
        .filter(([, cant]) => cant > 0)
        .map(([detalleId, cantidadEntregar]) => ({
          detalleId: Number(detalleId),
          cantidadEntregar,
        }));

      if (entregas.length === 0) {
        mostrarNotificacion("⚠️ No hay cantidades para entregar", "error");
        setProcesandoEntrega(false);
        return;
      }

      const res = await (window as any).electronAPI.entregaParcial({
        ventaId: ventaEntrega.id,
        entregas,
      });

      if (res.success) {
        mostrarNotificacion(
          res.estadoEntrega === "ENTREGADO"
            ? "✅ Entrega completa confirmada"
            : "✅ Entrega parcial registrada",
        );
        setVentaEntrega(null);
        await cargarDatos();
      } else {
        mostrarNotificacion(`❌ ${res.error}`, "error");
      }
    } catch (err: any) {
      mostrarNotificacion(`❌ ${err.message}`, "error");
    }
    setProcesandoEntrega(false);
  }, [
    ventaEntrega,
    entregasCantidades,
    procesandoEntrega,
    cargarDatos,
    mostrarNotificacion,
  ]);
  const handleGuardarAbono = useCallback(
    async (e?: React.FormEvent) => {
      if (e) e.preventDefault();
      if (!ventaAbono || procesandoAbono) return;

      const montoNumerico = Math.max(0, Number(montoAbono) || 0);
      if (montoNumerico <= 0 || isNaN(montoNumerico)) {
        mostrarNotificacion("⚠️ Ingresa un monto válido", "error");
        return;
      }
      const totalVenta = Number(ventaAbono.total || 0);
      const creditoOriginal = Number(ventaAbono.pagoCredito || 0);

      const deudaBase =
        creditoOriginal > 0
          ? creditoOriginal
          : ventaAbono.estadoPago === "PENDIENTE" ||
              ventaAbono.estadoPago === "PARCIAL"
            ? totalVenta
            : 0;

      const abonadoPrevio = ventaAbono.abonos
        ? ventaAbono.abonos.reduce((acc: number, curr: any) => {
            const notaMencionaSaldoFavor = (curr.nota || "")
              .toLowerCase()
              .includes("saldo a favor");
            const sinMetodosPago =
              Number(curr.pagoEfectivo || 0) === 0 &&
              Number(curr.pagoDeposito || 0) === 0;
            const esSaldoFavor =
              notaMencionaSaldoFavor ||
              (sinMetodosPago && Number(curr.monto) > 0);
            return (
              acc + (curr.anulado || esSaldoFavor ? 0 : Number(curr.monto))
            );
          }, 0)
        : 0;

      const saldoAnteriorVenta = deudaBase - abonadoPrevio;
      let saldoNuevoVenta = saldoAnteriorVenta - montoNumerico;
      if (saldoNuevoVenta < 0) saldoNuevoVenta = 0;

      const usuarioStr = localStorage.getItem("usuario_ferreteria");
      const usuarioObj = usuarioStr ? JSON.parse(usuarioStr) : null;
      const usuarioId = usuarioObj?.id;

      // Determinar pagos según método seleccionado
      let pEfectivo = 0,
        pDeposito = 0;
      let refDep: string | null = null,
        bancoDep: string | null = null;

      if (abonoMetodo === "EFECTIVO") {
        pEfectivo = montoNumerico;
      } else {
        // Caso DEPOSITO o MIXTO
        pEfectivo = abonoMetodo === "MIXTO" ? Number(abonoEfectivo) || 0 : 0;
        pDeposito =
          abonoMetodo === "MIXTO" ? Number(abonoDeposito) || 0 : montoNumerico;

        // 🔥 LÓGICA CORREGIDA: Asignar PENDIENTE si el input está vacío
        refDep =
          abonoReferencia.trim() !== ""
            ? abonoReferencia.trim().toUpperCase()
            : "PENDIENTE";

        bancoDep =
          abonoBanco.trim() !== ""
            ? abonoBanco.trim().toUpperCase()
            : "PENDIENTE";
      }

      // 🗑️ SE ELIMINÓ LA VALIDACIÓN: if (pDeposito > 0 && !refDep) { ... }
      // Ahora permite avanzar siempre.

      const partes: string[] = [];
      if (pEfectivo > 0) partes.push(`Efectivo Q${pEfectivo.toFixed(2)}`);
      if (pDeposito > 0) partes.push(`Depósito Q${pDeposito.toFixed(2)}`);

      setProcesandoAbono(true);

      try {
        const res = await (window as any).electronAPI.realizarAbono({
          ventaId: ventaAbono.id,
          monto: montoNumerico,
          liquidarVenta: marcarPagado,
          usuarioId: usuarioId,
          pagoEfectivo: pEfectivo,
          pagoDeposito: pDeposito,
          referenciaDeposito: refDep,
          bancoDeposito: bancoDep,
          nota: `Abono: ${partes.join(" + ")}`,
        });

        if (res.success) {
          mostrarNotificacion(
            marcarPagado
              ? "✅ Deuda liquidada completamente"
              : "✅ Abono registrado correctamente",
          );

          const datosTicket = {
            fecha: new Date().toLocaleString("es-GT"),
            cliente: ventaAbono.cliente?.nombre || "Consumidor Final",
            idVenta: ventaAbono.id,
            montoOriginal: deudaBase,
            deudaAnterior: saldoAnteriorVenta,
            montoAbonado: montoNumerico,
            nuevoSaldo: saldoNuevoVenta,
            pagoEfectivo: pEfectivo,
            pagoDeposito: pDeposito,
            referenciaBancaria: refDep,
            bancoDeposito: bancoDep,
            // ✅ A2 FIX: usar datos reales de la DB
            empresaNombre: configuracion?.nombre || "Mi Empresa",
            empresaDireccion: configuracion?.direccion || "Ciudad",
            empresaTel: configuracion?.telefono || "",
            empresaNit: configuracion?.nit || "C/F",
          };

          if (imprimirTicket) {
            setDatosAbonoParaImprimir(datosTicket);
            setMostrarFormatoAbono(true);
          }

          setVentaAbono(null);
          setMontoAbono("");
          setMarcarPagado(false);
          setImprimirTicket(true);
          await cargarDatos();
        } else {
          mostrarNotificacion("❌ Error: " + res.error, "error");
        }
      } catch (error: any) {
        mostrarNotificacion("❌ Error inesperado al procesar", "error");
      } finally {
        setProcesandoAbono(false);
      }
    },
    [
      ventaAbono,
      procesandoAbono,
      montoAbono,
      marcarPagado,
      imprimirTicket,
      abonoMetodo,
      abonoEfectivo,
      abonoDeposito,
      abonoReferencia,
      abonoBanco,
      cargarDatos,
      mostrarNotificacion,
    ],
  );

  const abrirModalAbono = useCallback((venta: any) => {
    setVentaAbono(venta);
    setMontoAbono("");
    setMarcarPagado(false);
    setImprimirTicket(true);
    setProcesandoAbono(false);
    setAbonoMetodo("EFECTIVO");
    setAbonoEfectivo("");
    setAbonoDeposito("");
    setAbonoReferencia("");
    setAbonoBanco("");
    requestAnimationFrame(() => {
      inputMontoRef.current?.focus();
    });
  }, []);

  const handleEditar = useCallback((venta: any) => {
    const itemsFormateados = venta.detalles.map((d: any) => ({
      id: d.producto.id,
      nombre: d.producto.nombre,
      precio: Number(d.precioUnitario),
      cantidad: d.cantidad,
      subtotal: d.cantidad * d.precioUnitario,
    }));
    setVentaAEditar(venta);
    setCarritoEdit(itemsFormateados);
    setBusqueda("");
  }, []);

  const agregarAlCarritoEdit = useCallback(
    (producto: any) => {
      const existe = carritoEdit.find((item) => item.id === producto.id);
      if (existe) {
        setCarritoEdit(
          carritoEdit.map((item) =>
            item.id === producto.id
              ? {
                  ...item,
                  cantidad: item.cantidad + 1,
                  subtotal: (item.cantidad + 1) * item.precio,
                }
              : item,
          ),
        );
      } else {
        setCarritoEdit([
          ...carritoEdit,
          {
            id: producto.id,
            nombre: producto.nombre,
            precio: producto.precioVenta,
            cantidad: 1,
            subtotal: producto.precioVenta,
          },
        ]);
      }
    },
    [carritoEdit],
  );

  const cambiarCantidad = useCallback(
    (id: number, cantidad: number) => {
      if (cantidad < 1) return;
      setCarritoEdit(
        carritoEdit.map((item) =>
          item.id === id
            ? { ...item, cantidad, subtotal: cantidad * item.precio }
            : item,
        ),
      );
    },
    [carritoEdit],
  );

  const eliminarDelCarrito = useCallback(
    (id: number) => {
      setCarritoEdit(carritoEdit.filter((item) => item.id !== id));
    },
    [carritoEdit],
  );

  const guardarEdicion = useCallback(async () => {
    if (procesandoEdicion) return; // 🛡️ Barrera anti-doble-clic
    if (carritoEdit.length === 0) {
      mostrarNotificacion("⚠️ El pedido no puede quedar vacío", "error");
      return;
    }
    setProcesandoEdicion(true); // 🛡️ Bloquear
    try {
      const totalNuevo = carritoEdit.reduce(
        (sum, item) => sum + item.subtotal,
        0,
      );
      const datos = {
        ventaId: ventaAEditar.id,
        clienteId: ventaAEditar.cliente?.id,
        nuevosDetalles: carritoEdit,
        nuevoTotal: totalNuevo,
      };
      const res = await (window as any).electronAPI.editarVenta(datos);
      if (res.success) {
        mostrarNotificacion("✅ Venta modificada con éxito");
        setVentaAEditar(null);
        setCarritoEdit([]);
        await cargarDatos();
      } else {
        mostrarNotificacion("❌ Error: " + res.error, "error");
      }
    } catch (error: any) {
      mostrarNotificacion("❌ Error inesperado al editar", "error");
    } finally {
      setProcesandoEdicion(false); // 🛡️ Desbloquear siempre
    }
  }, [
    procesandoEdicion,
    carritoEdit,
    ventaAEditar,
    cargarDatos,
    mostrarNotificacion,
  ]);

  const handleImprimirHistorial = useCallback(
    async (ventaSeleccionada: any, formato: "TICKET" | "CARTA" = "TICKET") => {
      if (!ventaSeleccionada) return;
      const datosHistorial = {
        cliente: ventaSeleccionada.cliente?.nombre || "Consumidor Final",
        ventaId: ventaSeleccionada.id,
        totalVenta: ventaSeleccionada.total,
        saldoActual: ventaSeleccionada.cliente?.saldoActual || 0,
        listaAbonos: ventaSeleccionada.abonos || [],
        // Campos de pago inicial para calcular saldo correcto en ventas mixtas
        pagoEfectivo: Number(ventaSeleccionada.pagoEfectivo || 0),
        pagoDeposito: Number(ventaSeleccionada.pagoDeposito || 0),
        pagoCredito: Number(ventaSeleccionada.pagoCredito || 0),
        estadoPago: ventaSeleccionada.estadoPago,
        formato, // 🔥 Pasar formato al backend
        config: null,
      };
      await (window as any).electronAPI.imprimirHistorialAbonos(datosHistorial);
    },
    [],
  );

  const handleReimprimir = useCallback((ventaId: number) => {
    // Mostrar selector de formato en vez de imprimir directo
    setVentaIdReimprimir(ventaId);
    setSelectorFormatoVisible(true);
  }, []);

  const ejecutarReimpresion = useCallback(
    async (formato: "ticket" | "carta") => {
      if (!ventaIdReimprimir) return;
      try {
        const resultado = await (window as any).ipcRenderer.invoke(
          "abrir-impresion",
          ventaIdReimprimir,
          formato,
        );
        if (!resultado.success) {
          mostrarNotificacion(
            "No se pudo abrir la ventana de impresion: " + resultado.error,
            "error",
          );
        }
      } catch (error) {
        mostrarNotificacion(
          "Error al intentar comunicar con el proceso de impresion",
          "error",
        );
      }
    },
    [mostrarNotificacion, ventaIdReimprimir],
  );

  // --- LÓGICA DE FILTRADO ---
  const ventasFiltradas = ventas.filter((v) => {
    const nombreCliente = v.cliente
      ? v.cliente.nombre.toLowerCase()
      : "consumidor final";
    const coincideTexto =
      nombreCliente.includes(filtroBusqueda.toLowerCase()) ||
      v.id.toString().includes(filtroBusqueda);
    const coincideEntrega =
      filtroEstadoEntrega === "TODOS" ||
      v.estadoEntrega === filtroEstadoEntrega;
    const coincidePago =
      filtroEstadoPago === "TODOS" || v.estadoPago === filtroEstadoPago;
    const tipoReal = v.tipoPago ? v.tipoPago.toUpperCase() : "CONTADO";
    const coincideTipoPago =
      filtroTipoPago === "TODOS" || tipoReal === filtroTipoPago;
    const fechaVentaLocal = new Date(v.createdAt).toLocaleDateString("en-CA");
    const coincideFecha = fechaFiltro ? fechaVentaLocal === fechaFiltro : true;
    return (
      coincideTexto &&
      coincideEntrega &&
      coincidePago &&
      coincideTipoPago &&
      coincideFecha
    );
  });

  const totalEdit = carritoEdit.reduce((sum, item) => sum + item.subtotal, 0);
  const productosFiltradosParaEdit = productos.filter((p) =>
    p.nombre.toLowerCase().includes(busqueda.toLowerCase()),
  );

  // Reset de página cuando cambian los filtros
  useEffect(() => {
    setPaginaActual(1);
  }, [
    filtroBusqueda,
    filtroEstadoEntrega,
    filtroEstadoPago,
    filtroTipoPago,
    fechaFiltro,
  ]);

  const handleAnularVenta = useCallback(async () => {
    if (!ventaAAnular || !motivoAnulacion.trim()) {
      mostrarNotificacion("⚠️ Debes ingresar un motivo para anular", "error");
      return;
    }
    const usuarioStr = localStorage.getItem("usuario_ferreteria");
    const usuarioObj = usuarioStr ? JSON.parse(usuarioStr) : null;
    const adminId = usuarioObj?.id;
    if (usuarioObj?.rol !== "ADMIN") {
      mostrarNotificacion(
        "⛔ Solo un administrador puede anular ventas",
        "error",
      );
      return;
    }
    setProcesandoAnulacion(true);
    try {
      const res = await (window as any).electronAPI.anularVenta({
        ventaId: ventaAAnular.id,
        motivo: motivoAnulacion,
        usuarioId: adminId,
      });
      if (res.success) {
        mostrarNotificacion("✅ Venta anulada y stock restaurado");
        setVentaAAnular(null);
        setMotivoAnulacion("");
        await cargarDatos();
      } else {
        mostrarNotificacion("❌ Error: " + res.error, "error");
      }
    } catch (error) {
      mostrarNotificacion("❌ Error de comunicación con el sistema", "error");
    } finally {
      setProcesandoAnulacion(false);
    }
  }, [ventaAAnular, motivoAnulacion, cargarDatos, mostrarNotificacion]);

  const exportarVentasExcel = useCallback(async () => {
    if (!excelVDesde || !excelVHasta) {
      mostrarNotificacion("⚠️ Selecciona ambas fechas", "error");
      return;
    }
    setExportandoVentas(true);
    try {
      // Llama al ipcMain.handle("exportar-ventas-excel") que YA tienes en main.ts
      const res = await (window as any).electronAPI.exportarVentasExcel({
        fechaInicio: excelVDesde,
        fechaFin: excelVHasta,
      });
      if (res.success) {
        mostrarNotificacion("✅ Ventas exportadas correctamente");
        setModalExcelVentas(false);
      } else if (res.error !== "Cancelado") {
        mostrarNotificacion("❌ Error: " + res.error, "error");
      }
    } catch (e: any) {
      mostrarNotificacion("❌ Error inesperado: " + e.message, "error");
    }
    setExportandoVentas(false);
  }, [excelVDesde, excelVHasta, mostrarNotificacion]);

  const usuarioActualParsed = (() => {
    try {
      return JSON.parse(localStorage.getItem("usuario_ferreteria") || "{}");
    } catch {
      return {};
    }
  })();
  const esAdminGlobal = usuarioActualParsed?.rol === "ADMIN";

  return (
    <div className="space-y-6 h-full flex flex-col relative text-slate-800">
      {/* TOAST */}
      {notificacion && (
        <div
          className={`fixed top-4 right-4 z-[9999] px-6 py-4 rounded-xl shadow-2xl animate-in slide-in-from-top-5 duration-300 ${notificacion.includes("Error") || notificacion.includes("❌") || notificacion.includes("⚠️") ? "bg-red-500 text-white" : "bg-emerald-500 text-white"}`}
        >
          <p className="font-bold text-sm">{notificacion}</p>
        </div>
      )}

      {/* MODAL CONFIRMACIÓN */}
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
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-xl font-bold text-sm shadow-md transition-all active:scale-95"
                >
                  Confirmar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <header className="flex justify-between items-center shrink-0">
        <div>
          <h2 className="text-3xl font-black text-slate-800 uppercase tracking-tighter">
            🧾 Historial y Cobros
          </h2>
          <p className="text-slate-500">
            Gestiona entregas, abonos y ediciones
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setModalExcelVentas(true)}
            className="bg-emerald-600 hover:bg-emerald-500 text-white font-black py-2 px-5 rounded-xl transition-all shadow-lg shadow-emerald-200 flex items-center gap-2 whitespace-nowrap active:scale-95"
          >
            <span>📊</span>
            <span className="hidden lg:inline">EXPORTAR EXCEL</span>
          </button>
          <button
            onClick={cargarDatos}
            className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 px-6 py-2 rounded-xl font-bold shadow-sm transition-colors flex items-center gap-2"
          >
            🔄 Refrescar
          </button>
        </div>
      </header>

      {/* FILTROS */}
      <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl flex flex-col lg:flex-row gap-4 shadow-sm">
        <div className="flex-1 relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
            🔍
          </span>
          <input
            type="text"
            placeholder="Buscar por Cliente o #ID..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 transition-all font-medium text-slate-700"
            value={filtroBusqueda}
            onChange={(e) => setFiltroBusqueda(e.target.value)}
          />
        </div>
        <div className="flex gap-4 flex-wrap">
          <select
            value={filtroEstadoEntrega}
            onChange={(e) => setFiltroEstadoEntrega(e.target.value)}
            className="px-3 py-2.5 rounded-xl border border-slate-300 bg-white font-bold text-slate-600 outline-none focus:border-blue-400 cursor-pointer"
          >
            <option value="TODOS">🚚 Todas Entregas</option>
            <option value="POR_ENVIAR">⏳ Por Enviar</option>
            <option value="PARCIAL">📦 Parciales</option>
            <option value="ENTREGADO">✅ Entregados</option>
          </select>
          <select
            value={filtroEstadoPago}
            onChange={(e) => setFiltroEstadoPago(e.target.value)}
            className="px-3 py-2.5 rounded-xl border border-slate-300 bg-white font-bold text-slate-600 outline-none focus:border-blue-400 cursor-pointer"
          >
            <option value="TODOS">💰 Todos Pagos</option>
            <option value="PENDIENTE">🔴 Pendientes</option>
            <option value="PARCIAL">🟡 Parciales</option>
            <option value="PAGADO">🟢 Pagados</option>
          </select>
          <select
            value={filtroTipoPago}
            onChange={(e) => setFiltroTipoPago(e.target.value)}
            className="px-3 py-2.5 rounded-xl border border-slate-300 bg-white font-bold text-slate-600 outline-none focus:border-blue-400 cursor-pointer"
          >
            <option value="TODOS">💳 Todo Tipo</option>
            <option value="CONTADO">💵 Contado</option>
            <option value="CREDITO">📝 Crédito</option>
          </select>
          <input
            type="date"
            value={fechaFiltro}
            onChange={(e) => setFechaFiltro(e.target.value)}
            className="px-3 py-2.5 rounded-xl border border-slate-300 bg-white font-bold text-slate-600 outline-none focus:border-blue-400 cursor-pointer"
          />
        </div>
      </div>

      {/* ✅ TABLA — overflow-x-auto para scroll horizontal en pantallas pequeñas */}
      <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm flex-1 overflow-y-auto">
        <div className="overflow-x-auto h-full">
          <table className="w-full min-w-[900px] text-left border-collapse">
            <thead className="bg-slate-100 text-slate-500 uppercase text-[11px] sticky top-0 z-10 font-bold tracking-wider">
              <tr>
                <th className="px-3 py-2 border-b border-slate-200 whitespace-nowrap w-[60px]">
                  # ID
                </th>
                <th className="px-3 py-2 border-b border-slate-200 whitespace-nowrap w-[110px]">
                  Fecha
                </th>
                <th className="px-3 py-2 border-b border-slate-200 w-[100px]">
                  Estado
                </th>
                <th className="px-3 py-2 border-b border-slate-200 w-[110px]">
                  Tipo
                </th>
                {/* ✅ CLIENTE — max-w para truncar nombres largos */}
                <th className="px-3 py-2 border-b border-slate-200 max-w-[160px]">
                  Cliente
                </th>
                <th className="px-3 py-2 border-b border-slate-200 w-[90px]">
                  Cajero
                </th>
                <th className="px-3 py-2 text-center border-b border-slate-200 w-[70px]">
                  Detalle
                </th>
                <th className="px-3 py-2 text-right border-b border-slate-200 w-[90px]">
                  Total
                </th>
                {/* ✅ ACCIONES — ancho fijo garantizado */}
                <th className="px-2 py-2 text-center border-b border-slate-200 min-w-[220px] w-[220px]">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-600 text-sm">
              {ventasFiltradas.length > 0 ? (
                ventasFiltradas
                  .slice(
                    (paginaActual - 1) * itemsPorPagina,
                    paginaActual * itemsPorPagina,
                  )
                  .map((v) => {
                    const esAnulada = Boolean(v.anulada);
                    const esAdmin = esAdminGlobal;
                    const esCreditoPuro =
                      v.tipoPago?.toUpperCase() === "CREDITO" &&
                      Number(v.pagoEfectivo || 0) === 0 &&
                      Number(v.pagoDeposito || 0) === 0;
                    const sinAbonos = v.estadoPago === "PENDIENTE";
                    const pendienteEntregaTotal =
                      v.estadoEntrega === "POR_ENVIAR";
                    const puedeEditar =
                      !esAnulada &&
                      esCreditoPuro &&
                      sinAbonos &&
                      pendienteEntregaTotal;

                    return (
                      <tr
                        key={v.id}
                        className={`transition-all group relative ${esAnulada ? "bg-slate-50/50 opacity-60 grayscale-[0.5] cursor-not-allowed" : "hover:bg-blue-50/50"}`}
                      >
                        <td
                          className={`px-3 py-2 font-mono font-bold text-xs whitespace-nowrap ${esAnulada ? "text-slate-300" : "text-slate-400"}`}
                        >
                          #{v.id}
                        </td>
                        {/* ✅ Fecha — whitespace-nowrap para que no parta en dos líneas */}
                        <td
                          className={`px-3 py-2 text-xs font-medium whitespace-nowrap ${esAnulada ? "text-slate-400 line-through" : ""}`}
                        >
                          {new Date(v.createdAt).toLocaleDateString("es-GT", {
                            day: "2-digit",
                            month: "2-digit",
                            year: "2-digit",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex flex-col gap-1 items-start">
                            {esAnulada ? (
                              <div className="group/motivo relative">
                                <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-red-100 text-red-500 border border-red-200 shadow-sm animate-pulse cursor-help">
                                  ANULADA 🚫
                                </span>
                                <div className="absolute bottom-full left-0 mb-2 hidden group-hover/motivo:block w-56 p-3 bg-slate-800 text-white text-[11px] rounded-xl shadow-2xl z-50 border border-slate-700">
                                  <p className="font-black text-red-400 uppercase tracking-tighter mb-1 border-b border-slate-700 pb-1">
                                    Motivo de Anulación
                                  </p>
                                  <p className="italic text-slate-300">
                                    "
                                    {(v as any).motivoAnulacion ||
                                      "Sin motivo especificado"}
                                    "
                                  </p>
                                </div>
                              </div>
                            ) : (
                              <>
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase border ${v.estadoPago === "PAGADO" ? "bg-emerald-50 border-emerald-200 text-emerald-600" : v.estadoPago === "PARCIAL" ? "bg-amber-50 border-amber-200 text-amber-600" : "bg-red-50 border-red-200 text-red-600"}`}
                                >
                                  {v.estadoPago}
                                </span>
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase border ${v.estadoEntrega === "ENTREGADO" ? "bg-blue-50 border-blue-200 text-blue-600" : v.estadoEntrega === "PARCIAL" ? "bg-purple-50 border-purple-200 text-purple-600" : "bg-amber-50 border-amber-200 text-amber-600"}`}
                                >
                                  {v.estadoEntrega.replace("_", " ")}
                                </span>
                              </>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          {(() => {
                            const badge = obtenerBadgePago(v);
                            return (
                              <div className="group relative inline-block">
                                <span
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold text-xs uppercase border ${badge.color} transition-all cursor-help`}
                                >
                                  <span className="text-base">
                                    {badge.icon}
                                  </span>
                                  {badge.label}
                                </span>
                                {badge.tipo === "mixto" && (
                                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-10 pointer-events-none">
                                    <div className="bg-slate-800 text-white text-xs px-3 py-2 rounded-lg shadow-lg whitespace-nowrap">
                                      <div className="font-bold mb-1">
                                        Desglose:
                                      </div>
                                      {badge.desglose}
                                      <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1">
                                        <div className="border-4 border-transparent border-t-slate-800"></div>
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })()}
                        </td>
                        {/* ✅ CLIENTE — truncado con ellipsis + tooltip nativo en hover */}
                        <td
                          className={`px-3 py-2 font-bold max-w-[160px] ${esAnulada ? "text-slate-400 line-through decoration-slate-300" : "text-slate-700"}`}
                        >
                          <span
                            className="block truncate"
                            title={
                              v.cliente ? v.cliente.nombre : "Consumidor Final"
                            }
                          >
                            {v.cliente ? v.cliente.nombre : "Consumidor Final"}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-xs text-slate-400 italic whitespace-nowrap">
                          {v.usuario?.nombre || "Sistema"}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <button
                            onClick={() => setVentaDetalle(v)}
                            className={`text-[10px] uppercase font-bold tracking-widest transition-colors ${esAnulada ? "text-slate-300 hover:text-slate-500" : "text-slate-400 hover:text-blue-600 underline"}`}
                          >
                            Ver items
                          </button>
                        </td>
                        <td
                          className={`px-3 py-2 text-right font-black text-base whitespace-nowrap ${esAnulada ? "text-slate-300 line-through decoration-1" : "text-emerald-600"}`}
                        >
                          Q{Number(v.total).toFixed(2)}
                        </td>
                        {/* ✅ ACCIONES — ancho fijo, nunca se comprime */}
                        <td className="px-2 py-2 min-w-[220px] w-[220px] whitespace-nowrap">
                          <div className="flex flex-nowrap items-center gap-1 justify-center">
                            {/* Reimprimir */}
                            <button
                              onClick={() => handleReimprimir(v.id)}
                              className="p-1.5 bg-white border border-slate-200 hover:bg-slate-800 hover:text-white text-slate-500 rounded-md transition-all shadow-sm"
                              title="Reimprimir Recibo"
                            >
                              🖨️
                            </button>

                            {/* EDITAR - PROTEGIDO */}
                            {puedeEditar ? (
                              <button
                                onClick={() => handleEditar(v)}
                                title="Editar Pedido"
                                className="bg-amber-100 hover:bg-amber-200 text-amber-700 p-1.5 rounded-md transition-all animate-pulse"
                              >
                                ✏️
                              </button>
                            ) : (
                              <div className="flex items-center justify-center">
                                {!esAnulada &&
                                  v.estadoEntrega === "POR_ENVIAR" && (
                                    <span
                                      title="No editable: tiene pagos o es mixto"
                                      className="grayscale opacity-30 cursor-not-allowed"
                                    >
                                      🔒
                                    </span>
                                  )}
                              </div>
                            )}

                            {/* Entregar */}
                            {!esAnulada && v.estadoEntrega !== "ENTREGADO" ? (
                              <button
                                onClick={() => handleEntregar(v)}
                                title={
                                  v.estadoEntrega === "PARCIAL"
                                    ? "Continuar entrega"
                                    : "Entregar"
                                }
                                className="bg-blue-100 hover:bg-blue-200 text-blue-700 p-1.5 rounded-md transition-all"
                              >
                                🚚
                              </button>
                            ) : (
                              <span />
                            )}

                            {/* Abonar */}
                            {!esAnulada &&
                            (v.estadoPago === "PENDIENTE" ||
                              v.estadoPago === "PARCIAL") ? (
                              <button
                                onClick={() => abrirModalAbono(v)}
                                title="Abonar"
                                className="bg-emerald-100 hover:bg-emerald-200 text-emerald-700 p-1.5 rounded-md transition-all"
                              >
                                💸
                              </button>
                            ) : (
                              <span />
                            )}

                            {/* Anular */}
                            {!esAnulada && esAdmin ? (
                              <button
                                onClick={() => setVentaAAnular(v)}
                                title="Anular"
                                className="bg-red-50 hover:bg-red-500 hover:text-white text-red-600 p-1.5 rounded-md border border-red-100 transition-all shadow-sm"
                              >
                                🚫
                              </button>
                            ) : (
                              <span />
                            )}

                            {/* Historial */}
                            <button
                              onClick={() => setVentaHistorial(v)}
                              className="p-1.5 hover:bg-slate-100 text-slate-500 rounded-md transition-colors"
                              title="Ver Historial"
                            >
                              📜
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
              ) : (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-slate-400">
                    <div className="flex flex-col items-center gap-2">
                      <span className="text-3xl">🔍</span>
                      <span className="font-bold">
                        No se encontraron ventas
                      </span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* PAGINACIÓN */}
      {ventasFiltradas.length > itemsPorPagina && (
        <div className="flex items-center justify-center gap-4 py-4 bg-white border border-slate-200 rounded-2xl shadow-sm shrink-0">
          <button
            onClick={() => setPaginaActual((p) => Math.max(p - 1, 1))}
            disabled={paginaActual === 1}
            className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            ← Anterior
          </button>
          <span className="text-sm font-bold text-slate-500">
            Página {paginaActual} de{" "}
            {Math.ceil(ventasFiltradas.length / itemsPorPagina)}
          </span>
          <button
            onClick={() =>
              setPaginaActual((p) =>
                Math.min(
                  p + 1,
                  Math.ceil(ventasFiltradas.length / itemsPorPagina),
                ),
              )
            }
            disabled={
              paginaActual ===
              Math.ceil(ventasFiltradas.length / itemsPorPagina)
            }
            className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            Siguiente →
          </button>
        </div>
      )}

      {/* MODAL 1: DETALLE DE PRODUCTOS */}
      {ventaDetalle && (
        <div className="fixed inset-0 bg-slate-900/40 flex items-center justify-center z-50 backdrop-blur-sm p-4">
          <div className="bg-white border border-slate-200 w-full max-w-lg rounded-2xl shadow-2xl p-6 animate-scale-in">
            <h3 className="text-xl font-bold text-slate-800 mb-4 border-b border-slate-100 pb-2">
              📦 Detalle Venta #{ventaDetalle.id}
            </h3>
            <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
              {ventaDetalle.detalles.map((d: any, i: number) => (
                <div
                  key={i}
                  className="flex justify-between items-center bg-slate-50 p-3 rounded-lg border border-slate-100"
                >
                  <div>
                    <div className="text-slate-700 font-bold">
                      {d.producto.nombre}
                    </div>
                    <div className="text-xs text-slate-500">
                      Cantidad: {d.cantidad}
                    </div>
                  </div>
                  <div className="text-emerald-600 font-mono font-bold">
                    Q{Number(d.precioUnitario).toFixed(2)}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setVentaDetalle(null)}
                className="bg-white border border-slate-200 text-slate-600 px-6 py-3 rounded-xl font-bold hover:bg-slate-50 transition-colors"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: ABONAR */}
      {ventaAbono &&
        (() => {
          const totalVenta = Number(ventaAbono.total);
          const creditoOriginal = Number(ventaAbono.pagoCredito || 0);
          const efectivoOriginal = Number(ventaAbono.pagoEfectivo || 0);
          const depositoOriginal = Number(ventaAbono.pagoDeposito || 0);
          const deudaBase =
            creditoOriginal > 0
              ? creditoOriginal
              : ventaAbono.estadoPago === "PENDIENTE" ||
                  ventaAbono.estadoPago === "PARCIAL"
                ? totalVenta
                : 0;
          const esVentaMixta = efectivoOriginal > 0 || depositoOriginal > 0;
          const abonadoPreviamente = ventaAbono.abonos
            ? ventaAbono.abonos.reduce((sum: number, abono: any) => {
                const notaMencionaSaldoFavor = (abono.nota || "")
                  .toLowerCase()
                  .includes("saldo a favor");
                const sinMetodosPago =
                  Number(abono.pagoEfectivo || 0) === 0 &&
                  Number(abono.pagoDeposito || 0) === 0;
                const esSaldoFavor =
                  notaMencionaSaldoFavor ||
                  (sinMetodosPago && Number(abono.monto) > 0);
                return (
                  sum +
                  (abono.anulado || esSaldoFavor ? 0 : Number(abono.monto))
                );
              }, 0)
            : 0;
          let saldoPendienteVenta = deudaBase - abonadoPreviamente;
          if (saldoPendienteVenta < 0) saldoPendienteVenta = 0;
          const deudaActual = saldoPendienteVenta;
          const tieneDeuda = deudaActual > 0.01;
          const deudaGlobalCliente = Number(
            ventaAbono.cliente?.saldoActual || 0,
          );

          return (
            <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-[200] backdrop-blur-sm p-4">
              <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-scale-in flex flex-col max-h-[90vh]">
                <div className="bg-gradient-to-r from-emerald-600 to-emerald-700 p-5 text-white">
                  <h3 className="text-lg font-black uppercase tracking-wide">
                    💸 Abonar a Deuda
                  </h3>
                  <p className="text-emerald-100 text-sm mt-1">
                    Venta #{ventaAbono.id} —{" "}
                    {ventaAbono.cliente?.nombre || "Consumidor Final"}
                  </p>
                </div>
                <div className="p-5 space-y-4 overflow-y-auto">
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2">
                    <div className="flex justify-between text-xs text-slate-400">
                      <span>Total Original:</span>
                      <span>Q{totalVenta.toFixed(2)}</span>
                    </div>
                    {esVentaMixta && creditoOriginal > 0 && (
                      <>
                        {efectivoOriginal > 0 && (
                          <div className="flex justify-between text-xs text-slate-400">
                            <span>💵 Pagado efectivo:</span>
                            <span>- Q{efectivoOriginal.toFixed(2)}</span>
                          </div>
                        )}
                        {depositoOriginal > 0 && (
                          <div className="flex justify-between text-xs text-slate-400">
                            <span>🏦 Pagado depósito:</span>
                            <span>- Q{depositoOriginal.toFixed(2)}</span>
                          </div>
                        )}
                        <div className="flex justify-between text-xs text-purple-500 font-bold">
                          <span>📝 Crédito asignado:</span>
                          <span>Q{creditoOriginal.toFixed(2)}</span>
                        </div>
                      </>
                    )}
                    <div className="flex justify-between text-xs text-slate-400">
                      <span>Abonado antes:</span>
                      <span>- Q{abonadoPreviamente.toFixed(2)}</span>
                    </div>
                    <div className="h-px bg-slate-200" />
                    <div className="flex justify-between items-end">
                      <div>
                        <div className="text-red-500 font-bold uppercase text-[10px]">
                          Deuda Pendiente
                        </div>
                        <div
                          className={`text-2xl font-black ${tieneDeuda ? "text-red-500" : "text-emerald-500"}`}
                        >
                          Q{deudaActual.toFixed(2)}
                        </div>
                        {deudaGlobalCliente > deudaActual &&
                          deudaGlobalCliente > 0 && (
                            <div className="text-[10px] text-slate-400 mt-0.5">
                              (Deuda Global: Q{deudaGlobalCliente.toFixed(2)})
                            </div>
                          )}
                      </div>
                      <button
                        type="button"
                        disabled={!tieneDeuda || procesandoAbono}
                        onClick={() => {
                          if (tieneDeuda) {
                            setMontoAbono(deudaActual.toFixed(2));
                            setMarcarPagado(true);
                          }
                        }}
                        className={`text-xs font-bold px-3 py-2 rounded-lg border transition-colors uppercase tracking-wider ${tieneDeuda && !procesandoAbono ? "bg-red-50 hover:bg-red-100 text-red-600 border-red-200" : "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed"}`}
                      >
                        {tieneDeuda ? "⚡ Liquidar" : "✅ Pagada"}
                      </button>
                    </div>
                  </div>

                  {deudaActual <= 0.01 ? (
                    <div className="text-center py-6">
                      <p className="text-3xl mb-2">✅</p>
                      <p className="text-emerald-600 font-black">
                        Esta venta ya está pagada
                      </p>
                    </div>
                  ) : (
                    <>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                          Monto del Abono
                        </label>
                        <input
                          ref={inputMontoRef}
                          type="number"
                          step="0.01"
                          min="0"
                          max={deudaActual}
                          value={montoAbono}
                          onChange={(e) => {
                            setMontoAbono(e.target.value);
                            if (Number(e.target.value) >= deudaActual - 0.01)
                              setMarcarPagado(true);
                            else setMarcarPagado(false);
                          }}
                          onKeyDown={(e) =>
                            ["-", "e", "E"].includes(e.key) &&
                            e.preventDefault()
                          }
                          placeholder={`Máximo Q${deudaActual.toFixed(2)}`}
                          className="w-full px-4 py-3 text-lg font-black border-2 border-slate-300 rounded-xl outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 text-center"
                        />
                      </div>

                      <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">
                          Método de Pago
                        </p>
                        <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
                          {(["EFECTIVO", "DEPOSITO", "MIXTO"] as const).map(
                            (m) => (
                              <button
                                key={m}
                                type="button"
                                onClick={() => {
                                  setAbonoMetodo(m);
                                  setAbonoEfectivo("");
                                  setAbonoDeposito("");
                                  if (m === "EFECTIVO") {
                                    setAbonoReferencia("");
                                    setAbonoBanco("");
                                  }
                                }}
                                className={`flex-1 py-2 rounded-lg text-xs font-black transition-all ${abonoMetodo === m ? `bg-white shadow-sm ${m === "EFECTIVO" ? "text-emerald-600" : m === "DEPOSITO" ? "text-blue-600" : "text-orange-600"}` : "text-slate-400 hover:text-slate-600"}`}
                              >
                                {m === "EFECTIVO"
                                  ? "💵 Efectivo"
                                  : m === "DEPOSITO"
                                    ? "🏦 Depósito"
                                    : "✨ Mixto"}
                              </button>
                            ),
                          )}
                        </div>
                      </div>

                      {(abonoMetodo === "DEPOSITO" ||
                        abonoMetodo === "MIXTO") && (
                        <div className="bg-blue-50 p-3 rounded-xl border border-blue-200 space-y-2">
                          {abonoMetodo === "MIXTO" && (
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block text-[10px] font-bold text-emerald-700 uppercase mb-1">
                                  💵 Efectivo
                                </label>
                                <input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  value={abonoEfectivo}
                                  onChange={(e) =>
                                    setAbonoEfectivo(e.target.value)
                                  }
                                  onKeyDown={(e) =>
                                    ["-", "e", "E"].includes(e.key) &&
                                    e.preventDefault()
                                  }
                                  className="w-full px-3 py-2 text-sm font-bold border border-slate-300 rounded-lg outline-none focus:border-emerald-500"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold text-blue-700 uppercase mb-1">
                                  🏦 Depósito
                                </label>
                                <input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  value={abonoDeposito}
                                  onChange={(e) =>
                                    setAbonoDeposito(e.target.value)
                                  }
                                  onKeyDown={(e) =>
                                    ["-", "e", "E"].includes(e.key) &&
                                    e.preventDefault()
                                  }
                                  className="w-full px-3 py-2 text-sm font-bold border border-slate-300 rounded-lg outline-none focus:border-blue-500"
                                />
                              </div>
                            </div>
                          )}
                          <div>
                            <label className="block text-[10px] font-bold text-blue-700 uppercase mb-1">
                              Referencia Depósito (Opcional)
                            </label>
                            <input
                              type="text"
                              value={abonoReferencia}
                              onChange={(e) =>
                                setAbonoReferencia(e.target.value.toUpperCase())
                              }
                              placeholder="Vacío para PENDIENTE"
                              className="w-full px-3 py-2 text-sm font-bold border border-blue-300 rounded-lg outline-none focus:border-blue-500 bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-blue-700 uppercase mb-1">
                              Banco
                            </label>
                            <div className="flex gap-2">
                              <select
                                value={abonoBanco}
                                onChange={(e) => setAbonoBanco(e.target.value)}
                                className="flex-1 px-3 py-2 text-sm font-bold border border-blue-300 rounded-lg outline-none focus:border-blue-500 bg-white"
                              >
                                <option value="">-- Seleccionar --</option>
                                {bancosLista.map((b: any) => (
                                  <option key={b.id} value={b.nombre}>
                                    {b.nombre}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={() => setMostrarNuevoBanco(true)}
                                className="px-3 py-2 bg-blue-600 text-white text-xs font-bold rounded-lg hover:bg-blue-700"
                              >
                                + Banco
                              </button>
                            </div>
                          </div>
                          {abonoMetodo === "MIXTO" &&
                            montoAbono &&
                            (() => {
                              const sumaM =
                                (Number(abonoEfectivo) || 0) +
                                (Number(abonoDeposito) || 0);
                              const diff = Math.abs(sumaM - Number(montoAbono));
                              return diff > 0.01 ? (
                                <p className="text-xs text-red-600 font-bold">
                                  ⛔ La suma (Q{sumaM.toFixed(2)}) no coincide
                                  con el monto (Q{Number(montoAbono).toFixed(2)}
                                  )
                                </p>
                              ) : null;
                            })()}
                        </div>
                      )}

                      <div
                        className={`flex items-center gap-3 p-3 rounded-xl border transition-colors ${marcarPagado ? "bg-emerald-50 border-emerald-200" : "bg-slate-50 border-slate-200"}`}
                      >
                        <input
                          type="checkbox"
                          id="checkPagadoVH"
                          className="w-5 h-5 accent-emerald-500"
                          checked={marcarPagado}
                          disabled={!tieneDeuda || procesandoAbono}
                          onChange={(e) => setMarcarPagado(e.target.checked)}
                        />
                        <label
                          htmlFor="checkPagadoVH"
                          className={`text-sm cursor-pointer select-none font-bold ${marcarPagado ? "text-emerald-600" : "text-slate-400"}`}
                        >
                          {marcarPagado
                            ? "✅ SE LIQUIDARÁ LA VENTA"
                            : "¿Marcar como Pagada?"}
                        </label>
                      </div>

                      <div className="flex items-center gap-3 p-3 rounded-xl border bg-blue-50 border-blue-200">
                        <input
                          type="checkbox"
                          id="checkImprimirVH"
                          className="w-5 h-5 accent-blue-600"
                          checked={imprimirTicket}
                          disabled={procesandoAbono}
                          onChange={(e) => setImprimirTicket(e.target.checked)}
                        />
                        <label
                          htmlFor="checkImprimirVH"
                          className="text-sm cursor-pointer select-none font-bold text-blue-800 flex items-center gap-2"
                        >
                          <span>🖨️</span> Imprimir Comprobante
                        </label>
                      </div>
                    </>
                  )}
                </div>
                <div className="p-4 bg-slate-50 border-t border-slate-200 flex gap-3">
                  <button
                    onClick={() => {
                      setVentaAbono(null);
                      setProcesandoAbono(false);
                    }}
                    className="flex-1 py-3 font-bold text-slate-600 bg-white border border-slate-300 rounded-xl hover:bg-slate-100"
                  >
                    Cancelar
                  </button>
                  {deudaActual > 0.01 && (
                    <button
                      onClick={() => handleGuardarAbono()}
                      disabled={
                        Number(montoAbono) <= 0 ||
                        Number(montoAbono) > deudaActual ||
                        procesandoAbono ||
                        (abonoMetodo === "MIXTO" &&
                          Math.abs(
                            (Number(abonoEfectivo) || 0) +
                              (Number(abonoDeposito) || 0) -
                              Number(montoAbono),
                          ) > 0.01)
                      }
                      className="flex-1 py-3 font-black text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {procesandoAbono
                        ? "Procesando..."
                        : marcarPagado
                          ? "¡Liquidar Deuda!"
                          : "💸 Registrar Abono"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })()}

      {/* Modal Agregar Banco */}
      {mostrarNuevoBanco && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-[300]">
          <div className="bg-white p-6 rounded-2xl shadow-xl w-80">
            <h4 className="text-sm font-black text-slate-700 mb-3 uppercase">
              Agregar Banco
            </h4>
            <input
              type="text"
              value={nuevoBancoNombre}
              onChange={(e) =>
                setNuevoBancoNombre(e.target.value.toUpperCase())
              }
              placeholder="Nombre del banco"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg font-bold mb-3"
            />
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setMostrarNuevoBanco(false);
                  setNuevoBancoNombre("");
                }}
                className="flex-1 py-2 text-sm font-bold text-slate-500 border border-slate-300 rounded-lg"
              >
                Cancelar
              </button>
              <button
                onClick={async () => {
                  if (!nuevoBancoNombre.trim()) return;
                  const res = await (window as any).electronAPI.crearBanco(
                    nuevoBancoNombre.trim(),
                  );
                  if (res.success) {
                    await cargarBancos();
                    setAbonoBanco(nuevoBancoNombre.trim().toUpperCase());
                    setMostrarNuevoBanco(false);
                    setNuevoBancoNombre("");
                    mostrarNotificacion("✅ Banco agregado");
                  } else mostrarNotificacion(`❌ ${res.error}`, "error");
                }}
                className="flex-1 py-2 text-sm font-bold text-white bg-blue-600 rounded-lg hover:bg-blue-700"
              >
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL — EXPORTAR VENTAS EXCEL */}
      {modalExcelVentas && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[9997] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden border border-slate-200 animate-in fade-in zoom-in duration-200">
            <div className="p-5 border-b border-slate-200 bg-emerald-50 flex items-center gap-3">
              <span className="text-2xl">📊</span>
              <div>
                <h3 className="text-slate-800 font-black text-base uppercase tracking-tight">
                  Exportar Ventas
                </h3>
                <p className="text-slate-500 text-xs mt-0.5">
                  Rango de fechas para el reporte
                </p>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div className="space-y-1">
                <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest">
                  Desde
                </label>
                <input
                  type="date"
                  value={excelVDesde}
                  onChange={(e) => setExcelVDesde(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-700 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 transition-all"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest">
                  Hasta
                </label>
                <input
                  type="date"
                  value={excelVHasta}
                  onChange={(e) => setExcelVHasta(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-700 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 transition-all"
                />
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Genera dos hojas: <strong>Ventas</strong> (resumen por ticket) y{" "}
                <strong>Detalle y Ganancias</strong> (una línea por producto
                vendido con costo y margen).
              </p>
            </div>
            <div className="px-6 pb-6 flex gap-3">
              <button
                onClick={() => setModalExcelVentas(false)}
                className="flex-1 py-3 rounded-xl font-bold text-slate-500 hover:bg-slate-100 transition-colors text-sm"
              >
                Cancelar
              </button>
              <button
                onClick={exportarVentasExcel}
                disabled={exportandoVentas || !excelVDesde || !excelVHasta}
                className={`flex-1 py-3 rounded-xl font-black text-white text-sm transition-all shadow-lg ${
                  exportandoVentas || !excelVDesde || !excelVHasta
                    ? "bg-slate-300 cursor-not-allowed shadow-none"
                    : "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200 active:scale-95"
                }`}
              >
                {exportandoVentas ? "Exportando..." : "📥 Exportar Excel"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Selector de formato para imprimir abono */}
      <PrintFormatModal
        visible={mostrarFormatoAbono}
        titulo="Imprimir Comprobante de Abono"
        onSeleccionar={async (formato) => {
          setMostrarFormatoAbono(false);
          if (datosAbonoParaImprimir) {
            await (window as any).electronAPI.imprimirTicketAbono({
              ...datosAbonoParaImprimir,
              formato,
            });
          }
          setDatosAbonoParaImprimir(null);
        }}
        onCerrar={() => {
          setMostrarFormatoAbono(false);
          setDatosAbonoParaImprimir(null);
        }}
      />

      {/* MODAL 3: EDITAR VENTA */}
      {ventaAEditar && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center z-50 backdrop-blur-md p-4">
          <div className="bg-white w-full max-w-5xl h-[85vh] rounded-2xl flex border border-slate-200 shadow-2xl overflow-hidden animate-scale-in">
            <div className="w-1/2 border-r border-slate-200 p-6 flex flex-col bg-slate-50">
              <h3 className="text-slate-800 font-bold mb-4 uppercase">
                🔍 Agregar Productos
              </h3>
              <input
                autoFocus
                placeholder="Buscar tornillos, cemento..."
                className="bg-white text-slate-800 p-3 rounded-xl border border-slate-300 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 mb-4 shadow-sm"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
              />
              <div className="flex-1 overflow-y-auto space-y-2 custom-scrollbar">
                {productosFiltradosParaEdit.slice(0, 20).map((p) => (
                  <div
                    key={p.id}
                    onClick={() => agregarAlCarritoEdit(p)}
                    className="bg-white p-3 rounded-lg border border-slate-200 hover:bg-blue-50 hover:border-blue-200 cursor-pointer flex justify-between items-center group transition-colors shadow-sm"
                  >
                    <div>
                      <div className="text-slate-700 font-bold group-hover:text-blue-700">
                        {p.nombre}
                      </div>
                      <div className="text-xs text-slate-400">
                        Stock: {p.stock}
                      </div>
                    </div>
                    <div className="text-emerald-600 font-bold group-hover:scale-110 transition-transform">
                      Q{Number(p.precioVenta).toFixed(2)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="w-1/2 p-6 flex flex-col bg-white">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-amber-600 font-bold text-xl uppercase">
                  ✏️ Editando Pedido #{ventaAEditar.id}
                </h3>
                <button
                  onClick={() => setVentaAEditar(null)}
                  className="text-slate-400 hover:text-slate-700 font-bold"
                >
                  ✕ Cerrar
                </button>
              </div>
              <div className="flex-1 overflow-y-auto space-y-3 bg-slate-50 p-2 rounded-xl border border-slate-100 custom-scrollbar">
                {carritoEdit.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white p-3 rounded-lg flex justify-between items-center shadow-sm border border-slate-100"
                  >
                    <div className="w-1/3">
                      <div className="text-slate-700 font-bold text-sm truncate">
                        {item.nombre}
                      </div>
                      <div className="text-xs text-slate-400">
                        Q{Number(item.precio).toFixed(2)} c/u
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() =>
                          cambiarCantidad(item.id, item.cantidad - 1)
                        }
                        className="bg-slate-100 hover:bg-slate-200 w-8 h-8 rounded text-slate-600 font-bold transition-colors"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min="1"
                        value={item.cantidad}
                        onChange={(e) =>
                          cambiarCantidad(
                            item.id,
                            parseInt(e.target.value) || 0,
                          )
                        }
                        onFocus={(e) => e.target.select()}
                        className="w-12 text-center font-bold text-slate-800 outline-none bg-transparent border-b border-transparent focus:border-blue-500 transition-all [&::-webkit-inner-spin-button]:appearance-none"
                      />
                      <button
                        onClick={() =>
                          cambiarCantidad(item.id, item.cantidad + 1)
                        }
                        className="bg-slate-100 hover:bg-slate-200 w-8 h-8 rounded text-slate-600 font-bold transition-colors"
                      >
                        +
                      </button>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-emerald-600 font-bold w-20 text-right">
                        Q{item.subtotal.toFixed(2)}
                      </div>
                      <button
                        onClick={() => eliminarDelCarrito(item.id)}
                        className="text-red-400 hover:text-red-600 font-bold hover:scale-110 transition-transform"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-6 border-t border-slate-200 pt-4">
                <div className="flex justify-between items-end mb-4">
                  <div className="text-slate-400 text-sm">
                    Total Anterior: <br />
                    <span className="line-through decoration-red-400">
                      Q{Number(ventaAEditar.total).toFixed(2)}
                    </span>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-slate-500 uppercase font-bold">
                      Nuevo Total
                    </div>
                    <div className="text-4xl font-black text-slate-800">
                      Q{totalEdit.toFixed(2)}
                    </div>
                  </div>
                </div>
                <button
                  onClick={guardarEdicion}
                  className="w-full bg-amber-400 hover:bg-amber-500 text-amber-900 font-black py-4 rounded-xl uppercase tracking-widest shadow-lg shadow-amber-100 hover:shadow-amber-200 transition-all"
                >
                  Guardar Cambios
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: HISTORIAL */}
      {ventaHistorial && (
        <HistorialModal
          venta={ventaHistorial}
          usuarioActual={usuarioActualParsed}
          alCerrar={() => setVentaHistorial(null)}
          onImprimir={(formato) =>
            handleImprimirHistorial(ventaHistorial, formato)
          }
          onAbonoAnulado={async () => {
            await cargarDatos();
            const ventasActualizadas = await (
              window as any
            ).electronAPI.obtenerVentas({ page: 1, limit: 500 });
            if (ventasActualizadas.success) {
              const ventaActualizada = ventasActualizadas.data.find(
                (v: any) => v.id === ventaHistorial.id,
              );
              if (ventaActualizada) {
                setVentaHistorial(ventaActualizada);
              }
            }
          }}
        />
      )}

      {/* MODAL ANULACIÓN DE VENTA */}
      {ventaAAnular && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-[32px] shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200 border border-slate-100">
            <div className="bg-red-50 p-6 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-red-500 flex items-center justify-center text-2xl shadow-lg shadow-red-200">
                ⚠️
              </div>
              <div>
                <h3 className="text-xl font-black text-red-600 leading-none">
                  Anular Venta
                </h3>
                <p className="text-red-400 text-xs font-bold uppercase tracking-wider mt-1">
                  Ticket #{ventaAAnular.id}
                </p>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
                <p className="text-slate-600 text-sm leading-relaxed">
                  ¿Estás seguro de que deseas anular esta venta?{" "}
                  <span className="block mt-1 font-bold text-slate-800">
                    Esta acción devolverá los productos al inventario y ajustará
                    las cuentas automáticamente.
                  </span>
                </p>
              </div>
              <div className="space-y-2">
                <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">
                  Motivo de la Anulación
                </label>
                <textarea
                  autoFocus
                  value={motivoAnulacion}
                  onChange={(e) => setMotivoAnulacion(e.target.value)}
                  placeholder="Ej: Error en el precio, devolución de cliente..."
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-4 text-slate-700 outline-none focus:border-red-400 focus:ring-4 focus:ring-red-50 transition-all resize-none text-sm"
                  rows={3}
                />
              </div>
            </div>
            <div className="p-6 pt-0 flex gap-3">
              <button
                onClick={() => {
                  setVentaAAnular(null);
                  setMotivoAnulacion("");
                }}
                className="flex-1 py-4 rounded-2xl font-black text-slate-400 hover:bg-slate-100 transition-colors uppercase text-xs tracking-widest"
              >
                Cancelar
              </button>
              <button
                disabled={!motivoAnulacion.trim() || procesandoAnulacion}
                onClick={handleAnularVenta}
                className={`flex-1 py-4 rounded-2xl font-black text-white uppercase text-xs tracking-widest transition-all shadow-lg ${!motivoAnulacion.trim() || procesandoAnulacion ? "bg-slate-300 cursor-not-allowed shadow-none" : "bg-red-600 hover:bg-red-700 shadow-red-200 active:scale-95"}`}
              >
                {procesandoAnulacion ? "Anulando..." : "Confirmar Anulación"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL ENTREGA PARCIAL */}
      {ventaEntrega && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg mx-4 max-h-[85vh] flex flex-col">
            <div className="p-6 pb-3 border-b border-slate-100">
              <h2 className="text-lg font-black text-slate-800">
                🚚 Entrega - Venta #{ventaEntrega.id}
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Cliente: {ventaEntrega.cliente?.nombre || "C.F."}
              </p>
            </div>
            <div className="p-6 overflow-y-auto flex-1">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b-2 border-slate-200 text-[10px] uppercase font-bold text-slate-400">
                    <th className="py-2 text-left">Producto</th>
                    <th className="py-2 text-center">Vendido</th>
                    <th className="py-2 text-center">Entregado</th>
                    <th className="py-2 text-center">Entregar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(ventaEntrega.detalles || []).map((d: any) => {
                    const cantTotal = Number(d.cantidad);
                    const cantEntregada = Number(d.cantidadEntregada || 0);
                    const pendiente = cantTotal - cantEntregada;
                    const completado = pendiente <= 0.001;

                    return (
                      <tr key={d.id} className={completado ? "opacity-40" : ""}>
                        <td className="py-3 font-medium text-slate-700">
                          {d.producto?.nombre || `Prod #${d.productoId}`}
                        </td>
                        <td className="py-3 text-center font-mono text-slate-500">
                          {cantTotal}
                        </td>
                        <td className="py-3 text-center">
                          <span
                            className={`font-mono font-bold ${completado ? "text-green-600" : "text-amber-600"}`}
                          >
                            {cantEntregada}
                          </span>
                        </td>
                        <td className="py-3 text-center">
                          {completado ? (
                            <span className="text-[10px] text-green-600 font-bold">
                              COMPLETO
                            </span>
                          ) : (
                            <input
                              type="number"
                              min={0}
                              max={pendiente}
                              step="any"
                              value={entregasCantidades[d.id] ?? 0}
                              onChange={(e) => {
                                let val = parseFloat(e.target.value) || 0;
                                if (val < 0) val = 0;
                                if (val > pendiente) val = pendiente;
                                setEntregasCantidades((prev) => ({
                                  ...prev,
                                  [d.id]: val,
                                }));
                              }}
                              onWheel={(e) =>
                                (e.target as HTMLInputElement).blur()
                              }
                              className="w-16 text-center bg-slate-50 border border-slate-200 rounded-lg py-1 font-bold outline-none focus:border-blue-400"
                            />
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="p-6 pt-3 border-t border-slate-100 flex gap-3">
              <button
                onClick={() => setVentaEntrega(null)}
                className="flex-1 py-3 rounded-2xl font-black text-slate-400 hover:bg-slate-100 transition-colors uppercase text-xs tracking-widest"
              >
                Cancelar
              </button>
              <button
                disabled={procesandoEntrega}
                onClick={confirmarEntrega}
                className={`flex-1 py-3 rounded-2xl font-black text-white uppercase text-xs tracking-widest transition-all shadow-lg ${procesandoEntrega ? "bg-slate-300 cursor-not-allowed" : "bg-blue-600 hover:bg-blue-700 shadow-blue-200 active:scale-95"}`}
              >
                {procesandoEntrega ? "Procesando..." : "Confirmar Entrega"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Selector de formato de impresión */}
      <PrintFormatModal
        visible={selectorFormatoVisible}
        titulo="Reimprimir Factura"
        onSeleccionar={(formato) => {
          setSelectorFormatoVisible(false);
          ejecutarReimpresion(formato);
        }}
        onCerrar={() => {
          setSelectorFormatoVisible(false);
          setVentaIdReimprimir(null);
        }}
      />
    </div>
  );
}
