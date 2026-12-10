import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FaTimes } from "react-icons/fa";
import styles from "./ModalGestionPersona.module.css";

function mostrarFecha(valor) {
  return valor ? String(valor).split("-").reverse().join("/") : "—";
}

function DatosPersona({ persona }) {
  const campos = [
    ["Código de persona", persona.codigo_per],
    ["Tipo de documento", `${persona.tipo_documento} - ${persona.descripcion_tipo_documento || "Sin descripción"}`],
    ["Nro. documento", persona.nro_documento],
    ["Fecha de nacimiento", mostrarFecha(persona.fec_nac)],
    ["Apellido", persona.apellido],
    ["Nombre", persona.nombre],
    ["Alias", persona.alias],
    ["Rol", persona.descripcion_rol ?? persona.codigo_rol],
    ["Sexo", persona.descripcion_sexo],
    ["Teléfono", persona.telefono],
    ["Correo electrónico", persona.mail],
    ["Contraseña", ""],
    ["Estado", persona.estado === 0 ? "ACTIVO" : persona.estado === 1 ? "BAJA" : persona.estado],
    ["Vigencia desde", mostrarFecha(persona.fec_desde)],
    ["Vigencia hasta", mostrarFecha(persona.fec_hasta)],
    ["UID", persona.uid],
  ];

  return (
    <div className={styles.grillaDatos}>
      {campos.map(([etiqueta, valor]) => (
        <label key={etiqueta} className={styles.campo}>
          <span>{etiqueta}</span>
          <input
            type={etiqueta === "Contraseña" ? "password" : "text"}
            value={etiqueta === "Contraseña" ? "" : String(valor ?? "—")}
            placeholder={etiqueta === "Contraseña" ? "No disponible" : undefined}
            readOnly
            autoComplete="off"
          />
        </label>
      ))}
    </div>
  );
}

function ModalGestionPersona({ persona, onCerrar }) {
  const dialogRef = useRef(null);
  const [solapa, setSolapa] = useState("persona");

  useEffect(() => {
    const dialogo = dialogRef.current;
    if (dialogo && !dialogo.open) dialogo.showModal();
    return () => {
      if (dialogo?.open) dialogo.close();
    };
  }, []);

  return createPortal(
    <dialog
      ref={dialogRef}
      className={styles.modal}
      aria-labelledby="titulo-gestion-persona"
      onCancel={(evento) => {
        evento.preventDefault();
        onCerrar();
      }}
    >
      <header className={styles.encabezado}>
        <h2 id="titulo-gestion-persona">Gestión de Datos Personales</h2>
        <button type="button" className={styles.cerrar} onClick={onCerrar} aria-label="Cerrar">
          <FaTimes />
        </button>
      </header>
      <p className={styles.identificacion}>
        Persona: {persona.codigo_per} — {persona.apellido} {persona.nombre}
      </p>
      <nav className={styles.solapas} aria-label="Secciones de gestión personal">
        <button type="button" aria-pressed={solapa === "persona"} onClick={() => setSolapa("persona")}>
          ABM PERSONA
        </button>
        <button type="button" aria-pressed={solapa === "direcciones"} onClick={() => setSolapa("direcciones")}>
          DIRECCIONES
        </button>
      </nav>
      <section className={styles.contenido} aria-label={solapa === "persona" ? "ABM PERSONA" : "DIRECCIONES"}>
        <h3>{solapa === "persona" ? "Información personal" : "Direcciones asociadas al perfil"}</h3>
        {solapa === "persona" && <DatosPersona persona={persona} />}
      </section>
      <footer className={styles.pie}>
        <button type="button" onClick={onCerrar}>Cancelar</button>
      </footer>
    </dialog>,
    document.body
  );
}

export default ModalGestionPersona;


