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
    error: "Correo, alias o contraseña incorrectos, o perfil no habilitado.",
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
    throw new Error(
      "Servicio de autenticación no disponible."
    );
  }

  if (!respuesta.ok) {
    const datos = await respuesta.json().catch(() => null);

    if (
      datos?.error?.message?.startsWith(
        "TOO_MANY_ATTEMPTS_TRY_LATER"
      )
    ) {
      return { limite: true };
    }

    return null;
  }

  return respuesta.json();
}

function codigoValido(numero) {
  return Number.isSafeInteger(numero) && numero > 0;
}

function vigente(dato) {
  return dato.estado === 0 && dato.fec_hasta === null;
}

async function resolverPerfil(mail, alias) {
  return db.runTransaction(async (transaccion) => {
    const correoRef = db
      .collection("correos_vigentes_tcake")
      .doc(mail);

    const correoDoc = await transaccion.get(correoRef);

    const codigoPer = correoDoc.data()?.codigo_per;

    if (!codigoValido(codigoPer)) {
      return null;
    }

    const personaRef = db
      .collection("persona_tcake")
      .doc(String(codigoPer));

    const personaDoc = await transaccion.get(personaRef);

    const persona = personaDoc.data();

    if (
      !persona ||
      persona.codigo_per !== codigoPer ||
      persona.mail !== mail ||
      !vigente(persona)
    ) {
      return null;
    }

    const aliasRef = db
      .collection("alias_tcake")
      .doc(`${codigoPer}_${alias}`);

    const aliasDoc = await transaccion.get(aliasRef);

    const indice = aliasDoc.data();

    const codigoPerfil = indice?.codigo_perfil;

    if (
      !codigoValido(codigoPerfil) ||
      indice.codigo_per !== codigoPer ||
      indice.alias !== alias
    ) {
      return null;
    }

    const perfilRef = db
      .collection("perfiles_tcake")
      .doc(String(codigoPerfil));

    const perfilDoc = await transaccion.get(perfilRef);

    const perfil = perfilDoc.data();

    if (
      !perfil ||
      perfil.codigo_perfil !== codigoPerfil ||
      perfil.codigo_per !== codigoPer ||
      perfil.alias !== alias ||
      !vigente(perfil) ||
      !perfil.uid ||
      ![0, 1, 2, 3].includes(perfil.codigo_rol)
    ) {
      return null;
    }

    const rolVigenteRef = db
      .collection("perfiles_vigentes_tcake")
      .doc(`${codigoPer}_${perfil.codigo_rol}`);

    const rolVigenteDoc =
      await transaccion.get(rolVigenteRef);

    const rolVigente = rolVigenteDoc.data();

    if (
      rolVigente?.codigo_per !== codigoPer ||
      rolVigente?.codigo_perfil !== codigoPerfil
    ) {
      return null;
    }

    const rolRef = db
      .collection("roles_tcake")
      .doc(String(perfil.codigo_rol));

    const rolDoc = await transaccion.get(rolRef);

    const rol = rolDoc.data();

    if (!rol) {
      return null;
    }

    return {
      persona,
      perfil,
      rol,
    };
  });
}

export async function handler(event) {
  if (event.httpMethod !== "POST") {
    return responder(405, {
      error: "Método no permitido.",
    });
  }

  let datos;

  try {
    datos = JSON.parse(event.body || "{}");
  } catch {
    return responder(400, {
      error: "Solicitud inválida.",
    });
  }

  if (
    !datos ||
    typeof datos !== "object" ||
    Array.isArray(datos)
  ) {
    return responder(400, {
      error: "Solicitud inválida.",
    });
  }

  const mail =
    typeof datos.mail === "string"
      ? datos.mail.trim().toLowerCase()
      : "";

  const alias =
    typeof datos.alias === "string"
      ? datos.alias.trim().toLowerCase()
      : "";

  const password =
    typeof datos.password === "string"
      ? datos.password
      : "";

  if (
    !/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(mail) ||
    mail.length > 254 ||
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
      error:
        "Debe ingresar correo, alias y contraseña válidos.",
    });
  }

  try {
    const inicial = await resolverPerfil(mail, alias);

    if (!inicial) {
      return accesoDenegado();
    }

    const usuario = await adminAuth.getUser(
      inicial.perfil.uid
    );

    if (usuario.disabled || !usuario.email) {
      return accesoDenegado();
    }

    const autenticacion = await verificarPassword(
      usuario.email,
      password
    );

    if (autenticacion?.limite) {
      return responder(429, {
        error:
          "Demasiados intentos. Intente nuevamente más tarde.",
      });
    }

    if (
      !autenticacion ||
      autenticacion.localId !== usuario.uid
    ) {
      return accesoDenegado();
    }

    const actual = await resolverPerfil(mail, alias);

    if (
      !actual ||
      actual.perfil.uid !== usuario.uid ||
      actual.perfil.codigo_perfil !==
        inicial.perfil.codigo_perfil ||
      actual.persona.codigo_per !==
        inicial.persona.codigo_per
    ) {
      return accesoDenegado();
    }

    const usuarioActual = await adminAuth.getUser(
      usuario.uid
    );

    if (
      usuarioActual.disabled ||
      usuarioActual.email !== usuario.email
    ) {
      return accesoDenegado();
    }

    const { persona, perfil, rol } = actual;

    const token = await adminAuth.createCustomToken(
      perfil.uid,
      {
        codigo_per: persona.codigo_per,
        codigo_perfil: perfil.codigo_perfil,
      }
    );

    return responder(200, {
      token,
      perfil: {
        codigo_per: persona.codigo_per,
        codigo_perfil: perfil.codigo_perfil,
        nombre: persona.nombre,
        apellido: persona.apellido,
        mail: persona.mail,
        alias: perfil.alias,
        codigo_rol: perfil.codigo_rol,
        descripcion_rol: rol.descripcion,
      },
    });
  } catch (error) {
    if (error.code === "auth/user-not-found") {
      return accesoDenegado();
    }

    console.error(
      "Error de autenticación:",
      error.code || error.name
    );

    return responder(500, {
      error: "No fue posible iniciar sesión.",
    });
  }
}