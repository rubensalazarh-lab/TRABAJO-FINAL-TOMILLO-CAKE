import { auth } from "../config/firebase";

async function consultar(solicitud, signal) {
  const usuario = auth.currentUser;

  if (!usuario) {
    throw new Error("Debés iniciar sesión.");
  }

  const token = await usuario.getIdToken();

  const respuesta = await fetch(
    "/.netlify/functions/consultarPersonas",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(solicitud),
      cache: "no-store",
      signal,
    }
  );

  const contenido = await respuesta.text();

  let datos;

  try {
    datos = JSON.parse(contenido);
  } catch {
    throw new Error(
      "El servicio de consulta devolvió una respuesta inválida."
    );
  }

  if (!respuesta.ok) {
    throw new Error(
      datos.mensaje ||
        "No fue posible realizar la consulta."
    );
  }

  if (!Array.isArray(datos.personas)) {
    throw new Error(
      "La respuesta no contiene personas."
    );
  }

  return datos.personas;
}

export function buscarPersonas(filtros, signal) {
  return consultar(
    {
      modo: "buscador",
      ...filtros,
    },
    signal
  );
}

export function consultarPersonasPorCodigos(
  codigos,
  signal
) {
  return consultar(
    {
      modo: "codigos",
      codigos: [...new Set(codigos)],
    },
    signal
  );
}