import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";

// Definimos la forma de nuestro usuario
interface Usuario {
  id: number;
  nombre: string;
  username: string;
  rol: string;
  permisos: string[];
}

interface AuthContextType {
  usuario: Usuario | null;
  login: (datosUsuario: Usuario) => void;
  logout: () => void;
  setUsuario: (usuario: Usuario) => void; // 🔥 Esta es la clave para actualizar sin salir
  cargando: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuarioState] = useState<Usuario | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    // Al iniciar, intentamos recuperar la sesión del localStorage
    const usuarioGuardado = localStorage.getItem("usuario_ferreteria");
    if (usuarioGuardado) {
      try {
        setUsuarioState(JSON.parse(usuarioGuardado));
      } catch (error) {
        console.error("Error al leer usuario local", error);
        localStorage.removeItem("usuario_ferreteria");
      }
    }
    setCargando(false);
  }, []);

  const login = (datosUsuario: Usuario) => {
    setUsuarioState(datosUsuario);
    localStorage.setItem("usuario_ferreteria", JSON.stringify(datosUsuario));
  };

  const logout = () => {
    setUsuarioState(null);
    localStorage.removeItem("usuario_ferreteria");
  };

  // Esta función permite actualizar los datos del usuario manualmente
  // Útil cuando editamos el perfil y queremos ver el cambio inmediato
  const setUsuario = (datosNuevos: Usuario) => {
    setUsuarioState(datosNuevos);
    localStorage.setItem("usuario_ferreteria", JSON.stringify(datosNuevos));
  };

  return (
    <AuthContext.Provider
      value={{ usuario, login, logout, setUsuario, cargando }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// Hook personalizado para usar el contexto fácilmente
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth debe usarse dentro de un AuthProvider");
  }
  return context;
}
