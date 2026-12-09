import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useCart } from "../context/useCart";
import estilo from "./Tarjeta.module.css";
import "./Productos.css";

// Obtener el identificador desde la ruta.

function Tarjeta() {
  const { id } = useParams();

  return (
    <DetalleProducto
      key={id}
      id={id}
    />
  );
}

// Administrar el detalle del producto seleccionado.

function DetalleProducto({ id }) {

  const {
    carrito,
    addToCart,
    restarCantidad,
    eliminarProducto
  } = useCart();

  const [producto, setProducto] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const [
    confirmarEliminacion,
    setConfirmarEliminacion
  ] = useState(false);

  // Cargar el detalle del producto.

  useEffect(() => {

    const controlador = new AbortController();

    async function cargarProducto() {
      try {

        const respuesta = await fetch("/Productos.json", {
          signal: controlador.signal
        });

        if (!respuesta.ok) {
          throw new Error(
            "No se pudo cargar el catálogo"
          );
        }

        const productos = await respuesta.json();

        if (!Array.isArray(productos)) {
          throw new Error("El catálogo no es válido");
        }

        const encontrado = productos.find(
          (item) => String(item.id) === id
        );

        if (!encontrado) {
          throw new Error("Producto no encontrado");
        }

        if (!controlador.signal.aborted) {
          setProducto(encontrado);
        }

      } catch (error) {

        if (
          error.name !== "AbortError" &&
          !controlador.signal.aborted
        ) {
          setError(error.message);
        }

      } finally {

        if (!controlador.signal.aborted) {
          setCargando(false);
        }

      }
    }

    cargarProducto();

    return () => controlador.abort();

  }, [id]);

  // Obtener la cantidad real desde CartContext.

  const productoEnCarrito = carrito.find(
    (item) => String(item.id) === id
  );

  const cantidad = productoEnCarrito?.cantidad ?? 0;

  // Agregar o incrementar unidades.

  function aumentarCantidad() {
    if (!producto || confirmarEliminacion) {
      return;
    }

    addToCart(producto, 1);
  }

  // Disminuir unidades.

  function disminuirCantidad() {
    if (
      !producto ||
      cantidad === 0 ||
      confirmarEliminacion
    ) {
      return;
    }

    if (cantidad > 1) {
      restarCantidad(producto.id);
      return;
    }

    // Si queda una unidad, solicitar confirmación.

    if (cantidad === 1) {
      setConfirmarEliminacion(true);
    }
  }

  // Cancelar la eliminación.

  function cancelarEliminacion() {
    setConfirmarEliminacion(false);
  }

  // Confirmar la eliminación del producto.

  function ejecutarEliminacion() {
    if (!producto || !confirmarEliminacion) {
      return;
    }

    eliminarProducto(producto.id);
    setConfirmarEliminacion(false);
  }

  // Estados de carga y error.

  if (cargando) {
    return <p>Cargando detalle del producto...</p>;
  }

  if (error) {
    return (
      <section className={estilo["detalle-producto"]}>
        <p role="alert">{error}</p>

        <Link to="/productos">
          Volver a productos
        </Link>
      </section>
    );
  }

  if (!producto) {
    return <p>Producto no disponible.</p>;
  }

  // Presentación del precio.

  const tienePrecio =
    producto.precio !== null &&
    producto.precio !== undefined &&
    producto.precio !== "" &&
    Number.isFinite(Number(producto.precio));

  const precioFormateado = tienePrecio
    ? Number(producto.precio).toLocaleString("es-AR", {
        style: "currency",
        currency: "ARS"
      })
    : "Precio a consultar";

  // Vista detallada del producto.

  return (
    <section className={estilo["detalle-producto"]}>

      <div className={estilo["detalle-contenido"]}>

        <img
          src={producto.imagen}
          alt={producto.nombre}
          className={estilo["detalle-imagen"]}
        />

        <div className={estilo["detalle-informacion"]}>

          <h2>{producto.nombre}</h2>

          <p>{producto.descripcion}</p>

          <p className={estilo["detalle-precio"]}>
            {precioFormateado}
          </p>

          {/* Controles compartidos con el catálogo */}

          <div className="producto-selector">

            <button
              type="button"
              onClick={disminuirCantidad}
              disabled={
                cantidad === 0 ||
                confirmarEliminacion
              }
              aria-label="Quitar una unidad del carrito"
            >
              −
            </button>

            <span aria-live="polite">
              {cantidad}
            </span>

            <button
              type="button"
              onClick={aumentarCantidad}
              disabled={confirmarEliminacion}
              aria-label="Agregar una unidad al carrito"
            >
              +
            </button>

          </div>

          <p className={estilo["cantidad-descripcion"]}>
            Unidades en el carrito
          </p>

          {/* Confirmación compartida con el catálogo */}

          {confirmarEliminacion && (
            <div
              className="producto-confirmacion"
              role="group"
              aria-label="Confirmar eliminación"
            >

              <h4>Confirmar eliminación</h4>

              <p>
                ¿Deseás eliminar {producto.nombre}
                {" "}del carrito?
              </p>

              <p>
                Se eliminarán todas las unidades
                de este producto.
              </p>

              <div
                className="producto-confirmacion-acciones"
              >

                <button
                  type="button"
                  className="producto-cancelar"
                  onClick={cancelarEliminacion}
                >
                  Cancelar
                </button>

                <button
                  type="button"
                  className="producto-confirmar"
                  onClick={ejecutarEliminacion}
                >
                  Sí, eliminar
                </button>

              </div>

            </div>
          )}

          <Link
            to="/productos"
            className="carrito-enlace"
          >
            Volver a productos
          </Link>

        </div>

      </div>

    </section>
  );
}

export default Tarjeta;
