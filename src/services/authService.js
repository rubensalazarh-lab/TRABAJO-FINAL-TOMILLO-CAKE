import {
  signInWithCustomToken,
  signOut,
} from "firebase/auth";

import { auth } from "../config/firebase";

export async function iniciarSesion(
  mail,
  alias,
  password
) {
  const respuesta = await fetch(
    "/.netlify/functions/login",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        mail,
        alias,
        password,
      }),
    }
  );

  const datos = await respuesta.json().catch(() => {
    throw new Error(
      "El servidor no devolvió una respuesta válida."
    );
  });

  if (!respuesta.ok) {
    throw new Error(
      datos.error || "No fue posible iniciar sesión."
    );
  }

  const credencial = await signInWithCustomToken(
    auth,
    datos.token
  );

  return {
    usuario: credencial.user,
    perfil: datos.perfil,
  };
}

export async function obtenerPerfilSesion(usuario) {
  if (!usuario) {
    return null;
  }

  const token = await usuario.getIdToken();

  const respuesta = await fetch(
    "/.netlify/functions/session",
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    }
  );

  const datos = await respuesta.json().catch(() => {
    throw new Error(
      "El servidor no devolvió una respuesta válida."
    );
  });

  if (!respuesta.ok) {
    const error = new Error(
      datos.error || "No fue posible recuperar la sesión."
    );

    error.status = respuesta.status;

    throw error;
  }

  return datos.perfil;
}

export async function cerrarSesion() {
  await signOut(auth);
}