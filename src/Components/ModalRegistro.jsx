import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import {
  FaTimes,
  FaEye,
  FaEyeSlash,
} from "react-icons/fa";

import styles from "./ModalRegistro.module.css";

const datosIniciales = {
  tipo_documento: "",
  nro_documento: "",
  apellido: "",
  nombre: "",
  fec_nac: "",
  sexo: "",
  mail: "",
  telefono: "",
  alias: "",
  password: "",
  confirmarPassword: "",
};

function obtenerFechaActual() {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const obtener = (tipo) =>
    partes.find((parte) => parte.type === tipo).value;

  return `${obtener("year")}-${obtener("month")}-${obtener("day")}`;
}

function calcularEdad(fechaNacimiento, fechaActual) {
  const [anioNacimiento, mesNacimiento, diaNacimiento] =
    fechaNacimiento.split("-").map(Number);

  const [anioActual, mesActual, diaActual] =
    fechaActual.split("-").map(Number);

  let edad = anioActual - anioNacimiento;

  if (
    mesActual < mesNacimiento ||
    (
      mesActual === mesNacimiento &&
      diaActual < diaNacimiento
    )
  ) {
    edad--;
  }

  return edad;
}

function validarFecha(fecha) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    return false;
  }

  const fechaConvertida = new Date(
    `${fecha}T00:00:00Z`
  );

  return (
    !Number.isNaN(fechaConvertida.getTime()) &&
    fechaConvertida.toISOString().slice(0, 10) === fecha &&
    fecha >= "0001-01-01"
  );
}

function esPosicionMascara(caracter) {
  return ["X", "A", "*"].includes(caracter);
}

function admiteCaracter(posicion, caracter) {
  if (posicion === "X") {
    return /^\d$/.test(caracter);
  }

  if (posicion === "A") {
    return /^[A-Z]$/.test(caracter);
  }

  if (posicion === "*") {
    return /^[A-Z0-9]$/.test(caracter);
  }

  return false;
}

function normalizarDocumento(valor, documento) {
  if (!documento) {
    return "";
  }

  const longitudMaxima = Number(
    documento.longitud_maxima
  );

  let limpio = valor.toUpperCase();

  if (documento.solo_numerico) {
    limpio = limpio.replace(/\D/g, "");
  } else {
    limpio = limpio.replace(/[^A-Z0-9]/g, "");
  }

  const mascara = documento.mascara || "";

  if (
    documento.codigo_tipo_documento !== "96" &&
    mascara
  ) {
    const posiciones = [...mascara].filter(
      esPosicionMascara
    );

    if (posiciones.length > 0) {
      let resultado = "";

      for (const caracter of limpio) {
        const posicion = posiciones[resultado.length];

        if (
          !posicion ||
          resultado.length >= longitudMaxima
        ) {
          break;
        }

        if (admiteCaracter(posicion, caracter)) {
          resultado += caracter;
        }
      }

      limpio = resultado;
    }
  }

  return limpio.slice(0, longitudMaxima);
}

function formatearDocumento(valor, documento) {
  if (!valor || !documento) {
    return valor;
  }

  if (documento.codigo_tipo_documento === "96") {
    return valor.replace(
      /\B(?=(\d{3})+(?!\d))/g,
      "."
    );
  }

  const mascara = documento.mascara || "";

  if (!mascara) {
    return valor;
  }

  let resultado = "";
  let indice = 0;

  for (const caracter of mascara) {
    if (indice >= valor.length) {
      break;
    }

    if (esPosicionMascara(caracter)) {
      resultado += valor[indice];
      indice++;
    } else {
      resultado += caracter;
    }
  }

  return resultado;
}

function validarDigitoVerificador(numero) {
  if (!/^\d{11}$/.test(numero)) {
    return false;
  }

  const factores = [
    5, 4, 3, 2, 7, 6, 5, 4, 3, 2,
  ];

  const suma = factores.reduce(
    (total, factor, indice) =>
      total + Number(numero[indice]) * factor,
    0
  );

  let verificador = 11 - (suma % 11);

  if (verificador === 11) {
    verificador = 0;
  }

  if (verificador === 10) {
    return false;
  }

  return verificador === Number(numero[10]);
}

function obtenerErrores(
  datos,
  documento,
  fechaActual
) {
  const errores = {};

  if (datos.nro_documento && documento) {
    const longitud = datos.nro_documento.length;

    const minimo = Number(
      documento.longitud_minima
    );

    const maximo = Number(
      documento.longitud_maxima
    );

    if (
      longitud < minimo ||
      longitud > maximo
    ) {
      errores.nro_documento =
        minimo === maximo
          ? `Debe ingresar ${maximo} caracteres.`
          : `Debe ingresar entre ${minimo} y ${maximo} caracteres.`;
    } else if (
      documento.digito_verificador &&
      !validarDigitoVerificador(
        datos.nro_documento
      )
    ) {
      errores.nro_documento =
        "El dígito verificador no es válido.";
    }
  }

  if (datos.fec_nac) {
    if (!validarFecha(datos.fec_nac)) {
      errores.fec_nac =
        "La fecha ingresada no es válida.";
    } else if (datos.fec_nac > fechaActual) {
      errores.fec_nac =
        "La fecha no puede ser posterior al día de hoy.";
    } else if (
      calcularEdad(
        datos.fec_nac,
        fechaActual
      ) < 18
    ) {
      errores.fec_nac =
        "No se pueden registrar menores de 18 años";
    }
  }

  if (
    datos.mail &&
    !/^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?)+$/.test(
      datos.mail
    )
  ) {
    errores.mail =
      "Ingresá un correo electrónico válido.";
  }

  if (
    datos.alias &&
    !/^[a-zA-Z0-9_-]{1,10}$/.test(
      datos.alias
    )
  ) {
    errores.alias =
      "Solo se permiten letras, números, _ y -.";
  }

  if (
    datos.password &&
    (
      datos.password.length < 8 ||
      datos.password.length > 21
    )
  ) {
    errores.password =
      "La contraseña debe tener entre 8 y 21 caracteres.";
  }

  if (
    datos.confirmarPassword &&
    datos.password !== datos.confirmarPassword
  ) {
    errores.confirmarPassword =
      "Las contraseñas no coinciden.";
  }

  return errores;
}

function ModalRegistro({ onCerrar, onVolver }) {
  const dialogRef = useRef(null);

  const [datos, setDatos] = useState(datosIniciales);

  const [tiposDocumento, setTiposDocumento] =
    useState([]);

  const [sexos, setSexos] = useState([]);

  const [cargando, setCargando] =
    useState(true);

  const [errorCatalogos, setErrorCatalogos] =
    useState("");

  const [mensaje, setMensaje] =
    useState("");

  const [camposVisitados, setCamposVisitados] =
    useState({});

  const [mostrarPassword, setMostrarPassword] =
    useState(false);

  const [
    mostrarConfirmacion,
    setMostrarConfirmacion,
  ] = useState(false);

  const fechaActual = obtenerFechaActual();

  const documentoSeleccionado =
    tiposDocumento.find(
      (documento) =>
        documento.codigo_tipo_documento ===
        datos.tipo_documento
    );

  const errores = obtenerErrores(
    datos,
    documentoSeleccionado,
    fechaActual
  );

  const camposCompletos = Object.entries(datos).every(
    ([campo, valor]) =>
      campo === "password" ||
      campo === "confirmarPassword"
        ? valor.length > 0
        : valor.trim().length > 0
  );

  const sexoValido = sexos.some(
    (sexo) => sexo.codigo_sexo === datos.sexo
  );

  const formularioValido =
    camposCompletos &&
    Boolean(documentoSeleccionado) &&
    sexoValido &&
    Object.keys(errores).length === 0 &&
    !cargando &&
    !errorCatalogos;

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog.showModal();

    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, []);

  useEffect(() => {
    const controlador = new AbortController();

    async function cargarCatalogos() {
      try {
        const respuesta = await fetch(
          "/.netlify/functions/catalogosRegistro",
          {
            signal: controlador.signal,
            cache: "no-store",
          }
        );

        if (!respuesta.ok) {
          throw new Error(
            "No fue posible cargar los catálogos."
          );
        }

        const catalogos = await respuesta.json();

        if (!controlador.signal.aborted) {
          setTiposDocumento(
            catalogos.tiposDocumento
          );

          setSexos(catalogos.sexos);
        }
      } catch (error) {
        if (!controlador.signal.aborted) {
          setErrorCatalogos(error.message);
        }
      } finally {
        if (!controlador.signal.aborted) {
          setCargando(false);
        }
      }
    }

    cargarCatalogos();

    return () => controlador.abort();
  }, []);

  function manejarCambio(evento) {
    const { name, value } = evento.target;

    let valor = value;

    if (name === "alias") {
      valor = valor
        .replace(/[^a-zA-Z0-9_-]/g, "")
        .slice(0, 10);
    }

    if (name === "nro_documento") {
      valor = normalizarDocumento(
        valor,
        documentoSeleccionado
      );
    }

    setDatos((anteriores) => ({
      ...anteriores,
      [name]: valor,
    }));

    setMensaje("");
  }

  function manejarTipoDocumento(evento) {
    const tipo = evento.target.value;

    setDatos((anteriores) => ({
      ...anteriores,
      tipo_documento: tipo,
      nro_documento: "",
    }));

    setCamposVisitados((anteriores) => ({
      ...anteriores,
      nro_documento: false,
    }));

    setMensaje("");
  }

  function manejarSalida(evento) {
    const { name } = evento.target;

    setCamposVisitados((anteriores) => ({
      ...anteriores,
      [name]: true,
    }));
  }

  function mostrarError(campo) {
    if (campo === "fec_nac") {
      return errores[campo] || "";
    }

    return camposVisitados[campo]
      ? errores[campo] || ""
      : "";
  }

  function claseCampo(campo) {
    return mostrarError(campo)
      ? `${styles.campo} ${styles.campoInvalido}`
      : styles.campo;
  }

  function manejarEscape(evento) {
    evento.preventDefault();
    onCerrar();
  }

  function manejarClickExterior(evento) {
    if (evento.target === evento.currentTarget) {
      onCerrar();
    }
  }

  function manejarRegistro(evento) {
    evento.preventDefault();

    if (!formularioValido) {
      return;
    }

    setMensaje(
      "Todos los campos son válidos. El formulario está preparado para el registro."
    );
  }

  return createPortal(
    <dialog
      ref={dialogRef}
      className={styles.modal}
      aria-labelledby="titulo-modal-registro"
      onCancel={manejarEscape}
      onClick={manejarClickExterior}
    >
      <section className={styles.contenido}>

        <button
          type="button"
          className={styles.botonCerrar}
          onClick={onCerrar}
          aria-label="Cerrar registro"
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
            id="titulo-modal-registro"
            className={styles.titulo}
          >
            Registrarse
          </h2>

          <p className={styles.descripcion}>
            Completá tus datos personales para crear tu perfil.
          </p>
        </div>

        {cargando && (
          <p
            className={styles.informacion}
            role="status"
          >
            Cargando opciones de registro...
          </p>
        )}

        {errorCatalogos && (
          <p className={styles.error} role="alert">
            {errorCatalogos}
          </p>
        )}

        <form
          className={styles.formulario}
          onSubmit={manejarRegistro}
          noValidate
        >
          <div className={styles.campos}>

            <div className={styles.campo}>
              <label htmlFor="registro-tipo-documento">
                Tipo de documento
              </label>

              <select
                id="registro-tipo-documento"
                name="tipo_documento"
                value={datos.tipo_documento}
                onChange={manejarTipoDocumento}
                disabled={cargando}
                required
              >
                <option value="">Seleccionar</option>

                {tiposDocumento.map((documento) => (
                  <option
                    key={documento.codigo_tipo_documento}
                    value={documento.codigo_tipo_documento}
                  >
                    {documento.descripcion}
                  </option>
                ))}
              </select>
            </div>

            <div className={claseCampo("nro_documento")}>
              <label htmlFor="registro-documento">
                Número de documento
              </label>

              <input
                id="registro-documento"
                name="nro_documento"
                type="text"
                inputMode={
                  documentoSeleccionado?.solo_numerico
                    ? "numeric"
                    : "text"
                }
                value={formatearDocumento(
                  datos.nro_documento,
                  documentoSeleccionado
                )}
                onChange={manejarCambio}
                onBlur={manejarSalida}
                placeholder={
                  documentoSeleccionado?.mascara ||
                  "Ingresá tu documento"
                }
                disabled={!documentoSeleccionado}
                autoComplete="off"
                aria-invalid={
                  Boolean(mostrarError("nro_documento"))
                }
                aria-describedby={
                  mostrarError("nro_documento")
                    ? "error-documento"
                    : undefined
                }
                required
              />

              {mostrarError("nro_documento") && (
                <span
                  id="error-documento"
                  className={styles.errorCampo}
                  role="alert"
                >
                  {mostrarError("nro_documento")}
                </span>
              )}
            </div>

            <div className={styles.campo}>
              <label htmlFor="registro-apellido">
                Apellido
              </label>

              <input
                id="registro-apellido"
                name="apellido"
                type="text"
                value={datos.apellido}
                onChange={manejarCambio}
                maxLength={30}
                autoComplete="family-name"
                placeholder="Ingresá tu apellido"
                required
              />
            </div>

            <div className={styles.campo}>
              <label htmlFor="registro-nombre">
                Nombre
              </label>

              <input
                id="registro-nombre"
                name="nombre"
                type="text"
                value={datos.nombre}
                onChange={manejarCambio}
                maxLength={30}
                autoComplete="given-name"
                placeholder="Ingresá tu nombre"
                required
              />
            </div>

            <div className={claseCampo("fec_nac")}>
              <label htmlFor="registro-fecha">
                Fecha de nacimiento
              </label>

              <input
                id="registro-fecha"
                name="fec_nac"
                type="date"
                value={datos.fec_nac}
                onChange={manejarCambio}
                onBlur={manejarSalida}
                max={fechaActual}
                min="0001-01-01"
                autoComplete="bday"
                aria-invalid={
                  Boolean(mostrarError("fec_nac"))
                }
                aria-describedby={
                  mostrarError("fec_nac")
                    ? "error-fecha"
                    : undefined
                }
                required
              />

              {mostrarError("fec_nac") && (
                <span
                  id="error-fecha"
                  className={styles.errorCampo}
                  role="alert"
                >
                  {mostrarError("fec_nac")}
                </span>
              )}
            </div>

            <div className={styles.campo}>
              <label htmlFor="registro-sexo">
                Sexo
              </label>

              <select
                id="registro-sexo"
                name="sexo"
                value={datos.sexo}
                onChange={manejarCambio}
                disabled={cargando}
                required
              >
                <option value="">Seleccionar</option>

                {sexos.map((sexo) => (
                  <option
                    key={sexo.codigo_sexo}
                    value={sexo.codigo_sexo}
                  >
                    {sexo.descripcion}
                  </option>
                ))}
              </select>
            </div>

            <div className={claseCampo("mail")}>
              <label htmlFor="registro-mail">
                Correo electrónico
              </label>

              <input
                id="registro-mail"
                name="mail"
                type="email"
                value={datos.mail}
                onChange={manejarCambio}
                onBlur={manejarSalida}
                autoComplete="email"
                placeholder="Ingresá tu correo"
                aria-invalid={
                  Boolean(mostrarError("mail"))
                }
                aria-describedby={
                  mostrarError("mail")
                    ? "error-mail"
                    : undefined
                }
                required
              />

              {mostrarError("mail") && (
                <span
                  id="error-mail"
                  className={styles.errorCampo}
                  role="alert"
                >
                  {mostrarError("mail")}
                </span>
              )}
            </div>

            <div className={styles.campo}>
              <label htmlFor="registro-telefono">
                Teléfono
              </label>

              <input
                id="registro-telefono"
                name="telefono"
                type="tel"
                value={datos.telefono}
                onChange={manejarCambio}
                maxLength={30}
                autoComplete="tel"
                placeholder="Ingresá tu teléfono"
                required
              />
            </div>

            <div className={claseCampo("alias")}>
              <label htmlFor="registro-alias">
                Alias
              </label>

              <input
                id="registro-alias"
                name="alias"
                type="text"
                value={datos.alias}
                onChange={manejarCambio}
                onBlur={manejarSalida}
                maxLength={10}
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="Elegí tu alias"
                aria-describedby="ayuda-alias"
                required
              />

              <span
                id="ayuda-alias"
                className={styles.ayuda}
              >
                Máximo 10 caracteres. Letras, números, _ y -.
              </span>

              {mostrarError("alias") && (
                <span
                  className={styles.errorCampo}
                  role="alert"
                >
                  {mostrarError("alias")}
                </span>
              )}
            </div>

            <div className={claseCampo("password")}>
              <label htmlFor="registro-password">
                Contraseña
              </label>

              <div className={styles.entradaPassword}>
                <input
                  id="registro-password"
                  name="password"
                  type={
                    mostrarPassword ? "text" : "password"
                  }
                  value={datos.password}
                  onChange={manejarCambio}
                  onBlur={manejarSalida}
                  minLength={8}
                  maxLength={21}
                  autoComplete="new-password"
                  placeholder="Elegí tu contraseña"
                  aria-invalid={
                    Boolean(mostrarError("password"))
                  }
                  aria-describedby={
                    mostrarError("password")
                      ? "ayuda-password error-password"
                      : "ayuda-password"
                  }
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
                >
                  {mostrarPassword
                    ? <FaEyeSlash />
                    : <FaEye />}
                </button>
              </div>

              <span
                id="ayuda-password"
                className={styles.ayuda}
              >
                Entre 8 y 21 caracteres.
              </span>

              {mostrarError("password") && (
                <span
                  id="error-password"
                  className={styles.errorCampo}
                  role="alert"
                >
                  {mostrarError("password")}
                </span>
              )}
            </div>

            <div
              className={`${claseCampo("confirmarPassword")} ${styles.campoCompleto}`}
            >
              <label htmlFor="registro-confirmar-password">
                Confirmar contraseña
              </label>

              <div className={styles.entradaPassword}>
                <input
                  id="registro-confirmar-password"
                  name="confirmarPassword"
                  type={
                    mostrarConfirmacion
                      ? "text"
                      : "password"
                  }
                  value={datos.confirmarPassword}
                  onChange={manejarCambio}
                  onBlur={manejarSalida}
                  maxLength={21}
                  autoComplete="new-password"
                  placeholder="Repetí tu contraseña"
                  aria-invalid={
                    Boolean(
                      mostrarError("confirmarPassword")
                    )
                  }
                  aria-describedby={
                    mostrarError("confirmarPassword")
                      ? "error-confirmacion"
                      : undefined
                  }
                  required
                />

                <button
                  type="button"
                  className={styles.botonPassword}
                  onClick={() =>
                    setMostrarConfirmacion(
                      (anterior) => !anterior
                    )
                  }
                  aria-label={
                    mostrarConfirmacion
                      ? "Ocultar confirmación"
                      : "Mostrar confirmación"
                  }
                >
                  {mostrarConfirmacion
                    ? <FaEyeSlash />
                    : <FaEye />}
                </button>
              </div>

              {mostrarError("confirmarPassword") && (
                <span
                  id="error-confirmacion"
                  className={styles.errorCampo}
                  role="alert"
                >
                  {mostrarError("confirmarPassword")}
                </span>
              )}
            </div>

          </div>

          {mensaje && (
            <p
              className={styles.informacion}
              role="status"
            >
              {mensaje}
            </p>
          )}

          <div className={styles.acciones}>
            <button
              type="submit"
              className={styles.botonRegistrar}
              disabled={!formularioValido}
            >
              Registrarse
            </button>

            <button
              type="button"
              className={styles.botonVolver}
              onClick={onVolver}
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

export default ModalRegistro;
