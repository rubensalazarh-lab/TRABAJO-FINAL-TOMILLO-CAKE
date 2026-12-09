import {
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Header from "./Header";
import Nav from "./Nav";
import Footer from "./Footer";

import Inicio from "../Inicio";
import Productos from "../Productos";
import Tarjeta from "../Tarjeta";
import Carrito from "../Carrito";

import Administracion from "../administracion/Administracion";

import { useAuth } from "../../context/useAuth";

function AccesoAdministracion() {
  const {
    autenticado,
    perfil,
    cargando,
  } = useAuth();

  if (cargando) {
    return (
      <p role="status">
        Verificando permisos de acceso...
      </p>
    );
  }

  const puedeAdministrar =
    autenticado &&
    [0, 1, 2].includes(perfil?.codigo_rol);

  if (!puedeAdministrar) {
    return <Navigate to="/" replace />;
  }

  return <Administracion />;
}

function Layout() {
  return (
    <>
      <Header />

      <Nav />

      <main>
        <Routes>
          <Route
            path="/"
            element={<Inicio />}
          />

          <Route
            path="/productos"
            element={<Productos />}
          />

          <Route
            path="/producto/:id"
            element={<Tarjeta />}
          />

          <Route
            path="/carrito"
            element={<Carrito />}
          />

          <Route
            path="/administracion"
            element={<AccesoAdministracion />}
          />
        </Routes>
      </main>

      <Footer />
    </>
  );
}

export default Layout;