import { db } from "../config/firebaseAdmin.mjs";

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

export async function handler(event) {
  if (event.httpMethod !== "GET") {
    return responder(405, {
      error: "Método no permitido.",
    });
  }

  try {
    const [documentosSnapshot, sexosSnapshot] =
      await Promise.all([
        db
          .collection("tipo_documento_tcake")
          .where("estado", "==", 0)
          .get(),

        db.collection("sexo_tcake").get(),
      ]);

    const tiposDocumento = documentosSnapshot.docs
      .map((documento) => {
        const datos = documento.data();

        return {
          codigo_tipo_documento:
            datos.codigo_tipo_documento,
          descripcion: datos.descripcion,
          longitud_minima: datos.longitud_minima,
          longitud_maxima: datos.longitud_maxima,
          mascara: datos.mascara,
          solo_numerico: datos.solo_numerico,
          digito_verificador: datos.digito_verificador,
        };
      })
      .sort((a, b) =>
        a.descripcion.localeCompare(b.descripcion, "es")
      );

    const sexos = sexosSnapshot.docs
      .map((documento) => {
        const datos = documento.data();

        return {
          codigo_sexo: datos.codigo_sexo,
          descripcion: datos.descripcion,
        };
      })
      .sort((a, b) =>
        a.descripcion.localeCompare(b.descripcion, "es")
      );

    return responder(200, {
      tiposDocumento,
      sexos,
    });
  } catch (error) {
    console.error(
      "Error recuperando catálogos:",
      error.code || error.name
    );

    return responder(500, {
      error: "No fue posible recuperar los catálogos.",
    });
  }
}