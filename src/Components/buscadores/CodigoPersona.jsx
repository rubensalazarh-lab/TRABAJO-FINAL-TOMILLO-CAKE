import { useId } from "react";
import { FaSearch, FaTimes } from "react-icons/fa";
import styles from "./CodigoPersona.module.css";

function CodigoPersona({
  codigo = "",
  codigos = [],
  onCambiarCodigo,
  onCambiarCodigos,
  onAbrirBuscador,
  etiqueta = "Código de persona",
  deshabilitado = false,
}) {
  const id = useId();
  const seleccionMultiple = codigos.length > 1;

  function cambiarCodigo(evento) {
    if (seleccionMultiple || deshabilitado) return;

    onCambiarCodigo(
      evento.target.value.replace(/\D/g, "")
    );
  }

  function quitarCodigo(codigoEliminar) {
    const restantes = codigos.filter(
      (item) => item !== codigoEliminar
    );

    if (restantes.length === 1) {
      onCambiarCodigos([]);
      onCambiarCodigo(String(restantes[0]));
    } else {
      onCambiarCodigo("");
      onCambiarCodigos(restantes);
    }
  }

  return (
    <div className={styles.componente}>
      <label htmlFor={id}>{etiqueta}</label>

      <div className={styles.entrada}>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={seleccionMultiple ? "" : codigo}
          onChange={cambiarCodigo}
          placeholder={seleccionMultiple ? "" : "Código"}
          disabled={deshabilitado || seleccionMultiple}
        />

        <button
          type="button"
          className={styles.botonLupa}
          onClick={onAbrirBuscador}
          disabled={deshabilitado}
          aria-label="Abrir buscador de personas"
          title="Buscar personas"
        >
          <FaSearch />
        </button>
      </div>

      {seleccionMultiple && (
        <div className={styles.seleccion}>
          <div className={styles.chips}>
            {codigos.map((item) => (
              <span key={item} className={styles.chip}>
                <span>{item}</span>

                <button
                  type="button"
                  className={styles.quitarChip}
                  onClick={() => quitarCodigo(item)}
                  disabled={deshabilitado}
                  aria-label={`Quitar código ${item}`}
                  title={`Quitar código ${item}`}
                >
                  <FaTimes />
                </button>
              </span>
            ))}
          </div>

          <span
            className={styles.total}
            aria-live="polite"
          >
            {codigos.length} personas seleccionadas
          </span>
        </div>
      )}
    </div>
  );
}

export default CodigoPersona;