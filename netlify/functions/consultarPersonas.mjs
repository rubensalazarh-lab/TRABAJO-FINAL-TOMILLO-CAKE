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

function normalizar(valor) {
  return String(valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function coincide(persona, tipo, dato) {
  const valor = normalizar(dato);

  switch (tipo) {
    case "codigo":
      return persona.codigo_per === Number(dato);

    case "documento":
      return normalizar(persona.nro_documento) === valor;

    case "nombre":
      return normalizar(
        `${persona.apellido} ${persona.nombre}`
      ).includes(valor) ||
        normalizar(
          `${persona.nombre} ${persona.apellido}`
        ).includes(valor);

    case "alias":
      return normalizar(persona.alias).includes(valor);

    case "mail":
      return normalizar(persona.mail).includes(valor);

    default:
      return false;
  }
}

function obtenerPersona(
  documento,
  roles,
  sexos,
  tiposDocumento
) {
  const persona = documento.data();

  return {
    codigo_per: persona.codigo_per,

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
    alias: persona.alias,

    codigo_rol: persona.codigo_rol,

    descripcion_rol:
      roles.get(persona.codigo_rol) ?? "",

    estado: persona.estado,
    fec_desde: persona.fec_desde,
    fec_hasta: persona.fec_hasta ?? null,
    uid: persona.uid,
  };
}

export async function handler(event) {
  if (event.httpMethod !== "POST") {
    return responder(405, {
      mensaje: "Método no permitido.",
    });
  }

  const autorizacion =
    event.headers.authorization ??
    event.headers.Authorization ??
    "";

  if (!autorizacion.startsWith("Bearer ")) {
    return responder(401, {
      mensaje: "Sesión no válida.",
    });
  }

  let token;

  try {
    token = await adminAuth.verifyIdToken(
      autorizacion.slice(7),
      true
    );
  } catch {
    return responder(401, {
      mensaje: "Sesión no válida.",
    });
  }

  if (
    !Number.isSafeInteger(token.codigo_per) ||
    token.codigo_per <= 0
  ) {
    return responder(403, {
      mensaje: "Perfil no autorizado.",
    });
  }

  try {
    const perfilDocumento = await db
      .collection("persona_tcake")
      .doc(String(token.codigo_per))
      .get();

    const perfil = perfilDocumento.data();

    if (
      !perfilDocumento.exists ||
      perfil.uid !== token.uid ||
      perfil.estado !== 0 ||
      !ROLES_AUTORIZADOS.includes(perfil.codigo_rol)
    ) {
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

    const coleccion = db.collection("persona_tcake");

    let documentos = [];

    // Consulta del reporte principal por códigos.

    if (solicitud.modo === "codigos") {
      if (
        !Array.isArray(solicitud.codigos) ||
        solicitud.codigos.some(
          (codigo) =>
            !Number.isSafeInteger(codigo) ||
            codigo <= 0
        )
      ) {
        return responder(400, {
          mensaje: "Los códigos ingresados no son válidos.",
        });
      }

      const codigos = [...new Set(solicitud.codigos)];

      if (codigos.length === 0) {
        return responder(200, {
          personas: [],
        });
      }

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

    // Consulta desde el buscador de personas.

    } else if (solicitud.modo === "buscador") {
      const { tipo, dato, soloVigentes } = solicitud;

      if (
        !TIPOS_BUSQUEDA.includes(tipo) ||
        typeof dato !== "string" ||
        !dato.trim() ||
        (tipo !== "codigo" && dato.trim().length < 2) ||
        typeof soloVigentes !== "boolean"
      ) {
        return responder(400, {
          mensaje: "Los criterios de búsqueda no son válidos.",
        });
      }

      if (tipo === "codigo") {
        const codigo = Number(dato);

        if (
          !/^\d+$/.test(dato) ||
          !Number.isSafeInteger(codigo) ||
          codigo <= 0
        ) {
          return responder(400, {
            mensaje: "Código de persona inválido.",
          });
        }

        const documento = await coleccion
          .doc(String(codigo))
          .get();

        documentos = documento.exists
          ? [documento]
          : [];

      } else {
        const consulta = soloVigentes
          ? coleccion.where("estado", "==", 0)
          : coleccion;

        const resultado = await consulta.get();

        documentos = resultado.docs;
      }

      documentos = documentos.filter((documento) => {
        const persona = documento.data();

        return (
          (!soloVigentes || persona.estado === 0) &&
          coincide(persona, tipo, dato)
        );
      });

    } else {
      return responder(400, {
        mensaje: "Modo de consulta inválido.",
      });
    }

    // Recuperación del catálogo de roles.

    const documentosRoles = await db
      .collection("roles_tcake")
      .get();

    const roles = new Map(
      documentosRoles.docs.map((documento) => {
        const rol = documento.data();

        return [
          rol.codigo_rol,
          rol.descripcion,
        ];
      })
    );

    // Respuesta cuando no existen resultados.

    if (documentos.length === 0) {
      return responder(200, {
        personas: [],
      });
    }

    // Recuperación de los catálogos de sexo
    // y tipos de documento.

    const [
      catalogoSexos,
      catalogoDocumentos,
    ] = await Promise.all([
      db.collection("sexo_tcake").get(),
      db.collection("tipo_documento_tcake").get(),
    ]);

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
            tipo.codigo_tipo_documento ?? documento.id
          ),
          tipo.descripcion,
        ];
      })
    );

    // Preparación del resultado de la consulta.

    const personas = documentos
      .map((documento) =>
        obtenerPersona(
          documento,
          roles,
          sexos,
          tiposDocumento
        )
      )
      .sort(
        (a, b) => a.codigo_per - b.codigo_per
      );

    return responder(200, {
      personas,
    });

  } catch (error) {
    console.error(
      "Error en consulta de personas:",
      error
    );

    return responder(500, {
      mensaje: "No fue posible consultar las personas.",
    });
  }
}