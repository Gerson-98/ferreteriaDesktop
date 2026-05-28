import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import ModalPagoMixto from "./ModalPagoMixto";
import PrintFormatModal from "./PrintFormatModal";

// ─── Tipos de método de pago rápido ────────────────────────────────────────
type MetodoRapido =
  | "EFECTIVO"
  | "DEPOSITO"
  | "CREDITO"
  | "MIXTO"
  | "SALDO_FAVOR";

export default function PuntoVenta({ usuario }: { usuario: any }) {
  const [busqueda, setBusqueda] = useState("");
  const [inventarioCompleto, setInventarioCompleto] = useState<any[]>([]);
  const [carrito, setCarrito] = useState<any[]>([]);
  const [procesando, setProcesando] = useState(false);
  const [clientes, setClientes] = useState<any[]>([]);
  const [clienteSeleccionado, setClienteSeleccionado] = useState<any>(null);
  const [mostrarModalCliente, setMostrarModalCliente] = useState(false);
  const [busquedaCliente, setBusquedaCliente] = useState("");
  const [tipoEntrega, setTipoEntrega] = useState("INMEDIATA");
  const [notas, setNotas] = useState("");
  const [fechaEntrega, setFechaEntrega] = useState<Date | null>(null);

  // ── NUEVO: Método de pago rápido seleccionado antes de abrir el modal ────
  const [metodoRapido, setMetodoRapido] = useState<MetodoRapido>("EFECTIVO");
  const [modalPagoVisible, setModalPagoVisible] = useState(false);
  const [ventaReciente, setVentaReciente] = useState<any>(null);
  const [modalResumenVisible, setModalResumenVisible] = useState(false);

  const [notificacion, setNotificacion] = useState<string | null>(null);
  const inputBuscadorRef = useRef<HTMLInputElement>(null);

  // Selector de formato de impresión
  const [selectorFormatoVisible, setSelectorFormatoVisible] = useState(false);
  const [ventaIdParaImprimir, setVentaIdParaImprimir] = useState<number | null>(
    null,
  );

  const mostrarNotificacion = useCallback((mensaje: string) => {
    setNotificacion(mensaje);
    setTimeout(() => setNotificacion(null), 3000);
  }, []);

  // ── Carga inicial ─────────────────────────────────────────────────────────
  const cargarDatosIniciales = useCallback(async () => {
    try {
      const [resCli, resInv] = await Promise.all([
        (window as any).electronAPI.obtenerClientes(),
        (window as any).electronAPI.obtenerInventario(),
      ]);

      if (resCli?.success) {
        setClientes(resCli.data);
      } else {
        console.error("Error cargando clientes:", resCli?.error);
        mostrarNotificacion("⚠️ No se pudieron cargar los clientes");
      }

      if (resInv?.success) {
        setInventarioCompleto(resInv.data);
      } else {
        console.error("Error cargando inventario:", resInv?.error);
        mostrarNotificacion(
          "⚠️ No se pudo cargar el inventario. Verifica la conexión.",
        );
      }
    } catch (error: any) {
      console.error("Error crítico en cargarDatosIniciales:", error);
      mostrarNotificacion(
        "❌ Error al conectar con la base de datos. Reinicia la aplicación.",
      );
    }
  }, [mostrarNotificacion]);

  useEffect(() => {
    cargarDatosIniciales();
  }, [cargarDatosIniciales]);

  // ── Búsqueda ──────────────────────────────────────────────────────────────
  const productosBusqueda = useMemo(() => {
    const activos = inventarioCompleto.filter(
      (p: any) => p.activo !== false,
    );
    if (busqueda.length < 2) return activos.slice(0, 24);
    const query = busqueda.toLowerCase();
    return activos
      .filter(
        (p: any) =>
          p.nombre.toLowerCase().includes(query) ||
          p.codigoBarras?.includes(busqueda),
      )
      .slice(0, 24);
  }, [busqueda, inventarioCompleto]);

  const clientesFiltrados = useMemo(() => {
    if (busquedaCliente.trim() === "") return [];
    const query = busquedaCliente.toLowerCase();
    return clientes
      .filter(
        (c) =>
          c.activo !== false && // 🛡️ Solo clientes activos en punto de venta
          (c.nombre.toLowerCase().includes(query) ||
            c.nit?.includes(busquedaCliente)),
      )
      .slice(0, 10);
  }, [busquedaCliente, clientes]);

  // ── Cálculos ──────────────────────────────────────────────────────────────
  const total = useMemo(
    () =>
      carrito.reduce((acc, item) => {
        const precio = Number(item.precioVenta) || 0;
        const cantidad = Number(item.cantidadVenta) || 0;
        const descuento = Number(item.descuento) || 0;
        return acc + (precio * cantidad - descuento);
      }, 0),
    [carrito],
  );

  // ── Notificación ──────────────────────────────────────────────────────────

  // ── Acciones de carrito ───────────────────────────────────────────────────
  const agregarAlCarrito = useCallback(
    (producto: any) => {
      if (producto.activo === false) {
        mostrarNotificacion("🚫 Producto DESACTIVADO. No se puede vender.");
        return;
      }
      setCarrito((prev) => {
        const existe = prev.find((i) => i.id === producto.id);
        if (existe) {
          return prev.map((i) =>
            i.id === producto.id
              ? { ...i, cantidadVenta: i.cantidadVenta + 1 }
              : i,
          );
        }
        return [...prev, { ...producto, cantidadVenta: 1, descuento: 0 }];
      });
      setBusqueda("");
    },
    [mostrarNotificacion],
  );

  // ── Abrir modal de pago ────────────────────────────────────────────────────
  const abrirPago = useCallback(
    (metodo: MetodoRapido) => {
      if (carrito.length === 0) {
        mostrarNotificacion("⚠️ El carrito está vacío");
        return;
      }
      for (const item of carrito) {
        if (Number(item.stock) < Number(item.cantidadVenta)) {
          mostrarNotificacion(`⛔ Stock insuficiente para ${item.nombre}`);
          return;
        }
      }
      // Para crédito puro siempre necesitamos cliente
      if (
        (metodo === "CREDITO" || metodo === "DEPOSITO") &&
        !clienteSeleccionado?.id
      ) {
        mostrarNotificacion(
          `⚠️ Selecciona un cliente para ventas con ${metodo === "CREDITO" ? "CRÉDITO" : "DEPÓSITO"}`,
        );
        return;
      }
      setMetodoRapido(metodo);
      setModalPagoVisible(true);
    },
    [carrito, clienteSeleccionado, mostrarNotificacion],
  );

  // ── Procesar venta con datos del modal ────────────────────────────────────
  const procesarVentaMixta = useCallback(
    async (datosPago: any) => {
      if (procesando) return; // ✅ Guard contra doble ejecución
      setProcesando(true); // ✅ Bloquear inmediatamente
      try {
        const resultado = await (window as any).electronAPI.registrarVenta({
          carrito,
          clienteId: clienteSeleccionado?.id ?? null,
          usuarioId: usuario?.id ?? null,
          total,
          pagoEfectivo: datosPago.pagoEfectivo,
          pagoDeposito: datosPago.pagoDeposito,
          pagoCredito: datosPago.pagoCredito,
          pagoSaldoFavor: datosPago.pagoSaldoFavor || 0,
          efectivoRecibido: datosPago.efectivoRecibido,
          referenciaDeposito: datosPago.referenciaDeposito,
          bancoDeposito: datosPago.bancoDeposito,
          pagoCon: datosPago.efectivoRecibido,
          estadoEntrega:
            tipoEntrega === "INMEDIATA" ? "ENTREGADO" : "POR_ENVIAR",
          fechaEntrega,
          notas,
        });

        if (resultado.success) {
          setModalPagoVisible(false);
          mostrarNotificacion("✅ Venta registrada correctamente");

          // Descuento local del stock
          setInventarioCompleto((prev) => {
            const vendidos = new Map(
              carrito.map((i) => [i.id, i.cantidadVenta]),
            );
            return prev.map((p) => {
              const qty = vendidos.get(p.id);
              return qty !== undefined ? { ...p, stock: p.stock - qty } : p;
            });
          });
          // Limpiar todo
          // Limpiar carrito y formulario
          setCarrito([]);
          setClienteSeleccionado(null);
          setBusqueda("");
          setTipoEntrega("INMEDIATA");
          setFechaEntrega(null);
          setNotas("");

          setVentaReciente(resultado.data);
          if (resultado.data?.id) {
            setVentaIdParaImprimir(resultado.data.id);
          }
          // 🔥 FIX MODAL: Mostrar modal de éxito SIN redirigir ni hacer focus al buscador
          // El focus se hará cuando el usuario cierre el modal manualmente
          setModalResumenVisible(true);
        } else {
          mostrarNotificacion(`❌ Error: ${resultado.error}`);
        }
      } catch (error: any) {
        mostrarNotificacion(`❌ Error: ${error.message}`);
      } finally {
        setProcesando(false); // ✅ Desbloquear siempre
      }
    },
    [
      procesando,
      carrito,
      clienteSeleccionado,
      usuario,
      total,
      tipoEntrega,
      fechaEntrega,
      notas,
      mostrarNotificacion,
    ],
  );

  // ─── Configuración inicial del modal según método rápido elegido ──────────
  // (se pasa como prop `presetMetodo` al ModalPagoMixto)

  return (
    <div className="flex flex-col h-[calc(100vh-100px)] gap-4 overflow-hidden relative text-slate-800">
      {/* TOAST */}
      {notificacion && (
        <div
          className={`fixed top-4 right-4 z-[9999] px-6 py-4 rounded-xl shadow-2xl animate-in slide-in-from-top-5 duration-300
          ${notificacion.startsWith("✅") ? "bg-emerald-500 text-white" : "bg-red-500 text-white"}`}
        >
          <p className="font-bold text-sm">{notificacion}</p>
        </div>
      )}

      {/* MODAL RESUMEN */}
      {modalResumenVisible && ventaReciente && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-3xl p-8 w-full max-w-sm shadow-2xl border border-slate-200 text-center relative">
            <button
              onClick={() => setModalResumenVisible(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 text-xl font-bold"
            >
              ✕
            </button>
            <div className="text-5xl mb-3">✅</div>
            <h3 className="text-xl font-black text-slate-800 uppercase mb-1">
              ¡Venta Exitosa!
            </h3>

            <p className="text-slate-500 text-sm mb-4">
              Ticket #{ventaReciente.id}
            </p>
            <div className="bg-slate-50 rounded-2xl p-4 text-left space-y-2 mb-6 text-sm">
              <div className="flex justify-between font-bold">
                <span className="text-slate-500">Total</span>
                <span className="text-slate-800">
                  Q{Number(ventaReciente.total || 0).toFixed(2)}
                </span>
              </div>
              {Number(ventaReciente.pagoEfectivo || 0) > 0 && (
                <div className="flex justify-between">
                  <span className="text-emerald-600">💵 Efectivo</span>
                  <span className="font-bold text-emerald-700">
                    Q{Number(ventaReciente.pagoEfectivo).toFixed(2)}
                  </span>
                </div>
              )}
              {Number(ventaReciente.pagoDeposito || 0) > 0 && (
                <div className="flex justify-between">
                  <span className="text-blue-600">🏦 Depósito</span>
                  <span className="font-bold text-blue-700">
                    Q{Number(ventaReciente.pagoDeposito).toFixed(2)}
                  </span>
                </div>
              )}
              {Number(ventaReciente.pagoCredito || 0) > 0 && (
                <div className="flex justify-between">
                  <span className="text-purple-600">📝 Crédito</span>
                  <span className="font-bold text-purple-700">
                    Q{Number(ventaReciente.pagoCredito).toFixed(2)}
                  </span>
                </div>
              )}
              {Number(ventaReciente.pagoSaldoFavor || 0) > 0 && (
                <div className="flex justify-between">
                  <span className="text-teal-600">💰 Saldo a Favor</span>
                  <span className="font-bold text-teal-700">
                    Q{Number(ventaReciente.pagoSaldoFavor).toFixed(2)}
                  </span>
                </div>
              )}
              {Number(ventaReciente.cambio || 0) > 0 && (
                <div className="flex justify-between border-t border-slate-200 pt-2 mt-2">
                  <span className="text-amber-600">↩️ Cambio</span>
                  <span className="font-bold text-amber-700">
                    Q{Number(ventaReciente.cambio).toFixed(2)}
                  </span>
                </div>
              )}
            </div>
            {/* 🔥 P4 FIX: Botones de impresión directos + Nueva Venta */}
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={async () => {
                  if (ventaIdParaImprimir) {
                    try {
                      await (window as any).electronAPI.abrirImpresion(
                        ventaIdParaImprimir,
                        "TICKET", // ✅ Ticket → "TICKET"
                      );
                    } catch (_) {}
                  }
                }}
                className="bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl font-bold uppercase tracking-wide transition-all text-sm"
              >
                Imprimir Ticket
              </button>
              <button
                onClick={async () => {
                  if (ventaIdParaImprimir) {
                    try {
                      await (window as any).electronAPI.abrirImpresion(
                        ventaIdParaImprimir,
                        "CARTA", // ✅ Carta → "CARTA"
                      );
                    } catch (_) {}
                  }
                }}
                className="bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl font-bold uppercase tracking-wide transition-all text-sm"
              >
                Imprimir Carta
              </button>
            </div>
          </div>
        </div>
      )}

      {/* HEADER */}
      <header className="flex justify-between items-center bg-white p-4 rounded-2xl border border-slate-200 shadow-sm shrink-0">
        <div>
          <h1 className="text-xl font-black text-blue-600 uppercase italic">
            ⚡ Caja Registradora
          </h1>
          <p className="text-xs text-slate-400 font-bold mt-1">
            Atendiendo:{" "}
            <span className="text-blue-600">{usuario?.nombre || "..."}</span>
          </p>
        </div>
        <div className="text-slate-500 text-xs font-mono font-bold">
          {new Date().toLocaleDateString("es-GT")}
        </div>
      </header>

      <div className="flex flex-1 gap-4 overflow-hidden">
        {/* ── IZQUIERDA: BÚSQUEDA + CARRITO ─────────────────────── */}
        <div className="w-2/3 flex flex-col gap-4 overflow-hidden">
          {/* Buscador */}
          <div className="shrink-0">
            <input
              ref={inputBuscadorRef}
              type="text"
              autoFocus
              placeholder="Escribe nombre o escanea código de barras..."
              className="w-full bg-white border-2 border-slate-300 p-5 rounded-2xl text-slate-800 text-xl outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50 transition-all shadow-md placeholder-slate-400"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              disabled={procesando}
            />
          </div>

          {/* Grid de tarjetas de productos */}
          <div className="flex-[3] bg-white rounded-3xl border border-slate-200 p-4 overflow-y-auto shadow-sm">
            {productosBusqueda.length === 0 ? (
              <div className="flex items-center justify-center h-full text-slate-400 text-lg flex-col">
                <span className="text-4xl mb-2 opacity-50">🔍</span>
                Sin resultados
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {productosBusqueda.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => agregarAlCarrito(p)}
                    disabled={procesando}
                    className="bg-white border-2 border-slate-200 rounded-2xl overflow-hidden hover:border-blue-500 hover:shadow-xl hover:shadow-blue-100 transition-all active:scale-95 group text-left disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <div className="aspect-square bg-slate-50 flex items-center justify-center overflow-hidden">
                      {p.imagen ? (
                        <img
                          src={`media://${p.imagen}`}
                          alt={p.nombre}
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).style.display = "none";
                          }}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                      ) : (
                        <span className="text-5xl opacity-40">📦</span>
                      )}
                    </div>
                    <div className="p-3 space-y-1">
                      <p className="font-bold text-slate-700 text-sm truncate group-hover:text-blue-700">
                        {p.nombre}
                      </p>
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-slate-400 font-bold">
                          Stock: {p.stock}
                        </span>
                        <span className="font-black text-blue-600 text-base">
                          Q{Number(p.precioVenta || 0).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Carrito */}
          <div className="flex-[2] bg-white rounded-3xl border border-slate-200 p-6 overflow-y-auto shadow-sm">
            {carrito.length === 0 ? (
              <div className="flex items-center justify-center h-full text-slate-400 text-lg flex-col">
                <span className="text-4xl mb-2 opacity-50">🛒</span>
                Carrito vacío
              </div>
            ) : (
              <table className="w-full">
                <thead className="text-[10px] text-slate-500 uppercase font-black border-b border-slate-100">
                  <tr>
                    <th className="pb-4 text-left">Producto</th>
                    <th className="pb-4 text-center">Cant.</th>
                    <th className="pb-4 text-right">Precio (Q)</th>
                    <th className="pb-4 text-right">Desc.</th>
                    <th className="pb-4 text-right">Subtotal</th>
                    <th className="pb-4"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {carrito.map((item) => (
                    <tr
                      key={item.id}
                      className="text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      <td className="py-4 font-bold text-sm">{item.nombre}</td>
                      <td className="py-4 text-center">
                        <input
                          type="number"
                          step="0.01"
                          placeholder="0"
                          onWheel={(e) => (e.target as HTMLInputElement).blur()}
                          className="w-16 bg-slate-50 border border-slate-200 rounded text-center text-blue-600 font-bold outline-none focus:border-blue-400 p-1"
                          value={
                            item.cantidadVenta === 0 ? "" : item.cantidadVenta
                          }
                          onChange={(e) => {
                            const val =
                              e.target.value === ""
                                ? 0
                                : parseFloat(e.target.value) || 0;
                            if (val < 0) return;
                            if (val > item.stock) {
                              mostrarNotificacion("Stock insuficiente");
                              return;
                            }
                            setCarrito(
                              carrito.map((i) =>
                                i.id === item.id
                                  ? { ...i, cantidadVenta: val }
                                  : i,
                              ),
                            );
                          }}
                        />
                      </td>
                      <td className="py-4 text-right">
                        <input
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          onWheel={(e) => (e.target as HTMLInputElement).blur()}
                          onFocus={(e) => e.target.select()}
                          className="w-24 bg-white border-2 border-blue-100 rounded-lg text-right text-blue-600 font-black px-2 py-1 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50 transition-all shadow-sm"
                          value={item.precioVenta === 0 ? "" : item.precioVenta}
                          onChange={(e) => {
                            const val =
                              e.target.value === ""
                                ? 0
                                : parseFloat(e.target.value) || 0;
                            if (val < 0) return;
                            setCarrito(
                              carrito.map((i) =>
                                i.id === item.id
                                  ? { ...i, precioVenta: val }
                                  : i,
                              ),
                            );
                          }}
                        />
                      </td>
                      <td className="py-4 text-right">
                        <input
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          onWheel={(e) => (e.target as HTMLInputElement).blur()}
                          onFocus={(e) => e.target.select()}
                          className="w-20 bg-slate-50 border border-slate-200 rounded text-right text-orange-500 px-2 py-1 font-bold outline-none focus:border-orange-400 transition-all"
                          value={item.descuento === 0 ? "" : item.descuento}
                          onChange={(e) => {
                            const desc =
                              e.target.value === ""
                                ? 0
                                : parseFloat(e.target.value) || 0;
                            if (
                              desc < 0 ||
                              desc > item.precioVenta * item.cantidadVenta
                            )
                              return;
                            setCarrito(
                              carrito.map((i) =>
                                i.id === item.id
                                  ? { ...i, descuento: desc }
                                  : i,
                              ),
                            );
                          }}
                        />
                      </td>
                      <td className="py-4 text-right font-black text-blue-600">
                        Q
                        {(
                          (Number(item.precioVenta) || 0) *
                            (Number(item.cantidadVenta) || 0) -
                          (Number(item.descuento) || 0)
                        ).toFixed(2)}
                      </td>
                      <td className="py-4 text-right">
                        <button
                          onClick={() =>
                            setCarrito(carrito.filter((i) => i.id !== item.id))
                          }
                          className="text-slate-300 hover:text-red-500 hover:scale-110 transition-all p-2"
                        >
                          🗑️
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* ── DERECHA: CLIENTE + TOTAL + SELECTOR PAGO ─────────────────── */}
        <div className="w-1/3 flex flex-col gap-3 overflow-y-auto pb-2">
          {/* CLIENTE */}
          <div className="bg-white border border-slate-200 p-5 rounded-3xl space-y-3 shadow-lg shrink-0">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
              Cliente / Facturación
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type="text"
                  placeholder="Buscar cliente..."
                  className="w-full bg-slate-50 border border-slate-200 p-3 rounded-xl text-slate-800 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  value={
                    clienteSeleccionado
                      ? clienteSeleccionado.nombre
                      : busquedaCliente
                  }
                  onChange={(e) => {
                    setBusquedaCliente(e.target.value);
                    if (clienteSeleccionado) setClienteSeleccionado(null);
                  }}
                  disabled={procesando}
                />
                {busquedaCliente && !clienteSeleccionado && (
                  <div className="absolute z-[60] top-full left-0 w-full bg-white border border-slate-200 mt-1 rounded-xl shadow-xl max-h-48 overflow-y-auto">
                    {clientesFiltrados.map((c) => (
                      <div
                        key={c.id}
                        onClick={() => {
                          setClienteSeleccionado(c);
                          setBusquedaCliente("");
                        }}
                        className="p-3 hover:bg-blue-50 cursor-pointer border-b border-slate-100 last:border-0"
                      >
                        <p className="text-slate-700 text-sm font-bold">
                          {c.nombre}
                        </p>
                        <p className="text-[10px] text-slate-400 italic">
                          📍 {c.direccion || "Sin dirección"}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <button
                onClick={() => setMostrarModalCliente(true)}
                className="bg-slate-100 hover:bg-blue-600 hover:text-white text-slate-600 w-12 h-12 rounded-xl flex items-center justify-center transition-all text-xl font-bold border border-slate-200"
                disabled={procesando}
              >
                +
              </button>
            </div>
            {clienteSeleccionado && (
              <div className="bg-emerald-50 border border-emerald-100 p-3 rounded-xl">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-emerald-600 text-[10px] font-black uppercase">
                      Cliente Seleccionado:
                    </p>
                    <p className="text-emerald-800 font-bold text-sm uppercase">
                      {clienteSeleccionado.nombre}
                    </p>
                    {Number(clienteSeleccionado.saldoActual) > 0 && (
                      <p className="text-amber-600 text-[10px] font-bold mt-0.5">
                        Deuda: Q
                        {Number(clienteSeleccionado.saldoActual).toFixed(2)}
                      </p>
                    )}
                    {Number(clienteSeleccionado.saldoActual) < 0 && (
                      <p className="text-emerald-600 text-[10px] font-bold mt-0.5">
                        Saldo a Favor: Q
                        {Math.abs(
                          Number(clienteSeleccionado.saldoActual),
                        ).toFixed(2)}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => setClienteSeleccionado(null)}
                    className="text-red-400 text-xs hover:bg-red-50 p-1 rounded font-bold"
                  >
                    Quitar
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* TOTAL */}
          <div className="bg-blue-600 rounded-3xl p-6 text-white shadow-xl shadow-blue-200 shrink-0">
            <p className="text-[10px] font-black uppercase opacity-70 tracking-widest">
              Total de la Venta
            </p>
            <h2 className="text-5xl font-black italic">Q{total.toFixed(2)}</h2>
            {carrito.length > 0 && (
              <p className="text-blue-100 text-xs mt-1 font-bold">
                {carrito.length} producto{carrito.length > 1 ? "s" : ""}
              </p>
            )}
          </div>

          {/* ENTREGA */}
          <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-sm shrink-0">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">
              Tipo de Entrega
            </p>
            <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                onClick={() => setTipoEntrega("INMEDIATA")}
                className={`flex-1 py-2 rounded-lg text-xs font-black transition-all ${tipoEntrega === "INMEDIATA" ? "bg-white text-blue-600 shadow-md border border-slate-100" : "text-slate-400 hover:text-slate-600"}`}
              >
                📦 SE LO LLEVA
              </button>
              <button
                onClick={() => setTipoEntrega("DOMICILIO")}
                className={`flex-1 py-2 rounded-lg text-xs font-black transition-all ${tipoEntrega === "DOMICILIO" ? "bg-white text-purple-600 shadow-md border border-slate-100" : "text-slate-400 hover:text-slate-600"}`}
              >
                🚚 A DOMICILIO
              </button>
            </div>
            {tipoEntrega === "DOMICILIO" && (
              <input
                type="text"
                placeholder="Dirección o instrucciones..."
                value={notas}
                onChange={(e) => setNotas(e.target.value)}
                className="w-full mt-3 bg-slate-50 border border-slate-200 p-3 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-200"
              />
            )}
          </div>

          {/* ════════════════════════════════════════════════════════
              SELECTOR DE MÉTODO DE PAGO — sin botón COBRAR
              Tres botones grandes: el cliente elige uno y abre el modal
              ════════════════════════════════════════════════════════ */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-lg shrink-0 space-y-3">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
              Método de Pago
            </p>

            <div className="grid grid-cols-3 gap-2">
              {/* EFECTIVO */}
              <button
                onClick={() => abrirPago("EFECTIVO")}
                disabled={carrito.length === 0 || procesando}
                className={`flex flex-col items-center justify-center gap-2 py-5 px-2 rounded-2xl font-black transition-all active:scale-95 text-center border-2
                  ${
                    carrito.length === 0
                      ? "bg-slate-100 text-slate-300 border-slate-200 cursor-not-allowed"
                      : "bg-emerald-50 hover:bg-emerald-500 hover:text-white text-emerald-700 border-emerald-200 hover:border-emerald-500 hover:shadow-xl hover:shadow-emerald-100"
                  }`}
              >
                <span className="text-3xl">💵</span>
                <span className="text-xs uppercase tracking-tight">
                  Efectivo
                </span>
              </button>

              {/* DEPÓSITO */}
              <button
                onClick={() => abrirPago("DEPOSITO")}
                disabled={carrito.length === 0 || procesando}
                className={`flex flex-col items-center justify-center gap-2 py-5 px-2 rounded-2xl font-black transition-all active:scale-95 text-center border-2
                  ${
                    carrito.length === 0
                      ? "bg-slate-100 text-slate-300 border-slate-200 cursor-not-allowed"
                      : "bg-blue-50 hover:bg-blue-500 hover:text-white text-blue-700 border-blue-200 hover:border-blue-500 hover:shadow-xl hover:shadow-blue-100"
                  }`}
              >
                <span className="text-3xl">🏦</span>
                <span className="text-xs uppercase tracking-tight">
                  Depósito
                </span>
              </button>

              {/* CRÉDITO */}

              {/* CRÉDITO */}
              <button
                onClick={() => abrirPago("CREDITO")}
                disabled={carrito.length === 0 || procesando}
                className={`flex flex-col items-center justify-center gap-2 py-5 px-2 rounded-2xl font-black transition-all active:scale-95 text-center border-2
    ${
      carrito.length === 0
        ? "bg-slate-100 text-slate-300 border-slate-200 cursor-not-allowed"
        : clienteSeleccionado && Number(clienteSeleccionado.saldoActual) < 0
          ? "bg-purple-100 text-purple-800 border-purple-400 hover:bg-purple-600 hover:text-white hover:border-purple-600 shadow-lg shadow-purple-100"
          : "bg-purple-50 hover:bg-purple-500 hover:text-white text-purple-700 border-purple-200 hover:border-purple-500 hover:shadow-xl hover:shadow-purple-100"
    }`}
              >
                <span className="text-3xl">📝</span>
                <span className="text-xs uppercase tracking-tight leading-none">
                  {clienteSeleccionado &&
                  Number(clienteSeleccionado.saldoActual) < 0
                    ? "Ajustar y Crédito"
                    : "Crédito"}
                </span>
              </button>
            </div>

            {/* Saldo a Favor — solo visible cuando el cliente tiene saldo < 0 */}
            {clienteSeleccionado &&
              Number(clienteSeleccionado.saldoActual) < 0 && (
                <button
                  onClick={() => abrirPago("SALDO_FAVOR")}
                  disabled={carrito.length === 0 || procesando}
                  className={`w-full py-4 rounded-2xl text-sm font-black uppercase tracking-widest border-2 transition-all animate-pulse
                  ${
                    carrito.length === 0
                      ? "bg-slate-50 text-slate-300 border-slate-200 cursor-not-allowed"
                      : "bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white border-emerald-400 shadow-lg shadow-emerald-200"
                  }`}
                >
                  💰 Pagar con Saldo a Favor (Q
                  {Math.abs(Number(clienteSeleccionado.saldoActual)).toFixed(
                    2,
                  )}{" "}
                  disponible)
                </button>
              )}

            {/* Atajo: pago mixto  */}
            <button
              onClick={() => abrirPago("MIXTO")}
              disabled={carrito.length === 0 || procesando}
              className={`w-full py-3 rounded-xl text-xs font-black uppercase tracking-widest border-2 transition-all
                ${
                  carrito.length === 0
                    ? "bg-slate-50 text-slate-300 border-slate-200 cursor-not-allowed"
                    : "bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200"
                }`}
            >
              ✨ Pago Mixto (Efectivo + Depósito + Crédito)
            </button>
          </div>
        </div>
      </div>

      {/* MODAL PAGO MIXTO */}
      <ModalPagoMixto
        visible={modalPagoVisible}
        totalVenta={total}
        cliente={clienteSeleccionado}
        presetMetodo={metodoRapido}
        onClose={() => setModalPagoVisible(false)}
        onConfirmar={procesarVentaMixta}
      />

      {/* MODAL REGISTRO RÁPIDO CLIENTE */}
      {mostrarModalCliente && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md flex items-center justify-center z-[100] p-4">
          <div className="bg-white border border-slate-200 w-full max-w-md rounded-3xl p-8 shadow-2xl">
            <h3 className="text-slate-800 font-black uppercase mb-6 italic text-xl">
              👤 Nuevo Cliente Rápido
            </h3>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (procesando) return;
                setProcesando(true);
                try {
                  const fd = new FormData(e.currentTarget);
                  const res = await (window as any).electronAPI.guardarCliente({
                    nombre: fd.get("nombre"),
                    nit: fd.get("nit"),
                    telefono: fd.get("telefono"),
                    direccion: fd.get("direccion"),
                  });
                  if (res.success) {
                    setClientes((prev) => [...prev, res.data]);
                    setClienteSeleccionado(res.data);
                    setBusquedaCliente("");
                    setMostrarModalCliente(false);
                    mostrarNotificacion("✅ Cliente creado");
                  } else {
                    mostrarNotificacion(`❌ Error: ${res.error}`);
                  }
                } finally {
                  setProcesando(false);
                }
              }}
              className="space-y-4"
            >
              <input
                name="nombre"
                required
                placeholder="Nombre Completo"
                className="w-full bg-slate-50 border border-slate-200 p-4 rounded-xl text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
              />
              <div className="grid grid-cols-2 gap-4">
                <input
                  name="nit"
                  placeholder="NIT"
                  className="w-full bg-slate-50 border border-slate-200 p-4 rounded-xl text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  name="telefono"
                  placeholder="Teléfono"
                  className="w-full bg-slate-50 border border-slate-200 p-4 rounded-xl text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <input
                name="direccion"
                placeholder="Dirección de entrega"
                className="w-full bg-slate-50 border border-slate-200 p-4 rounded-xl text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
              />
              <div className="flex gap-4 pt-4">
                <button
                  type="button"
                  onClick={() => setMostrarModalCliente(false)}
                  className="flex-1 text-slate-500 font-bold hover:bg-slate-100 rounded-xl py-3"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={procesando}
                  className={`flex-[2] bg-blue-600 hover:bg-blue-500 text-white py-4 rounded-xl font-black uppercase tracking-widest shadow-lg ${procesando ? "opacity-50 cursor-not-allowed" : ""}`}
                >
                  {procesando ? "Guardando..." : "Guardar y Usar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Selector de formato de impresión */}
      <PrintFormatModal
        visible={selectorFormatoVisible}
        titulo="Imprimir Recibo de Venta"
        onSeleccionar={async (formato) => {
          setSelectorFormatoVisible(false);
          if (ventaIdParaImprimir) {
            try {
              await (window as any).electronAPI.abrirImpresion(
                ventaIdParaImprimir,
                formato,
              );
            } catch (_) {
              /* imprimir no es crítico */
            }
          }
          setVentaIdParaImprimir(null);
        }}
        onCerrar={() => {
          // 🔥 FIX UX-4: No cerrar el modal resumen al cerrar el selector legacy
          setSelectorFormatoVisible(false);
          cargarDatosIniciales();
        }}
      />
    </div>
  );
}
