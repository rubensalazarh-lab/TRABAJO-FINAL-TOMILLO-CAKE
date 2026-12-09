import { useState } from "react";
import Personas from "./Personas";
import styles from "./Administracion.module.css";

const solapas = [
  {
    codigo: "personas",
    descripcion: "Personas",
  },
  {
    codigo: "productos",
    descripcion: "Productos",
  },
  {
    codigo: "precios",
    descripcion: "Precios",
  },
];

function Administracion() {
  const [solapaActiva, setSolapaActiva] =
    useState("personas");

  return (
    <section className={styles.administracion}>
      <h1 className={styles.titulo}>
        Administración
      </h1>

      <div
        className={styles.solapas}
        role="tablist"
        aria-label="Módulos de administración"
      >
        {solapas.map((solapa) => (
          <button
            key={solapa.codigo}
            id={`solapa-${solapa.codigo}`}
            type="button"
            role="tab"
            aria-selected={
              solapaActiva === solapa.codigo
            }
            aria-controls={
              `panel-${solapa.codigo}`
            }
            className={
              solapaActiva === solapa.codigo
                ? `${styles.solapa} ${styles.activa}`
                : styles.solapa
            }
            onClick={() =>
              setSolapaActiva(solapa.codigo)
            }
          >
            {solapa.descripcion}
          </button>
        ))}
      </div>

      <div
        id="panel-personas"
        role="tabpanel"
        aria-labelledby="solapa-personas"
        className={styles.panel}
        hidden={solapaActiva !== "personas"}
      >
        <Personas />
      </div>

      <div
        id="panel-productos"
        role="tabpanel"
        aria-labelledby="solapa-productos"
        className={styles.panel}
        hidden={solapaActiva !== "productos"}
      >
        <div className={styles.pendiente}>
          <h2>Productos</h2>
        </div>
      </div>

      <div
        id="panel-precios"
        role="tabpanel"
        aria-labelledby="solapa-precios"
        className={styles.panel}
        hidden={solapaActiva !== "precios"}
      >
        <div className={styles.pendiente}>
          <h2>Precios</h2>
        </div>
      </div>
    </section>
  );
}

export default Administracion;