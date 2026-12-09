import { adminAuth, db } from "../config/firebaseAdmin.mjs";

function responder(statusCode, contenido) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
    body: JSON.stringify(contenido),
  };
}

function accesoDenegado() {
  return responder(401, {
    error: "Sesion invalida o perfil no habilitado.",
  });
}

export async function handler(event) {
  if (event.httpMethod !== "GET") {
    return responder(405, {
      error: "Metodo no permitido.",
    });
  }

  const authorization =
    event.headers?.authorization ||
    event.headers?.Authorization ||
    "";

  if (!authorization.startsWith("Bearer ")) {
    return accesoDenegado();
  }

  const token = authorization.slice(7).trim();

  if (!token) {
    return accesoDenegado();
  }

  let credencial;

  try {
    credencial = await adminAuth.verifyIdToken(token, true);
  } catch (error) {
    const erroresSesion = [
      "auth/id-token-expired",
      "auth/id-token-revoked",
      "auth/invalid-id-token",
      "auth/argument-error",
      "auth/user-disabled",
      "auth/user-not-found",
    ];

    if (erroresSesion.includes(error.code)) {
      return accesoDenegado();
    }

    console.error("Error verificando sesion:", error.code || error.name);

    return responder(500, {
      error: "No fue posible verificar la sesion.",
    });
  }

  try {
    const codigoPer = credencial.codigo_per;

    if (!Number.isSafeInteger(codigoPer) || codigoPer < 1) {
      return accesoDenegado();
    }

    const personaDoc = await db
      .collection("persona_tcake")
      .doc(String(codigoPer))
      .get();

    if (!personaDoc.exists) {
      return accesoDenegado();
    }

    const persona = personaDoc.data();

    if (
      persona.codigo_per !== codigoPer ||
      persona.uid !== credencial.uid ||
      persona.estado !== 0 ||
      persona.fec_hasta !== null
    ) {
      return accesoDenegado();
    }

    const rolDoc = await db
      .collection("roles_tcake")
      .doc(String(persona.codigo_rol))
      .get();

    if (!rolDoc.exists) {
      return accesoDenegado();
    }

    return responder(200, {
      perfil: {
        codigo_per: persona.codigo_per,
        nombre: persona.nombre,
        apellido: persona.apellido,
        alias: persona.alias,
        codigo_rol: persona.codigo_rol,
        descripcion_rol: rolDoc.data().descripcion,
      },
    });
  } catch (error) {
    console.error(
      "Error recuperando perfil:",
      error.code || error.name
    );

    return responder(500, {
      error: "No fue posible recuperar el perfil.",
    });
  }
}