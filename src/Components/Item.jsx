import { useState } from "react";
import { Link } from "react-router-dom";
import { useCart } from "../context/useCart";
import IndicadorCarrito from "./IndicadorCarrito";

function Item({ producto, modo = "catalogo" }) {
  const {
    carrito,
    addToCart,
    sumarCantidad,
    restarCantidad,
    eliminarProducto
  } = useCart();

  const [confirmarEliminacion, setConfirmarEliminacion] =
    useState(false);

  const productoEnCarrito = carrito.find(
    (item) => item.id === producto.id
  );

  const cantidad = productoEnCarrito?.cantidad ?? 0;

  const esCarrito = modo === "carrito";

  const tienePrecio =
    producto.precio !== null &&
    producto.precio !== undefined &&
    producto.precio !== "" &&
    Number.isFinite(Number(producto.precio));

  const precio = tienePrecio
    ? Number(producto.precio)
    : null;

  const formatoPrecio = (valor) =>
    valor.toLocaleString("es-AR", {
      style: "currency",
      currency: "ARS"
    });

  // Incrementar o agregar un producto.
  function aumentarCantidad() {
    if (confirmarEliminacion) {
      return;
    }

    if (esCarrito) {
      sumarCantidad(producto.id);
    } else {
      addToCart(producto, 1);
    }
  }

  // Decrementar según la modalidad.
  function disminuirCantidad() {
    if (cantidad === 0 || confirmarEliminacion) {
      return;
    }

    if (cantidad > 1) {
      restarCantidad(producto.id);
      return;
    }

    // En el catálogo, pasar de 1 a 0
    // requiere confirmar la eliminación.
    if (!esCarrito && cantidad === 1) {
      setConfirmarEliminacion(true);
    }
  }

  // Solicitar eliminación desde el carrito.
  function solicitarEliminacion() {
    if (cantidad > 0) {
      setConfirmarEliminacion(true);
    }
  }

  // Cancelar sin modificar la cantidad.
  function cancelarEliminacion() {
    setConfirmarEliminacion(false);
  }

  // Eliminar únicamente después de confirmar.
  function ejecutarEliminacion() {
    if (!confirmarEliminacion) {
      return;
    }

    eliminarProducto(producto.id);
    setConfirmarEliminacion(false);
  }

  // El límite del botón menos depende de la vista.
  const bloquearDecremento =
    confirmarEliminacion ||
    (esCarrito ? cantidad <= 1 : cantidad === 0);

  return (
    <article className="producto-item">
      <Link
        to={`/producto/${producto.id}`}
        aria-label={`Ver detalle de ${producto.nombre}`}
        className="producto-enlace"
      >
        <img
          src={producto.imagen}
          alt={producto.nombre}
          className="producto-imagen"
        />

        <h3>{producto.nombre}</h3>
      </Link>

      <p className="producto-precio">
        {esCarrito && "Precio unitario: "}

        {precio !== null
          ? formatoPrecio(precio)
          : "Precio a consultar"}
      </p>

      <div className="producto-indicador">
        <IndicadorCarrito cantidad={cantidad} />
      </div>

      <div className="producto-controles">
        <div className="producto-selector">
          <button
            type="button"
            onClick={disminuirCantidad}
            disabled={bloquearDecremento}
            aria-label={`Restar una unidad de ${producto.nombre}`}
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
            aria-label={`Sumar una unidad de ${producto.nombre}`}
          >
            +
          </button>
        </div>

        {esCarrito && (
          <>
            <p className="producto-subtotal">
              Subtotal:{" "}
              {precio !== null
                ? formatoPrecio(precio * cantidad)
                : "A consultar"}
            </p>

            {!confirmarEliminacion && (
              <button
                type="button"
                className="producto-eliminar"
                onClick={solicitarEliminacion}
              >
                Eliminar
              </button>
            )}
          </>
        )}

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

            <div className="producto-confirmacion-acciones">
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
      </div>
    </article>
  );
}

export default Item;