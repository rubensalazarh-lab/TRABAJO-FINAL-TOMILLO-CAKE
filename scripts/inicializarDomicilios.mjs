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

const domicilio = {
  codigo_per: 1,
  nro_domicilio: 1,
  direccion: "Calle de Prueba 100",
  piso_dpto: "PB A",
  referencia: "Domicilio de evaluacion",
  fec_desde: obtenerFechaActual(),
  fec_hasta: null,
};

async function inicializarDomicilios() {
  const personaRef = db
    .collection("persona_tcake")
    .doc("1");

  const domicilioRef = db
    .collection("domicilios_tcake")
    .doc("1_1");

  const contadorRef = db
    .collection("contadores_tcake")
    .doc("domicilios_tcake_1");

  await db.runTransaction(async (transaction) => {
    const [persona, existente, contador] =
      await transaction.getAll(
        personaRef,
        domicilioRef,
        contadorRef
      );

    if (!persona.exists) {
      throw new Error("La persona no existe.");
    }

    if (
      persona.data().estado !== 0 ||
      persona.data().fec_hasta !== null
    ) {
      throw new Error("La persona no esta activa.");
    }

    if (existente.exists) {
      throw new Error("El domicilio ya existe.");
    }

    if (contador.exists) {
      throw new Error(
        "El contador de domicilios ya fue inicializado."
      );
    }

    transaction.create(domicilioRef, domicilio);

    transaction.create(contadorRef, {
      ultimo_codigo: 1,
    });
  });

  console.log("Domicilio creado correctamente.");
  console.log("Codigo de persona: 1");
  console.log("Numero de domicilio: 1");
  console.log("ID del documento: 1_1");
  console.log("Contador de domicilios: 1");
}

try {
  await inicializarDomicilios();
} catch (error) {
  console.error("Error:", error.message);
  process.exitCode = 1;
} finally {
  await deleteApp(app);
}