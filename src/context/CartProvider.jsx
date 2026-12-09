import { useState } from "react";
import { CartContext } from "./CartContext";

export function CartProvider({ children }) {

  const [carrito, setCarrito] = useState([]);

  // Agregar un producto al carrito.

  function addToCart(producto, cantidad = 1) {

    if (
      !producto ||
      !Number.isInteger(cantidad) ||
      cantidad <= 0
    ) {
      return;
    }

    setCarrito((carritoAnterior) => {

      const productoExistente = carritoAnterior.find(
        (item) => item.id === producto.id
      );

      if (productoExistente) {

        return carritoAnterior.map((item) =>
          item.id === producto.id
            ? {
                ...item,
                cantidad: item.cantidad + cantidad
              }
            : item
        );

      }

      return [
        ...carritoAnterior,
        { ...producto, cantidad }
      ];

    });
  }

  // Incrementar la cantidad de un producto.

  function sumarCantidad(id) {

    setCarrito((carritoAnterior) =>
      carritoAnterior.map((item) =>
        item.id === id
          ? {
              ...item,
              cantidad: item.cantidad + 1
            }
          : item
      )
    );

  }

  // Decrementar sin permitir cantidades inferiores a uno.

  function restarCantidad(id) {

    setCarrito((carritoAnterior) =>
      carritoAnterior.map((item) =>
        item.id === id && item.cantidad > 1
          ? {
              ...item,
              cantidad: item.cantidad - 1
            }
          : item
      )
    );

  }

  // Eliminar completamente un producto del carrito.

  function eliminarProducto(id) {

    setCarrito((carritoAnterior) =>
      carritoAnterior.filter(
        (item) => item.id !== id
      )
    );

  }

  // Vaciar todos los productos del carrito.

  function vaciarCarrito() {
    setCarrito([]);
  }

  // Calcular la cantidad total de unidades.

  const cantidadTotal = carrito.reduce(
    (total, item) => total + item.cantidad,
    0
  );

  // Calcular el importe total del carrito.

  const totalPrecio = carrito.reduce(
    (total, item) =>
      total + (Number(item.precio) || 0) * item.cantidad,
    0
  );

  // Compartir el estado y las operaciones.

  return (
    <CartContext.Provider
      value={{
        carrito,
        addToCart,
        sumarCantidad,
        restarCantidad,
        eliminarProducto,
        vaciarCarrito,
        cantidadTotal,
        totalPrecio
      }}
    >
      {children}
    </CartContext.Provider>
  );
}