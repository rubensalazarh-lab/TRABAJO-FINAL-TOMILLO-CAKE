import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  FaTimes,
  FaAngleLeft,
  FaAngleRight,
  FaAngleDoubleLeft,
  FaAngleDoubleRight,
} from "react-icons/fa";

import styles from "./BuscadorPersonas.module.css";

const TAMANO_PAGINA = 5;

const filtrosIniciales = {
  tipo: "codigo",
  descripcion: "",
  soloVigentes: true,
};

const tiposBusqueda = [
  { valor: "codigo", etiqueta: "Código de persona" },
  { valor: "documento", etiqueta: "Número de documento" },
  { valor: "nombre", etiqueta: "Apellido y nombre" },
  { valor: "alias", etiqueta: "Alias" },
  { valor: "mail", etiqueta: "Correo electrónico" },
];

function formatearFecha(fecha) {
  if (!fecha) return "—";

  return String(fecha).split("-").reverse().join("/");
}

function mostrarEstado(estado) {
  if (estado === 0) return "Vigente";
  if (estado === 1) return "Baja";

  return "—";
}

function personasUnicas(personas) {
  return Array.from(
    new Map(
      personas.map((persona) => [
        Number(persona.codigo_per),
        persona,
      ])
    ).values()
  );
}

function GrillaPersonas({
  personas,
  marcados,
  onCambiarMarcados,
  multiple = true,
  etiqueta,
  textoTotal,
  textoBoton,
  onAccion,
  deshabilitado = false,
}) {
  const [pagina, setPagina] = useState(1);

  const totalPaginas = Math.max(
    1,
    Math.ceil(personas.length / TAMANO_PAGINA)
  );

  const paginaActual = Math.min(pagina, totalPaginas);

  const inicio = (paginaActual - 1) * TAMANO_PAGINA;

  const personasPagina = personas.slice(
    inicio,
    inicio + TAMANO_PAGINA
  );

  const codigosPagina = personasPagina.map(
    (persona) => Number(persona.codigo_per)
  );

  const todosMarcados =
    codigosPagina.length > 0 &&
    codigosPagina.every((codigo) =>
      marcados.includes(codigo)
    );

  function marcarPersona(codigo) {
    if (deshabilitado) return;

    if (marcados.includes(codigo)) {
      onCambiarMarcados(
        marcados.filter((item) => item !== codigo)
      );
      return;
    }

    if (!multiple) {
      onCambiarMarcados([codigo]);
      return;
    }

    onCambiarMarcados([...marcados, codigo]);
  }

  function marcarPagina() {
    if (deshabilitado || !multiple) return;

    if (todosMarcados) {
      onCambiarMarcados(
        marcados.filter(
          (codigo) => !codigosPagina.includes(codigo)
        )
      );
    } else {
      onCambiarMarcados([
        ...new Set([...marcados, ...codigosPagina]),
      ]);
    }
  }

  return (
    <div className={styles.grilla}>
      <div className={styles.tablaContenedor}>
        <table
          className={styles.tabla}
          aria-label={etiqueta}
        >
          <thead>
            <tr>
              <th>
                {multiple && (
                  <input
                    type="checkbox"
                    checked={todosMarcados}
                    onChange={marcarPagina}
                    disabled={
                      deshabilitado ||
                      personasPagina.length === 0
                    }
                    aria-label="Marcar todos los registros de la página"
                  />
                )}
              </th>

              <th>Código</th>
              <th>Apellido y nombre</th>
              <th>Documento</th>
              <th>Rol</th>
              <th>Estado</th>
              <th>Vigencia desde</th>
              <th>Vigencia hasta</th>
            </tr>
          </thead>

          <tbody>
            {personasPagina.map((persona) => {
              const codigo = Number(persona.codigo_per);

              return (
                <tr key={codigo}>
                  <td>
                    <input
                      type="checkbox"
                      checked={marcados.includes(codigo)}
                      onChange={() => marcarPersona(codigo)}
                      disabled={deshabilitado}
                      aria-label={`Seleccionar persona ${codigo}`}
                    />
                  </td>

                  <td>{codigo}</td>

                  <td>
                    {persona.apellido}, {persona.nombre}
                  </td>

                  <td>{persona.nro_documento}</td>

                  <td>
                    {persona.descripcion_rol ||
                      persona.codigo_rol}
                  </td>

                  <td>{mostrarEstado(persona.estado)}</td>

                  <td>
                    {formatearFecha(persona.fec_desde)}
                  </td>

                  <td>
                    {formatearFecha(persona.fec_hasta)}
                  </td>
                </tr>
              );
            })}

            {Array.from({
              length: TAMANO_PAGINA - personasPagina.length,
            }).map((_, indice) => (
              <tr
                key={`vacia-${indice}`}
                className={styles.filaVacia}
                aria-hidden="true"
              >
                {Array.from({ length: 8 }).map(
                  (_, columna) => (
                    <td key={columna}>&nbsp;</td>
                  )
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className={styles.pieGrilla}>
        <span className={styles.total}>
          {textoTotal}: {personas.length}
        </span>

        {totalPaginas > 1 && (
          <div
            className={styles.paginador}
            aria-label={`Paginación de ${etiqueta}`}
          >
            <button
              type="button"
              onClick={() => setPagina(1)}
              disabled={paginaActual === 1}
              aria-label="Primera página"
              title="Primera página"
            >
              <FaAngleDoubleLeft />
            </button>

            <button
              type="button"
              onClick={() =>
                setPagina(Math.max(1, paginaActual - 1))
              }
              disabled={paginaActual === 1}
              aria-label="Página anterior"
              title="Página anterior"
            >
              <FaAngleLeft />
            </button>

            <span>
              {paginaActual} de {totalPaginas}
            </span>

            <button
              type="button"
              onClick={() =>
                setPagina(
                  Math.min(totalPaginas, paginaActual + 1)
                )
              }
              disabled={paginaActual === totalPaginas}
              aria-label="Página siguiente"
              title="Página siguiente"
            >
              <FaAngleRight />
            </button>

            <button
              type="button"
              onClick={() => setPagina(totalPaginas)}
              disabled={paginaActual === totalPaginas}
              aria-label="Última página"
              title="Última página"
            >
              <FaAngleDoubleRight />
            </button>
          </div>
        )}

        <button
          type="button"
          className={styles.botonAccion}
          onClick={onAccion}
          disabled={
            deshabilitado || marcados.length === 0
          }
        >
          {textoBoton}
        </button>
      </div>
    </div>
  );
}

function BuscadorPersonas({
  codigosExistentes = [],
  multiple = true,
  consultarPersonas,
  onAceptar,
  onCerrar,
}) {
  const dialogRef = useRef(null);
  const solicitudRef = useRef(null);

  const [filtros, setFiltros] = useState({
    ...filtrosIniciales,
  });

  const [resultados, setResultados] = useState([]);

  const [seleccionados, setSeleccionados] = useState([]);

  const [marcadosResultados, setMarcadosResultados] =
    useState([]);

  const [marcadosSeleccionados, setMarcadosSeleccionados] =
    useState([]);

  const [cargando, setCargando] = useState(false);
  const [visitado, setVisitado] = useState(false);
  const [error, setError] = useState("");
  const [advertencia, setAdvertencia] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const dialogo = dialogRef.current;

    if (dialogo && !dialogo.open) {
      dialogo.showModal();
    }

    return () => {
      solicitudRef.current?.abort();

      if (dialogo?.open) {
        dialogo.close();
      }
    };
  }, []);

  function obtenerErrorDescripcion() {
    const descripcion = filtros.descripcion.trim();

    if (!descripcion) {
      return "Ingresá una descripción para buscar.";
    }

    if (filtros.tipo === "codigo") {
      const codigo = Number(descripcion);

      if (
        !/^\d+$/.test(descripcion) ||
        !Number.isSafeInteger(codigo) ||
        codigo <= 0
      ) {
        return "Ingresá un código de persona válido.";
      }
    }

    if (filtros.tipo !== "codigo" && descripcion.length < 2) {
      return "Ingresá al menos 2 caracteres.";
    }

    return "";
  }

  const errorDescripcion = obtenerErrorDescripcion();

  function cambiarTipo(evento) {
    setFiltros((anteriores) => ({
      ...anteriores,
      tipo: evento.target.value,
      descripcion: "",
    }));

    setVisitado(false);
    setError("");
  }

  function cambiarDescripcion(evento) {
    let valor = evento.target.value;

    if (filtros.tipo === "codigo") {
      valor = valor.replace(/\D/g, "");
    }

    setFiltros((anteriores) => ({
      ...anteriores,
      descripcion: valor,
    }));

    setError("");
  }

  function cambiarSoloVigentes(evento) {
    setFiltros((anteriores) => ({
      ...anteriores,
      soloVigentes: evento.target.checked,
    }));
  }

  async function buscar(evento) {
    evento.preventDefault();

    setVisitado(true);

    if (errorDescripcion) return;

    solicitudRef.current?.abort();

    const controlador = new AbortController();

    solicitudRef.current = controlador;

    setCargando(true);
    setResultados([]);
    setMarcadosResultados([]);
    setError("");
    setMensaje("");
    setAdvertencia("");
    setVersion((anterior) => anterior + 1);

    try {
      const personas = await consultarPersonas(
        {
          tipo: filtros.tipo,
          dato: filtros.descripcion.trim(),
          soloVigentes: filtros.soloVigentes,
        },
        controlador.signal
      );

      if (controlador.signal.aborted) return;

      if (!Array.isArray(personas)) {
        throw new Error(
          "La consulta no devolvió una lista de personas."
        );
      }

      const encontrados = personasUnicas(personas);

      setResultados(encontrados);

      if (encontrados.length === 0) {
        setMensaje(
          "No se encontraron personas con los criterios ingresados."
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

  function limpiar() {
    solicitudRef.current?.abort();

    setFiltros({ ...filtrosIniciales });
    setResultados([]);
    setMarcadosResultados([]);
    setCargando(false);
    setVisitado(false);
    setError("");
    setMensaje("");
    setAdvertencia("");
    setVersion((anterior) => anterior + 1);
  }

  function agregar() {
    setAdvertencia("");

    const personasMarcadas = resultados.filter(
      (persona) =>
        marcadosResultados.includes(
          Number(persona.codigo_per)
        )
    );

    const incorporados = new Set(codigosExistentes.map(Number));
    const temporales = new Set(seleccionados.map(persona => Number(persona.codigo_per)));

    const repetidos = personasMarcadas.filter(
      (persona) =>
        incorporados.has(
          Number(persona.codigo_per)
        )
    );

    const nuevos = personasMarcadas.filter(
      (persona) =>
        !incorporados.has(Number(persona.codigo_per)) &&
        !temporales.has(Number(persona.codigo_per))
    );

    if (repetidos.length > 0) {
      const codigosRepetidos = repetidos
        .map((persona) => persona.codigo_per)
        .join(", ");

      setAdvertencia(
        repetidos.length === 1
          ? `El siguiente código ya se encuentra incorporado a la lista Persona: ${codigosRepetidos}.`
          : `Los siguientes códigos ya se encuentran incorporados a la lista Persona: ${codigosRepetidos}.`
      );
    }

    if (
      !multiple &&
      seleccionados.length + nuevos.length > 1
    ) {
      setAdvertencia(
        "Solo se permite seleccionar una persona."
      );

      return;
    }

    if (repetidos.length === 0 && personasMarcadas.some(persona => temporales.has(Number(persona.codigo_per)))) {
      setAdvertencia("Hay códigos que ya están en la selección temporal.");
    }

    setSeleccionados((anteriores) =>
      personasUnicas([...anteriores, ...nuevos])
    );

    setMarcadosResultados([]);
  }

  function eliminar() {
    setSeleccionados((anteriores) =>
      anteriores.filter(
        (persona) =>
          !marcadosSeleccionados.includes(
            Number(persona.codigo_per)
          )
      )
    );

    setMarcadosSeleccionados([]);
    setAdvertencia("");
  }

  function aceptar() {
    const codigos = [
      ...new Set(
        seleccionados.map((persona) =>
          Number(persona.codigo_per)
        )
      ),
    ];

    if (codigos.length === 0 || cargando) return;

    onAceptar(codigos);
  }

  function cancelarDialogo(evento) {
    evento.preventDefault();
    onCerrar();
  }

  return createPortal(
    <dialog
      ref={dialogRef}
      className={styles.modal}
      onCancel={cancelarDialogo}
      aria-labelledby="titulo-buscador-personas"
    >
      <div className={styles.contenido}>
        <header className={styles.encabezado}>
          <h2 id="titulo-buscador-personas">
            Buscador de personas
          </h2>

          <button
            type="button"
            className={styles.botonCerrar}
            onClick={onCerrar}
            aria-label="Cerrar buscador"
            title="Cerrar"
          >
            <FaTimes />
          </button>
        </header>

        <form
          className={styles.filtros}
          onSubmit={buscar}
          noValidate
        >
          <div className={styles.campo}>
            <label htmlFor="buscador-tipo">
              Tipo
            </label>

            <select
              id="buscador-tipo"
              value={filtros.tipo}
              onChange={cambiarTipo}
              disabled={cargando}
            >
              {tiposBusqueda.map((tipo) => (
                <option
                  key={tipo.valor}
                  value={tipo.valor}
                >
                  {tipo.etiqueta}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.campo}>
            <label htmlFor="buscador-descripcion">
              Descripción
            </label>

            <input
              id="buscador-descripcion"
              type="text"
              inputMode={
                filtros.tipo === "codigo"
                  ? "numeric"
                  : "text"
              }
              value={filtros.descripcion}
              onChange={cambiarDescripcion}
              onBlur={() => setVisitado(true)}
              autoComplete="off"
              disabled={cargando}
              aria-invalid={
                visitado && Boolean(errorDescripcion)
              }
              aria-describedby={
                visitado && errorDescripcion
                  ? "error-descripcion-buscador"
                  : undefined
              }
            />

            {visitado && errorDescripcion && (
              <span
                id="error-descripcion-buscador"
                className={styles.errorCampo}
              >
                {errorDescripcion}
              </span>
            )}
          </div>

          <label className={styles.soloVigentes}>
            <input
              type="checkbox"
              checked={filtros.soloVigentes}
              onChange={cambiarSoloVigentes}
              disabled={cargando}
            />

            Solo vigentes
          </label>

          <button
            type="submit"
            className={styles.botonBuscar}
            disabled={
              cargando || Boolean(errorDescripcion)
            }
          >
            Buscar
          </button>

          <button
            type="button"
            className={styles.botonLimpiar}
            onClick={limpiar}
          >
            Limpiar
          </button>
        </form>

        <section className={styles.seccionResultados}>
          <GrillaPersonas
            key={`resultados-${version}`}
            personas={resultados}
            marcados={marcadosResultados}
            onCambiarMarcados={setMarcadosResultados}
            multiple={multiple}
            etiqueta="Resultados de búsqueda"
            textoTotal="Total de resultados"
            textoBoton="Agregar"
            onAccion={agregar}
            deshabilitado={cargando}
          />
        </section>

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

        {advertencia && (
          <p
            className={styles.advertencia}
            role="alert"
          >
            {advertencia}
          </p>
        )}

        <section className={styles.seccionSeleccionados}>
          <h3>Personas seleccionadas</h3>

          <GrillaPersonas
            key={`seleccionados-${version}`}
            personas={seleccionados}
            marcados={marcadosSeleccionados}
            onCambiarMarcados={setMarcadosSeleccionados}
            multiple={multiple}
            etiqueta="Personas seleccionadas"
            textoTotal="Total de seleccionados"
            textoBoton="Eliminar"
            onAccion={eliminar}
            deshabilitado={cargando}
          />
        </section>

        <footer className={styles.acciones}>
          <button
            type="button"
            className={styles.botonCancelar}
            onClick={onCerrar}
          >
            Cancelar
          </button>

          <button
            type="button"
            className={styles.botonAceptar}
            onClick={aceptar}
            disabled={
              seleccionados.length === 0 || cargando
            }
          >
            Aceptar
          </button>
        </footer>
      </div>
    </dialog>,
    document.body
  );
}

export default BuscadorPersonas;
