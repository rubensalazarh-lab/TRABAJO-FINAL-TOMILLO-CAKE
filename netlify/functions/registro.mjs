import { adminAuth, db } from "../config/firebaseAdmin.mjs";
import process from "node:process";

const ROL_CONSUMIDOR = 3;

class ErrorRegistro extends Error {
  constructor(status, mensaje) {
    super(mensaje);
    this.status = status;
  }
}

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

function obtenerFechaActual() {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const obtener = (tipo) =>
    partes.find((parte) => parte.type === tipo).value;

  return `${obtener("year")}-${obtener("month")}-${obtener("day")}`;
}

function texto(valor) {
  return typeof valor === "string" ? valor.trim() : "";
}

function validarFecha(fecha) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    return false;
  }

  const fechaValidada = new Date(`${fecha}T00:00:00Z`);

  return (
    !Number.isNaN(fechaValidada.getTime()) &&
    fechaValidada.toISOString().slice(0, 10) === fecha &&
    fecha >= "0001-01-01" &&
    fecha <= obtenerFechaActual()
  );
}

function validarDigitoVerificador(numero) {
  if (!/^\d{11}$/.test(numero)) {
    return false;
  }

  const factores = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];

  const suma = factores.reduce(
    (total, factor, indice) =>
      total + Number(numero[indice]) * factor,
    0
  );

  let digito = 11 - (suma % 11);

  if (digito === 11) {
    digito = 0;
  }

  if (digito === 10) {
    return false;
  }

  return digito === Number(numero[10]);
}

function normalizarDatos(datos) {
  return {
    tipo_documento: texto(datos.tipo_documento),
    nro_documento: texto(datos.nro_documento).toUpperCase(),
    nombre: texto(datos.nombre),
    apellido: texto(datos.apellido),
    sexo: texto(datos.sexo).toUpperCase(),
    alias: texto(datos.alias).toLowerCase(),
    fec_nac: texto(datos.fec_nac),
    mail: texto(datos.mail).toLowerCase(),
    telefono: texto(datos.telefono),
    password:
      typeof datos.password === "string"
        ? datos.password
        : "",
    confirmarPassword:
      typeof datos.confirmarPassword === "string"
        ? datos.confirmarPassword
        : "",
  };
}

function validarDatos(persona) {
  if (!/^\d{2}$/.test(persona.tipo_documento)) {
    throw new ErrorRegistro(
      400,
      "Debe seleccionar un tipo de documento válido."
    );
  }

  if (
    !persona.nro_documento ||
    persona.nro_documento.length > 20
  ) {
    throw new ErrorRegistro(
      400,
      "Debe ingresar un número de documento válido."
    );
  }

  if (!persona.nombre || persona.nombre.length > 30) {
    throw new ErrorRegistro(
      400,
      "El nombre debe contener entre 1 y 30 caracteres."
    );
  }

  if (!persona.apellido || persona.apellido.length > 30) {
    throw new ErrorRegistro(
      400,
      "El apellido debe contener entre 1 y 30 caracteres."
    );
  }

  if (!/^[A-Z]$/.test(persona.sexo)) {
    throw new ErrorRegistro(
      400,
      "Debe seleccionar una opción de sexo válida."
    );
  }

  if (
    !persona.alias ||
    persona.alias.length > 30 ||
    !/^[a-z0-9._-]+$/.test(persona.alias) ||
    persona.alias === "." ||
    persona.alias === ".." ||
    /^__.*__$/.test(persona.alias)
  ) {
    throw new ErrorRegistro(
      400,
      "El alias debe contener hasta 30 caracteres. " +
        "Se permiten letras, números, puntos, guiones y guiones bajos."
    );
  }

  if (!validarFecha(persona.fec_nac)) {
    throw new ErrorRegistro(
      400,
      "La fecha de nacimiento no es válida."
    );
  }

  if (
    !persona.mail ||
    persona.mail.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(persona.mail)
  ) {
    throw new ErrorRegistro(
      400,
      "Debe ingresar un correo electrónico válido."
    );
  }

  if (
    !persona.telefono ||
    persona.telefono.length > 30 ||
    !/^[+\d\s().-]+$/.test(persona.telefono) ||
    !/\d/.test(persona.telefono)
  ) {
    throw new ErrorRegistro(
      400,
      "Debe ingresar un teléfono válido."
    );
  }

  if (
    persona.password.length < 8 ||
    persona.password.length > 128
  ) {
    throw new ErrorRegistro(
      400,
      "La contraseña debe contener entre 8 y 128 caracteres."
    );
  }

  if (persona.password !== persona.confirmarPassword) {
    throw new ErrorRegistro(
      400,
      "Las contraseñas no coinciden."
    );
  }
}

function validarDocumento(persona, configuracion) {
  if (configuracion.estado !== 0) {
    throw new ErrorRegistro(
      400,
      "El tipo de documento no está habilitado."
    );
  }

  let numero = persona.nro_documento;

  if (configuracion.solo_numerico) {
    if (!/^[\d.-]+$/.test(numero)) {
      throw new ErrorRegistro(
        400,
        "El documento debe contener números."
      );
    }

    numero = numero.replace(/[.-]/g, "");

    if (!/^\d+$/.test(numero)) {
      throw new ErrorRegistro(
        400,
        "Número de documento inválido."
      );
    }
  } else if (!/^[A-Z0-9]+$/.test(numero)) {
    throw new ErrorRegistro(
      400,
      "El documento debe ser alfanumérico."
    );
  }

  if (
    numero.length < configuracion.longitud_minima ||
    numero.length > configuracion.longitud_maxima ||
    numero.length > 15
  ) {
    throw new ErrorRegistro(
      400,
      "La longitud del documento no es válida."
    );
  }

  if (
    configuracion.digito_verificador &&
    !validarDigitoVerificador(numero)
  ) {
    throw new ErrorRegistro(
      400,
      "El dígito verificador del documento es incorrecto."
    );
  }

  return numero;
}

async function verificarPassword(email, password, uid) {
  const apiKey = process.env.FIREBASE_API_KEY;

  if (!apiKey) {
    throw new Error("FIREBASE_API_KEY no configurada.");
  }

  const url =
    "https://identitytoolkit.googleapis.com/v1/" +
    "accounts:signInWithPassword" +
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
    throw new ErrorRegistro(
      429,
      "Demasiados intentos. Intente nuevamente más tarde."
    );
  }

  if (respuesta.status >= 500) {
    throw new Error(
      "Servicio de autenticación no disponible."
    );
  }

  if (!respuesta.ok) {
    throw new ErrorRegistro(
      401,
      "No fue posible validar las credenciales existentes."
    );
  }

  const datos = await respuesta.json();

  if (datos.localId !== uid) {
    throw new ErrorRegistro(
      401,
      "No fue posible validar las credenciales existentes."
    );
  }
}

async function obtenerCuenta(persona) {
  let cuenta;

  try {
    cuenta = await adminAuth.getUserByEmail(persona.mail);
  } catch (error) {
    if (error.code !== "auth/user-not-found") {
      throw error;
    }

    try {
      return await adminAuth.createUser({
        email: persona.mail,
        password: persona.password,
        displayName: persona.nombre,
        disabled: false,
      });
    } catch (errorCreacion) {
      if (
        errorCreacion.code !== "auth/email-already-exists"
      ) {
        throw errorCreacion;
      }

      cuenta = await adminAuth.getUserByEmail(
        persona.mail
      );
    }
  }

  if (cuenta.disabled) {
    throw new ErrorRegistro(
      403,
      "No fue posible habilitar el registro."
    );
  }

  await verificarPassword(
    persona.mail,
    persona.password,
    cuenta.uid
  );

  return cuenta;
}

function validarIdentidad(
  persona,
  uid,
  perfilesDocumento,
  perfilesCuenta
) {
  for (const documento of perfilesDocumento.docs) {
    const perfil = documento.data();

    if (perfil.uid !== uid) {
      throw new ErrorRegistro(
        409,
        "No fue posible vincular el documento con la cuenta."
      );
    }
  }

  for (const documento of perfilesCuenta.docs) {
    const perfil = documento.data();

    if (
      perfil.tipo_documento !== persona.tipo_documento ||
      perfil.nro_documento !== persona.nro_documento
    ) {
      throw new ErrorRegistro(
        409,
        "Los datos del documento no coinciden con la cuenta."
      );
    }
  }
}

async function registrarPersona(persona, cuenta) {
  const personas = db.collection("persona_tcake");

  const aliasRef = db
    .collection("alias_tcake")
    .doc(persona.alias);

  const perfilRef = db
    .collection("perfiles_vigentes_tcake")
    .doc(
      `${persona.tipo_documento}_${persona.nro_documento}_${ROL_CONSUMIDOR}`
    );

  const contadorRef = db
    .collection("contadores_tcake")
    .doc("persona_tcake");

  const rolRef = db
    .collection("roles_tcake")
    .doc(String(ROL_CONSUMIDOR));

  const sexoRef = db
    .collection("sexo_tcake")
    .doc(persona.sexo);

  const documentoRef = db
    .collection("tipo_documento_tcake")
    .doc(persona.tipo_documento);

  return await db.runTransaction(async (transaction) => {
    const [
      alias,
      perfil,
      contador,
      rol,
      sexo,
      documento,
    ] = await transaction.getAll(
      aliasRef,
      perfilRef,
      contadorRef,
      rolRef,
      sexoRef,
      documentoRef
    );

    if (alias.exists || perfil.exists) {
      throw new ErrorRegistro(
        409,
        "El alias o el perfil solicitado no está disponible."
      );
    }

    if (!rol.exists || !sexo.exists || !documento.exists) {
      throw new ErrorRegistro(
        400,
        "Las referencias del registro no son válidas."
      );
    }

    validarDocumento(persona, documento.data());

    const perfilesDocumento = await transaction.get(
      personas.where(
        "nro_documento",
        "==",
        persona.nro_documento
      )
    );

    const perfilesCuenta = await transaction.get(
      personas.where("uid", "==", cuenta.uid)
    );

    const documentosCoincidentes = {
      docs: perfilesDocumento.docs.filter(
        (documento) =>
          documento.data().tipo_documento ===
          persona.tipo_documento
      ),
    };

    validarIdentidad(
      persona,
      cuenta.uid,
      documentosCoincidentes,
      perfilesCuenta
    );

    if (!contador.exists) {
      throw new Error(
        "No existe el contador de personas."
      );
    }

    const ultimoCodigo = contador.data().ultimo_codigo;

    if (
      !Number.isSafeInteger(ultimoCodigo) ||
      ultimoCodigo < 0 ||
      ultimoCodigo >= Number.MAX_SAFE_INTEGER
    ) {
      throw new Error(
        "Contador de personas inconsistente."
      );
    }

    const codigoPer = ultimoCodigo + 1;

    const personaRef = personas.doc(String(codigoPer));

    const personaExistente = await transaction.get(
      personaRef
    );

    if (personaExistente.exists) {
      throw new Error(
        "El código de persona ya existe."
      );
    }

    transaction.create(personaRef, {
      codigo_per: codigoPer,
      tipo_documento: persona.tipo_documento,
      nro_documento: persona.nro_documento,
      nombre: persona.nombre,
      apellido: persona.apellido,
      sexo: persona.sexo,
      alias: persona.alias,
      fec_nac: persona.fec_nac,
      mail: persona.mail,
      telefono: persona.telefono,
      codigo_rol: ROL_CONSUMIDOR,
      estado: 0,
      fec_desde: obtenerFechaActual(),
      fec_hasta: null,
      uid: cuenta.uid,
    });

    transaction.create(aliasRef, {
      codigo_per: codigoPer,
    });

    transaction.create(perfilRef, {
      codigo_per: codigoPer,
    });

    transaction.update(contadorRef, {
      ultimo_codigo: codigoPer,
    });

    return codigoPer;
  });
}

export async function handler(event) {
  if (process.env.NETLIFY_DEV !== "true") {
    return responder(503, {
      error: "El registro no se encuentra habilitado temporalmente."
    });
  }

  if (event.httpMethod !== "POST") {
    return responder(405, {
      error: "Método no permitido.",
    });
  }

  const authorization =
    event.headers?.authorization ||
    event.headers?.Authorization ||
    "";

  if (authorization) {
    return responder(403, {
      error: "Debe cerrar su sesión antes de registrarse.",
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

  try {
    const persona = normalizarDatos(datos);

    validarDatos(persona);

    const documentoRef = db
      .collection("tipo_documento_tcake")
      .doc(persona.tipo_documento);

    const sexoRef = db
      .collection("sexo_tcake")
      .doc(persona.sexo);

    const [documento, sexo] = await Promise.all([
      documentoRef.get(),
      sexoRef.get(),
    ]);

    if (!documento.exists || !sexo.exists) {
      throw new ErrorRegistro(
        400,
        "Los datos seleccionados no son válidos."
      );
    }

    persona.nro_documento = validarDocumento(
      persona,
      documento.data()
    );

    const [alias, perfil] = await Promise.all([
      db
        .collection("alias_tcake")
        .doc(persona.alias)
        .get(),

      db
        .collection("perfiles_vigentes_tcake")
        .doc(
          `${persona.tipo_documento}_${persona.nro_documento}_${ROL_CONSUMIDOR}`
        )
        .get(),
    ]);

    if (alias.exists || perfil.exists) {
      throw new ErrorRegistro(
        409,
        "El alias o el perfil solicitado no está disponible."
      );
    }

    const cuenta = await obtenerCuenta(persona);

    const codigoPer = await registrarPersona(
      persona,
      cuenta
    );

    return responder(201, {
      mensaje: "Registro realizado correctamente.",
      codigo_per: codigoPer,
    });
  } catch (error) {
    if (error instanceof ErrorRegistro) {
      return responder(error.status, {
        error: error.message,
      });
    }

    console.error(
      "Error durante el registro:",
      error.code || error.name
    );

    return responder(500, {
      error: "No fue posible completar el registro.",
    });
  }
}