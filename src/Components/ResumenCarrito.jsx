
import { useState } from "react";
import { Link } from "react-router-dom";
import { useCart } from "../context/useCart";
import "./Productos.css";

function ResumenCarrito() {

  // Suscripción directa al contexto global.

  const {
    carrito,
    cantidadTotal,
    vaciarCarrito
  } = useCart();

  // Cantidad de productos diferentes.

  const productosDiferentes = carrito.length;

  // Estado de confirmación del vaciado.

  const [
    confirmarVaciado,
    setConfirmarVaciado
  ] = useState(false);

  function solicitarVaciado() {
    if (carrito.length > 0) {
      setConfirmarVaciado(true);
    }
  }

  function cancelarVaciado() {
    setConfirmarVaciado(false);
  }

  function ejecutarVaciado() {
    if (!confirmarVaciado) {
      return;
    }

    vaciarCarrito();
    setConfirmarVaciado(false);
  }

  // No mostrar el resumen si el carrito está vacío.

  if (carrito.length === 0) {
    return null;
  }

  return (
    <div className="carrito-resumen">

      <h3>Resumen del carrito</h3>

      <p>
        <span>Productos diferentes: </span>
        <span translate="no" aria-live="polite">
          {productosDiferentes}
        </span>
      </p>

      <p>
        <span>Total de unidades: </span>
        <span translate="no" aria-live="polite">
          {cantidadTotal}
        </span>
      </p>

      <hr />

      <button
        type="button"
        className="producto-eliminar"
        onClick={solicitarVaciado}
        disabled={confirmarVaciado}
      >
        Vaciar carrito
      </button>

      {confirmarVaciado && (

        <div
          className="producto-confirmacion"
          role="group"
          aria-label="Confirmar vaciado del carrito"
        >

          <h4>Confirmar eliminación</h4>

          <p>
            ¿Deseás vaciar completamente el carrito?
          </p>

          <p>
            Se eliminarán todos los productos
            y sus unidades.
          </p>

          <p>
            <span>Productos diferentes: </span>
            <span translate="no">
              {productosDiferentes}
            </span>
          </p>

          <p>
            <span>Total de unidades: </span>
            <span translate="no">
              {cantidadTotal}
            </span>
          </p>

          <div
            className="producto-confirmacion-acciones"
          >

            <button
              type="button"
              className="producto-cancelar"
              onClick={cancelarVaciado}
            >
              Cancelar
            </button>

            <button
              type="button"
              className="producto-confirmar"
              onClick={ejecutarVaciado}
            >
              Sí, vaciar carrito
            </button>

          </div>

        </div>

      )}

      <div>

        <Link
          to="/productos"
          className="carrito-enlace"
        >
          Ver productos
        </Link>

      </div>

    </div>
  );
}

export default ResumenCarrito;