import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import {
  FaUser,
  FaEnvelope,
  FaLock,
  FaEye,
  FaEyeSlash,
  FaTimes,
  FaSpinner,
} from "react-icons/fa";

import { useAuth } from "../context/useAuth";
import ModalRegistro from "./ModalRegistro";

import styles from "./ModalLogin.module.css";

function ModalLogin({ onCerrar }) {
  const [vista, setVista] = useState("login");

  function abrirRegistro() {
    setVista("registro");
  }

  function volverLogin() {
    setVista("login");
  }

  if (vista === "registro") {
    return (
      <ModalRegistro
        onCerrar={onCerrar}
        onVolver={volverLogin}
      />
    );
  }

  return (
    <FormularioLogin
      onCerrar={onCerrar}
      onRegistrar={abrirRegistro}
    />
  );
}

function FormularioLogin({ onCerrar, onRegistrar }) {
  const {
    autenticado,
    cargando,
    error,
    iniciarSesion,
  } = useAuth();

  const [mail, setMail] = useState("");
  const [alias, setAlias] = useState("");
  const [password, setPassword] = useState("");

  const [mostrarPassword, setMostrarPassword] =
    useState(false);

  const [mensajeError, setMensajeError] = useState("");

  const [intentoRealizado, setIntentoRealizado] =
    useState(false);

  const [enviando, setEnviando] = useState(false);

  const dialogRef = useRef(null);
  const mailRef = useRef(null);

  const procesando = cargando || enviando;

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog.showModal();

    mailRef.current?.focus();

    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, []);

  useEffect(() => {
    if (autenticado && !cargando) {
      onCerrar();
    }
  }, [autenticado, cargando, onCerrar]);

  function solicitarCierre() {
    if (!procesando) {
      onCerrar();
    }
  }

  function manejarEscape(evento) {
    evento.preventDefault();
    solicitarCierre();
  }

  function manejarClickExterior(evento) {
    if (evento.target === evento.currentTarget) {
      solicitarCierre();
    }
  }

  async function manejarLogin(evento) {
    evento.preventDefault();

    if (procesando) {
      return;
    }

    setMensajeError("");
    setIntentoRealizado(true);

    if (!mail.trim() || !alias.trim() || !password) {
      setMensajeError(
        "Debe ingresar su correo, alias y contraseña."
      );

      return;
    }

    setEnviando(true);

    try {
      await iniciarSesion(
        mail.trim(),
        alias.trim(),
        password
      );
    } catch (errorLogin) {
      setMensajeError(errorLogin.message);
    } finally {
      setPassword("");
      setMostrarPassword(false);
      setEnviando(false);
    }
  }

  const errorVisible =
    mensajeError ||
    (intentoRealizado && !procesando ? error : null);

  return createPortal(
    <dialog
      ref={dialogRef}
      className={styles.modal}
      aria-labelledby="titulo-modal-login"
      onCancel={manejarEscape}
      onClick={manejarClickExterior}
    >
      <section className={styles.contenido}>
        <button
          type="button"
          className={styles.botonCerrar}
          onClick={solicitarCierre}
          disabled={procesando}
          aria-label="Cerrar identificación"
          title="Cerrar"
        >
          <FaTimes />
        </button>

        <div className={styles.encabezado}>
          <img
            src="/images/tomillocake.jpg"
            alt="Tomillo Cake"
            className={styles.logo}
          />

          <h2
            id="titulo-modal-login"
            className={styles.titulo}
          >
            Iniciar sesión
          </h2>

          <p className={styles.descripcion}>
            Ingresá tu correo, alias y contraseña.
          </p>
        </div>

        <form
          className={styles.formulario}
          onSubmit={manejarLogin}
          aria-busy={procesando}
        >
          <div className={styles.campo}>
            <label htmlFor="login-mail">
              Correo electrónico
            </label>

            <div className={styles.entrada}>
              <FaEnvelope className={styles.iconoCampo} />

              <input
                ref={mailRef}
                id="login-mail"
                name="mail"
                type="email"
                value={mail}
                onChange={(evento) =>
                  setMail(evento.target.value)
                }
                placeholder="Ingresá tu correo electrónico"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={254}
                disabled={procesando}
                required
              />
            </div>
          </div>

          <div className={styles.campo}>
            <label htmlFor="login-alias">
              Alias
            </label>

            <div className={styles.entrada}>
              <FaUser className={styles.iconoCampo} />

              <input
                id="login-alias"
                name="alias"
                type="text"
                value={alias}
                onChange={(evento) =>
                  setAlias(evento.target.value)
                }
                placeholder="Ingresá tu alias"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={30}
                disabled={procesando}
                required
              />
            </div>
          </div>

          <div className={styles.campo}>
            <label htmlFor="login-password">
              Contraseña
            </label>

            <div className={styles.entrada}>
              <FaLock className={styles.iconoCampo} />

              <input
                id="login-password"
                name="password"
                type={
                  mostrarPassword ? "text" : "password"
                }
                value={password}
                onChange={(evento) =>
                  setPassword(evento.target.value)
                }
                placeholder="Ingresá tu contraseña"
                autoComplete="current-password"
                disabled={procesando}
                required
              />

              <button
                type="button"
                className={styles.botonPassword}
                onClick={() =>
                  setMostrarPassword(
                    (anterior) => !anterior
                  )
                }
                aria-label={
                  mostrarPassword
                    ? "Ocultar contraseña"
                    : "Mostrar contraseña"
                }
                title={
                  mostrarPassword
                    ? "Ocultar contraseña"
                    : "Mostrar contraseña"
                }
                disabled={procesando}
              >
                {mostrarPassword
                  ? <FaEyeSlash />
                  : <FaEye />}
              </button>
            </div>
          </div>

          {errorVisible && (
            <div
              className={styles.error}
              role="alert"
            >
              {errorVisible}
            </div>
          )}

          <div className={styles.acciones}>
            <button
              type="submit"
              className={styles.botonIngresar}
              disabled={procesando}
            >
              {procesando ? (
                <>
                  <FaSpinner className={styles.spinner} />
                  Validando...
                </>
              ) : (
                "Iniciar sesión"
              )}
            </button>

            {!autenticado && (
              <button
                type="button"
                className={styles.botonCancelar}
                onClick={onRegistrar}
                disabled={procesando}
              >
                Registrarse
              </button>
            )}

            <button
              type="button"
              className={styles.botonCancelar}
              onClick={solicitarCierre}
              disabled={procesando}
            >
              Cancelar
            </button>
          </div>
        </form>
      </section>
    </dialog>,
    document.body
  );
}

export default ModalLogin;

