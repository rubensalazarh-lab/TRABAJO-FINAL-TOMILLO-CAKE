
import { adminAuth, db } from "../config/firebaseAdmin.mjs";
import process from "node:process";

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
    error: "Alias o contraseña incorrectos, o perfil no habilitado.",
  });
}

async function verificarPassword(email, password) {
  const apiKey = process.env.FIREBASE_API_KEY;

  if (!apiKey) {
    throw new Error("FIREBASE_API_KEY no configurada.");
  }

  const url =
    "https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword" +
    `?key=${encodeURIComponent(apiKey)}`;

  const respuesta = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      password,
      returnSecureToken: true,
    }),
  });

  if (respuesta.status === 429) {
    return { limite: true };
  }

  if (respuesta.status >= 500) {
    throw new Error("Servicio de autenticacion no disponible.");
  }

  if (!respuesta.ok) {
    return null;
  }

  return await respuesta.json();
}

export async function handler(event) {
  if (event.httpMethod !== "POST") {
    return responder(405, {
      error: "Metodo no permitido.",
    });
  }

  let datos;

  try {
    datos = JSON.parse(event.body || "{}");
  } catch {
    return responder(400, {
      error: "Solicitud invalida.",
    });
  }

  if (!datos || typeof datos !== "object") {
    return responder(400, {
      error: "Solicitud invalida.",
    });
  }

  const alias =
    typeof datos.alias === "string"
      ? datos.alias.trim().toLowerCase()
      : "";

  const password =
    typeof datos.password === "string"
      ? datos.password
      : "";

  if (
    !alias ||
    alias.length > 30 ||
    alias.includes("/") ||
    alias === "." ||
    alias === ".." ||
    /^__.*__$/.test(alias) ||
    !password ||
    password.length > 4096
  ) {
    return responder(400, {
      error: "Debe ingresar alias y contraseña validos.",
    });
  }

  try {
    const aliasRef = db
      .collection("alias_tcake")
      .doc(alias);

    const aliasDoc = await aliasRef.get();

    if (!aliasDoc.exists) {
      return accesoDenegado();
    }

    const codigoPer = aliasDoc.data().codigo_per;

    if (!Number.isSafeInteger(codigoPer) || codigoPer < 1) {
      return accesoDenegado();
    }

    const personaRef = db
      .collection("persona_tcake")
      .doc(String(codigoPer));

    const personaDoc = await personaRef.get();

    if (!personaDoc.exists) {
      return accesoDenegado();
    }

    const persona = personaDoc.data();

    if (
      persona.codigo_per !== codigoPer ||
      persona.alias !== alias ||
      persona.estado !== 0 ||
      persona.fec_hasta !== null ||
      !persona.uid ||
      !persona.mail
    ) {
      return accesoDenegado();
    }

    const autenticacion = await verificarPassword(
      persona.mail,
      password
    );

    if (autenticacion?.limite) {
      return responder(429, {
        error: "Demasiados intentos. Intente nuevamente mas tarde.",
      });
    }

    if (
      !autenticacion ||
      autenticacion.localId !== persona.uid
    ) {
      return accesoDenegado();
    }

    const usuario = await adminAuth.getUser(persona.uid);

    if (
      usuario.disabled ||
      usuario.email !== persona.mail
    ) {
      return accesoDenegado();
    }

    const personaActual = await personaRef.get();

    if (!personaActual.exists) {
      return accesoDenegado();
    }

    const perfil = personaActual.data();

    if (
      perfil.estado !== 0 ||
      perfil.fec_hasta !== null ||
      perfil.uid !== persona.uid ||
      perfil.alias !== alias ||
      perfil.mail !== persona.mail ||
      perfil.codigo_per !== codigoPer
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

    const token = await adminAuth.createCustomToken(
      perfil.uid,
      {
        codigo_per: perfil.codigo_per,
      }
    );

    return responder(200, {
      token,
      perfil: {
        codigo_per: perfil.codigo_per,
        nombre: perfil.nombre,
        apellido: perfil.apellido,
        alias: perfil.alias,
        codigo_rol: perfil.codigo_rol,
        descripcion_rol: rolDoc.data().descripcion,
      },
    });
  } catch (error) {
    console.error(
      "Error de autenticacion:",
      error.code || error.name
    );

    return responder(500, {
      error: "No fue posible iniciar sesion.",
    });
  }
}