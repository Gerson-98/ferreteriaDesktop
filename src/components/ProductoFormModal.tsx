import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";

interface Props {
  producto?: any;
  alCerrar: () => void;
  alGuardar: () => void;
}

export default function ProductoFormModal({
  producto,
  alCerrar,
  alGuardar,
}: Props) {
  const { usuario } = useAuth();
  const puedeVerCostos =
    usuario?.rol === "ADMIN" ||
    (usuario?.permisos?.includes("VER_COSTOS") ?? false);

  const esModoEdicion = !!producto;

  const [categorias, setCategorias] = useState<any[]>([]);
  const [marcas, setMarcas] = useState<any[]>([]);
  const [unidades, setUnidades] = useState<any[]>([]);
  const [procesando, setProcesando] = useState(false);

  // 🔥 Notificación y confirmación inline (reemplazo de alert/confirm)
  const [notificacion, setNotificacion] = useState<{
    msg: string;
    tipo: "success" | "error" | "warn";
  } | null>(null);
  const [confirmModal, setConfirmModal] = useState<{
    msg: string;
    onOk: () => void;
  } | null>(null);
  const mostrarNoti = (
    msg: string,
    tipo: "success" | "error" | "warn" = "success",
  ) => {
    setNotificacion({ msg, tipo });
    setTimeout(() => setNotificacion(null), 4000);
  };

  // Estados inline
  const [modoNuevaCat, setModoNuevaCat] = useState(false);
  const [nuevaCatNombre, setNuevaCatNombre] = useState("");
  const [modoNuevaMarca, setModoNuevaMarca] = useState(false);
  const [nuevaMarcaNombre, setNuevaMarcaNombre] = useState("");
  const [modoNuevaUnidad, setModoNuevaUnidad] = useState(false);
  const [nuevaUnidadNombre, setNuevaUnidadNombre] = useState("");
  const [nuevaUnidadCodigo, setNuevaUnidadCodigo] = useState("");

  const [form, setForm] = useState({
    nombre: producto?.nombre || "",
    codigoBarras: producto?.codigoBarras || "",
    precioCompra: producto?.precioCompra || 0,
    precioVenta: producto?.precioVenta || 0,
    stock: producto?.stock || 0,
    stockMinimo: producto?.stockMinimo || 0,
    categoriaId: producto?.categoriaId || "",
    marcaId: producto?.marcaId || "",
    unidadMedidaId: producto?.unidadMedidaId || "",
    imagen: producto?.imagen || "",
  });

  const cargarCatalogos = async () => {
    try {
      const [resCat, resMar, resUni] = await Promise.all([
        (window as any).electronAPI.obtenerCategorias(),
        (window as any).electronAPI.obtenerMarcas(),
        (window as any).electronAPI.obtenerUnidades(),
      ]);

      if (resCat.success) setCategorias(resCat.data);
      if (resMar.success) setMarcas(resMar.data);

      if (Array.isArray(resUni)) {
        setUnidades(resUni);
      } else if (resUni.success) {
        setUnidades(resUni.data);
      } else {
        setUnidades(resUni || []);
      }

      // --- LOGICA CORREGIDA DE PRE-SELECCIÓN ---
      if (!producto) {
        // 1. CATEGORÍA: Buscamos explícitamente "SIN CATEGORIA"
        const catDefault =
          resCat.data?.find((c: any) => c.nombre === "SIN CATEGORIA") ||
          resCat.data?.find((c: any) => c.activo); // Fallback: la primera activa

        if (catDefault && !form.categoriaId) {
          setForm((prev) => ({ ...prev, categoriaId: catDefault.id }));
        }

        // 2. MARCA: Buscamos explícitamente "GENERICA"
        const marcaDefault =
          resMar.data?.find((m: any) => m.nombre === "GENERICA") ||
          resMar.data?.find((m: any) => m.activo); // Fallback: la primera activa

        if (marcaDefault && !form.marcaId) {
          setForm((prev) => ({ ...prev, marcaId: marcaDefault.id }));
        }

        // 3. UNIDAD: (Se mantiene igual, toma la primera disponible)
        const listaUnidades = Array.isArray(resUni) ? resUni : resUni.data;
        if (listaUnidades?.length > 0 && !form.unidadMedidaId) {
          setForm((prev) => ({ ...prev, unidadMedidaId: listaUnidades[0].id }));
        }
      }
    } catch (error) {
      console.error("Error cargando catálogos:", error);
    }
  };

  useEffect(() => {
    cargarCatalogos();
  }, []);

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    if (procesando) return;

    if (!form.categoriaId || !form.marcaId || !form.unidadMedidaId) {
      mostrarNoti("⚠️ Selecciona Categoría, Marca y Unidad de Medida.", "warn");
      return;
    }
    if (!form.nombre.trim()) {
      mostrarNoti("⚠️ El nombre del producto es obligatorio.", "warn");
      return;
    }

    const costo = parseFloat(form.precioCompra.toString() || "0");
    const venta = parseFloat(form.precioVenta.toString() || "0");

    const ejecutarGuardado = async () => {
      setProcesando(true);

      const usuarioStr = localStorage.getItem("usuario_ferreteria");
      const usuario = usuarioStr ? JSON.parse(usuarioStr) : null;

      const datosParaEnviar = {
        ...form,
        nombre: form.nombre.trim(),
        codigoBarras:
          form.codigoBarras.trim() === "" ? null : form.codigoBarras.trim(),
        precioCompra: costo,
        precioVenta: venta,
        stock: parseInt(form.stock.toString()),
        stockMinimo: parseInt(form.stockMinimo.toString()),
        categoriaId: parseInt(form.categoriaId.toString()),
        marcaId: parseInt(form.marcaId.toString()),
        unidadMedidaId: parseInt(form.unidadMedidaId.toString()),
        usuarioId: usuario?.id,
      };

      try {
        let res;
        if (producto) {
          res = await (window as any).electronAPI.editarProducto(
            producto.id,
            datosParaEnviar,
          );
        } else {
          res = await (window as any).electronAPI.guardarProducto(
            datosParaEnviar,
          );
        }

        if (res.success) {
          alGuardar();
        } else {
          setProcesando(false);
          const errData = res.error || res.message || {};
          const errorString =
            JSON.stringify(errData).toLowerCase() +
            " " +
            (res.message || "").toLowerCase();

          if (
            errorString.includes("p2002") ||
            errorString.includes("unique constraint")
          ) {
            mostrarNoti(
              `⚠️ CÓDIGO DUPLICADO: "${datosParaEnviar.codigoBarras}" ya existe.`,
              "error",
            );
          } else {
            mostrarNoti(
              "❌ " + (res.message || res.error || "Error desconocido."),
              "error",
            );
          }
        }
      } catch (error: any) {
        setProcesando(false);
        mostrarNoti("❌ Error Técnico: " + error.message, "error");
      }
    };

    if (venta < costo) {
      setConfirmModal({
        msg: `⚠️ ADVERTENCIA DE PÉRDIDA\n\nPrecio Venta (Q${venta.toFixed(2)}) es MENOR al Costo (Q${costo.toFixed(2)}).\n\n¿Seguro que deseas guardar?`,
        onOk: ejecutarGuardado,
      });
      return;
    }

    await ejecutarGuardado();
  };

  const handleImagen = async () => {
    if (procesando) return;
    const fileName = await (window as any).electronAPI.seleccionarImagen();
    if (fileName) setForm({ ...form, imagen: fileName });
  };

  // --- HANDLERS RÁPIDOS ---
  const guardarCategoriaRapida = async (e: any) => {
    e.preventDefault();
    e.stopPropagation();
    if (!nuevaCatNombre.trim() || procesando) return; // 🛡️ reutiliza el mismo `procesando`
    setProcesando(true);
    try {
      const res = await (window as any).electronAPI.guardarCategoria(
        nuevaCatNombre,
      );
      if (res.success) {
        const resCat = await (window as any).electronAPI.obtenerCategorias();
        if (resCat.success) setCategorias(resCat.data);
        setForm((p) => ({ ...p, categoriaId: res.data.id }));
        setModoNuevaCat(false);
        setNuevaCatNombre("");
      }
    } finally {
      setProcesando(false); // 🛡️ siempre desbloquear
    }
  };

  const guardarMarcaRapida = async (e: any) => {
    e.preventDefault();
    e.stopPropagation();
    if (!nuevaMarcaNombre.trim() || procesando) return; // 🛡️
    setProcesando(true);
    try {
      const res = await (window as any).electronAPI.guardarMarca(
        nuevaMarcaNombre,
      );
      if (res.success) {
        const resMar = await (window as any).electronAPI.obtenerMarcas();
        if (resMar.success) setMarcas(resMar.data);
        setForm((p) => ({ ...p, marcaId: res.data.id }));
        setModoNuevaMarca(false);
        setNuevaMarcaNombre("");
      }
    } finally {
      setProcesando(false); // 🛡️
    }
  };

  const guardarUnidadRapida = async (e: any) => {
    e.preventDefault();
    e.stopPropagation();
    if (!nuevaUnidadNombre.trim() || procesando) return; // 🛡️
    setProcesando(true);
    try {
      const res = await (window as any).electronAPI.guardarUnidad({
        nombre: nuevaUnidadNombre,
        codigo: nuevaUnidadCodigo || null,
      });
      if (res && res.id) {
        const resUni = await (window as any).electronAPI.obtenerUnidades();
        setUnidades(Array.isArray(resUni) ? resUni : resUni.data);
        setForm((p) => ({ ...p, unidadMedidaId: res.id }));
        setModoNuevaUnidad(false);
        setNuevaUnidadNombre("");
        setNuevaUnidadCodigo("");
      }
    } finally {
      setProcesando(false); // 🛡️
    }
  };

  // AQUÍ VA TU RETURN() ...
  // --- RENDERIZADO ---
  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white border border-slate-200 w-full max-w-4xl rounded-3xl shadow-2xl flex flex-col md:flex-row overflow-hidden animate-scale-in max-h-[90vh]">
        {/* COLUMNA IZQUIERDA: FOTO */}
        {/* COLUMNA IZQUIERDA: FOTO */}
        <div className="w-full md:w-1/3 bg-slate-50 p-8 flex flex-col items-center justify-center border-r border-slate-200">
          <div
            className={`relative group cursor-pointer ${
              procesando ? "pointer-events-none opacity-50" : ""
            }`}
            onClick={handleImagen}
          >
            <div className="w-64 h-64 bg-white border-2 border-dashed border-slate-300 rounded-2xl flex items-center justify-center overflow-hidden shadow-sm hover:border-blue-400 transition-all">
              {form.imagen ? (
                /* Corrección: Usamos 'form.imagen' y el protocolo media:// */
                <img
                  src={`media://${form.imagen}`}
                  className="w-full h-full object-cover"
                  alt="Previsualización"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src =
                      "https://via.placeholder.com/150?text=Error";
                  }}
                />
              ) : (
                <div className="text-center text-slate-400">
                  <span className="text-4xl block mb-2">📷</span>
                  <span className="text-xs font-bold uppercase">
                    Subir Foto
                  </span>
                </div>
              )}
            </div>

            {!procesando && (
              <div className="absolute inset-0 bg-black/50 rounded-2xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <span className="text-white font-bold text-sm">
                  Cambiar Imagen
                </span>
              </div>
            )}
          </div>

          <p className="text-slate-400 text-xs text-center mt-4 px-4">
            {procesando
              ? "Subida bloqueada..."
              : "Haz clic en el recuadro para seleccionar una imagen."}
          </p>
        </div>

        {/* COLUMNA DERECHA: FORMULARIO */}
        <div className="w-full md:w-2/3 p-8 overflow-y-auto">
          <h2 className="text-2xl font-black text-slate-800 uppercase mb-6 flex items-center gap-2">
            {producto ? "✏️ Editar Producto" : "📦 Nuevo Producto"}
          </h2>

          <form
            onSubmit={handleSubmit}
            className="grid grid-cols-1 md:grid-cols-2 gap-5"
          >
            {/* NOMBRE */}
            <div className="col-span-2">
              <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">
                Nombre
              </label>
              <input
                autoFocus
                required
                disabled={procesando}
                className="w-full bg-slate-50 border border-slate-300 p-4 rounded-xl text-slate-800 outline-none focus:ring-2 focus:ring-blue-500 mt-1 font-bold placeholder-slate-400 disabled:opacity-50"
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                placeholder="Ej: Martillo Truper 16oz"
              />
            </div>

            {/* CÓDIGO DE BARRAS */}
            <div className="col-span-2">
              <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">
                Código de Barras / SKU
              </label>
              <div className="flex gap-2">
                <input
                  disabled={procesando}
                  className="w-full bg-slate-50 border border-slate-300 p-4 rounded-xl text-slate-800 outline-none focus:ring-2 focus:ring-blue-500 mt-1 font-mono tracking-widest"
                  value={form.codigoBarras}
                  onChange={(e) =>
                    setForm({ ...form, codigoBarras: e.target.value })
                  }
                  placeholder="Escanea o escribe"
                />
                <button
                  type="button"
                  disabled={procesando}
                  className="bg-slate-100 border border-slate-300 text-slate-600 rounded-xl px-4 mt-1 hover:bg-slate-200 font-bold text-xl"
                  onClick={() =>
                    setForm({
                      ...form,
                      codigoBarras: Math.floor(
                        Math.random() * 100000000000,
                      ).toString(),
                    })
                  }
                >
                  🎲
                </button>
              </div>
            </div>

            {/* --- SECCIÓN CATEGORÍA --- */}
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">
                Categoría
              </label>
              <div className="mt-1">
                {modoNuevaCat ? (
                  <div className="flex gap-2 animate-fade-in">
                    <input
                      autoFocus
                      className="w-full bg-blue-50 border border-blue-300 p-4 rounded-xl text-blue-900 outline-none placeholder-blue-300"
                      placeholder="Nombre..."
                      value={nuevaCatNombre}
                      onChange={(e) => setNuevaCatNombre(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          guardarCategoriaRapida(e);
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={guardarCategoriaRapida}
                      disabled={procesando}
                      className="bg-emerald-500 text-white rounded-xl w-12 flex items-center justify-center hover:bg-emerald-600 shadow-md font-bold text-xl disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      ✓
                    </button>
                    <button
                      type="button"
                      onClick={() => setModoNuevaCat(false)}
                      className="bg-red-100 text-red-500 rounded-xl w-12 flex items-center justify-center hover:bg-red-200 font-bold"
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <select
                      disabled={procesando}
                      className="w-full bg-slate-50 border border-slate-300 p-4 rounded-xl text-slate-800 outline-none focus:ring-2 focus:ring-blue-500 appearance-none disabled:opacity-50"
                      value={form.categoriaId}
                      onChange={(e) =>
                        setForm({ ...form, categoriaId: e.target.value })
                      }
                    >
                      <option value="">-- Seleccionar --</option>
                      {categorias
                        .filter((c) => c.activo || c.id == form.categoriaId)
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.nombre} {!c.activo && "(Inactivo)"}
                          </option>
                        ))}
                    </select>
                    <button
                      type="button"
                      disabled={procesando}
                      onClick={() => setModoNuevaCat(true)}
                      className="bg-blue-100 border border-blue-200 text-blue-600 rounded-xl w-14 flex items-center justify-center text-xl font-bold hover:bg-blue-200 transition-colors shadow-sm disabled:opacity-50"
                      title="Crear nueva categoría"
                    >
                      +
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* --- SECCIÓN MARCA --- */}
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">
                Marca
              </label>
              <div className="mt-1">
                {modoNuevaMarca ? (
                  <div className="flex gap-2 animate-fade-in">
                    <input
                      autoFocus
                      className="w-full bg-orange-50 border border-orange-300 p-4 rounded-xl text-orange-900 outline-none placeholder-orange-300"
                      placeholder="Nombre..."
                      value={nuevaMarcaNombre}
                      onChange={(e) => setNuevaMarcaNombre(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          guardarMarcaRapida(e);
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={guardarMarcaRapida}
                      disabled={procesando}
                      className="bg-emerald-500 text-white rounded-xl w-12 flex items-center justify-center hover:bg-emerald-600 shadow-md font-bold text-xl disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      ✓
                    </button>
                    <button
                      type="button"
                      onClick={() => setModoNuevaMarca(false)}
                      className="bg-red-100 text-red-500 rounded-xl w-12 flex items-center justify-center hover:bg-red-200 font-bold"
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <select
                      disabled={procesando}
                      className="w-full bg-slate-50 border border-slate-300 p-4 rounded-xl text-slate-800 outline-none focus:ring-2 focus:ring-orange-500 appearance-none disabled:opacity-50"
                      value={form.marcaId}
                      onChange={(e) =>
                        setForm({ ...form, marcaId: e.target.value })
                      }
                    >
                      <option value="">-- Seleccionar --</option>
                      {marcas
                        .filter((m) => m.activo || m.id == form.marcaId)
                        .map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.nombre} {!m.activo && "(Inactivo)"}
                          </option>
                        ))}
                    </select>
                    <button
                      type="button"
                      disabled={procesando}
                      onClick={() => setModoNuevaMarca(true)}
                      className="bg-orange-100 border border-orange-200 text-orange-600 rounded-xl w-14 flex items-center justify-center text-xl font-bold hover:bg-orange-200 transition-colors shadow-sm disabled:opacity-50"
                      title="Crear nueva marca"
                    >
                      +
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* --- SECCIÓN UNIDAD DE MEDIDA --- */}
            <div className="col-span-2">
              <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">
                Unidad de Medida
              </label>
              <div className="mt-1">
                {modoNuevaUnidad ? (
                  <div className="flex gap-2 animate-fade-in">
                    <input
                      autoFocus
                      className="w-2/3 bg-purple-50 border border-purple-300 p-4 rounded-xl text-purple-900 outline-none placeholder-purple-300"
                      placeholder="Nombre (ej: Unidad)"
                      value={nuevaUnidadNombre}
                      onChange={(e) => setNuevaUnidadNombre(e.target.value)}
                    />
                    <input
                      className="w-1/3 bg-purple-50 border border-purple-300 p-4 rounded-xl text-purple-900 outline-none placeholder-purple-300 uppercase"
                      placeholder="Cod (ej: UND)"
                      value={nuevaUnidadCodigo}
                      onChange={(e) => setNuevaUnidadCodigo(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          guardarUnidadRapida(e);
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={guardarUnidadRapida}
                      disabled={procesando}
                      className="bg-emerald-500 text-white rounded-xl w-12 flex-shrink-0 flex items-center justify-center hover:bg-emerald-600 shadow-md font-bold text-xl disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      ✓
                    </button>
                    <button
                      type="button"
                      onClick={() => setModoNuevaUnidad(false)}
                      className="bg-red-100 text-red-500 rounded-xl w-12 flex-shrink-0 flex items-center justify-center hover:bg-red-200 font-bold"
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <select
                      disabled={procesando}
                      className="w-full bg-slate-50 border border-slate-300 p-4 rounded-xl text-slate-800 outline-none focus:ring-2 focus:ring-purple-500 appearance-none disabled:opacity-50"
                      value={form.unidadMedidaId}
                      onChange={(e) =>
                        setForm({ ...form, unidadMedidaId: e.target.value })
                      }
                    >
                      {unidades.length === 0 && (
                        <option value="">-- Sin Unidades --</option>
                      )}
                      {unidades.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.nombre} {u.codigo ? `(${u.codigo})` : ""}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={procesando}
                      onClick={() => setModoNuevaUnidad(true)}
                      className="bg-purple-100 border border-purple-200 text-purple-600 rounded-xl w-14 flex items-center justify-center text-xl font-bold hover:bg-purple-200 transition-colors shadow-sm disabled:opacity-50"
                      title="Crear nueva unidad"
                    >
                      +
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* PRECIOS — Precio Compra solo visible con permiso VER_COSTOS */}
            {puedeVerCostos && (
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">
                  Precio Compra (Costo)
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-5 text-slate-400">
                    Q
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    required
                    disabled={procesando}
                    placeholder="0.00"
                    onWheel={(e) => (e.target as HTMLInputElement).blur()}
                    onFocus={(e) => e.target.select()}
                    className="w-full bg-slate-50 border border-slate-300 p-4 pl-8 rounded-xl text-slate-800 outline-none focus:ring-2 focus:ring-blue-500 mt-1 font-bold placeholder-slate-400 disabled:opacity-50"
                    value={form.precioCompra === 0 ? "" : form.precioCompra}
                    onChange={(e) => {
                      const val = e.target.value;

                      const numVal = val === "" ? 0 : parseFloat(val);

                      setForm({ ...form, precioCompra: numVal });
                    }}
                  />
                </div>
              </div>
            )}

            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase ml-1 text-emerald-600">
                Precio Venta
              </label>
              <div className="relative">
                <span className="absolute left-4 top-5 text-emerald-600 font-bold">
                  Q
                </span>
                <input
                  type="number"
                  step="0.01"
                  required
                  disabled={procesando}
                  onWheel={(e) => (e.target as HTMLInputElement).blur()}
                  onFocus={(e) => e.target.select()}
                  placeholder="0.00"
                  className="w-full bg-emerald-55 border border-emerald-200 p-4 pl-8 rounded-xl text-emerald-900 outline-none focus:ring-2 focus:ring-emerald-500 mt-1 font-black text-lg placeholder-emerald-300 disabled:opacity-50"
                  value={form.precioVenta === 0 ? "" : form.precioVenta}
                  onChange={(e) => {
                    const val = e.target.value;
                    const numVal = val === "" ? 0 : parseFloat(val);
                    setForm({ ...form, precioVenta: numVal });
                  }}
                />
                {/* Calculadora de Margen en tiempo real — solo con VER_COSTOS */}
                {puedeVerCostos &&
                  form.precioCompra > 0 &&
                  form.precioVenta > 0 && (
                    <div className="mt-2 text-xs font-bold">
                      Ganancia:
                      <span
                        className={
                          form.precioVenta >= form.precioCompra
                            ? "text-emerald-600"
                            : "text-red-600"
                        }
                      >
                        Q{(form.precioVenta - form.precioCompra).toFixed(2)}
                      </span>
                      <span className="text-slate-400 mx-1">|</span>
                      Margen:
                      <span
                        className={
                          form.precioVenta >= form.precioCompra
                            ? "text-emerald-600"
                            : "text-red-600"
                        }
                      >
                        {(
                          ((form.precioVenta - form.precioCompra) /
                            form.precioCompra) *
                          100
                        ).toFixed(1)}
                        %
                      </span>
                    </div>
                  )}
              </div>
            </div>

            {/* STOCKS - AHORA CON VALIDACIÓN DE EDICIÓN */}
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">
                Stock Inicial
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="0.01"
                  required
                  disabled={procesando || esModoEdicion}
                  onWheel={(e) => (e.target as HTMLInputElement).blur()}
                  onFocus={(e) => e.target.select()}
                  placeholder="0"
                  className={`w-full border p-4 rounded-xl text-slate-800 outline-none mt-1 font-mono placeholder-slate-400 
  ${
    esModoEdicion
      ? "bg-slate-200 border-slate-300 cursor-not-allowed opacity-70"
      : "bg-slate-50 border-slate-300 focus:ring-2 focus:ring-blue-500"
  }`}
                  value={form.stock === 0 ? "" : form.stock}
                  onChange={(e) => {
                    const val = e.target.value;
                    const numVal = val === "" ? 0 : parseFloat(val);
                    setForm({ ...form, stock: numVal });
                  }}
                />
                {esModoEdicion && (
                  <span className="absolute right-4 top-1/2 translate-y-[-20%] text-slate-500 text-xs font-bold flex items-center gap-1">
                    🔒
                  </span>
                )}
              </div>
              {esModoEdicion && (
                <p className="text-[10px] text-orange-500 font-bold ml-1 mt-1">
                  * Gestionar en entradas/salidas
                </p>
              )}
            </div>

            {/* Input Stock Mínimo (Siempre editable) */}
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">
                Stock Mínimo (Alerta)
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="0.01"
                  required
                  disabled={procesando}
                  onWheel={(e) => (e.target as HTMLInputElement).blur()}
                  onFocus={(e) => e.target.select()}
                  placeholder="0"
                  className="w-full bg-slate-50 border border-slate-300 p-4 rounded-xl text-slate-800 outline-none mt-1 font-mono placeholder-slate-400 focus:ring-2 focus:ring-red-500 transition-all"
                  value={form.stockMinimo === 0 ? "" : form.stockMinimo}
                  onChange={(e) => {
                    const val = e.target.value;
                    const numVal = val === "" ? 0 : parseFloat(val);
                    setForm({ ...form, stockMinimo: numVal });
                  }}
                />
                {/* Aquí ya NO va el candado 🔒 porque es editable */}
              </div>
            </div>

            {/* BOTONES FINALES */}
            <div className="col-span-2 flex justify-end gap-3 pt-6 border-t border-slate-100 mt-4">
              <button
                type="button"
                onClick={alCerrar}
                disabled={procesando}
                className="text-slate-500 hover:text-slate-700 font-bold px-6 py-3 rounded-xl transition-colors disabled:opacity-50"
              >
                Cancelar
              </button>

              {/* BOTÓN PRINCIPAL CON FEEDBACK */}
              <button
                type="submit"
                disabled={procesando}
                className={`
                  bg-blue-600 hover:bg-blue-700 text-white font-bold px-10 py-3 rounded-xl shadow-lg shadow-blue-200 transition-all 
                  ${
                    procesando
                      ? "opacity-70 cursor-wait"
                      : "hover:scale-105 active:scale-95"
                  }
                `}
              >
                {procesando ? (
                  <span className="flex items-center gap-2">
                    <svg
                      className="animate-spin h-5 w-5 text-white"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    Guardando...
                  </span>
                ) : producto ? (
                  "Actualizar Producto"
                ) : (
                  "Guardar Producto"
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* 🔥 Toast Notification */}
      {notificacion && (
        <div
          className={`fixed top-4 right-4 z-[9999] px-6 py-4 rounded-xl shadow-2xl font-bold text-sm max-w-md animate-in slide-in-from-top-5 ${
            notificacion.tipo === "error"
              ? "bg-red-600 text-white"
              : notificacion.tipo === "warn"
                ? "bg-amber-500 text-white"
                : "bg-emerald-600 text-white"
          }`}
        >
          {notificacion.msg}
        </div>
      )}

      {/* 🔥 Confirm Modal */}
      {confirmModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999] p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-md w-full">
            <p className="text-slate-800 font-bold whitespace-pre-line mb-6">
              {confirmModal.msg}
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmModal(null)}
                className="flex-1 py-3 rounded-xl border-2 border-slate-300 font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  setConfirmModal(null);
                  confirmModal.onOk();
                }}
                className="flex-1 py-3 rounded-xl bg-red-600 text-white font-bold hover:bg-red-700"
              >
                Sí, Guardar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
