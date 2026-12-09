import { Link } from "react-router-dom";
import { useCart } from "../context/useCart";
import Item from "./Item";
import ResumenCarrito from "./ResumenCarrito";
import "./Productos.css";

function Carrito() {

  // Obtener los productos del estado global.

  const { carrito } = useCart();

  return (
    <section className="productos-seccion">

      <h2>Carrito de compras</h2>

      {carrito.length === 0 ? (

        <div className="carrito-vacio">

          <p>Carrito de compras vacío</p>

          <Link
            to="/productos"
            className="carrito-enlace"
          >
            Ver productos
          </Link>

        </div>

      ) : (

        <>

          {/* Lista de productos del carrito */}

          <div className="lista-productos">

            {carrito.map((producto) => (

              <Item
                key={producto.id}
                producto={producto}
                modo="carrito"
              />

            ))}

          </div>

          {/* Componente independiente del resumen */}

          <ResumenCarrito />

        </>

      )}

    </section>
  );
}

export default Carrito;