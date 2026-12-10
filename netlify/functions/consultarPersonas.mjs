import { adminAuth, db } from "../config/firebaseAdmin.mjs";

const ROLES_AUTORIZADOS = [0, 1, 2];

const TIPOS_BUSQUEDA = [
  "codigo",
  "documento",
  "nombre",
  "alias",
  "mail",
];

function responder(statusCode, datos) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
    body: JSON.stringify(datos),
  };
}

function codigoValido(codigo) {
  return Number.isSafeInteger(codigo) && codigo > 0;
}

function vigente(registro) {
  return (
    registro.estado === 0 &&
    registro.fec_hasta === null
  );
}

function normalizar(valor) {
  return String(valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function coincide(persona, perfil, tipo, dato) {
  const valor = normalizar(dato);

  switch (tipo) {
    case "codigo":
      return persona.codigo_per === Number(dato);

    case "documento":
      return (
        normalizar(persona.nro_documento) === valor
      );

    case "nombre":
      return (
        normalizar(
          `${persona.apellido} ${persona.nombre}`
        ).includes(valor) ||
        normalizar(
          `${persona.nombre} ${persona.apellido}`
        ).includes(valor)
      );

    case "alias":
      return normalizar(perfil.alias).includes(valor);

    case "mail":
      return normalizar(persona.mail).includes(valor);

    default:
      return false;
  }
}

async function validarPermisos(token) {
  const codigoPer = token.codigo_per;
  const codigoPerfil = token.codigo_perfil;

  if (
    !codigoValido(codigoPer) ||
    !codigoValido(codigoPerfil)
  ) {
    return false;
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
    return false;
  }

  const persona = personaDoc.data();
  const perfil = perfilDoc.data();

  return (
    persona.codigo_per === codigoPer &&
    vigente(persona) &&
    perfil.codigo_per === codigoPer &&
    perfil.codigo_perfil === codigoPerfil &&
    perfil.uid === token.uid &&
    vigente(perfil) &&
    ROLES_AUTORIZADOS.includes(perfil.codigo_rol)
  );
}

async function obtenerPersonasPorCodigos(codigos) {
  const coleccion = db.collection("persona_tcake");

  const documentos = [];

  for (
    let inicio = 0;
    inicio < codigos.length;
    inicio += 100
  ) {
    const referencias = codigos
      .slice(inicio, inicio + 100)
      .map((codigo) =>
        coleccion.doc(String(codigo))
      );

    const encontrados = await db.getAll(
      ...referencias
    );

    documentos.push(
      ...encontrados.filter(
        (documento) => documento.exists
      )
    );
  }

  return documentos.map(
    (documento) => documento.data()
  );
}

async function obtenerPerfilesPorCodigos(codigos) {
  const perfiles = [];

  const codigosUnicos = [...new Set(codigos)];

  for (
    let inicio = 0;
    inicio < codigosUnicos.length;
    inicio += 30
  ) {
    const grupo = codigosUnicos.slice(
      inicio,
      inicio + 30
    );

    const resultado = await db
      .collection("perfiles_tcake")
      .where("codigo_per", "in", grupo)
      .get();

    perfiles.push(
      ...resultado.docs.map(
        (documento) => documento.data()
      )
    );
  }

  return perfiles;
}

function obtenerRegistro(
  persona,
  perfil,
  roles,
  sexos,
  tiposDocumento
) {
  return {
    codigo_per: persona.codigo_per,

    codigo_perfil: perfil.codigo_perfil,

    tipo_documento: persona.tipo_documento,

    descripcion_tipo_documento:
      tiposDocumento.get(
        String(persona.tipo_documento)
      ) ?? "",

    nro_documento: persona.nro_documento,

    apellido: persona.apellido,

    nombre: persona.nombre,

    fec_nac: persona.fec_nac,

    sexo: persona.sexo,

    descripcion_sexo:
      sexos.get(String(persona.sexo)) ?? "",

    mail: persona.mail,

    telefono: persona.telefono,

    alias: perfil.alias,

    codigo_rol: perfil.codigo_rol,

    descripcion_rol:
      roles.get(perfil.codigo_rol) ?? "",

    estado: perfil.estado,

    fec_desde: perfil.fec_desde,

    fec_hasta: perfil.fec_hasta ?? null,

    uid: perfil.uid,
  };
}

export async function handler(event) {
  if (event.httpMethod !== "POST") {
    return responder(405, {
      mensaje: "Método no permitido.",
    });
  }

  const autorizacion =
    event.headers?.authorization ??
    event.headers?.Authorization ??
    "";

  if (!autorizacion.startsWith("Bearer ")) {
    return responder(401, {
      mensaje: "Sesión no válida.",
    });
  }

  let token;

  try {
    token = await adminAuth.verifyIdToken(
      autorizacion.slice(7).trim(),
      true
    );
  } catch {
    return responder(401, {
      mensaje: "Sesión no válida.",
    });
  }

  try {
    const autorizado = await validarPermisos(token);

    if (!autorizado) {
      return responder(403, {
        mensaje: "No tenés permisos para esta consulta.",
      });
    }

    let solicitud;

    try {
      solicitud = JSON.parse(event.body || "{}");
    } catch {
      return responder(400, {
        mensaje: "Solicitud inválida.",
      });
    }

    if (
      !solicitud ||
      typeof solicitud !== "object" ||
      Array.isArray(solicitud)
    ) {
      return responder(400, {
        mensaje: "Solicitud inválida.",
      });
    }

    let personas = [];
    let perfiles = [];

    // Consulta del reporte principal por códigos.

    if (solicitud.modo === "codigos") {
      if (
        !Array.isArray(solicitud.codigos) ||
        solicitud.codigos.some(
          (codigo) => !codigoValido(codigo)
        )
      ) {
        return responder(400, {
          mensaje:
            "Los códigos ingresados no son válidos.",
        });
      }

      const codigos = [
        ...new Set(solicitud.codigos),
      ];

      if (codigos.length === 0) {
        return responder(200, {
          personas: [],
        });
      }

      personas = await obtenerPersonasPorCodigos(
        codigos
      );

      perfiles = await obtenerPerfilesPorCodigos(
        personas.map(
          (persona) => persona.codigo_per
        )
      );

    // Consulta desde el buscador de personas.

    } else if (solicitud.modo === "buscador") {
      const {
        tipo,
        dato,
        soloVigentes,
      } = solicitud;

      if (
        !TIPOS_BUSQUEDA.includes(tipo) ||
        typeof dato !== "string" ||
        !dato.trim() ||
        (
          tipo !== "codigo" &&
          dato.trim().length < 2
        ) ||
        typeof soloVigentes !== "boolean"
      ) {
        return responder(400, {
          mensaje:
            "Los criterios de búsqueda no son válidos.",
        });
      }

      const valor = dato.trim();

      if (tipo === "codigo") {
        const codigo = Number(valor);

        if (
          !/^\d+$/.test(valor) ||
          !codigoValido(codigo)
        ) {
          return responder(400, {
            mensaje: "Código de persona inválido.",
          });
        }

        personas = await obtenerPersonasPorCodigos([
          codigo,
        ]);
      } else {
        const coleccion = db.collection(
          "persona_tcake"
        );

        const consulta = soloVigentes
          ? coleccion.where("estado", "==", 0)
          : coleccion;

        const resultado = await consulta.get();

        personas = resultado.docs.map(
          (documento) => documento.data()
        );
      }

      if (soloVigentes) {
        personas = personas.filter(vigente);
      }

      // Los criterios personales se evalúan antes
      // de recuperar los perfiles correspondientes.

      if (tipo !== "alias") {
        personas = personas.filter((persona) =>
          coincide(persona, {}, tipo, valor)
        );
      }

      perfiles = await obtenerPerfilesPorCodigos(
        personas.map(
          (persona) => persona.codigo_per
        )
      );

      if (soloVigentes) {
        perfiles = perfiles.filter(vigente);
      }

      // El alias pertenece al perfil.

      if (tipo === "alias") {
        perfiles = perfiles.filter((perfil) =>
          normalizar(perfil.alias).includes(
            normalizar(valor)
          )
        );
      }
    } else {
      return responder(400, {
        mensaje: "Modo de consulta inválido.",
      });
    }

    // Respuesta cuando no existen resultados.

    if (
      personas.length === 0 ||
      perfiles.length === 0
    ) {
      return responder(200, {
        personas: [],
      });
    }

    // Recuperación de los catálogos.

    const [
      catalogoRoles,
      catalogoSexos,
      catalogoDocumentos,
    ] = await Promise.all([
      db.collection("roles_tcake").get(),
      db.collection("sexo_tcake").get(),
      db.collection("tipo_documento_tcake").get(),
    ]);

    const roles = new Map(
      catalogoRoles.docs.map((documento) => {
        const rol = documento.data();

        return [
          rol.codigo_rol,
          rol.descripcion,
        ];
      })
    );

    const sexos = new Map(
      catalogoSexos.docs.map((documento) => {
        const sexo = documento.data();

        return [
          String(
            sexo.codigo_sexo ?? documento.id
          ),
          sexo.descripcion,
        ];
      })
    );

    const tiposDocumento = new Map(
      catalogoDocumentos.docs.map((documento) => {
        const tipo = documento.data();

        return [
          String(
            tipo.codigo_tipo_documento ??
              documento.id
          ),
          tipo.descripcion,
        ];
      })
    );

    // Relación entre personas y perfiles.

    const personasPorCodigo = new Map(
      personas.map((persona) => [
        persona.codigo_per,
        persona,
      ])
    );

    const registros = perfiles
      .filter((perfil) =>
        personasPorCodigo.has(perfil.codigo_per)
      )
      .map((perfil) => {
        const persona = personasPorCodigo.get(
          perfil.codigo_per
        );

        return obtenerRegistro(
          persona,
          perfil,
          roles,
          sexos,
          tiposDocumento
        );
      })
      .sort(
        (a, b) =>
          a.codigo_per - b.codigo_per ||
          a.codigo_perfil - b.codigo_perfil
      );

    return responder(200, {
      personas: registros,
    });
  } catch (error) {
    console.error(
      "Error en consulta de personas:",
      error.code || error.name
    );

    return responder(500, {
      mensaje: "No fue posible consultar las personas.",
    });
  }
}