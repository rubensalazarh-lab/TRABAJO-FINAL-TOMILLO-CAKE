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
    error: "Sesión inválida o perfil no habilitado.",
  });
}

export async function handler(event) {
  if (event.httpMethod !== "GET") {
    return responder(405, {
      error: "Método no permitido.",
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
    credencial = await adminAuth.verifyIdToken(
      token,
      true
    );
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

    console.error(
      "Error verificando sesión:",
      error.code || error.name
    );

    return responder(500, {
      error: "No fue posible verificar la sesión.",
    });
  }

  try {
    const codigoPer = credencial.codigo_per;

    const codigoPerfil = credencial.codigo_perfil;

    if (
      ![codigoPer, codigoPerfil].every(
        (numero) =>
          Number.isSafeInteger(numero) && numero > 0
      )
    ) {
      return accesoDenegado();
    }

    const [personaDoc, perfilDoc] = await Promise.all([
      db
        .collection("persona_tcake")
        .doc(String(codigoPer))
        .get(),

      db
        .collection("perfiles_tcake")
        .doc(String(codigoPerfil))
        .get(),
    ]);

    if (!personaDoc.exists || !perfilDoc.exists) {
      return accesoDenegado();
    }

    const persona = personaDoc.data();

    const perfil = perfilDoc.data();

    if (
      persona.codigo_per !== codigoPer ||
      persona.estado !== 0 ||
      persona.fec_hasta !== null ||
      perfil.codigo_per !== codigoPer ||
      perfil.codigo_perfil !== codigoPerfil ||
      perfil.uid !== credencial.uid ||
      perfil.estado !== 0 ||
      perfil.fec_hasta !== null ||
      ![0, 1, 2, 3].includes(perfil.codigo_rol)
    ) {
      return accesoDenegado();
    }

    const rolDoc = await db
      .collection("roles_tcake")
      .doc(String(perfil.codigo_rol))
      .get();

    if (!rolDoc.exists) {
      return accesoDenegado();
    }

    return responder(200, {
      perfil: {
        codigo_per: codigoPer,
        codigo_perfil: codigoPerfil,
        nombre: persona.nombre,
        apellido: persona.apellido,
        mail: persona.mail,
        alias: perfil.alias,
        codigo_rol: perfil.codigo_rol,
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