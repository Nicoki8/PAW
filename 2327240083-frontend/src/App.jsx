import { Routes, Route, Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { getUser } from "@/api";
import Layanan from "@/pages/Layanan";
import LayananForm from "@/pages/LayananForm";
import Transaksi from "@/pages/Transaksi";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import Terapis from "@/pages/Terapis";

function WajibLogin() {
  const location = useLocation();
  return getUser() ? <Outlet /> : <Navigate to="/login" replace state={{ dari: location.pathname }} />;
}

export default function App() {
  useLocation(); // render ulang menu saat pindah halaman
  const navigate = useNavigate();
  const user = getUser();
  const keluar = () => { localStorage.clear(); navigate("/login"); };

  return (
    <>
      <header>
        <Link to="/" className="brand">Salon Nico</Link>
        <nav>
          <NavLink to="/">Layanan</NavLink>
          <NavLink to="/terapis">Terapis</NavLink>
          {user ? (
            <>
              <NavLink to="/transaksi">Transaksi</NavLink>
              <button className="link" onClick={keluar}>Keluar ({user.nama})</button>
            </>
          ) : (
            <>
              <NavLink to="/login">Masuk</NavLink>
              <NavLink to="/register">Daftar</NavLink>
            </>
          )}
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Layanan />} />
          <Route path="/terapis" element={<Terapis />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route element={<WajibLogin />}>
            <Route path="/layanan/tambah" element={user?.role === "admin" ? <LayananForm /> : <Navigate to="/" />} />
            <Route path="/layanan/:id/edit" element={user?.role === "admin" ? <LayananForm /> : <Navigate to="/" />} />
            <Route path="/transaksi" element={<Transaksi />} />
          </Route>
          <Route path="*" element={<p>Halaman tidak ditemukan.</p>} />
        </Routes>
      </main>
    </>
  );
}
