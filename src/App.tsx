import { Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import MobilePreview from "./pages/MobilePreview";
import Dashboard from "./pages/Dashboard";
import Produtos from "./pages/Produtos";
import Estoque from "./pages/Estoque";
import Compras from "./pages/Compras";
import Parceiros from "./pages/Parceiros";
import Vendas from "./pages/Vendas";
import Frota from "./pages/Frota";
import Usuarios from "./pages/Usuarios";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/mobile" element={<MobilePreview />} />
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/produtos" element={<Produtos />} />
        <Route path="/estoque" element={<Estoque />} />
        <Route path="/compras" element={<Compras />} />
        <Route path="/parceiros" element={<Parceiros />} />
        <Route path="/vendas" element={<Vendas />} />
        <Route path="/frota" element={<Frota />} />
        <Route path="/usuarios" element={<Usuarios />} />
      </Route>
    </Routes>
  );
}
