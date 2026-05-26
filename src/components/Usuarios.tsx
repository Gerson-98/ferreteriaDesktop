import { useState, useEffect, useCallback, useRef } from "react";
import { Trash2, Edit, UserPlus, CheckSquare, Square } from "lucide-react";
import { useAuth } from "../context/AuthContext";

// LISTA DE PERMISOS DISPONIBLES
const MODULOS = [
  { id: "VER_DASHBOARD", label: "Ver Dashboard (Resumen)" },
  { id: "VER_VENTAS", label: "Punto de Venta" },
  { id: "VER_CAJA", label: "Caja Chica (Cierres)" },
  { id: "VER_INVENTARIO", label: "Inventario" },
  { id: "VER_HISTORIAL", label: "Historial de Ventas" },
  { id: "VER_CLIENTES", label: "Clientes" },
  { id: "VER_PRODUCTOS", label: "Productos (Edición)" },
  { id: "VER_COSTOS", label: "Ver Precios de Compra y Utilidades" },
  { id: "VER_REPORTES", label: "Reportes Financieros" },
  { id: "EDITAR_PRODUCTOS", label: "Editar/Eliminar Productos" },
  { id: "ANULAR_VENTAS", label: "Anular Ventas y Abonos" },
  { id: "EXPORTAR_EXCEL", label: "Exportar a Excel" },
];

export default function Usuarios() {
  const { usuario: usuarioLogueado, setUsuario: setUsuarioLogueado } =
    useAuth();

  const [usuarios, setUsuarios] = useState<any[]>([]);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [editando, setEditando] = useState<any>(null);

  // Formulario
  const [nombre, setNombre] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [rol, setRol] = useState("VENDEDOR");
  const [permisosSelec, setPermisosSelec] = useState<string[]>([]);

  // 🔥 SOLUCIÓN 1: Toast notification en lugar de alert()
  const [notificacion, setNotificacion] = useState<string | null>(null);

  // 🔥 SOLUCIÓN 2: Modal de confirmación personalizado (reemplaza confirm())
  const [confirmacion, setConfirmacion] = useState<{
    visible: boolean;
    mensaje: string;
    onConfirm: () => void;
  }>({
    visible: false,
    mensaje: "",
    onConfirm: () => {},
  });

  // 🔥 SOLUCIÓN 3: Estado de procesamiento
  const [guardando, setGuardando] = useState(false);

  // 🔥 SOLUCIÓN 4: Ref para el input nombre
  const inputNombreRef = useRef<HTMLInputElement>(null);

  // 🔥 SOLUCIÓN 5: Función de toast no bloqueante
  const mostrarNotificacion = useCallback(
    (mensaje: string, tipo: "success" | "error" = "success") => {
      setNotificacion(mensaje);
      setTimeout(() => setNotificacion(null), 3000);
    },
    [],
  );

  // 🔥 SOLUCIÓN 6: Función de confirmación no bloqueante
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

  const cargarUsuarios = useCallback(async () => {
    const data = await (window as any).electronAPI.obtenerUsuarios();
    setUsuarios(data);
  }, []);

  useEffect(() => {
    cargarUsuarios();
  }, [cargarUsuarios]);

  const abrirModalCrear = useCallback(() => {
    setEditando(null);
    setNombre("");
    setUsername("");
    setPassword("");
    setRol("VENDEDOR");
    setPermisosSelec(["VER_VENTAS", "VER_CLIENTES"]);
    setGuardando(false);
    setModalAbierto(true);

    // Enfocar el input después de que el modal se renderice
    requestAnimationFrame(() => {
      inputNombreRef.current?.focus();
    });
  }, []);

  const abrirModalEditar = useCallback((u: any) => {
    setEditando(u);
    setNombre(u.nombre);
    setUsername(u.username);
    setPassword("");
    setRol(u.rol);
    setPermisosSelec(u.permisos || []);
    setGuardando(false);
    setModalAbierto(true);

    requestAnimationFrame(() => {
      inputNombreRef.current?.focus();
    });
  }, []);

  const togglePermiso = useCallback(
    (id: string) => {
      if (permisosSelec.includes(id)) {
        setPermisosSelec(permisosSelec.filter((p) => p !== id));
      } else {
        setPermisosSelec([...permisosSelec, id]);
      }
    },
    [permisosSelec],
  );

  // 🔥 CORRECCIÓN: guardarUsuario sin alert()
  const guardarUsuario = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (guardando) return;

      if (!nombre || !username) {
        mostrarNotificacion("⚠️ Faltan datos obligatorios", "error");
        return;
      }

      if (!editando && !password) {
        mostrarNotificacion("⚠️ Falta la contraseña", "error");
        return;
      }

      setGuardando(true);

      try {
        const datos = {
          id: editando ? editando.id : undefined,
          nombre,
          username,
          password,
          rol,
          activo: true,
          permisos: permisosSelec,
        };

        let res;

        if (editando) {
          res = await (window as any).electronAPI.editarUsuario(datos);
        } else {
          res = await (window as any).electronAPI.crearUsuario(datos);
        }

        if (!res.success) {
          mostrarNotificacion("❌ " + res.error, "error");
          return;
        }

        // 🔥 Si nos editamos a nosotros mismos, actualizamos el estado global
        if (editando && usuarioLogueado?.id === editando.id) {
          if (setUsuarioLogueado && res.usuario) {
            setUsuarioLogueado(res.usuario);
          }
        }

        mostrarNotificacion(
          editando
            ? "✅ Usuario actualizado correctamente"
            : "✅ Usuario creado exitosamente",
        );

        setModalAbierto(false);
        await cargarUsuarios();
      } catch (error: any) {
        console.error("Error guardando usuario:", error);
        mostrarNotificacion("❌ Error inesperado al guardar", "error");
      } finally {
        setGuardando(false);
      }
    },
    [
      guardando,
      nombre,
      username,
      password,
      editando,
      rol,
      permisosSelec,
      usuarioLogueado,
      setUsuarioLogueado,
      cargarUsuarios,
      mostrarNotificacion,
    ],
  );

  // 🔥 SOFT DELETE: Desactivar/Activar en vez de eliminar
  const toggleActivo = useCallback(
    async (usuario: any) => {
      const accion = usuario.activo ? "desactivar" : "reactivar";
      mostrarConfirmacion(
        `¿Deseas ${accion} al usuario "${usuario.nombre}"?${!usuario.activo ? "" : "\n\nNo podrá iniciar sesión hasta ser reactivado."}`,
        async () => {
          try {
            await (window as any).electronAPI.toggleUsuarioActivo(usuario.id);
            mostrarNotificacion(
              `✅ Usuario ${accion === "desactivar" ? "desactivado" : "reactivado"}`,
            );
            await cargarUsuarios();
          } catch (error: any) {
            mostrarNotificacion(`❌ Error al ${accion} usuario`, "error");
          }
        },
      );
    },
    [mostrarConfirmacion, cargarUsuarios, mostrarNotificacion],
  );

  return (
    <div className="flex-1 bg-slate-100 p-8 overflow-auto h-screen">
      {/* 🔥 TOAST NOTIFICATION */}
      {notificacion && (
        <div
          className={`fixed top-4 right-4 z-[9999] px-6 py-4 rounded-xl shadow-2xl animate-in slide-in-from-top-5 duration-300 ${
            notificacion.includes("Error") ||
            notificacion.includes("❌") ||
            notificacion.includes("⚠️")
              ? "bg-red-500 text-white"
              : "bg-emerald-500 text-white"
          }`}
        >
          <p className="font-bold text-sm">{notificacion}</p>
        </div>
      )}

      {/* 🔥 MODAL DE CONFIRMACIÓN PERSONALIZADO */}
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

      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-black text-slate-800">
            Equipo de Trabajo
          </h1>
          <p className="text-slate-500">
            Gestiona accesos y permisos personalizados
          </p>
        </div>
        <button
          onClick={abrirModalCrear}
          className="bg-blue-600 text-white px-6 py-3 rounded-xl font-bold flex gap-2 shadow-lg hover:bg-blue-700 transition-colors active:scale-95"
        >
          <UserPlus size={20} /> Nuevo Usuario
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {usuarios.map((u) => (
          <div
            key={u.id}
            className={`bg-white p-6 rounded-2xl shadow-sm border border-slate-200 relative overflow-hidden hover:shadow-md transition-shadow ${!u.activo ? "opacity-50 grayscale" : ""}`}
          >
            <div
              className={`absolute top-0 left-0 w-full h-2 ${!u.activo ? "bg-slate-400" : u.rol === "ADMIN" ? "bg-purple-500" : "bg-emerald-500"}`}
            ></div>
            {!u.activo && (
              <div className="absolute top-4 right-4 bg-red-100 text-red-600 text-[10px] font-black px-2 py-1 rounded-full uppercase">
                Inactivo
              </div>
            )}
            <div className="flex items-center gap-4 mb-4">
              <div
                className={`w-12 h-12 rounded-full flex items-center justify-center text-xl font-black ${
                  u.rol === "ADMIN"
                    ? "bg-purple-50 text-purple-600"
                    : "bg-emerald-50 text-emerald-600"
                }`}
              >
                {u.nombre.charAt(0)}
              </div>
              <div>
                <h3 className="font-bold text-slate-800">{u.nombre}</h3>
                <p className="text-slate-400 text-xs">
                  @{u.username} • {u.rol}
                </p>
              </div>
            </div>

            {/* Lista de permisos visual */}
            <div className="mb-6 flex flex-wrap gap-1">
              {u.rol === "ADMIN" ? (
                <span className="text-[10px] bg-purple-50 text-purple-600 border border-purple-100 px-2 py-1 rounded font-bold">
                  ACCESO TOTAL
                </span>
              ) : u.permisos && u.permisos.length > 0 ? (
                u.permisos.map((p: string) => (
                  <span
                    key={p}
                    className="text-[10px] bg-slate-100 text-slate-500 border border-slate-200 px-2 py-1 rounded"
                  >
                    {MODULOS.find((m) => m.id === p)?.label.split("(")[0] || p}
                  </span>
                ))
              ) : (
                <span className="text-[10px] text-red-400 italic">
                  Sin accesos
                </span>
              )}
            </div>

            <div className="flex gap-2 mt-auto">
              <button
                onClick={() => abrirModalEditar(u)}
                className="flex-1 bg-slate-50 hover:bg-slate-100 py-2 rounded-lg text-xs font-bold text-slate-600 flex justify-center items-center gap-2 transition-colors"
              >
                <Edit size={14} /> Editar Permisos
              </button>
              {u.username !== "admin" && (
                <button
                  onClick={() => toggleActivo(u)}
                  className={`px-3 ${u.activo ? "bg-red-50 hover:bg-red-100 text-red-500" : "bg-emerald-50 hover:bg-emerald-100 text-emerald-600"} rounded-lg transition-colors`}
                  title={u.activo ? "Desactivar Usuario" : "Reactivar Usuario"}
                >
                  {u.activo ? <Trash2 size={14} /> : "✅"}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* MODAL */}
      {modalAbierto && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-8 animate-scale-in">
            <h2 className="text-2xl font-black text-slate-800 mb-6">
              {editando ? "Editar Acceso" : "Nuevo Miembro"}
            </h2>
            <form onSubmit={guardarUsuario} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-500 text-xs font-bold uppercase mb-1">
                    Nombre
                  </label>
                  <input
                    ref={inputNombreRef}
                    type="text"
                    disabled={guardando}
                    className="w-full bg-slate-50 border rounded-lg p-2 font-bold text-slate-700 outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-slate-500 text-xs font-bold uppercase mb-1">
                    Usuario
                  </label>
                  <input
                    type="text"
                    disabled={guardando}
                    className="w-full bg-slate-50 border rounded-lg p-2 font-bold text-slate-700 outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-500 text-xs font-bold uppercase mb-1">
                    Rol Principal
                  </label>
                  <select
                    disabled={guardando || editando?.username === "admin"}
                    className="w-full bg-slate-50 border rounded-lg p-2 font-bold text-slate-700 outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                    value={rol}
                    onChange={(e) => setRol(e.target.value)}
                  >
                    <option value="VENDEDOR">Vendedor</option>
                    <option value="ADMIN">Administrador</option>
                  </select>
                  {editando?.username === "admin" && (
                    <p className="text-[10px] text-amber-600 mt-1 font-bold">El Super Admin no puede cambiar de rol</p>
                  )}
                </div>
                <div>
                  <label className="block text-slate-500 text-xs font-bold uppercase mb-1">
                    Contraseña
                  </label>
                  <input
                    type="password"
                    disabled={guardando}
                    className="w-full bg-slate-50 border rounded-lg p-2 font-bold text-slate-700 outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={editando ? "(Sin cambios)" : ""}
                  />
                </div>
              </div>

              {/* SECCIÓN DE PERMISOS */}
              {rol !== "ADMIN" && (
                <div className="mt-4 border-t border-slate-100 pt-4">
                  <label className="block text-slate-500 text-xs font-bold uppercase mb-3">
                    Permisos de Acceso
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {MODULOS.map((mod) => (
                      <div
                        key={mod.id}
                        onClick={() => !guardando && togglePermiso(mod.id)}
                        className={`flex items-center gap-2 p-2 rounded-lg border transition-all select-none ${
                          guardando
                            ? "opacity-50 cursor-not-allowed"
                            : "cursor-pointer"
                        } ${
                          permisosSelec.includes(mod.id)
                            ? "bg-blue-50 border-blue-200 text-blue-700"
                            : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
                        }`}
                      >
                        {permisosSelec.includes(mod.id) ? (
                          <CheckSquare size={16} />
                        ) : (
                          <Square size={16} />
                        )}
                        <span className="text-xs font-bold">{mod.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setModalAbierto(false)}
                  disabled={guardando}
                  className="flex-1 py-3 text-slate-500 font-bold hover:bg-slate-50 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardando}
                  className={`flex-1 font-bold py-3 rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 ${
                    guardando
                      ? "bg-slate-400 cursor-not-allowed"
                      : "bg-blue-600 hover:bg-blue-700 text-white active:scale-95"
                  }`}
                >
                  {guardando && <span className="animate-spin">⏳</span>}
                  {guardando ? "Guardando..." : "Guardar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
