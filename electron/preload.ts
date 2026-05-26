import { ipcRenderer, contextBridge } from "electron";

// --------- Expose some API to the Renderer process ---------
// electron/preload.ts o preload.mjs

contextBridge.exposeInMainWorld("electronAPI", {
  // CATEGORÍAS
  guardarCategoria: (nombre: string) =>
    ipcRenderer.invoke("guardar-categoria", nombre),
  obtenerCategorias: () => ipcRenderer.invoke("obtener-categorias"),
  editarCategoria: (datos: { id: number; nombre: string }) =>
    ipcRenderer.invoke("editar-categoria", datos),
  eliminarCategoria: (id: number) =>
    ipcRenderer.invoke("eliminar-categoria", id),
  reactivarCategoria: (id: any) =>
    ipcRenderer.invoke("reactivar-categoria", id),

  // MARCAS
  guardarMarca: (nombre: string) => ipcRenderer.invoke("guardar-marca", nombre),
  obtenerMarcas: () => ipcRenderer.invoke("obtener-marcas"),
  editarMarca: (datos: { id: number; nombre: string }) =>
    ipcRenderer.invoke("editar-marca", datos),
  eliminarMarca: (id: number) => ipcRenderer.invoke("eliminar-marca", id),
  reactivarMarca: (id: any) => ipcRenderer.invoke("reactivar-marca", id),

  // PRODUCTOS e INVENTARIO
  guardarProducto: (datos: any) =>
    ipcRenderer.invoke("guardar-producto", datos),
  editarProducto: (id: number, datos: any) =>
    ipcRenderer.invoke("editar-producto", { id, datos }),
  eliminarProducto: (id: number) => ipcRenderer.invoke("eliminar-producto", id),
  seleccionarImagen: () => ipcRenderer.invoke("seleccionar-imagen"),
  obtenerRutaImagenes: () => ipcRenderer.invoke("obtener-ruta-imagenes"),
  obtenerInventario: () => ipcRenderer.invoke("obtener-inventario"),
  obtenerProductos: () => ipcRenderer.invoke("obtener-inventario"),
  obtenerHistorialProducto: (id: number) =>
    ipcRenderer.invoke("obtener-historial-producto", id),
  obtenerAuditoriaProducto: (productoId: number) =>
    ipcRenderer.invoke("obtener-auditoria-producto", productoId),
  // BANCOS
  obtenerBancos: () => ipcRenderer.invoke("obtener-bancos"),
  crearBanco: (nombre: string) => ipcRenderer.invoke("crear-banco", nombre),
  registrarEntradaStock: (datos: any) =>
    ipcRenderer.invoke("registrar-entrada-stock", datos),
  registrarIngresoMasivo: (datos: any) =>
    ipcRenderer.invoke("registrar-ingreso-masivo", datos),
  registrarVenta: (datos: any) => ipcRenderer.invoke("registrar-venta", datos),
  obtenerVentas: () => ipcRenderer.invoke("obtener-ventas"),
  registrarMovimientoStock: (datos: any) =>
    ipcRenderer.invoke("registrar-movimiento-stock", datos),
  imprimirTicketAbono: (datos: any) =>
    ipcRenderer.invoke("imprimir-ticket-abono", datos),
  imprimirHistorialAbonos: (datos: any) =>
    ipcRenderer.invoke("imprimir-historial-abonos", datos),
  validarSesion: (id: number) =>
    ipcRenderer.invoke("validar-sesion-usuario", id),
  //clientes
  guardarCliente: (datos: any) => ipcRenderer.invoke("guardar-cliente", datos),
  obtenerClientes: () => ipcRenderer.invoke("obtener-clientes"),
  eliminarCliente: (id: any) => ipcRenderer.invoke("eliminar-cliente", id),
  editarCliente: (datos: any) => ipcRenderer.invoke("editar-cliente", datos),
  reactivarCliente: (id: any) => ipcRenderer.invoke("reactivar-cliente", id),
  cargarSaldo: (datos: any) => ipcRenderer.invoke("cargar-saldo", datos),
  obtenerAuditoriaVenta: (ventaId: number) =>
    ipcRenderer.invoke("obtener-auditoria-venta", ventaId),
  exportarInventarioExcel: (args: { desde: string; hasta: string }) =>
    ipcRenderer.invoke("exportar-inventario-excel", args),

  // Para VentasHistorial (handler que YA TIENES en main.ts, solo expones el canal):
  exportarVentasExcel: (args: { fechaInicio: string; fechaFin: string }) =>
    ipcRenderer.invoke("exportar-ventas-excel", args),
  actualizarEntrega: (id: number) =>
    ipcRenderer.invoke("actualizar-entrega", id),
  entregaParcial: (datos: any) => ipcRenderer.invoke("entrega-parcial", datos),
  liquidarVenta: (id: number) => ipcRenderer.invoke("liquidar-venta", id),
  realizarAbono: (datos: any) => ipcRenderer.invoke("realizar-abono", datos),
  obtenerHistorialCliente: (id: number) =>
    ipcRenderer.invoke("obtener-historial-cliente", id),
  editarVenta: (datos: any) => ipcRenderer.invoke("editar-venta", datos),
  obtenerHistorialVenta: (id: number) =>
    ipcRenderer.invoke("obtener-historial-venta", id),

  //impresion
  // en electronAPI:
  abrirImpresion: (ventaId: number, formato?: string) =>
    ipcRenderer.invoke("abrir-impresion", ventaId, formato),
  obtenerConfiguracion: () => ipcRenderer.invoke("obtener-configuracion"),
  guardarConfiguracion: (datos: any) =>
    ipcRenderer.invoke("guardar-configuracion", datos),
  // Para escuchar cuando llegan los datos a la ventana de impresión
  onDatosImpresion: (callback: any) =>
    ipcRenderer.on("datos-impresion", (_, data) => callback(data)),
  // Dentro de contextBridge.exposeInMainWorld("api", { ...
  anularVenta: (datos) => ipcRenderer.invoke("anular-venta", datos),
  anularAbono: (datos) => ipcRenderer.invoke("anular-abono", datos),

  //caja chica
  // ... dentro de electronAPI:
  obtenerMovimientosCaja: () => ipcRenderer.invoke("obtener-movimientos-caja"),
  crearMovimientoCaja: (data: any) =>
    ipcRenderer.invoke("crear-movimiento-caja", data),
  obtenerResumenCaja: () => ipcRenderer.invoke("obtener-resumen-caja"),
  // ...
  imprimirCorte: (formato?: string) =>
    ipcRenderer.invoke("imprimir-corte", formato),
  guardarPdf: (nombreArchivo?: string) =>
    ipcRenderer.invoke("guardar-pdf", nombreArchivo),

  onDatosCorte: (callback: any) =>
    ipcRenderer.on("datos-corte", (_, data) => callback(data)),
  reimprimirCierre: (datos: any, formato?: string) =>
    ipcRenderer.invoke("reimprimir-cierre", datos, formato),
  guardarCierreDia: (payload) =>
    ipcRenderer.invoke("guardar-cierre-dia", payload),
  obtenerHistorialCierres: () =>
    ipcRenderer.invoke("obtener-historial-cierres"),
  obtenerVentasSesionActual: () =>
    ipcRenderer.invoke("obtener-ventas-sesion-actual"),

  abrirCaja: (datos: any) => ipcRenderer.invoke("abrir-caja", datos),
  obtenerEstadoCaja: () => ipcRenderer.invoke("obtener-estado-caja"),
  obtenerStatsDashboard: (filtro: any) =>
    ipcRenderer.invoke("obtener-stats-dashboard", filtro),

  obtenerDetalleHistorial: (id: number) =>
    ipcRenderer.invoke("obtener-detalle-historial", id),
  obtenerReporteRentabilidad: (filtro: any) =>
    ipcRenderer.invoke("obtener-reporte-rentabilidad", filtro),
  obtenerReporteDepositos: (filtro: any) =>
    ipcRenderer.invoke("obtener-reporte-depositos", filtro),
  obtenerReporteDepositosBanco: (filtro: any) =>
    ipcRenderer.invoke("obtener-reporte-depositos-banco", filtro),
  actualizarDeposito: (datos: {
    id: number;
    origen: string;
    referencia: string;
    banco: string;
    ventaId?: number;
  }) => ipcRenderer.invoke("actualizar-deposito", datos),
  resetAdminEmergency: (masterKey: string) =>
    ipcRenderer.invoke("reset-admin-emergency", masterKey),

  // Usuarios
  obtenerUsuarios: () => ipcRenderer.invoke("obtener-usuarios"),
  crearUsuario: (datos: any) => ipcRenderer.invoke("crear-usuario", datos),
  editarUsuario: (datos: any) => ipcRenderer.invoke("editar-usuario", datos),
  eliminarUsuario: (id: number) => ipcRenderer.invoke("eliminar-usuario", id),
  toggleUsuarioActivo: (id: number) =>
    ipcRenderer.invoke("toggle-usuario-activo", id),
  obtenerSesionActiva: () => ipcRenderer.invoke("obtener-sesion-activa"),
  cerrarSesion: () => ipcRenderer.invoke("cerrar-sesion"),
  login: (creds: any) => ipcRenderer.invoke("login", creds),

  //unidad
  obtenerUnidades: () => ipcRenderer.invoke("obtener-unidades"),
  guardarUnidad: (datos: any) => ipcRenderer.invoke("crear-unidad", datos),
  actualizarProducto: (id: number, data: any) =>
    ipcRenderer.invoke("actualizar-producto", id, data),

  crearRespaldo: () => ipcRenderer.invoke("crear-respaldo"),
  restaurarRespaldo: () => ipcRenderer.invoke("restaurar-respaldo"),
  obtenerAbonosSesionActual: () =>
    ipcRenderer.invoke("obtener-abonos-sesion-actual"),
});

contextBridge.exposeInMainWorld("ipcRenderer", {
  on(...args: Parameters<typeof ipcRenderer.on>) {
    const [channel, listener] = args;
    return ipcRenderer.on(channel, (event, ...args) =>
      listener(event, ...args),
    );
  },
  off(...args: Parameters<typeof ipcRenderer.off>) {
    const [channel, ...omit] = args;
    return ipcRenderer.off(channel, ...omit);
  },
  send(...args: Parameters<typeof ipcRenderer.send>) {
    const [channel, ...omit] = args;
    return ipcRenderer.send(channel, ...omit);
  },
  invoke(...args: Parameters<typeof ipcRenderer.invoke>) {
    const [channel, ...omit] = args;
    return ipcRenderer.invoke(channel, ...omit);
  },

  // You can expose other APTs you need here.
  // ...
});
