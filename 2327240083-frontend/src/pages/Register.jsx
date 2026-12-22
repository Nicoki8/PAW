import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { pesanError } from "@/api";
import Field from "@/Field";

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ nama: "", email: "", password: "", konfirmasi: "", alamat: { jalan: "", kota: "", kodePos: "" } });
  const [errors, setErrors] = useState({});
  const [pesan, setPesan] = useState("");

  // name "alamat.kota" memperbarui state bersarang
  const ubah = (e) => {
    const { name, value } = e.target;
    const [induk, anak] = name.split(".");
    setForm((f) => (anak ? { ...f, [induk]: { ...f[induk], [anak]: value } } : { ...f, [induk]: value }));
  };

  const validasi = () => {
    const e = {};
    if (form.nama.trim().length < 3) e.nama = "Minimal 3 karakter";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = "Format email tidak valid";
    if (form.password.length < 6) e.password = "Minimal 6 karakter";
    if (form.konfirmasi !== form.password) e.konfirmasi = "Password tidak sama";
    if (!form.alamat.jalan.trim()) e.jalan = "Jalan wajib diisi";
    if (!form.alamat.kota.trim()) e.kota = "Kota wajib diisi";
    if (!/^\d{5}$/.test(form.alamat.kodePos)) e.kodePos = "Kode pos harus 5 angka";
    return e;
  };

  const daftar = async (event) => {
    event.preventDefault();
    const e = validasi();
    setErrors(e);
    if (Object.keys(e).length) return;
    const { konfirmasi, ...body } = form;
    try {
      await api.post("/auth/register", body);
      navigate("/login", { state: { info: "Registrasi berhasil, silakan masuk" } });
    } catch (err) {
      setPesan(pesanError(err));
    }
  };

  const input = (label, name, error, type = "text") => (
    <Field label={label} name={name} type={type} error={error} onChange={ubah}
      value={name.split(".").reduce((o, k) => o[k], form)} />
  );

  return (
    <form onSubmit={daftar} noValidate>
      <h1>Daftar akun</h1>
      {input("Nama", "nama", errors.nama)}
      {input("Email", "email", errors.email, "email")}
      {input("Password", "password", errors.password, "password")}
      {input("Ulangi password", "konfirmasi", errors.konfirmasi, "password")}
      {input("Jalan", "alamat.jalan", errors.jalan)}
      {input("Kota", "alamat.kota", errors.kota)}
      {input("Kode pos", "alamat.kodePos", errors.kodePos)}
      {pesan && <p className="error" role="alert">{pesan}</p>}
      <button>Daftar</button>
    </form>
  );
}
