import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import LoginPage from "./pages/LoginPage";
import CatalogPage from "./pages/CatalogPage";
import ProductDetailPage from "./pages/ProductDetailPage";
import PublicCatalogPage from "./pages/PublicCatalogPage";
import PublicProductDetailPage from "./pages/PublicProductDetailPage";
import CartPage from "./pages/CartPage";
import CheckoutPage from "./pages/CheckoutPage";
import ProtectedRoute from "./components/ProtectedRoute";
import OrdersDashboardPage from "./pages/OrdersDashboardPage";
import CategoriesPage from "./pages/CategoriesPage";
import ProductsAdminPage from "./pages/ProductsAdminPage";
import ClientLoginPage from "./pages/ClientLoginPage";
import ClientRegisterPage from "./pages/ClientRegisterPage";
import MyOrdersPage from "./pages/MyOrdersPage";
import ClientsAdminPage from "./pages/ClientsAdminPage";
import SettingsPage from "./pages/SettingsPage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        {/* Tienda pública, sin login */}
        <Route path="/tienda/:slug/catalogo" element={<PublicCatalogPage />} />
        <Route
          path="/tienda/:slug/producto/:id"
          element={<PublicProductDetailPage />}
        />
        <Route path="/tienda/:slug/carrito" element={<CartPage />} />
        <Route path="/tienda/:slug/checkout" element={<CheckoutPage />} />
        <Route
          path="/tienda/:slug/cuenta/login"
          element={<ClientLoginPage />}
        />
        <Route
          path="/tienda/:slug/cuenta/registro"
          element={<ClientRegisterPage />}
        />
        <Route path="/tienda/:slug/mis-pedidos" element={<MyOrdersPage />} />

        {/* Panel del staff, requiere login */}
        <Route element={<ProtectedRoute />}>
          <Route path="/catalogo" element={<CatalogPage />} />
          <Route path="/producto/:id" element={<ProductDetailPage />} />
          <Route path="/pedidos" element={<OrdersDashboardPage />} />
          <Route path="/categorias" element={<CategoriesPage />} />
          <Route path="/productos" element={<ProductsAdminPage />} />
          <Route path="/clientes" element={<ClientsAdminPage />} />
          <Route path="/configuracion" element={<SettingsPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
