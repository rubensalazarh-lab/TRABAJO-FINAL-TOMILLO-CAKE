import {
  initializeApp,
  applicationDefault,
  deleteApp,
} from "firebase-admin/app";

import { getFirestore } from "firebase-admin/firestore";
import process from "node:process";

const app = initializeApp({
  credential: applicationDefault(),
  projectId: "tomillo-cake",
});

const db = getFirestore(app);

const documentos = [
  {
    codigo_tipo_documento: "80",
    descripcion: "CUIT",
    longitud_minima: 11,
    longitud_maxima: 11,
    mascara: "XX-XXXXXXXX-X",
    solo_numerico: true,
    digito_verificador: true,
    estado: 0,
  },
  {
    codigo_tipo_documento: "86",
    descripcion: "CUIL",
    longitud_minima: 11,
    longitud_maxima: 11,
    mascara: "XX-XXXXXXXX-X",
    solo_numerico: true,
    digito_verificador: true,
    estado: 0,
  },
  {
    codigo_tipo_documento: "87",
    descripcion: "CDI",
    longitud_minima: 11,
    longitud_maxima: 11,
    mascara: "XX-XXXXXXXX-X",
    solo_numerico: true,
    digito_verificador: true,
    estado: 0,
  },
  {
    codigo_tipo_documento: "89",
    descripcion: "LIBRETA DE ENROLAMIENTO",
    longitud_minima: 1,
    longitud_maxima: 8,
    mascara: "",
    solo_numerico: true,
    digito_verificador: false,
    estado: 0,
  },
  {
    codigo_tipo_documento: "90",
    descripcion: "LIBRETA CIVICA",
    longitud_minima: 1,
    longitud_maxima: 8,
    mascara: "",
    solo_numerico: true,
    digito_verificador: false,
    estado: 0,
  },
  {
    codigo_tipo_documento: "96",
    descripcion: "DNI",
    longitud_minima: 7,
    longitud_maxima: 8,
    mascara: "XX.XXX.XXX",
    solo_numerico: true,
    digito_verificador: false,
    estado: 0,
  },
  {
    codigo_tipo_documento: "94",
    descripcion: "PASAPORTE",
    longitud_minima: 1,
    longitud_maxima: 15,
    mascara: "",
    solo_numerico: false,
    digito_verificador: false,
    estado: 0,
  },
];

async function inicializarDocumentos() {
  const coleccion = db.collection("tipo_documento_tcake");

  const resultados = await db.runTransaction(async (transaction) => {
    const referencias = documentos.map((documento) =>
      coleccion.doc(documento.codigo_tipo_documento)
    );

    const existentes = await transaction.getAll(...referencias);
    const resultados = [];

    documentos.forEach((documento, indice) => {
      if (existentes[indice].exists) {
        resultados.push(
          `EXISTENTE: ${documento.codigo_tipo_documento} - ${documento.descripcion}`
        );
      } else {
        transaction.create(referencias[indice], documento);

        resultados.push(
          `CREADO: ${documento.codigo_tipo_documento} - ${documento.descripcion}`
        );
      }
    });

    return resultados;
  });

  resultados.forEach((resultado) => console.log(resultado));

  console.log("Inicializacion completada correctamente.");
}

try {
  await inicializarDocumentos();
} catch (error) {
  console.error("Error durante la inicializacion:", error.message);
  process.exitCode = 1;
} finally {
  await deleteApp(app);
}