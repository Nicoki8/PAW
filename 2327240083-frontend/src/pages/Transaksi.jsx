import { useEffect, useState } from "react";
import api, { pesanError } from "@/api";
import Field from "@/Field";

export default function Transaksi() {
  const [daftar, setDaftar] = useState([]);
  const [layanan, setLayanan] = useState([]);
  const [form, setForm] = useState({ namaPelanggan: "", layananId: "" });
  const [pesan, setPesan] = useState("");

  const muat = () => api.get("/transaksi").then((r) => setDaftar(r.data.data)).catch((e) => setPesan(pesanError(e)));
  useEffect(() => {
    muat();
    api.get("/salon-services", { params: { limit: 100 } })
      .then((r) => setLayanan(r.data.data)).catch((e) => setPesan(pesanError(e)));
  }, []);
  const ubah = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const simpan = async (e) => {
    e.preventDefault();
    if (!form.namaPelanggan.trim() || !form.layananId) return setPesan("Isi nama pelanggan dan pilih layanan");
    try {
      await api.post("/transaksi", form);
      setForm({ namaPelanggan: "", layananId: "" });
      setPesan("Transaksi disimpan");
      muat();
    } catch (err) {
      setPesan(pesanError(err));
    }
  };

  return (
    <>
      <form onSubmit={simpan} noValidate>
        <h1>Transaksi</h1>
        <Field label="Nama pelanggan" name="namaPelanggan" value={form.namaPelanggan} onChange={ubah} />
        <label>
          Layanan
          <select name="layananId" value={form.layananId} onChange={ubah}>
            <option value="">Pilih layanan</option>
            {layanan.map((s) => <option key={s._id} value={s._id}>{s.namaLayanan}</option>)}
          </select>
        </label>
        {pesan && <p role="status">{pesan}</p>}
        <button>Simpan transaksi</button>
      </form>
      <ul className="menu">
        {daftar.map((t) => (
          <li key={t._id}>
            {t.namaPelanggan}: {t.layananId?.namaLayanan || "layanan sudah dihapus"},{" "}
            {new Date(t.tanggal).toLocaleDateString("id-ID")}
          </li>
        ))}
      </ul>
    </>
  );
}
