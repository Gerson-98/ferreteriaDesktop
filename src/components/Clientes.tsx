import { useEffect, useState, useCallback, useRef } from "react";
import PrintFormatModal from "./PrintFormatModal";

// --- 🔥 DEFINICIÓN DE IPC RENDERER ---
const electronAPI = (window as any).electronAPI;

export default function Clientes() {
  const [usuarioActual, setUsuarioActual] = useState<any>(null);

  const [clientes, setClientes] = useState<any[]>([]);
  const [verArchivados, setVerArchivados] = useState(false);
  const [busqueda, setBusqueda] = useState("");

  const [mostrarModal, setMostrarModal] = useState(false);
  const [confirmarSaldoVisible, setConfirmarSaldoVisible] = useState(false);
  const [procesando, setProcesando] = useState(false);
  const [nuevoCliente, setNuevoCliente] = useState({
    nombre: "",
    telefono: "",
    direccion: "",
    nit: "",
    limiteCredito: 0, // kept for DB compat, never shown in UI
  });
  const [clienteParaAbono, setClienteParaAbono] = useState<any>(null);
  const [ventaParaAbono, setVentaParaAbono] = useState<any>(null);
  const [modalAbonoMixto, setModalAbonoMixto] = useState(false);

  const [confirmarAnular, setConfirmarAnular] = useState<{
    id: number | null;
    visible: boolean;
  }>({ id: null, visible: false });
  const [motivoAnulacion, setMotivoAnulacion] = useState("");

  const [clienteSeleccionado, setClienteSeleccionado] = useState<any>(null);
  const [historial, setHistorial] = useState<{
    abonos: any[];
    ventas: any[];
  } | null>(null);

  const [clienteInfo, setClienteInfo] = useState<any>(null);

  const [notificacion, setNotificacion] = useState<string | null>(null);

  const [confirmacion, setConfirmacion] = useState<{
    visible: boolean;
    mensaje: string;
    onConfirm: () => void;
  }>({ visible: false, mensaje: "", onConfirm: () => {} });

  const inputNombreRef = useRef<HTMLInputElement>(null);

  // Paginación
  const [paginaActual, setPaginaActual] = useState(1);
  const itemsPorPagina = 20;

  // --- ESTADOS CARGAR SALDO A FAVOR ---
  const [clienteCargarSaldo, setClienteCargarSaldo] = useState<any>(null);
  const [montoCargarSaldo, setMontoCargarSaldo] = useState("");
  const [metodoCargarSaldo, setMetodoCargarSaldo] = useState("EFECTIVO");
  const [refCargarSaldo, setRefCargarSaldo] = useState("");
  const [bancoCargarSaldo, setBancoCargarSaldo] = useState("");
  const [procesandoCargarSaldo, setProcesandoCargarSaldo] = useState(false);
  const [procesandoAnulacionAbono, setProcesandoAnulacionAbono] =
    useState(false); // 🛡️ NUEVO

  // Fuente de verdad: clienteSeleccionado.saldoActual (viene de BD vía refrescarClienteTrasAccion)

  const mostrarNotificacion = useCallback(
    (mensaje: string, _tipo: "success" | "error" = "success") => {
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

  const cargarClientes = useCallback(async () => {
    const res = await (window as any).electronAPI.obtenerClientes();
    if (res.success) setClientes(res.data);
  }, []);

  useEffect(() => {
    cargarClientes();
  }, [cargarClientes]);

  useEffect(() => {
    const user = localStorage.getItem("usuario_ferreteria");
    if (user) setUsuarioActual(JSON.parse(user));
  }, []);

  // ✅ CORREGIDO: recargar cliente fresco directo de BD + historial
  const refrescarClienteTrasAccion = async (clienteId: number) => {
    // 1. Recargar lista completa de clientes desde BD
    const resClientes = await (window as any).electronAPI.obtenerClientes();
    if (resClientes.success) {
      setClientes(resClientes.data);
      // 2. Buscar el cliente actualizado EN LA RESPUESTA FRESCA (no del state viejo)
      const clienteFresco = resClientes.data.find(
        (c: any) => c.id === clienteId,
      );
      if (clienteFresco) {
        setClienteSeleccionado(clienteFresco);
      }
    }

    // 3. Recargar historial de abonos/ventas
    const resHistorial = await (
      window as any
    ).electronAPI.obtenerHistorialCliente(clienteId);
    if (resHistorial.success) setHistorial(resHistorial.data);
  };

  const abrirNuevoCliente = useCallback(() => {
    setNuevoCliente({
      nombre: "",
      telefono: "",
      direccion: "",
      nit: "",
      limiteCredito: 0,
    });
    setProcesando(false);
    setMostrarModal(true);
    requestAnimationFrame(() => {
      inputNombreRef.current?.focus();
    });
  }, []);

  const clientesFiltrados = clientes.filter((c) => {
    const coincideEstado = verArchivados ? !c.activo : c.activo;
    const termino = busqueda.toLowerCase();
    const coincideBusqueda =
      c.nombre.toLowerCase().includes(termino) ||
      (c.nit && c.nit.includes(termino)) ||
      (c.telefono && c.telefono.includes(termino));
    return coincideEstado && coincideBusqueda;
  });

  // Reset de página cuando cambian los filtros
  useEffect(() => {
    setPaginaActual(1);
  }, [busqueda, verArchivados]);

  const verInformacionCompleta = useCallback((cliente: any) => {
    setClienteInfo(cliente);
  }, []);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (procesando) return;
      if (!nuevoCliente.nombre.trim()) {
        mostrarNotificacion("El nombre es obligatorio.", "error");
        return;
      }
      setProcesando(true);
      try {
        const res = await (window as any).electronAPI.guardarCliente(
          nuevoCliente,
        );
        if (res.success) {
          mostrarNotificacion("✅ Cliente registrado exitosamente");
          setMostrarModal(false);
          await cargarClientes();
          setNuevoCliente({
            nombre: "",
            telefono: "",
            direccion: "",
            nit: "",
            limiteCredito: 0,
          });
        } else {
          mostrarNotificacion("❌ Error: " + res.error, "error");
        }
      } catch (error) {
        mostrarNotificacion("Error inesperado al guardar", "error");
      } finally {
        setProcesando(false);
      }
    },
    [procesando, nuevoCliente, mostrarNotificacion, cargarClientes],
  );

  const handleEliminarCliente = useCallback(
    async (cliente: any) => {
      // 🛡️ Construir advertencia de saldo si el cliente tiene deuda pendiente
      const saldo = Number(cliente.saldoActual);
      const mensajeSaldo =
        saldo > 0.01
          ? `\n\n⚠️ ADVERTENCIA: Este cliente tiene una deuda pendiente de Q${saldo.toFixed(2)}. Quedará archivado pero su historial se conservará.`
          : saldo < -0.01
            ? `\n\n⚠️ ADVERTENCIA: Este cliente tiene un saldo a FAVOR de Q${Math.abs(saldo).toFixed(2)}. Si lo archivas, ese dinero quedará pendiente de devolución.`
            : "";

      mostrarConfirmacion(
        `¿Estás seguro de archivar a ${cliente.nombre}?\n\nNo se podrá seleccionar en nuevas ventas.${mensajeSaldo}`,
        async () => {
          const res = await (window as any).electronAPI.eliminarCliente(
            cliente.id,
          );
          if (res.success) {
            mostrarNotificacion("✅ Cliente archivado correctamente");
            await cargarClientes();
          } else {
            mostrarNotificacion(
              "❌ NO SE PUDO ARCHIVAR: " + res.error,
              "error",
            );
          }
        },
      );
    },
    [cargarClientes, mostrarNotificacion, mostrarConfirmacion],
  );

  const [clienteEditando, setClienteEditando] = useState<any>(null);
  const [mostrarModalEdit, setMostrarModalEdit] = useState(false);

  const abrirModalEdicion = useCallback((cliente: any) => {
    setClienteEditando({ ...cliente });
    setProcesando(false);
    setMostrarModalEdit(true);
  }, []);

  const guardarEdicion = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (procesando) return;
      setProcesando(true);
      try {
        const res = await (window as any).electronAPI.editarCliente({
          id: clienteEditando.id,
          data: {
            nombre: clienteEditando.nombre,
            telefono: clienteEditando.telefono,
            direccion: clienteEditando.direccion,
            nit: clienteEditando.nit,
          },
        });
        if (res.success) {
          setMostrarModalEdit(false);
          setClienteEditando(null);
          await cargarClientes();
          mostrarNotificacion("✅ Cliente actualizado");
        } else {
          mostrarNotificacion("❌ Error al editar: " + res.error, "error");
        }
      } catch (error) {
        mostrarNotificacion("❌ Error inesperado al editar", "error");
      } finally {
        setProcesando(false);
      }
    },
    [procesando, clienteEditando, cargarClientes, mostrarNotificacion],
  );

  const handleVerHistorial = useCallback(async (cliente: any) => {
    setClienteSeleccionado(cliente);
    setHistorial(null);
    const res = await (window as any).electronAPI.obtenerHistorialCliente(
      cliente.id,
    );
    if (res.success) setHistorial(res.data);
    else console.error("Error al cargar historial");
  }, []);

  const cerrarHistorial = useCallback(() => {
    setClienteSeleccionado(null);
    setHistorial(null);
  }, []);

  const handleReactivar = useCallback(
    async (id: number, nombre: string) => {
      mostrarConfirmacion(
        `¿Reactivar al cliente "${nombre}"?\n\nVolverá a estar disponible para nuevas ventas.`,
        async () => {
          const res = await (window as any).electronAPI.reactivarCliente(id);
          if (res.success) {
            mostrarNotificacion("✅ Cliente disponible nuevamente");
            await cargarClientes();
          } else {
            mostrarNotificacion("❌ Error al reactivar: " + res.error, "error");
          }
        },
      );
    },
    [cargarClientes, mostrarNotificacion, mostrarConfirmacion],
  );

  const handleAnularAbono = async () => {
    if (procesandoAnulacionAbono) return; // 🛡️ Barrera anti-doble-clic
    if (!confirmarAnular.id || !motivoAnulacion) {
      mostrarNotificacion("Ingrese un motivo para la anulación", "error");
      return;
    }
    setProcesandoAnulacionAbono(true); // 🛡️ Bloquear
    try {
      // 🔍 UNIFICADO: Se cambió de "usuario_ferreteria" a "usuario" y se quitó el "|| 1"
      const sesionLocal = localStorage.getItem("usuario_ferreteria");

      const userLocal = sesionLocal ? JSON.parse(sesionLocal) : null;
      const idUsuarioAuditoria = usuarioActual?.id || userLocal?.id;

      if (!idUsuarioAuditoria) {
        mostrarNotificacion(
          "❌ Error: No se detectó una sesión activa.",
          "error",
        );
        return; // El finally se encargará del desbloqueo
      }

      const res = await (window as any).electronAPI.anularAbono({
        abonoId: confirmarAnular.id,
        motivo: motivoAnulacion,
        usuarioId: idUsuarioAuditoria,
      });

      if (res.success) {
        mostrarNotificacion("✅ Abono anulado correctamente");
        const idClienteARefrescar = clienteSeleccionado?.id;
        setConfirmarAnular({ id: null, visible: false });
        setMotivoAnulacion("");
        if (idClienteARefrescar) {
          await refrescarClienteTrasAccion(idClienteARefrescar);
        }
      } else {
        mostrarNotificacion("❌ Error: " + res.error, "error");
      }
    } catch (error: any) {
      mostrarNotificacion("❌ Error de comunicación con el sistema", "error");
    } finally {
      setProcesandoAnulacionAbono(false); // 🛡️ Siempre desbloquear
    }
  };
  const handleCargarSaldo = async () => {
    if (!clienteCargarSaldo || procesandoCargarSaldo) return;
    const monto = Number(montoCargarSaldo) || 0;

    if (monto <= 0)
      return mostrarNotificacion("⚠️ Ingresa un monto válido", "error");

    // 🔥 VALIDACIÓN FLEXIBLE: Solo exigimos el Banco si es DEPOSITO
    if (metodoCargarSaldo === "DEPOSITO" && !bancoCargarSaldo) {
      return mostrarNotificacion(
        "⚠️ Selecciona el banco del depósito",
        "error",
      );
    }

    setProcesandoCargarSaldo(true);
    try {
      const sesionData = localStorage.getItem("usuario_ferreteria");
      const userLogueado = sesionData ? JSON.parse(sesionData) : null;
      const idUsuarioSession = usuarioActual?.id || userLogueado?.id;

      if (!idUsuarioSession) {
        throw new Error("No se encontró sesión de usuario activa.");
      }

      // 🔥 PREPARAR VALORES (Igual que en abonos)
      const referenciaFinal =
        refCargarSaldo.trim() !== ""
          ? refCargarSaldo.trim().toUpperCase()
          : "PENDIENTE";

      const res = await (window as any).electronAPI.cargarSaldo({
        clienteId: clienteCargarSaldo.id,
        monto,
        metodo: metodoCargarSaldo,
        referencia: referenciaFinal, // <--- Enviamos la referencia ya procesada
        banco: bancoCargarSaldo || "PENDIENTE", // <--- Banco también por seguridad
        usuarioId: idUsuarioSession,
        tipo: "ANTICIPO",
        nota: "Carga de Saldo a Favor",
      });

      if (res.success) {
        mostrarNotificacion(
          res.mensaje || `✅ Saldo cargado: Q${monto.toFixed(2)}`,
        );
        // Limpiar estados
        setClienteCargarSaldo(null);
        setMontoCargarSaldo("");
        setConfirmarSaldoVisible(false);
        setRefCargarSaldo("");
        setBancoCargarSaldo("");
        await cargarClientes();
        if (clienteSeleccionado?.id === clienteCargarSaldo.id) {
          await refrescarClienteTrasAccion(clienteCargarSaldo.id);
        }
      } else {
        mostrarNotificacion("❌ " + res.error, "error");
      }
    } catch (err: any) {
      mostrarNotificacion(`❌ ${err.message}`, "error");
    } finally {
      setProcesandoCargarSaldo(false);
    }
  };
  // 🔥 FIX #2: Nuevo estado para modal de abono propio
  const [montoAbonoCliente, setMontoAbonoCliente] = useState("");
  const [abonoMetodoCliente, setAbonoMetodoCliente] = useState<
    "EFECTIVO" | "DEPOSITO" | "MIXTO"
  >("EFECTIVO");
  const [abonoEfectivoCliente, setAbonoEfectivoCliente] = useState("");
  const [abonoDepositoCliente, setAbonoDepositoCliente] = useState("");
  const [abonoReferenciaCliente, setAbonoReferenciaCliente] = useState("");
  const [abonoBancoCliente, setAbonoBancoCliente] = useState("");
  const [bancosLista, setBancosLista] = useState<any[]>([]);
  const [procesandoAbonoCliente, setProcesandoAbonoCliente] = useState(false);
  const [mostrarNuevoBanco, setMostrarNuevoBanco] = useState(false);
  const [nuevoBancoNombre, setNuevoBancoNombre] = useState("");

  // --- ESTADO PARA FORMATO DE IMPRESIÓN DE ABONO ---
  const [mostrarFormatoAbonoCliente, setMostrarFormatoAbonoCliente] =
    useState(false);
  const [datosAbonoParaImprimirCliente, setDatosAbonoParaImprimirCliente] =
    useState<any>(null);

  // --- ESTADOS PARA IMPRESIÓN DE ESTADO DE CUENTA ---
  const [mostrarFormatoEstadoCuenta, setMostrarFormatoEstadoCuenta] =
    useState(false);
  const [clienteParaEstadoCuenta, setClienteParaEstadoCuenta] =
    useState<any>(null);

  const cargarBancos = useCallback(async () => {
    try {
      const res = await (window as any).electronAPI.obtenerBancos();
      if (res.success) setBancosLista(res.data);
    } catch {}
  }, []);

  useEffect(() => {
    cargarBancos();
  }, [cargarBancos]);

  const inicializarModalAbono = (cliente: any, venta: any) => {
    setClienteParaAbono(cliente);
    setVentaParaAbono(venta);
    setMontoAbonoCliente("");
    setAbonoMetodoCliente("EFECTIVO");
    setAbonoEfectivoCliente("");
    setAbonoDepositoCliente("");
    setAbonoReferenciaCliente("");
    setAbonoBancoCliente("");
    setProcesandoAbonoCliente(false);
    setModalAbonoMixto(true);
  };

  const abrirAbonoDesdeCliente = useCallback(
    async (cliente: any, venta: any) => {
      try {
        const resHistorial = await (
          window as any
        ).electronAPI.obtenerHistorialCliente(cliente.id);
        if (resHistorial.success) {
          const ventaFresca = resHistorial.data.ventas.find(
            (v: any) => v.id === venta.id,
          );
          inicializarModalAbono(cliente, ventaFresca || venta);
        } else {
          inicializarModalAbono(cliente, venta);
        }
      } catch (error) {
        console.error("Error recargando venta:", error);
        inicializarModalAbono(cliente, venta);
      }
    },
    [],
  );

  const procesarAbonoDesdeCliente = useCallback(
    async (e?: React.FormEvent) => {
      if (e) e.preventDefault();
      if (!ventaParaAbono || procesandoAbonoCliente) return;

      const montoNum = Number(montoAbonoCliente) || 0;
      if (isNaN(montoNum) || montoNum <= 0) {
        mostrarNotificacion("❌ Monto inválido", "error");
        return;
      }

      setProcesandoAbonoCliente(true);

      try {
        const sesionLocal = localStorage.getItem("usuario_ferreteria");
        const userLocal = sesionLocal ? JSON.parse(sesionLocal) : null;
        const idUsuarioReal = usuarioActual?.id || userLocal?.id;

        if (!idUsuarioReal) {
          mostrarNotificacion("❌ Error: Sesión no detectada", "error");
          setProcesandoAbonoCliente(false);
          return;
        }

        let pEfectivo = 0,
          pDeposito = 0;
        let refDep: string | null = null,
          bancoDep: string | null = null;

        if (abonoMetodoCliente === "EFECTIVO") {
          pEfectivo = montoNum;
        } else if (abonoMetodoCliente === "DEPOSITO") {
          pDeposito = montoNum;
          // 🔥 CAMBIO AQUÍ: Si está vacío, poner "PENDIENTE"
          refDep =
            abonoReferenciaCliente.trim() !== ""
              ? abonoReferenciaCliente.trim().toUpperCase()
              : "PENDIENTE";
          bancoDep =
            abonoBancoCliente.trim() !== ""
              ? abonoBancoCliente.trim()
              : "PENDIENTE";
        } else {
          // MIXTO
          pEfectivo = Number(abonoEfectivoCliente) || 0;
          pDeposito = Number(abonoDepositoCliente) || 0;
          // 🔥 CAMBIO AQUÍ: Si está vacío, poner "PENDIENTE"
          refDep =
            abonoReferenciaCliente.trim() !== ""
              ? abonoReferenciaCliente.trim().toUpperCase()
              : "PENDIENTE";
          bancoDep =
            abonoBancoCliente.trim() !== ""
              ? abonoBancoCliente.trim()
              : "PENDIENTE";
        }

        const resultado = await (window as any).electronAPI.realizarAbono({
          ventaId: ventaParaAbono.id,
          monto: montoNum,
          pagoEfectivo: pEfectivo,
          pagoDeposito: pDeposito,
          referenciaDeposito: refDep,
          bancoDeposito: bancoDep,
          nota: `Abono`,
          usuarioId: idUsuarioReal,
        });

        if (resultado.success) {
          setModalAbonoMixto(false);
          mostrarNotificacion("✅ Abono registrado exitosamente");
          if (clienteSeleccionado?.id) {
            await refrescarClienteTrasAccion(clienteSeleccionado.id);
          }
          if (resultado.ticket) {
            setDatosAbonoParaImprimirCliente(resultado.ticket);
            setMostrarFormatoAbonoCliente(true);
          }
        } else {
          mostrarNotificacion(`❌ ${resultado.error}`, "error");
        }
      } catch (error: any) {
        mostrarNotificacion(`❌ Error: ${error.message}`, "error");
      } finally {
        setProcesandoAbonoCliente(false);
      }
    },
    [
      ventaParaAbono,
      montoAbonoCliente,
      abonoMetodoCliente,
      abonoEfectivoCliente,
      abonoDepositoCliente,
      abonoReferenciaCliente,
      abonoBancoCliente,
      procesandoAbonoCliente,
      clienteSeleccionado,
      usuarioActual,
      cargarClientes,
      mostrarNotificacion,
      refrescarClienteTrasAccion,
    ],
  );

  return (
    <div className="p-6 h-full flex flex-col text-slate-800 bg-slate-50/50">
      {/* TOAST */}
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
                  className="bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-xl font-bold text-sm shadow-md transition-all active:scale-95"
                >
                  Confirmar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* HEADER */}
      <header className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-800 uppercase italic flex items-center gap-2">
            {verArchivados
              ? "👻 Clientes Archivados"
              : "👥 Cartera de Clientes"}
          </h1>
          <p className="text-xs text-slate-500 font-bold mt-1">
            {clientesFiltrados.length} clientes encontrados
          </p>
        </div>
        <div className="flex flex-wrap gap-4 items-center w-full md:w-auto">
          <div className="relative group w-full md:w-64">
            <span className="absolute left-3 top-2.5 text-slate-400">🔍</span>
            <input
              type="text"
              placeholder="Buscar por nombre, NIT, DPI..."
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2 bg-white p-2 rounded-xl border border-slate-200 shadow-sm">
            <span className="text-[10px] font-bold text-slate-500 uppercase">
              {verArchivados ? "Ver Activos" : "Ver Archivados"}
            </span>
            <button
              onClick={() => setVerArchivados(!verArchivados)}
              className={`w-10 h-5 rounded-full p-0.5 transition-colors flex items-center ${
                verArchivados
                  ? "bg-amber-500 justify-end"
                  : "bg-slate-300 justify-start"
              }`}
            >
              <div className="w-4 h-4 bg-white rounded-full shadow-md" />
            </button>
          </div>
          <button
            onClick={abrirNuevoCliente}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2 rounded-xl font-bold shadow-lg shadow-emerald-200 transition-all active:scale-95 whitespace-nowrap"
          >
            + Nuevo
          </button>
        </div>
      </header>

      {/* TABLA PRINCIPAL */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex-1 overflow-y-auto shadow-sm">
        <table className="w-full text-left border-collapse">
          <thead className="bg-slate-100 text-slate-500 uppercase text-[10px] font-black tracking-wider sticky top-0 border-b border-slate-200 z-10">
            <tr>
              <th className="p-4">Nombre / NIT / DPI</th>
              <th className="p-4">Contacto</th>
              <th className="p-4 text-right">Saldo</th>
              <th className="p-4 text-center">Estado</th>
              <th className="p-4 text-center">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-600 text-sm">
            {clientesFiltrados.length > 0 ? (
              clientesFiltrados
                .slice(
                  (paginaActual - 1) * itemsPorPagina,
                  paginaActual * itemsPorPagina,
                )
                .map((c) => (
                  <tr
                    key={c.id}
                    className={`hover:bg-blue-50 transition-colors ${!c.activo ? "opacity-60 bg-slate-50" : ""}`}
                  >
                    <td className="p-4">
                      <div className="font-bold text-slate-800">{c.nombre}</div>
                      <div className="text-xs text-slate-400 font-mono mt-0.5">
                        NIT/DPI: {c.nit || "C/F"}
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-1">
                        <span>📞</span> {c.telefono || "Sin tel."}
                      </div>
                      <div className="text-xs text-slate-400 truncate max-w-[150px]">
                        {c.direccion}
                      </div>
                    </td>
                    <td className="p-4 text-right">
                      {Number(c.saldoActual) > 0 ? (
                        <span className="font-mono font-black px-2 py-1 rounded bg-red-50 text-red-600 border border-red-100">
                          Deuda: Q{Number(c.saldoActual).toFixed(2)}
                        </span>
                      ) : Number(c.saldoActual) < 0 ? (
                        <span className="font-mono font-black px-2 py-1 rounded bg-emerald-50 text-emerald-600 border border-emerald-100">
                          A favor: Q{Math.abs(Number(c.saldoActual)).toFixed(2)}
                        </span>
                      ) : (
                        <span className="font-mono text-slate-400 px-2 py-1">
                          Q0.00
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-center">
                      <span
                        className={`text-[10px] px-2 py-1 rounded-full uppercase font-bold ${c.activo ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-500"}`}
                      >
                        {c.activo ? "Activo" : "Inactivo"}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex justify-center gap-2">
                        {c.activo ? (
                          <>
                            <button
                              onClick={() => verInformacionCompleta(c)}
                              className="text-slate-600 hover:bg-slate-100 p-2 rounded-lg transition-colors"
                              title="Ver información completa"
                            >
                              👁️
                            </button>
                            <button
                              onClick={() => handleVerHistorial(c)}
                              className="text-purple-600 hover:bg-purple-50 p-2 rounded-lg transition-colors"
                              title="Ver Estado de Cuenta"
                            >
                              📄
                            </button>
                            <button
                              onClick={() => abrirModalEdicion(c)}
                              className="text-blue-600 hover:bg-blue-50 p-2 rounded-lg transition-colors"
                              title="Editar"
                            >
                              ✏️
                            </button>
                            <button
                              onClick={() => {
                                setClienteCargarSaldo(c);
                                setMontoCargarSaldo("");
                                setMetodoCargarSaldo("EFECTIVO");
                                setRefCargarSaldo("");
                                setBancoCargarSaldo("");
                              }}
                              className="text-emerald-600 hover:bg-emerald-50 p-2 rounded-lg transition-colors font-bold"
                              title="Cargar Saldo a Favor"
                            >
                              +Q
                            </button>
                            <button
                              onClick={() => handleEliminarCliente(c)}
                              className="text-red-500 hover:bg-red-50 p-2 rounded-lg transition-colors"
                              title="Archivar"
                            >
                              🗑️
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => verInformacionCompleta(c)}
                              className="text-slate-600 hover:bg-slate-100 p-2 rounded-lg transition-colors"
                              title="Ver información completa"
                            >
                              👁️
                            </button>
                            <button
                              onClick={() => handleReactivar(c.id, c.nombre)}
                              className="text-emerald-600 hover:bg-emerald-50 p-2 rounded-lg transition-colors font-bold text-xs border border-emerald-200"
                              title="Restaurar"
                            >
                              ♻️ Restaurar
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
            ) : (
              <tr>
                <td
                  colSpan={5}
                  className="p-10 text-center text-slate-400 italic"
                >
                  {busqueda
                    ? "No se encontraron clientes con ese criterio."
                    : "No hay clientes registrados."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* PAGINACIÓN */}
      {clientesFiltrados.length > itemsPorPagina && (
        <div className="flex items-center justify-center gap-4 py-4 bg-white border border-slate-200 rounded-2xl shadow-sm mt-4">
          <button
            onClick={() => setPaginaActual((p) => Math.max(p - 1, 1))}
            disabled={paginaActual === 1}
            className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            ← Anterior
          </button>
          <span className="text-sm font-bold text-slate-500">
            Página {paginaActual} de{" "}
            {Math.ceil(clientesFiltrados.length / itemsPorPagina)}
          </span>
          <button
            onClick={() =>
              setPaginaActual((p) =>
                Math.min(
                  p + 1,
                  Math.ceil(clientesFiltrados.length / itemsPorPagina),
                ),
              )
            }
            disabled={
              paginaActual ===
              Math.ceil(clientesFiltrados.length / itemsPorPagina)
            }
            className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            Siguiente →
          </button>
        </div>
      )}

      {/* MODAL: INFORMACIÓN COMPLETA */}
      {clienteInfo && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-slate-200 w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-4 border-b border-slate-200 bg-gradient-to-r from-blue-50 to-slate-50">
              <h3 className="text-slate-800 font-black text-xl uppercase tracking-tight flex items-center gap-2">
                👁️ Información del Cliente
              </h3>
            </div>
            <div className="p-5 space-y-3">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-1">
                  Nombre Completo
                </label>
                <p className="text-slate-800 font-bold text-base leading-tight">
                  {clienteInfo.nombre}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-1">
                    NIT / DPI
                  </label>
                  <p className="text-slate-800 font-mono font-bold text-sm">
                    {clienteInfo.nit || "C/F"}
                  </p>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-1">
                    📞 Teléfono
                  </label>
                  <p className="text-slate-800 font-mono font-bold text-sm">
                    {clienteInfo.telefono || "Sin teléfono"}
                  </p>
                </div>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-1">
                  🏠 Dirección
                </label>
                <p className="text-slate-800 text-sm leading-snug">
                  {clienteInfo.direccion || "Sin dirección registrada"}
                </p>
              </div>
              <div
                className={`p-4 rounded-xl border flex justify-between items-center ${Number(clienteInfo.saldoActual) > 0 ? "bg-red-50 border-red-200" : Number(clienteInfo.saldoActual) < 0 ? "bg-blue-50 border-blue-200" : "bg-emerald-50 border-emerald-200"}`}
              >
                <div className="flex flex-col">
                  <label
                    className={`text-[10px] font-black uppercase tracking-wider ${Number(clienteInfo.saldoActual) > 0 ? "text-red-700" : Number(clienteInfo.saldoActual) < 0 ? "text-blue-700" : "text-emerald-700"}`}
                  >
                    {Number(clienteInfo.saldoActual) > 0
                      ? "💰 Deuda Actual"
                      : Number(clienteInfo.saldoActual) < 0
                        ? "💎 Saldo a Favor"
                        : "💰 Saldo"}
                  </label>
                  <span
                    className={`text-xs font-semibold ${Number(clienteInfo.saldoActual) > 0 ? "text-red-600/70" : Number(clienteInfo.saldoActual) < 0 ? "text-blue-600/70" : "text-emerald-600/70"}`}
                  >
                    {Number(clienteInfo.saldoActual) > 0
                      ? "Pendiente de pago"
                      : Number(clienteInfo.saldoActual) < 0
                        ? "Anticipo disponible"
                        : "Solvente"}
                  </span>
                </div>
                <p
                  className={`font-black text-2xl font-mono ${Number(clienteInfo.saldoActual) > 0 ? "text-red-800" : Number(clienteInfo.saldoActual) < 0 ? "text-blue-800" : "text-emerald-800"}`}
                >
                  Q{Math.abs(Number(clienteInfo.saldoActual || 0)).toFixed(2)}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex flex-col justify-center">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-1">
                    Estado
                  </label>
                  <span
                    className={`inline-block px-3 py-1 rounded-md font-bold text-xs ${clienteInfo.activo ? "bg-emerald-100 text-emerald-700 border border-emerald-200" : "bg-red-100 text-red-700 border border-red-200"}`}
                  >
                    {clienteInfo.activo ? "✅ Activo" : "❌ Inactivo"}
                  </span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-1">
                    📅 Registro
                  </label>
                  <p className="text-slate-800 font-mono text-xs">
                    {new Date(clienteInfo.createdAt).toLocaleDateString(
                      "es-GT",
                      { year: "numeric", month: "short", day: "numeric" },
                    )}
                  </p>
                </div>
              </div>
            </div>
            <div className="p-4 bg-slate-100 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setClienteInfo(null)}
                className="bg-slate-800 hover:bg-slate-900 text-white font-bold py-2 px-6 rounded-lg text-sm transition-all shadow-md active:scale-95"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: NUEVO CLIENTE */}
      {mostrarModal && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center z-50 backdrop-blur-sm p-4">
          <div className="bg-white border border-slate-200 w-full max-w-lg rounded-2xl shadow-2xl p-8 animate-scale-in">
            <h3 className="text-2xl font-black text-slate-800 mb-6 uppercase flex items-center gap-2">
              👤 Nuevo Cliente
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">
                  Nombre Completo *
                </label>
                <input
                  ref={inputNombreRef}
                  required
                  disabled={procesando}
                  className="w-full bg-slate-50 border border-slate-300 p-3 rounded-xl text-slate-800 outline-none focus:ring-2 focus:ring-blue-500 font-bold disabled:opacity-60 disabled:cursor-not-allowed"
                  value={nuevoCliente.nombre}
                  onChange={(e) =>
                    setNuevoCliente({ ...nuevoCliente, nombre: e.target.value })
                  }
                />
              </div>
              <div className="flex gap-4">
                <div className="w-1/2">
                  <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">
                    Teléfono
                  </label>
                  <input
                    disabled={procesando}
                    className="w-full bg-slate-50 border border-slate-300 p-3 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60 disabled:cursor-not-allowed"
                    value={nuevoCliente.telefono}
                    onChange={(e) => {
                      const val = e.target.value.replace(/[^0-9-]/g, "");
                      setNuevoCliente({ ...nuevoCliente, telefono: val });
                    }}
                    placeholder="Ej: 5555-5555"
                  />
                </div>
                <div className="w-1/2">
                  <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">
                    NIT/DPI
                  </label>
                  <input
                    disabled={procesando}
                    className="w-full bg-slate-50 border border-slate-300 p-3 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60 disabled:cursor-not-allowed"
                    value={nuevoCliente.nit}
                    onChange={(e) =>
                      setNuevoCliente({ ...nuevoCliente, nit: e.target.value })
                    }
                    placeholder="Opcional"
                  />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">
                  Dirección
                </label>
                <input
                  disabled={procesando}
                  className="w-full bg-slate-50 border border-slate-300 p-3 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60 disabled:cursor-not-allowed"
                  value={nuevoCliente.direccion}
                  onChange={(e) =>
                    setNuevoCliente({
                      ...nuevoCliente,
                      direccion: e.target.value,
                    })
                  }
                />
              </div>
              <div className="flex gap-3 mt-6 pt-2">
                <button
                  type="button"
                  disabled={procesando}
                  onClick={() => setMostrarModal(false)}
                  className="flex-1 text-slate-500 font-bold py-3 rounded-xl hover:bg-slate-100 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={procesando}
                  className={`flex-1 bg-blue-600 text-white font-bold py-3 rounded-xl shadow-md transition-all ${procesando ? "opacity-70 cursor-wait" : "hover:bg-blue-700 hover:scale-105 active:scale-95"}`}
                >
                  {procesando ? "Guardando..." : "Guardar Cliente"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: HISTORIAL */}
      {clienteSeleccionado && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center z-50 p-4 backdrop-blur-md">
          <div className="bg-white border border-slate-200 w-full max-w-5xl h-[85vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-scale-in">
            {/* HEADER — ✅ saldoActual ahora viene del objeto sincronizado */}
            <div className="p-6 bg-slate-50 border-b border-slate-200 flex justify-between items-start">
              <div>
                <h3 className="text-2xl font-black text-slate-800">
                  {clienteSeleccionado.nombre}
                </h3>
                <p className="text-slate-500 text-sm font-mono mt-1">
                  NIT/DPI: {clienteSeleccionado.nit || "C/F"}
                </p>
              </div>
              <div className="text-right">
                <div
                  className={`text-xs uppercase font-bold tracking-widest ${Number(clienteSeleccionado.saldoActual) > 0 ? "text-red-500" : Number(clienteSeleccionado.saldoActual) < 0 ? "text-blue-500" : "text-slate-500"}`}
                >
                  {Number(clienteSeleccionado.saldoActual) > 0
                    ? "Deuda Actual"
                    : Number(clienteSeleccionado.saldoActual) < 0
                      ? "Saldo a Favor"
                      : "Solvente"}
                </div>
                {!historial ? (
                  <div className="text-2xl font-black text-slate-400 tracking-tight">
                    calculando...
                  </div>
                ) : (
                  <div
                    className={`text-4xl font-black tracking-tight transition-all ${Number(clienteSeleccionado.saldoActual) > 0 ? "text-red-500" : Number(clienteSeleccionado.saldoActual) < 0 ? "text-blue-500" : "text-emerald-500"}`}
                  >
                    Q
                    {Math.abs(Number(clienteSeleccionado.saldoActual)).toFixed(
                      2,
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* CONTENIDO DUAL */}
            <div className="flex-1 overflow-hidden flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x divide-slate-200">
              {/* IZQUIERDA: CARGOS */}
              <div className="flex-1 overflow-y-auto bg-white p-0">
                <div className="sticky top-0 bg-white/95 backdrop-blur z-10 px-6 py-4 border-b border-slate-100 flex justify-between items-center">
                  <h4 className="text-slate-600 font-black uppercase text-xs tracking-wider">
                    📉 Compras (Cargos)
                  </h4>
                  <span className="text-[10px] bg-slate-100 text-slate-500 px-2 py-1 rounded-full font-bold">
                    {historial?.ventas?.length || 0} Mov.
                  </span>
                </div>
                <div className="p-4 space-y-3">
                  {!historial ? (
                    <p className="text-center text-slate-400 py-10">
                      Cargando datos...
                    </p>
                  ) : historial.ventas.length === 0 ? (
                    <p className="text-center text-slate-400 italic py-10">
                      Sin compras registradas.
                    </p>
                  ) : (
                    historial.ventas.map((v: any) => {
                      // 🔥 FIX: Excluir abonos de consumo de saldo a favor

                      // REEMPLAZAR CON:
                      const abonosPagados = (v.abonos || []).reduce(
                        (s: number, a: any) => {
                          const notaMencionaSaldoFavor = (a.nota || "")
                            .toLowerCase()
                            .includes("saldo a favor");
                          const sinMetodosPago =
                            Number(a.pagoEfectivo || 0) === 0 &&
                            Number(a.pagoDeposito || 0) === 0;
                          const esSaldoFavor =
                            notaMencionaSaldoFavor ||
                            (sinMetodosPago && Number(a.monto) > 0);
                          return (
                            s +
                            (a.anulado || esSaldoFavor ? 0 : Number(a.monto))
                          );
                        },
                        0,
                      );

                      const creditoInicial = Number(v.pagoCredito || 0);
                      const pendiente = Math.max(
                        0,
                        creditoInicial - abonosPagados,
                      );
                      return (
                        <div
                          key={v.id}
                          className={`bg-white p-4 rounded-xl border transition-all hover:shadow-md ${v.anulada ? "opacity-50 border-slate-200" : pendiente > 0 ? "border-amber-200 hover:border-amber-400" : "border-emerald-200 hover:border-emerald-400"}`}
                        >
                          <div className="flex justify-between items-start gap-2">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-[10px] font-bold border border-blue-100">
                                  VENTA #{v.id}
                                </span>
                                {v.anulada && (
                                  <span className="bg-red-100 text-red-600 text-[9px] font-black px-2 py-0.5 rounded border border-red-200">
                                    ANULADA
                                  </span>
                                )}
                                <span
                                  className={`text-[9px] font-black uppercase px-2 py-0.5 rounded ${v.estadoPago === "PAGADO" ? "bg-emerald-100 text-emerald-600" : "bg-amber-100 text-amber-600"}`}
                                >
                                  {v.estadoPago}
                                </span>
                              </div>
                              <div className="text-xs text-slate-400 mt-1">
                                {new Date(v.createdAt).toLocaleDateString(
                                  "es-GT",
                                )}
                              </div>
                              {/* Método de pago */}
                              <div className="flex flex-wrap gap-1 mt-2">
                                {Number(v.pagoEfectivo || 0) > 0 && (
                                  <span className="text-[9px] bg-emerald-50 text-emerald-700 border border-emerald-100 px-1.5 py-0.5 rounded font-bold">
                                    💵 Q{Number(v.pagoEfectivo).toFixed(2)}
                                  </span>
                                )}
                                {Number(v.pagoDeposito || 0) > 0 && (
                                  <span className="text-[9px] bg-blue-50 text-blue-700 border border-blue-100 px-1.5 py-0.5 rounded font-bold">
                                    🏦 Q{Number(v.pagoDeposito).toFixed(2)}
                                  </span>
                                )}
                                {creditoInicial > 0 && (
                                  <span className="text-[9px] bg-purple-50 text-purple-700 border border-purple-100 px-1.5 py-0.5 rounded font-bold">
                                    📝 Q{creditoInicial.toFixed(2)}
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <div className="text-slate-800 font-black font-mono text-sm">
                                Q{Number(v.total).toFixed(2)}
                              </div>
                              {pendiente > 0 && !v.anulada && (
                                <div className="text-amber-600 text-[10px] font-bold mt-0.5">
                                  Pendiente: Q{pendiente.toFixed(2)}
                                </div>
                              )}
                            </div>
                          </div>
                          {/* BOTÓN ABONAR — solo si hay saldo pendiente y no está anulada */}
                          {pendiente > 0 && !v.anulada && (
                            <button
                              onClick={() =>
                                abrirAbonoDesdeCliente(clienteSeleccionado, v)
                              }
                              className="mt-3 w-full bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white px-4 py-2.5 rounded-xl font-black text-xs uppercase tracking-wide transition-all shadow-md shadow-emerald-100 active:scale-95 flex items-center justify-center gap-2"
                            >
                              💸 Registrar Abono — Q{pendiente.toFixed(2)}{" "}
                              pendiente
                            </button>
                          )}
                          {pendiente <= 0 &&
                            creditoInicial > 0 &&
                            !v.anulada && (
                              <div className="mt-2 text-center text-[10px] text-emerald-600 font-black uppercase">
                                ✅ Pagado en su totalidad
                              </div>
                            )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* DERECHA: ABONOS */}
              <div className="flex-1 overflow-y-auto bg-slate-50/50 p-0">
                <div className="sticky top-0 bg-slate-50/95 backdrop-blur z-10 px-6 py-4 border-b border-slate-200 flex justify-between items-center">
                  <h4 className="text-emerald-700 font-black uppercase text-xs tracking-wider">
                    📈 Pagos (Abonos)
                  </h4>
                  <span className="text-[10px] bg-emerald-100 text-emerald-600 px-2 py-1 rounded-full font-bold">
                    {historial?.abonos?.length || 0} Mov.
                  </span>
                </div>
                <div className="p-4 space-y-3">
                  {!historial ? (
                    <p className="text-center text-slate-400 py-10">
                      Cargando...
                    </p>
                  ) : historial.abonos.length === 0 ? (
                    <p className="text-center text-slate-400 italic py-10">
                      Sin abonos registrados.
                    </p>
                  ) : (
                    historial.abonos.map((a: any) => (
                      <div
                        key={a.id}
                        className={`rounded-xl border transition-all ${
                          a.anulado
                            ? "border-red-200 bg-red-50/60"
                            : a.tipo === "ANTICIPO"
                              ? "bg-blue-50/30 border-blue-100 shadow-sm hover:shadow-md" // Fondo sutil azul para anticipos
                              : "bg-white border-emerald-100 shadow-sm hover:shadow-md"
                        }`}
                      >
                        {/* Franja superior de estado */}
                        {a.anulado && (
                          <div className="flex items-center gap-1.5 px-4 pt-3 pb-1">
                            <span className="text-[10px] font-black uppercase tracking-wider text-red-600 bg-red-100 border border-red-200 px-2 py-0.5 rounded">
                              🚫 Anulado
                            </span>
                          </div>
                        )}

                        <div className="p-4 pt-2 flex justify-between items-start gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              {!a.anulado && (
                                <span
                                  className={`text-sm font-bold ${a.tipo === "ANTICIPO" ? "text-blue-700" : "text-emerald-800"}`}
                                >
                                  {a.tipo === "ANTICIPO"
                                    ? "⭐ Saldo a Favor"
                                    : "💰 Abono a Cuenta"}
                                </span>
                              )}
                              {a.anulado && (
                                <span className="text-sm font-bold text-red-400 line-through decoration-red-500 decoration-2">
                                  {a.tipo === "ANTICIPO"
                                    ? "Saldo a Favor"
                                    : "Abono a Cuenta"}
                                </span>
                              )}

                              {!a.anulado && (
                                <button
                                  onClick={() =>
                                    setConfirmarAnular({
                                      id: a.id,
                                      visible: true,
                                    })
                                  }
                                  className="text-[10px] bg-red-50 text-red-500 px-2 py-0.5 rounded border border-red-100 hover:bg-red-600 hover:text-white transition-all font-black uppercase"
                                >
                                  Anular
                                </button>
                              )}
                            </div>

                            <div className="text-xs text-slate-400 mt-1">
                              {new Date(a.fecha).toLocaleDateString("es-GT")} —{" "}
                              <span className="uppercase text-[9px]">
                                ID: {a.id}
                              </span>
                            </div>

                            {/* Nota o Banco */}
                            <div className="flex flex-col gap-1 mt-2">
                              {!a.anulado && a.nota && (
                                <div className="text-[10px] text-slate-500 italic bg-slate-100 px-2 py-1 rounded self-start">
                                  "{a.nota}"
                                </div>
                              )}
                              {a.banco && !a.anulado && (
                                <div className="text-[10px] text-blue-600 font-bold uppercase">
                                  🏦 {a.banco}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Monto derecha */}
                          <div className="text-right shrink-0">
                            <div
                              className={`font-black font-mono text-lg ${
                                a.anulado
                                  ? "text-slate-400 line-through"
                                  : a.tipo === "ANTICIPO"
                                    ? "text-blue-600"
                                    : "text-emerald-600"
                              }`}
                            >
                              {a.anulado ? "" : "+ "}Q{" "}
                              {Number(a.monto).toFixed(2)}
                            </div>

                            {/* Badge de método de pago */}
                            {!a.anulado && (
                              <div className="mt-1">
                                {(() => {
                                  const ef = Number(a.pagoEfectivo || 0);
                                  const dep = Number(a.pagoDeposito || 0);
                                  if (ef > 0 && dep > 0)
                                    return (
                                      <span className="text-[9px] font-bold text-orange-600 bg-orange-50 px-1.5 py-0.5 rounded border border-orange-100">
                                        Mixto
                                      </span>
                                    );
                                  if (dep > 0 || a.metodo === "DEPOSITO")
                                    return (
                                      <span className="text-[9px] font-bold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100">
                                        🏦 Depósito
                                      </span>
                                    );
                                  return (
                                    <span className="text-[9px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100">
                                      💵 Efectivo
                                    </span>
                                  );
                                })()}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Pie con usuarios */}
                        <div
                          className={`px-4 pb-3 flex flex-col gap-0.5 border-t ${a.anulado ? "border-red-100" : "border-slate-100"} pt-2 mt-0`}
                        >
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                            <span>👤</span>
                            <span className="font-bold uppercase">
                              Recibido por: {a.usuario || "Sistema"}
                            </span>
                          </div>
                          {/* ✅ NUEVA SECCIÓN PARA MOSTRAR QUIÉN ANULÓ */}
                          {a.anulado && (
                            <div className="flex flex-col gap-0.5 mt-0.5 border-l-2 border-red-300 pl-2">
                              <div className="flex items-center gap-1.5 text-[10px] text-red-600">
                                <span>🚫</span>
                                <span className="font-black uppercase tracking-tight">
                                  Anulado por:{" "}
                                  <span className="underline">
                                    {a.anuladoPor || "ADMIN"}
                                  </span>
                                </span>
                              </div>

                              {/* Mostrar también el motivo si existe */}
                              {a.motivoAnulacion && (
                                <div className="text-[9px] text-red-500 italic leading-none">
                                  Motivo: {a.motivoAnulacion}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="p-4 bg-slate-100 border-t border-slate-200 flex justify-between items-center">
              <button
                onClick={() => {
                  setClienteParaEstadoCuenta(clienteSeleccionado);
                  setMostrarFormatoEstadoCuenta(true);
                }}
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-5 rounded-lg transition-colors flex items-center gap-2 text-sm"
                title="Imprimir Estado de Cuenta"
              >
                🖨️ Imprimir Estado de Cuenta
              </button>
              <button
                onClick={cerrarHistorial}
                className="bg-slate-800 text-white font-bold py-2 px-6 rounded-lg hover:bg-slate-900 transition-colors"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: EDITAR CLIENTE */}
      {mostrarModalEdit && clienteEditando && (
        <div className="fixed inset-0 bg-slate-900/40 flex items-center justify-center z-50 backdrop-blur-sm p-4">
          <div className="bg-white p-8 rounded-2xl w-full max-w-md border border-slate-200 shadow-2xl animate-scale-in">
            <h3 className="text-xl font-black text-slate-800 mb-6 uppercase flex items-center gap-2">
              ✏️ Editar Datos
            </h3>
            <form onSubmit={guardarEdicion} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">
                  Nombre
                </label>
                <input
                  disabled={procesando}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-slate-800 font-bold outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60 disabled:cursor-not-allowed"
                  value={clienteEditando.nombre}
                  onChange={(e) =>
                    setClienteEditando({
                      ...clienteEditando,
                      nombre: e.target.value,
                    })
                  }
                  required
                />
              </div>
              <div className="flex gap-3">
                <div className="w-1/2">
                  <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">
                    Teléfono
                  </label>
                  <input
                    disabled={procesando}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-slate-800 outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60 disabled:cursor-not-allowed"
                    value={clienteEditando.telefono || ""}
                    onChange={(e) => {
                      const val = e.target.value.replace(/[^0-9-]/g, "");
                      setClienteEditando({ ...clienteEditando, telefono: val });
                    }}
                  />
                </div>
                <div className="w-1/2">
                  <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">
                    NIT/DPI
                  </label>
                  <input
                    disabled={procesando}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-slate-800 outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60 disabled:cursor-not-allowed"
                    value={clienteEditando.nit || ""}
                    onChange={(e) =>
                      setClienteEditando({
                        ...clienteEditando,
                        nit: e.target.value,
                      })
                    }
                  />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">
                  Dirección
                </label>
                <input
                  disabled={procesando}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-slate-800 outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60 disabled:cursor-not-allowed"
                  value={clienteEditando.direccion || ""}
                  onChange={(e) =>
                    setClienteEditando({
                      ...clienteEditando,
                      direccion: e.target.value,
                    })
                  }
                />
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  disabled={procesando}
                  onClick={() => setMostrarModalEdit(false)}
                  className="flex-1 text-slate-500 font-bold py-3 hover:bg-slate-50 rounded-xl disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={procesando}
                  className="flex-1 bg-blue-600 text-white font-bold py-3 rounded-xl shadow-md hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {procesando ? "Guardando..." : "Actualizar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL ANULAR ABONO */}
      {confirmarAnular.visible && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl border border-red-100">
            <h3 className="text-lg font-black text-slate-900 mb-2 uppercase">
              ¿Anular este cobro?
            </h3>
            <p className="text-sm text-slate-500 mb-4">
              Esta acción devolverá la deuda al saldo del cliente y registrará
              un egreso en caja.
            </p>
            <label className="text-[10px] font-bold text-slate-400 uppercase mb-1 block">
              Motivo de anulación:
            </label>
            <input
              autoFocus
              type="text"
              className="w-full p-2 border rounded-lg mb-6 text-sm bg-slate-50 focus:ring-2 focus:ring-red-500 outline-none"
              placeholder="Ej: Error en monto, cheque devuelto..."
              value={motivoAnulacion}
              onChange={(e) => setMotivoAnulacion(e.target.value)}
            />
            <div className="flex gap-2">
              <button
                onClick={() => setConfirmarAnular({ id: null, visible: false })}
                className="flex-1 py-2 text-sm font-bold text-slate-500 hover:bg-slate-100 rounded-xl transition-all"
              >
                Cancelar
              </button>
              <button
                onClick={handleAnularAbono}
                disabled={procesandoAnulacionAbono} // 🛡️ AÑADIR
                className="... disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {procesandoAnulacionAbono
                  ? "Anulando..."
                  : "Confirmar Anulación"}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* 🔥 FIX #2: MODAL DE ABONO DEDICADO (ya no usa ModalPagoMixto) */}
      {modalAbonoMixto &&
        ventaParaAbono &&
        (() => {
          const creditoOriginal = Number(ventaParaAbono.pagoCredito || 0);

          // 🔥 FIX: Excluir abonos de consumo de saldo a favor
          const abonadoPrev = (ventaParaAbono.abonos || []).reduce(
            (s: number, a: any) => {
              // 🔥 Identificar abono de saldo a favor por MÚLTIPLES criterios
              const notaMencionaSaldoFavor = (a.nota || "")
                .toLowerCase()
                .includes("saldo a favor");
              const sinMetodosPago =
                Number(a.pagoEfectivo || 0) === 0 &&
                Number(a.pagoDeposito || 0) === 0;

              // 🔥 FIX: ELIMINAR la condición !a.ventaId
              // Los abonos de saldo a favor SÍ tienen ventaId porque se crean con la venta
              const esSaldoFavor =
                notaMencionaSaldoFavor ||
                (sinMetodosPago && Number(a.monto) > 0);

              return s + (a.anulado || esSaldoFavor ? 0 : Number(a.monto));
            },
            0,
          );

          const deudaVenta = Math.max(0, creditoOriginal - abonadoPrev);

          // 🔥 DEBUG: Ver qué está pasando (puedes comentar después de verificar)
          console.log(
            "═══════════════════════════════════════════════════════════",
          );
          console.log("📊 ANÁLISIS DE DEUDA - Venta #" + ventaParaAbono.id);
          console.log(
            "═══════════════════════════════════════════════════════════",
          );
          console.log(
            "💰 Total Venta:",
            Number(ventaParaAbono.total).toFixed(2),
          );
          console.log("💳 Crédito Original:", creditoOriginal.toFixed(2));
          console.log(
            "📋 Cantidad de Abonos:",
            (ventaParaAbono.abonos || []).length,
          );
          (ventaParaAbono.abonos || []).forEach((a: any, idx: number) => {
            const notaMencionaSaldoFavor = (a.nota || "")
              .toLowerCase()
              .includes("saldo a favor");
            const sinMetodosPago =
              Number(a.pagoEfectivo || 0) === 0 &&
              Number(a.pagoDeposito || 0) === 0;
            const esSaldoFavor =
              notaMencionaSaldoFavor || (sinMetodosPago && Number(a.monto) > 0);
            console.log(`   Abono #${idx + 1}:`, {
              id: a.id,
              monto: "Q" + Number(a.monto).toFixed(2),
              nota: a.nota || "(sin nota)",
              pagoEfectivo: Number(a.pagoEfectivo || 0),
              pagoDeposito: Number(a.pagoDeposito || 0),
              notaMencionaSaldoFavor,
              sinMetodosPago,
              esSaldoFavor: esSaldoFavor
                ? "✅ SÍ (se excluye)"
                : "❌ NO (se cuenta)",
              seContabiliza: !a.anulado && !esSaldoFavor ? "✅ SÍ" : "❌ NO",
            });
          });
          console.log(
            "💵 Total Abonos Contabilizados:",
            abonadoPrev.toFixed(2),
          );
          console.log("🔴 DEUDA PENDIENTE:", deudaVenta.toFixed(2));
          console.log(
            "═══════════════════════════════════════════════════════════",
          );

          return (
            <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-[200] backdrop-blur-sm p-4">
              <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-scale-in">
                <div className="bg-gradient-to-r from-emerald-600 to-emerald-700 p-5 text-white">
                  <h3 className="text-lg font-black uppercase tracking-wide">
                    💸 Abonar a Deuda
                  </h3>
                  <p className="text-emerald-100 text-sm mt-1">
                    Venta #{ventaParaAbono.id} — {clienteParaAbono?.nombre}
                  </p>
                </div>
                <div className="p-5 space-y-4">
                  {/* Info de deuda */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-center">
                      <p className="text-[10px] font-bold text-slate-400 uppercase">
                        Total Venta
                      </p>
                      <p className="text-lg font-black text-slate-700">
                        Q{Number(ventaParaAbono.total).toFixed(2)}
                      </p>
                    </div>
                    <div className="bg-red-50 p-3 rounded-xl border border-red-200 text-center">
                      <p className="text-[10px] font-bold text-red-500 uppercase">
                        Deuda Pendiente
                      </p>
                      <p className="text-lg font-black text-red-600">
                        Q{deudaVenta.toFixed(2)}
                      </p>
                    </div>
                  </div>

                  {deudaVenta <= 0.01 ? (
                    <div className="text-center py-6">
                      <p className="text-3xl mb-2">✅</p>
                      <p className="text-emerald-600 font-black">
                        Esta venta ya está pagada
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* Monto */}
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                          Monto del Abono
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          max={deudaVenta}
                          value={montoAbonoCliente}
                          onChange={(e) => setMontoAbonoCliente(e.target.value)}
                          onKeyDown={(e) =>
                            ["-", "e", "E"].includes(e.key) &&
                            e.preventDefault()
                          }
                          placeholder={`Máximo Q${deudaVenta.toFixed(2)}`}
                          className="w-full px-4 py-3 text-lg font-black border-2 border-slate-300 rounded-xl outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 text-center"
                        />
                      </div>
                      {/* Método de pago */}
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
                                  setAbonoMetodoCliente(m);
                                  setAbonoEfectivoCliente("");
                                  setAbonoDepositoCliente("");
                                  if (m === "EFECTIVO") {
                                    setAbonoReferenciaCliente("");
                                    setAbonoBancoCliente("");
                                  }
                                }}
                                className={`flex-1 py-2 rounded-lg text-xs font-black transition-all ${abonoMetodoCliente === m ? `bg-white shadow-sm ${m === "EFECTIVO" ? "text-emerald-600" : m === "DEPOSITO" ? "text-blue-600" : "text-orange-600"}` : "text-slate-400 hover:text-slate-600"}`}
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
                      {/* Campos depósito */}

                      {/* Campos depósito */}
                      {(abonoMetodoCliente === "DEPOSITO" ||
                        abonoMetodoCliente === "MIXTO") && (
                        <div className="bg-blue-50 p-3 rounded-xl border border-blue-200 space-y-2">
                          {abonoMetodoCliente === "MIXTO" && (
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block text-[10px] font-bold text-emerald-700 uppercase mb-1">
                                  💵 Efectivo
                                </label>
                                <input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  value={abonoEfectivoCliente}
                                  onChange={(e) =>
                                    setAbonoEfectivoCliente(e.target.value)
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
                                  value={abonoDepositoCliente}
                                  onChange={(e) =>
                                    setAbonoDepositoCliente(e.target.value)
                                  }
                                  onKeyDown={(e) =>
                                    ["-", "e", "E"].includes(e.key) &&
                                    e.preventDefault()
                                  }
                                  className="w-full px-3 py-2 text-sm font-bold border border-blue-300 rounded-lg outline-none focus:border-blue-500"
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
                              value={abonoReferenciaCliente}
                              onChange={(e) =>
                                setAbonoReferenciaCliente(
                                  e.target.value.toUpperCase(),
                                )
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
                                value={abonoBancoCliente}
                                onChange={(e) =>
                                  setAbonoBancoCliente(e.target.value)
                                }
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
                          {abonoMetodoCliente === "MIXTO" &&
                            montoAbonoCliente &&
                            (() => {
                              const sumaM =
                                (Number(abonoEfectivoCliente) || 0) +
                                (Number(abonoDepositoCliente) || 0);
                              const diff = Math.abs(
                                sumaM - Number(montoAbonoCliente),
                              );
                              return diff > 0.01 ? (
                                <p className="text-xs text-red-600 font-bold">
                                  ⛔ La suma (Q{sumaM.toFixed(2)}) no coincide
                                  con el monto (Q
                                  {Number(montoAbonoCliente).toFixed(2)})
                                </p>
                              ) : null;
                            })()}
                        </div>
                      )}
                    </>
                  )}
                </div>
                {/* Footer */}
                <div className="p-4 bg-slate-50 border-t border-slate-200 flex gap-3">
                  <button
                    onClick={() => setModalAbonoMixto(false)}
                    className="flex-1 py-3 font-bold text-slate-600 bg-white border border-slate-300 rounded-xl hover:bg-slate-100"
                  >
                    Cancelar
                  </button>
                  {deudaVenta > 0.01 && (
                    <button
                      onClick={() => procesarAbonoDesdeCliente()}
                      disabled={
                        Number(montoAbonoCliente) <= 0 ||
                        Number(montoAbonoCliente) > deudaVenta ||
                        procesandoAbonoCliente ||
                        // 🚀 Se eliminó la validación obligatoria de abonoReferenciaCliente.trim()
                        (abonoMetodoCliente === "MIXTO" &&
                          Math.abs(
                            (Number(abonoEfectivoCliente) || 0) +
                              (Number(abonoDepositoCliente) || 0) -
                              Number(montoAbonoCliente),
                          ) > 0.01)
                      }
                      className="flex-1 py-3 font-black text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {procesandoAbonoCliente
                        ? "Procesando..."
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
                    setAbonoBancoCliente(nuevoBancoNombre.trim().toUpperCase());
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

      {/* MODAL CARGAR SALDO A FAVOR */}
      {/* MODAL CARGAR SALDO A FAVOR */}
      {clienteCargarSaldo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md mx-4 overflow-hidden animate-in fade-in zoom-in duration-200">
            {/* ENCABEZADO */}
            <div className="p-6 pb-4 bg-emerald-600">
              <h2 className="text-lg font-black text-white flex items-center gap-2">
                {confirmarSaldoVisible
                  ? "⚠️ Confirmar Transacción"
                  : "+Q Cargar Saldo a Favor"}
              </h2>
              <p className="text-emerald-100 text-sm mt-1 font-medium">
                {clienteCargarSaldo.nombre}
              </p>
            </div>

            {/* CUERPO DEL MODAL (CAMBIANTE) */}
            <div className="p-6">
              {!confirmarSaldoVisible ? (
                /* ─── VISTA 1: FORMULARIO (INPUTS) ─── */
                <div className="space-y-4 animate-in slide-in-from-left-4 duration-200">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                      Monto del Anticipo
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      autoFocus
                      value={montoCargarSaldo}
                      onChange={(e) => setMontoCargarSaldo(e.target.value)}
                      onKeyDown={(e) =>
                        ["-", "e", "E"].includes(e.key) && e.preventDefault()
                      }
                      placeholder="Q0.00"
                      className="w-full px-4 py-3 text-2xl font-black border-2 border-slate-300 rounded-xl outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 text-center text-slate-700 placeholder:text-slate-300 transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                      Método de Pago
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {(["EFECTIVO", "DEPOSITO"] as const).map((m) => (
                        <button
                          key={m}
                          onClick={() => setMetodoCargarSaldo(m)}
                          className={`py-3 rounded-xl font-bold text-sm border-2 transition-all active:scale-95 ${
                            metodoCargarSaldo === m
                              ? "border-emerald-500 bg-emerald-50 text-emerald-700 shadow-sm"
                              : "border-slate-200 text-slate-400 hover:border-emerald-200"
                          }`}
                        >
                          {m === "EFECTIVO" ? "💵 Efectivo" : "🏦 Depósito"}
                        </button>
                      ))}
                    </div>
                  </div>

                  {metodoCargarSaldo === "DEPOSITO" && (
                    <div className="space-y-2 animate-in fade-in slide-in-from-top-2">
                      <input
                        type="text"
                        value={refCargarSaldo}
                        onChange={(e) =>
                          setRefCargarSaldo(e.target.value.toUpperCase())
                        }
                        placeholder="Referencia (Vacío para PENDIENTE)"
                        className="w-full px-3 py-3 border-2 border-slate-200 rounded-xl outline-none focus:border-blue-400 font-mono text-sm uppercase"
                      />
                      <div className="flex gap-2">
                        <select
                          value={bancoCargarSaldo}
                          onChange={(e) => setBancoCargarSaldo(e.target.value)}
                          className="flex-1 px-3 py-2 border-2 border-slate-200 rounded-xl outline-none focus:border-blue-400 font-bold text-sm text-slate-600"
                        >
                          <option value="">Seleccionar banco</option>
                          {bancosLista.map((b: any) => (
                            <option key={b.id} value={b.nombre}>
                              {b.nombre}
                            </option>
                          ))}
                        </select>
                        <button
                          onClick={() => setMostrarNuevoBanco(true)}
                          className="px-4 bg-blue-100 text-blue-600 rounded-xl font-bold hover:bg-blue-200 transition-colors"
                          type="button"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                /* ─── VISTA 2: CONFIRMACIÓN (RESUMEN) ─── */
                <div className="space-y-4 animate-in slide-in-from-right-4 duration-200">
                  <div className="bg-emerald-50 border-2 border-emerald-100 rounded-2xl p-4 text-center">
                    <p className="text-emerald-800 text-xs font-bold uppercase mb-1">
                      Monto a Cargar
                    </p>
                    <p className="text-4xl font-black text-emerald-600 tracking-tight">
                      Q{Number(montoCargarSaldo).toFixed(2)}
                    </p>
                  </div>

                  <div className="bg-slate-50 rounded-xl p-4 space-y-2 text-sm border border-slate-100">
                    <div className="flex justify-between">
                      <span className="text-slate-500 font-medium">
                        Cliente:
                      </span>
                      <span className="font-bold text-slate-700 text-right truncate w-40">
                        {clienteCargarSaldo.nombre}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500 font-medium">
                        Método:
                      </span>
                      <span className="font-bold text-slate-700">
                        {metodoCargarSaldo}
                      </span>
                    </div>
                    {metodoCargarSaldo === "DEPOSITO" && (
                      <>
                        <div className="flex justify-between">
                          <span className="text-slate-500 font-medium">
                            Banco:
                          </span>
                          <span className="font-bold text-slate-700">
                            {bancoCargarSaldo || "-"}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500 font-medium">
                            Ref:
                          </span>
                          <span className="font-mono font-bold text-slate-700">
                            {refCargarSaldo.trim() || "PENDIENTE"}
                          </span>
                        </div>
                      </>
                    )}
                  </div>

                  <p className="text-center text-[10px] text-slate-400 font-medium px-4">
                    Al confirmar, este saldo estará disponible inmediatamente
                    para futuras compras del cliente.
                  </p>
                </div>
              )}
            </div>

            {/* PIE DE PÁGINA (BOTONES) */}
            <div className="p-6 pt-0 flex gap-3">
              {!confirmarSaldoVisible ? (
                // BOTONES VISTA 1
                <>
                  <button
                    onClick={() => {
                      setClienteCargarSaldo(null);
                      setConfirmarSaldoVisible(false);
                    }}
                    className="flex-1 py-3 rounded-2xl font-black text-slate-400 hover:bg-slate-100 transition-colors uppercase text-xs tracking-widest"
                  >
                    Cancelar
                  </button>
                  <button
                    disabled={!Number(montoCargarSaldo)}
                    onClick={() => setConfirmarSaldoVisible(true)} // <--- AQUÍ CAMBIA A LA VISTA 2
                    className={`flex-1 py-3 rounded-2xl font-black text-white uppercase text-xs tracking-widest transition-all shadow-lg ${
                      !Number(montoCargarSaldo)
                        ? "bg-slate-300 cursor-not-allowed"
                        : "bg-slate-800 hover:bg-slate-900 shadow-slate-300 active:scale-95"
                    }`}
                  >
                    Continuar
                  </button>
                </>
              ) : (
                // BOTONES VISTA 2 (CONFIRMACIÓN)
                <>
                  <button
                    onClick={() => setConfirmarSaldoVisible(false)} // <--- REGRESA A LA VISTA 1
                    className="flex-1 py-3 rounded-2xl font-black text-slate-500 bg-white border-2 border-slate-200 hover:bg-slate-50 transition-colors uppercase text-xs tracking-widest"
                  >
                    ⬅ Volver
                  </button>
                  <button
                    disabled={procesandoCargarSaldo}
                    onClick={handleCargarSaldo} // <--- AQUÍ EJECUTA LA ACCIÓN REAL
                    className={`flex-1 py-3 rounded-2xl font-black text-white uppercase text-xs tracking-widest transition-all shadow-lg ${
                      procesandoCargarSaldo
                        ? "bg-slate-300 cursor-not-allowed"
                        : "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200 active:scale-95"
                    }`}
                  >
                    {procesandoCargarSaldo ? "Guardando..." : "✅ Confirmar"}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Selector de formato para imprimir abono (Ticket/Carta) */}
      <PrintFormatModal
        visible={mostrarFormatoAbonoCliente}
        titulo="Imprimir Comprobante de Abono"
        onSeleccionar={async (formato) => {
          setMostrarFormatoAbonoCliente(false);
          if (datosAbonoParaImprimirCliente) {
            await (window as any).electronAPI.imprimirTicketAbono({
              ...datosAbonoParaImprimirCliente,
              formato, // 🔥 Pasar formato (ticket/carta) al backend
            });
          }
          setDatosAbonoParaImprimirCliente(null);
        }}
        onCerrar={() => {
          setMostrarFormatoAbonoCliente(false);
          setDatosAbonoParaImprimirCliente(null);
        }}
      />

      {/* Selector de formato para imprimir Estado de Cuenta del cliente */}
      <PrintFormatModal
        visible={mostrarFormatoEstadoCuenta}
        titulo="Imprimir Estado de Cuenta"
        onSeleccionar={async (formato) => {
          setMostrarFormatoEstadoCuenta(false);
          if (clienteParaEstadoCuenta && historial) {
            await (window as any).electronAPI.imprimirHistorialAbonos({
              ventaId: null,
              clienteNombre: clienteParaEstadoCuenta.nombre,
              clienteNit: clienteParaEstadoCuenta.nit || "C/F",
              saldoActual: Number(clienteParaEstadoCuenta.saldoActual || 0),
              listaAbonos: historial.abonos || [],
              ventas: historial.ventas || [],
              formato: formato.toUpperCase(), // 🔥 FIX: "carta" → "CARTA"
            });
          }
          setClienteParaEstadoCuenta(null);
        }}
        onCerrar={() => {
          setMostrarFormatoEstadoCuenta(false);
          setClienteParaEstadoCuenta(null);
        }}
      />
    </div>
  );
}
