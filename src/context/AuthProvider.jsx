import {
  useEffect,
  useState,
} from "react";

import { onIdTokenChanged } from "firebase/auth";

import { AuthContext } from "./AuthContext";
import { auth } from "../config/firebase";

import {
  iniciarSesion as iniciarSesionServicio,
  cerrarSesion as cerrarSesionServicio,
  obtenerPerfilSesion,
} from "../services/authService";

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [perfil, setPerfil] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let activo = true;
    let revision = 0;

    const cancelarSuscripcion = onIdTokenChanged(
      auth,
      async (usuarioFirebase) => {
        const revisionActual = ++revision;

        const vigente = () =>
          activo && revisionActual === revision;

        if (!vigente()) {
          return;
        }

        setCargando(true);
        setUsuario(null);
        setPerfil(null);

        if (!usuarioFirebase) {
          setCargando(false);
          return;
        }

        try {
          const perfilValidado =
            await obtenerPerfilSesion(usuarioFirebase);

          if (!vigente()) {
            return;
          }

          setUsuario(usuarioFirebase);
          setPerfil(perfilValidado);
          setError(null);
        } catch (errorSesion) {
          if (!vigente()) {
            return;
          }

          setUsuario(null);
          setPerfil(null);
          setError(errorSesion.message);

          if (errorSesion.status === 401) {
            try {
              await cerrarSesionServicio();
            } catch {
              if (vigente()) {
                setError(
                  "No fue posible cerrar la sesión inválida."
                );
              }
            }
          }
        } finally {
          if (vigente()) {
            setCargando(false);
          }
        }
      }
    );

    return () => {
      activo = false;
      revision++;
      cancelarSuscripcion();
    };
  }, []);

  async function iniciarSesion(mail, alias, password) {
    setCargando(true);
    setError(null);

    try {
      await iniciarSesionServicio(
        mail,
        alias,
        password
      );
    } catch (errorLogin) {
      setError(errorLogin.message);
      setCargando(false);
      throw errorLogin;
    }
  }

  async function cerrarSesion() {
    setCargando(true);
    setError(null);

    try {
      await cerrarSesionServicio();

      setUsuario(null);
      setPerfil(null);
    } catch (errorLogout) {
      setError(errorLogout.message);
      throw errorLogout;
    } finally {
      setCargando(false);
    }
  }

  const autenticado = Boolean(usuario && perfil);

  const valor = {
    usuario,
    perfil,
    autenticado,
    cargando,
    error,
    iniciarSesion,
    cerrarSesion,
  };

  return (
    <AuthContext.Provider value={valor}>
      {children}
    </AuthContext.Provider>
  );
}