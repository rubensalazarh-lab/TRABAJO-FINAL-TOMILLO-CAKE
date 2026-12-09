import { BrowserRouter } from "react-router-dom";

import { AuthProvider } from "./context/AuthProvider";
import { CartProvider } from "./context/CartProvider";

import Layout from "./Components/layouts/Layout";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <Layout />
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;

