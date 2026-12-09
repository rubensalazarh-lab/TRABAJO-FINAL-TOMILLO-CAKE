import {
  initializeApp,
  applicationDefault,
  deleteApp,
} from "firebase-admin/app";

import { getFirestore } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";
import process from "node:process";

const app = initializeApp({
  credential: applicationDefault(),
  projectId: "tomillo-cake",
});

const db = getFirestore(app);
const auth = getAuth(app);

const uid = "bef7gYsICXQguwpPNfsalNPhzgL2";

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

const administrador = {
  tipo_documento: "96",
  nro_documento: "00000000",
  nombre: "Administrador",
  apellido: "Evaluacion",
  sexo: "H",
  alias: "admin",
  fec_nac: "1990-01-01",
  mail: "admin@gmail.com",
  telefono: "0000000000",
  codigo_rol: 1,
  estado: 0,
  fec_desde: obtenerFechaActual(),
  fec_hasta: null,
  uid,
};

async function inicializarPersonas() {
  const usuario = await auth.getUser(uid);

  if (
    usuario.email !== administrador.mail ||
    usuario.disabled
  ) {
    throw new Error(
      "La cuenta de Authentication no coincide o esta deshabilitada."
    );
  }

  const contadorRef = db
    .collection("contadores_tcake")
    .doc("persona_tcake");

  const personaRef = db
    .collection("persona_tcake")
    .doc("1");

  const rolRef = db
    .collection("roles_tcake")
    .doc("1");

  const sexoRef = db
    .collection("sexo_tcake")
    .doc("H");

  const documentoRef = db
    .collection("tipo_documento_tcake")
    .doc("96");

  const aliasRef = db
    .collection("alias_tcake")
    .doc(administrador.alias);

  const perfilRef = db
    .collection("perfiles_vigentes_tcake")
    .doc("96_00000000_1");

  const resultado = await db.runTransaction(
    async (transaction) => {
      const [
        contador,
        persona,
        rol,
        sexo,
        documento,
        alias,
        perfil,
      ] = await transaction.getAll(
        contadorRef,
        personaRef,
        rolRef,
        sexoRef,
        documentoRef,
        aliasRef,
        perfilRef
      );

      if (persona.exists) {
        throw new Error(
          "El codigo de persona 1 ya existe. No se modificaron datos."
        );
      }

      if (!contador.exists) {
        throw new Error("No existe el contador de personas.");
      }

      if (contador.data().ultimo_codigo !== 0) {
        throw new Error("El contador no se encuentra en cero.");
      }

      if (!rol.exists || !sexo.exists || !documento.exists) {
        throw new Error("Existen referencias invalidas.");
      }

      if (documento.data().estado !== 0) {
        throw new Error("El tipo de documento no esta activo.");
      }

      if (alias.exists) {
        throw new Error("El alias ya se encuentra registrado.");
      }

      if (perfil.exists) {
        throw new Error("Ya existe un perfil vigente.");
      }

      const codigo_per = contador.data().ultimo_codigo + 1;

      transaction.create(personaRef, {
        codigo_per,
        ...administrador,
      });

      transaction.create(aliasRef, {
        codigo_per,
      });

      transaction.create(perfilRef, {
        codigo_per,
      });

      transaction.update(contadorRef, {
        ultimo_codigo: codigo_per,
      });

      return codigo_per;
    }
  );

  console.log("Administrador creado correctamente.");
  console.log("Codigo de persona:", resultado);
  console.log("Alias:", administrador.alias);
  console.log("Rol: ADMINISTRADOR");
  console.log("Estado: ACTIVO");
  console.log("Contador actualizado:", resultado);
}

try {
  await inicializarPersonas();
} catch (error) {
  console.error("Error:", error.message);
  process.exitCode = 1;
} finally {
  await deleteApp(app);
}