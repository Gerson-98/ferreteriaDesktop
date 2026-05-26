import { useEffect, useState } from "react";
import Login from "./components/Login";
import Usuarios from "./components/Usuarios";
import ProductoForm from "./components/ProductoForm";
import CategoriaForm from "./components/CategoriaForm";
import MarcaForm from "./components/MarcaForm";
import InventarioTable from "./components/InventarioTable";
import PuntoVenta from "./components/PuntoVenta";
import VentasHistorial from "./components/VentasHistorial";
import Clientes from "./components/Clientes";
import FacturaCarta from "./components/FacturaCarta";
import FacturaTicket from "./components/FacturaTicket";
import Configuracion from "./components/Configuracion";
import CajaChica from "./components/CajaChica";
import TicketCorte from "./components/TicketCorte";
import CorteCarta from "./components/CorteCarta";
import Dashboard from "./components/Dashboard";
import PagoAbonoTicket from "./components/PagoAbonoTicket";
import HistorialAbonosPrint from "./components/HistorialAbonosPrint";
import ConfiguracionRespaldo from "./components/ConfiguracionRespaldo";
import ReporteVentas from "./components/ReporteVentas";
import ReporteDepositos from "./components/ReporteDepositos";
import PagoAbonoCarta from "./components/PagoAbonoCarta";
import HistorialAbonosCarta from "./components/HistorialAbonosCarta";
import HistorialAbonosTicket from "./components/HistorialAbonosTicket";

// 👇 IMPORTAMOS EL CONTEXTO Y EL HOOK
// 👇 IMPORTANTE: Asegúrate de tener importado el nuevo componente arriba:
// import HistorialAbonosTicket from "./components/HistorialAbonosTicket";

import { AuthProvider, useAuth } from "./context/AuthContext";

// 🔥 FIX #8: Flag a nivel de módulo para que la redirección inicial
// solo ocurra UNA VEZ por ciclo de vida de la app (no por cada remontaje
// del componente, que ocurre en React StrictMode o ante un HMR en dev).
let _sesionYaValidada = false;

export default function App() {
  return (
    <AuthProvider>
      <AppContenido />
    </AuthProvider>
  );
}

function AppContenido() {
  const { usuario, setUsuario, logout, cargando } = useAuth();
  // 🔥 FIX UX-1: Inicializar vista desde sessionStorage para sobrevivir remontajes
  const [vista, setVistaState] = useState<string>(() => {
    return sessionStorage.getItem("app_vista_ferreteria") || "dashboard";
  });
  const [colapsado, setColapsado] = useState(false);
  const hash = window.location.hash;

  // Sincronizar vista a sessionStorage en cada cambio
  const setVista = (v: string) => {
    setVistaState(v);
    sessionStorage.setItem("app_vista_ferreteria", v);
  };

  useEffect(() => {
    const validarSesion = async () => {
      // Leemos lo que hay en localStorage
      const sesionGuardada = localStorage.getItem("usuario_ferreteria");

      if (sesionGuardada) {
        try {
          const userParsed = JSON.parse(sesionGuardada);

          if (userParsed && userParsed.id) {
            const usuarioValidado = await window.ipcRenderer.invoke(
              "validar-sesion-usuario",
              userParsed.id,
            );

            // 🔥 FIX SESIÓN: Si hubo error de DB (lock, timeout), NO tocar la sesión
            if (usuarioValidado && usuarioValidado.__errorDB) {
              console.warn("⚠️ DB ocupada durante validación — sesión mantenida sin cambios");
              if (!_sesionYaValidada) _sesionYaValidada = true;
              return;
            }

            if (usuarioValidado) {
              setUsuario(usuarioValidado);

              // 🔥 FIX REDIRECT: Solo redirigir si NO hay vista guardada en sessionStorage
              if (!_sesionYaValidada) {
                _sesionYaValidada = true;
                const vistaGuardada = sessionStorage.getItem("app_vista_ferreteria");
                if (!vistaGuardada || vistaGuardada === "dashboard") {
                  if (usuarioValidado.rol === "VENDEDOR") {
                    setVista("venta");
                  }
                  // Si ya hay vista guardada diferente de dashboard, la respetamos
                }
              }
            } else {
              console.warn("Usuario no encontrado en DB. Cerrando sesión...");
              _sesionYaValidada = false;
              logout();
            }
          }
        } catch (error) {
          // 🔥 FIX SESIÓN: NO cerrar sesión por errores de IPC/red/timeout
          console.warn("⚠️ Error de IPC al validar sesión (sesión mantenida):", error);
          if (!_sesionYaValidada) _sesionYaValidada = true;
        }
      }
    };

    validarSesion();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 1. Detectar Ticket Específico (NUEVO)
  const [esHistorialTicket] = useState(() =>
    hash.includes("imprimir-historial-ticket"),
  );

  // 2. Detectar Carta Específica
  const [esHistorialCarta] = useState(() =>
    hash.includes("imprimir-historial-carta"),
  );

  // 3. Detectar Historial Genérico (Pantalla grande)
  // ⚠️ OJO: Le agregamos !hash.includes("ticket") para que no se active por error
  const [esHistorial] = useState(
    () =>
      hash.includes("imprimir-historial") &&
      !hash.includes("carta") &&
      !hash.includes("ticket"),
  );

  // 🔥 Abono: carta vs ticket
  const [esAbonoCarta] = useState(() => hash.includes("imprimir-abono-carta"));
  const [esTicketAbono] = useState(() =>
    hash.includes("imprimir-ticket-abono"),
  );

  const [esFacturaTicket] = useState(
    () => hash.includes("imprimir-ticket") && !hash.includes("abono"),
  );
  const [esCorteCarta] = useState(() => hash.includes("corte-carta"));
  const [esVentanaImpresion] = useState(
    () =>
      hash.includes("imprimir") &&
      !hash.includes("abono") &&
      !hash.includes("historial") &&
      !hash.includes("ticket"),
  );
  const [esVentanaCorte] = useState(
    () => hash.includes("corte") && !hash.includes("carta"),
  );

  // --- ORDEN DE RENDERIZADO (más específico primero) ---
  // 👇 AQUÍ AGREGAMOS EL NUEVO COMPONENTE DE TICKET AL INICIO
  if (esHistorialTicket) return <HistorialAbonosTicket />;

  if (esHistorialCarta) return <HistorialAbonosCarta />;
  if (esHistorial) return <HistorialAbonosPrint />; // Este es el "grande"

  if (esAbonoCarta) return <PagoAbonoCarta />;
  if (esTicketAbono) return <PagoAbonoTicket />;
  if (esFacturaTicket) return <FacturaTicket />;
  if (esCorteCarta) return <CorteCarta />;
  if (esVentanaCorte) return <TicketCorte />;
  if (esVentanaImpresion) return <FacturaCarta />;

  // --- ESTADOS DE LA VISTA ---

  // ... (El resto de tu código sigue igual hacia abajo)
  // 1. PERSISTENCIA DE SESIÓN (VALIDACIÓN SEGURA CON IPC)

  // 2. FUNCIÓN LOGIN
  const handleLogin = (datosUsuario: any) => {
    // 🔥 Guardamos en localStorage para que toda la app tenga acceso
    localStorage.setItem("usuario_ferreteria", JSON.stringify(datosUsuario));
    setUsuario(datosUsuario);

    if (datosUsuario.rol === "VENDEDOR") {
      setVista("venta");
    } else {
      setVista("dashboard");
    }
  };

  // 3. FUNCIÓN LOGOUT
  const handleLogout = () => {
    // 🔥 CRITICAL: Clear session in Main Process
    (window as any).electronAPI?.cerrarSesion?.();
    _sesionYaValidada = false; // Permitir redirección al próximo login
    logout();
    setVista("dashboard");
  };

  // 4. FUNCIÓN DE PERMISOS
  const tienePermiso = (permiso: string) => {
    if (!usuario) return false;
    if (usuario.rol === "ADMIN") return true;
    return usuario.permisos && usuario.permisos.includes(permiso);
  };

  // 🔥 FIX SESIÓN: Mientras AuthContext carga desde localStorage, mostrar pantalla de carga
  // Esto evita el "flash" del Login que el usuario ve como cierre de sesión
  if (cargando) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-100">
        <div className="text-center">
          <div className="text-4xl mb-3 animate-pulse">⚡</div>
          <p className="text-slate-500 font-bold text-sm">Cargando sesión...</p>
        </div>
      </div>
    );
  }

  // Si no hay usuario en el contexto, mostramos Login
  if (!usuario) {
    return <Login onLogin={handleLogin} />;
  }

  const esAdmin = usuario.rol === "ADMIN";

  return (
    <div className="flex h-screen bg-slate-100 text-slate-900 font-sans">
      {/* SIDEBAR */}
      <aside
        className={`bg-white border-r border-gray-200 flex flex-col transition-all duration-300 ease-in-out shadow-sm ${
          colapsado ? "w-20" : "w-64"
        }`}
      >
        {/* CABECERA */}
        <div
          className={`p-4 border-b border-gray-200 flex items-center ${
            colapsado ? "justify-center" : "justify-between"
          }`}
        >
          {!colapsado && (
            <div className="overflow-hidden">
              <h1 className="text-lg font-black text-slate-800 flex items-center gap-2 whitespace-nowrap">
                <span className="text-blue-600 text-xl">⚡</span> El Campeón
              </h1>
              <div className="mt-1 text-xs">
                <p className="font-bold text-slate-600 truncate">
                  {usuario?.nombre || "Usuario"}
                </p>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-black uppercase ${
                    esAdmin
                      ? "bg-purple-100 text-purple-600"
                      : "bg-emerald-100 text-emerald-600"
                  }`}
                >
                  {usuario?.rol || "ROL"}
                </span>
              </div>
            </div>
          )}
          <button
            onClick={() => setColapsado(!colapsado)}
            className="p-2 hover:bg-gray-100 rounded-lg text-slate-400 hover:text-slate-700 transition-colors"
          >
            {colapsado ? "→" : "←"}
          </button>
        </div>

        {/* NAVEGACIÓN */}
        <nav className="flex-1 p-3 space-y-2 overflow-x-hidden overflow-y-auto">
          {tienePermiso("VER_DASHBOARD") && (
            <NavItem
              icon="🏠"
              label="Inicio / Resumen"
              active={vista === "dashboard"}
              colapsado={colapsado}
              onClick={() => setVista("dashboard")}
            />
          )}

          {tienePermiso("VER_VENTAS") && (
            <NavItem
              icon="💵"
              label="Realizar Venta"
              active={vista === "venta"}
              colapsado={colapsado}
              onClick={() => setVista("venta")}
            />
          )}

          {tienePermiso("VER_CAJA") && (
            <NavItem
              icon="💰"
              label="Caja Chica"
              active={vista === "caja"}
              onClick={() => setVista("caja")}
              colapsado={colapsado}
            />
          )}

          {tienePermiso("VER_INVENTARIO") && (
            <NavItem
              icon="📊"
              label="Inventario"
              active={vista === "inventario"}
              colapsado={colapsado}
              onClick={() => setVista("inventario")}
            />
          )}
          {tienePermiso("VER_HISTORIAL") && (
            <NavItem
              icon="🧾"
              label="Historial Ventas"
              active={vista === "historial"}
              colapsado={colapsado}
              onClick={() => setVista("historial")}
            />
          )}

          <div
            className={`pt-4 pb-2 px-3 transition-opacity ${
              colapsado ? "opacity-0" : "opacity-100"
            }`}
          >
            {!colapsado && (
              <span className="text-[10px] font-black uppercase text-slate-400">
                Gestión
              </span>
            )}
          </div>

          {tienePermiso("VER_CLIENTES") && (
            <NavItem
              icon="👥"
              label="Clientes"
              active={vista === "clientes"}
              colapsado={colapsado}
              onClick={() => setVista("clientes")}
            />
          )}

          {tienePermiso("VER_PRODUCTOS") && (
            <NavItem
              icon="📦"
              label="Productos"
              active={vista === "productos"}
              colapsado={colapsado}
              onClick={() => setVista("productos")}
            />
          )}

          {tienePermiso("VER_PRODUCTOS") && (
            <>
              <NavItem
                icon="📑"
                label="Categorías"
                active={vista === "categorias"}
                colapsado={colapsado}
                onClick={() => setVista("categorias")}
              />
              <NavItem
                icon="🏷️"
                label="Marcas"
                active={vista === "marcas"}
                colapsado={colapsado}
                onClick={() => setVista("marcas")}
              />
            </>
          )}

          {/* SECCIÓN ADMINISTRADOR */}
          {esAdmin && (
            <>
              <div className="border-t border-slate-100 my-2"></div>
              <NavItem
                icon="⚙️"
                label="Configuración"
                active={vista === "configuracion"}
                colapsado={colapsado}
                onClick={() => setVista("configuracion")}
              />
              <NavItem
                icon="👨"
                label="Usuarios"
                active={vista === "usuarios"}
                colapsado={colapsado}
                onClick={() => setVista("usuarios")}
              />
              {/* 👇 NUEVO ÍTEM: RESPALDOS */}
            </>
          )}
          {tienePermiso("VER_REPORTES") && (
            <>
              {!esAdmin && (
                <div className="border-t border-slate-100 my-2"></div>
              )}
              <NavItem
                icon="📈"
                label="Reporte Ventas"
                active={vista === "reporteventas"}
                colapsado={colapsado}
                onClick={() => setVista("reporteventas")}
              />
              <NavItem
                icon="🏦"
                label="Reporte Depositos"
                active={vista === "reportedepositos"}
                colapsado={colapsado}
                onClick={() => setVista("reportedepositos")}
              />
            </>
          )}

          {esAdmin && (
            <NavItem
              icon="💾"
              label="Respaldos / Backup"
              active={vista === "respaldos"}
              colapsado={colapsado}
              onClick={() => setVista("respaldos")}
            />
          )}
        </nav>

        {/* BOTÓN SALIR */}
        <div className="p-3 border-t border-slate-200">
          <button
            onClick={handleLogout}
            className={`w-full flex items-center gap-4 px-3 py-3 rounded-xl transition-all group hover:bg-red-50 text-slate-500 hover:text-red-600`}
            title="Cerrar Sesión"
          >
            <span className="text-xl">🚪</span>
            {!colapsado && (
              <span className="font-bold whitespace-nowrap">Cerrar Sesión</span>
            )}
          </button>
        </div>
      </aside>

      {/* CONTENIDO PRINCIPAL */}
      <main className="flex-1 overflow-y-auto p-8 bg-gray-50">
        <div
          className={
            vista === "venta" || vista === "dashboard"
              ? "w-full"
              : "max-w-5xl mx-auto"
          }
        >
          {vista === "dashboard" && tienePermiso("VER_DASHBOARD") && (
            <Dashboard />
          )}

          {vista === "venta" && tienePermiso("VER_VENTAS") && (
            <PuntoVenta usuario={usuario} />
          )}

          {vista === "productos" && tienePermiso("VER_PRODUCTOS") && (
            <ProductoForm />
          )}

          {vista === "categorias" && tienePermiso("VER_PRODUCTOS") && (
            <CategoriaForm />
          )}

          {vista === "marcas" && tienePermiso("VER_PRODUCTOS") && <MarcaForm />}

          {vista === "historial" && tienePermiso("VER_HISTORIAL") && (
            <VentasHistorial />
          )}

          {vista === "clientes" && tienePermiso("VER_CLIENTES") && <Clientes />}

          {vista === "caja" && tienePermiso("VER_CAJA") && (
            <CajaChica usuario={usuario} />
          )}

          {vista === "inventario" && tienePermiso("VER_INVENTARIO") && (
            <div className="space-y-6">
              <header className="text-center mb-8">
                <h2 className="text-3xl font-black text-slate-800 uppercase tracking-tighter">
                  📊 Control de Inventario
                </h2>
                <p className="text-slate-500 italic">
                  Monitoreo de existencias en tiempo real
                </p>
              </header>
              <InventarioTable />
            </div>
          )}

          {/* --- ADMIN ONLY VIEWS --- */}
          {vista === "configuracion" && esAdmin && <Configuracion />}
          {vista === "reporteventas" && tienePermiso("VER_REPORTES") && (
            <ReporteVentas />
          )}
          {vista === "reportedepositos" && tienePermiso("VER_REPORTES") && (
            <ReporteDepositos />
          )}

          {vista === "usuarios" && esAdmin && <Usuarios />}

          {vista === "respaldos" && esAdmin && (
            <div className="mt-6">
              <ConfiguracionRespaldo />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

// COMPONENTE NAVITEM
function NavItem({ icon, label, active, colapsado, onClick }: any) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-4 px-3 py-3 rounded-xl transition-all group ${
        active
          ? "bg-blue-600 text-white shadow-lg shadow-blue-200"
          : "hover:bg-blue-50 text-slate-600 hover:text-blue-700"
      }`}
      title={colapsado ? label : ""}
    >
      <span className="text-xl">{icon}</span>
      {!colapsado && (
        <span className="font-medium whitespace-nowrap transition-opacity duration-200">
          {label}
        </span>
      )}
    </button>
  );
}
