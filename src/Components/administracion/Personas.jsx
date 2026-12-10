import { useEffect, useRef, useState } from "react";
import {
  FaUserPlus,
  FaAngleLeft,
  FaAngleRight,
  FaAngleDoubleLeft,
  FaAngleDoubleRight,
} from "react-icons/fa";

import CodigoPersona from "../buscadores/CodigoPersona";
import BuscadorPersonas from "../buscadores/BuscadorPersonas";
import ModalRegistro from "../ModalRegistro";
import ModalGestionPersona from "./ModalGestionPersona";
import { useContext } from "react";
import { AuthContext } from "../../context/AuthContext";

import {
  buscarPersonas,
  consultarPersonasPorCodigos,
} from "../../services/personasService";

import styles from "./Personas.module.css";

const TAMANO_PAGINA = 10;

const columnas = [
  ["codigo_per", "Código"],
  ["tipo_documento", "Tipo documento"],
  ["nro_documento", "Nro. documento"],
  ["apellido", "Apellido"],
  ["nombre", "Nombre"],
  ["fec_nac", "Fecha nacimiento"],
  ["sexo", "Sexo"],
  ["mail", "Correo electrónico"],
  ["telefono", "Teléfono"],
  ["alias", "Alias"],
  ["codigo_rol", "Rol"],
  ["estado", "Estado"],
  ["fec_desde", "Vigencia desde"],
  ["fec_hasta", "Vigencia hasta"],
  ["uid", "UID"],
];

function mostrarValor(persona, campo) {
  const valor = persona[campo];

  if (valor === null || valor === undefined || valor === "") {
    return "—";
  }

  if (["fec_nac", "fec_desde", "fec_hasta"].includes(campo)) {
    return String(valor).split("-").reverse().join("/");
  }

  if (campo === "estado") {
    return valor === 0
      ? "ACTIVO"
      : valor === 1
        ? "BAJA"
        : valor;
  }

  if (campo === "sexo") {
    return persona.descripcion_sexo || "—";
  }

  if (campo === "tipo_documento") {
    return `${valor} - ${persona.descripcion_tipo_documento || "Sin descripción"}`;
  }

  if (campo === "codigo_rol") {
    return persona.descripcion_rol || valor;
  }

  return valor;
}

function CeldaPersona({ persona, campo }) {
  const valor = String(mostrarValor(persona, campo));
  const limite = { tipo_documento: 15, apellido: 20, nombre: 20 }[campo];
  const caracteres = Array.from(valor);
  const recortado = limite && caracteres.length > limite;
  return (
    <td title={recortado ? valor : undefined}>
      {recortado ? caracteres.slice(0, limite - 3).join("") + "..." : valor}
    </td>
  );
}

function ReportePersonas({ personas, onIr }) {
  const [pagina, setPagina] = useState(1);

  const totalPaginas = Math.ceil(
    personas.length / TAMANO_PAGINA
  );

  const inicio = (pagina - 1) * TAMANO_PAGINA;

  const registros = personas.slice(
    inicio,
    inicio + TAMANO_PAGINA
  );

  return (
    <section className={styles.reporte}>
      <div className={styles.contenedorTabla}>
        <table
          className={styles.tabla}
          aria-label="Reporte de personas"
        >
          <thead>
            <tr>
              <th scope="col" className={styles.columnaABM}>ABM</th>
              {columnas.map(([campo, titulo]) => (
                <th key={campo}>{titulo}</th>
              ))}
            </tr>
          </thead>

          <tbody>
            {registros.map((persona) => (
              <tr key={persona.codigo_per}>
                <td className={styles.columnaABM}>
                  <button
                    type="button"
                    className={styles.botonIr}
                    onClick={() => onIr(persona)}
                    aria-label={`IR al ABM de la persona ${persona.codigo_per}`}
                  >
                    IR
                  </button>
                </td>
                {columnas.map(([campo]) => (
                  <CeldaPersona key={campo} persona={persona} campo={campo} />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className={styles.pieTabla}>
        <span>
          Total de resultados: {personas.length}
        </span>

        {totalPaginas > 1 && (
          <div className={styles.paginador}>
            <button
              type="button"
              disabled={pagina === 1}
              onClick={() => setPagina(1)}
              aria-label="Primera página"
            >
              <FaAngleDoubleLeft />
            </button>

            <button
              type="button"
              disabled={pagina === 1}
              onClick={() => setPagina(pagina - 1)}
              aria-label="Página anterior"
            >
              <FaAngleLeft />
            </button>

            <span>{pagina} de {totalPaginas}</span>

            <button
              type="button"
              disabled={pagina === totalPaginas}
              onClick={() => setPagina(pagina + 1)}
              aria-label="Página siguiente"
            >
              <FaAngleRight />
            </button>

            <button
              type="button"
              disabled={pagina === totalPaginas}
              onClick={() => setPagina(totalPaginas)}
              aria-label="Última página"
            >
              <FaAngleDoubleRight />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

function Personas() {
  const { perfil, autenticado, cargando: cargandoSesion } = useContext(AuthContext);

  const [personaABM, setPersonaABM] = useState(null);

  function accederABM(persona) {
    const rolUsuario = perfil?.codigo_rol;
    const rolRegistro = persona.codigo_rol;

    if (
      !autenticado || cargandoSesion ||
      ![0, 1, 2].includes(rolUsuario) ||
      ![0, 1, 2, 3].includes(rolRegistro) ||
      rolUsuario > rolRegistro
    ) {
      window.alert("No tiene permisos para accionar sobre el ABM de este registro");
      return;
    }

    setPersonaABM(persona);
  }

  const [codigo, setCodigo] = useState("");
  const [codigos, setCodigos] = useState([]);
  const [resultados, setResultados] = useState([]);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  const [versionReporte, setVersionReporte] = useState(0);

  const [buscadorAbierto, setBuscadorAbierto] =
    useState(false);

  const [registroAbierto, setRegistroAbierto] =
    useState(false);

  const solicitudRef = useRef(null);

  useEffect(() => {
    return () => solicitudRef.current?.abort();
  }, []);

  const codigoValido =
    /^\d+$/.test(codigo) &&
    Number.isSafeInteger(Number(codigo)) &&
    Number(codigo) > 0;

  const puedeBuscar =
    codigos.length > 1 || codigoValido;

  function obtenerCodigos() {
    return codigos.length > 1
      ? [...new Set(codigos)]
      : codigoValido
        ? [Number(codigo)]
        : [];
  }

  function limpiarReporte() {
    solicitudRef.current?.abort();
    setResultados([]);
    setMensaje("");
    setError("");
    setCargando(false);
  }

  function cambiarCodigo(valor) {
    limpiarReporte();
    setCodigo(valor);
  }

  function cambiarCodigos(valores) {
    limpiarReporte();
    setCodigos([...new Set(valores)]);
  }

  function limpiar() {
    limpiarReporte();
    setCodigo("");
    setCodigos([]);
  }

  function abrirBuscador() {
    setBuscadorAbierto(true);
  }

  function aceptarSeleccion(seleccion) {
    const unicos = [...new Set([...obtenerCodigos(), ...seleccion].map(Number))];

    limpiarReporte();

    if (unicos.length === 1) {
      setCodigo(String(unicos[0]));
      setCodigos([]);
    } else {
      setCodigo("");
      setCodigos(unicos);
    }

    setBuscadorAbierto(false);
  }

  async function buscar(evento) {
    evento.preventDefault();

    if (!puedeBuscar || cargando) return;

    solicitudRef.current?.abort();

    const controlador = new AbortController();
    solicitudRef.current = controlador;

    setCargando(true);
    setResultados([]);
    setMensaje("");
    setError("");

    try {
      const personas = await consultarPersonasPorCodigos(
        obtenerCodigos(),
        controlador.signal
      );

      if (controlador.signal.aborted) return;

      setResultados(personas);
      setVersionReporte((valor) => valor + 1);

      if (personas.length === 0) {
        setMensaje(
          "No existen registros con los datos de búsqueda ingresados."
        );
      }
    } catch (errorConsulta) {
      if (controlador.signal.aborted) return;

      setError(
        errorConsulta.message ||
          "No fue posible realizar la consulta."
      );
    } finally {
      if (!controlador.signal.aborted) {
        setCargando(false);
      }
    }
  }

  return (
    <section className={styles.personas}>
      <header className={styles.encabezado}>
        <h2>Administración de Personas</h2>

        <button
          type="button"
          className={styles.botonPrincipal}
          onClick={() => setRegistroAbierto(true)}
        >
          <FaUserPlus />
          Nuevo registro
        </button>
      </header>

      <form
        className={styles.filtros}
        onSubmit={buscar}
      >
        <CodigoPersona
          codigo={codigo}
          codigos={codigos}
          onCambiarCodigo={cambiarCodigo}
          onCambiarCodigos={cambiarCodigos}
          onAbrirBuscador={abrirBuscador}
          deshabilitado={cargando}
        />

        <div className={styles.acciones}>
          <button
            type="submit"
            className={styles.botonPrincipal}
            disabled={!puedeBuscar || cargando}
          >
            Buscar
          </button>

          <button
            type="button"
            className={styles.botonSecundario}
            onClick={limpiar}
          >
            Limpiar
          </button>
        </div>
      </form>

      {cargando && (
        <p className={styles.mensaje} role="status">
          Consultando personas...
        </p>
      )}

      {mensaje && (
        <p className={styles.mensaje} role="status">
          {mensaje}
        </p>
      )}

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      {resultados.length > 0 && (
        <ReportePersonas
          key={versionReporte}
          personas={resultados}
          onIr={accederABM}
        />
      )}

      {buscadorAbierto && (
        <BuscadorPersonas
          codigosExistentes={obtenerCodigos()}
          multiple={true}
          consultarPersonas={buscarPersonas}
          onAceptar={aceptarSeleccion}
          onCerrar={() => setBuscadorAbierto(false)}
        />
      )}

      {personaABM && autenticado && !cargandoSesion &&
        [0, 1, 2].includes(perfil?.codigo_rol) &&
        [0, 1, 2, 3].includes(personaABM.codigo_rol) &&
        perfil.codigo_rol <= personaABM.codigo_rol && (
          <ModalGestionPersona
            persona={personaABM}
            onCerrar={() => setPersonaABM(null)}
          />
      )}

      {registroAbierto && (
        <ModalRegistro
          onCerrar={() => setRegistroAbierto(false)}
          onVolver={() => setRegistroAbierto(false)}
        />
      )}
    </section>
  );
}

export default Personas;



