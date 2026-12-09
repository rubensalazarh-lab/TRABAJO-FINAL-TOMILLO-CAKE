import { useEffect, useRef, useState } from "react";

import {
  FaUser,
  FaUserCheck,
  FaSignInAlt,
  FaSignOutAlt,
} from "react-icons/fa";

import { useAuth } from "../context/useAuth";

import ModalLogin from "./ModalLogin";

import styles from "./MenuUsuario.module.css";

function MenuUsuario({ onAbrir }) {
  const {
    perfil,
    autenticado,
    cargando,
    cerrarSesion,
  } = useAuth();

  const [menuAbierto, setMenuAbierto] = useState(false);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [mensajeError, setMensajeError] = useState("");

  const contenedorRef = useRef(null);
  const botonRef = useRef(null);

  const tooltip = autenticado
    ? perfil.alias
    : "Identificarse";

  useEffect(() => {
    if (!menuAbierto) {
      return;
    }

    function manejarClickExterior(evento) {
      if (
        contenedorRef.current &&
        !contenedorRef.current.contains(evento.target)
      ) {
        setMenuAbierto(false);
      }
    }

    function manejarTeclado(evento) {
      if (evento.key === "Escape") {
        setMenuAbierto(false);
        botonRef.current?.focus();
      }
    }

    document.addEventListener(
      "pointerdown",
      manejarClickExterior
    );

    document.addEventListener(
      "keydown",
      manejarTeclado
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        manejarClickExterior
      );

      document.removeEventListener(
        "keydown",
        manejarTeclado
      );
    };
  }, [menuAbierto]);

  function cambiarMenu() {
    setMensajeError("");

    if (!menuAbierto) {
      onAbrir?.();
    }

    setMenuAbierto((anterior) => !anterior);
  }

  function abrirModal() {
    setMenuAbierto(false);
    setModalAbierto(true);
  }

  function cerrarModal() {
    setModalAbierto(false);
  }

  async function manejarCerrarSesion() {
    setMenuAbierto(false);
    setMensajeError("");

    try {
      await cerrarSesion();
    } catch (error) {
      setMensajeError(error.message);
    }
  }

  return (
    <div
      className={styles.contenedor}
      ref={contenedorRef}
    >
      <button
        ref={botonRef}
        type="button"
        className={
          autenticado
            ? `${styles.botonUsuario} ${styles.usuarioActivo}`
            : styles.botonUsuario
        }
        title={tooltip}
        aria-label={`Menú de usuario: ${tooltip}`}
        aria-expanded={menuAbierto}
        aria-controls="menu-usuario"
        onClick={cambiarMenu}
        disabled={cargando}
      >
        {autenticado ? (
          <FaUserCheck aria-hidden="true" />
        ) : (
          <FaUser aria-hidden="true" />
        )}
      </button>

      <div
        id="menu-usuario"
        className={
          menuAbierto
            ? `${styles.menu} ${styles.menuAbierto}`
            : styles.menu
        }
        inert={!menuAbierto}
        aria-hidden={!menuAbierto}
      >
        {autenticado ? (
          <>
            <div className={styles.informacionUsuario}>
              <span
                className={styles.alias}
                translate="no"
              >
                {perfil.alias}
              </span>

              <span className={styles.rol}>
                {perfil.descripcion_rol}
              </span>
            </div>

            <div className={styles.separador} />

            <button
              type="button"
              className={styles.opcion}
              onClick={manejarCerrarSesion}
              disabled={cargando}
            >
              <FaSignOutAlt aria-hidden="true" />
              Cerrar sesión
            </button>
          </>
        ) : (
          <button
            type="button"
            className={styles.opcion}
            onClick={abrirModal}
            disabled={cargando}
          >
            <FaSignInAlt aria-hidden="true" />
            Identificarse
          </button>
        )}
      </div>

      {mensajeError && (
        <div
          className={styles.error}
          role="alert"
        >
          {mensajeError}
        </div>
      )}

      {modalAbierto && (
        <ModalLogin onCerrar={cerrarModal} />
      )}
    </div>
  );
}

export default MenuUsuario;