import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api, { getUser, pesanError } from "@/api";
import Field from "@/Field";

const rp = (n) => `Rp${(n || 0).toLocaleString("id-ID")}`;

export default function Transaksi() {
  const [query] = useSearchParams();
  const awal = { namaPelanggan: "", noTelepon: "", email: "", layananId: query.get("layanan") || "", namaStaf: "" };
  const [form, setForm] = useState(awal);
  const [layanan, setLayanan] = useState([]);
  const [terapis, setTerapis] = useState([]);
  const [daftar, setDaftar] = useState([]);
  const [nota, setNota] = useState(null);
  const [pesan, setPesan] = useState("");
  const gagal = (e) => setPesan(pesanError(e));
  const muat = () => api.get("/transaksi").then((r) => setDaftar(r.data.data)).catch(gagal);

  useEffect(() => {
    muat();
    api.get("/salon-services", { params: { limit: 100 } }).then((r) => setLayanan(r.data.data)).catch(gagal);
    api.get("/terapis").then((r) => setTerapis(r.data.data)).catch(gagal);
  }, []);

  const dipilih = layanan.find((s) => s._id === form.layananId);
  const tarif = (nama) => terapis.find((t) => t.nama === nama)?.harga || 0;
  const ubah = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value, ...(name === "layananId" && { namaStaf: "" }) });
  };

  const simpan = async (e) => {
    e.preventDefault();
    if (!form.namaPelanggan.trim() || !form.layananId || !form.namaStaf)
      return setPesan("Isi nama, pilih layanan, dan pilih staf");
    if (!/^0\d{9,13}$/.test(form.noTelepon)) return setPesan("No. telepon diawali 0, 10 sampai 14 angka");
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return setPesan("Format email tidak valid");
    try {
      const { data } = await api.post("/transaksi", form);
      setNota(data.data);
      setForm({ ...awal, layananId: "" });
      setPesan("");
      muat();
    } catch (err) {
      gagal(err);
    }
  };

  return (
    <>
      <form onSubmit={simpan} noValidate>
        <h1>Transaksi</h1>
        <Field label="Nama pelanggan" name="namaPelanggan" value={form.namaPelanggan} onChange={ubah} />
        <Field label="No. telepon" type="tel" name="noTelepon" value={form.noTelepon} onChange={ubah} />
        <Field label="Email" type="email" name="email" value={form.email} onChange={ubah} />
        <label>
          Layanan
          <select name="layananId" value={form.layananId} onChange={ubah}>
            <option value="">Pilih layanan</option>
            {layanan.filter((s) => s.tersedia).map((s) => <option key={s._id} value={s._id}>{s.namaLayanan}, {rp(s.harga)}</option>)}
          </select>
        </label>
        {dipilih && (
          <fieldset>
            <legend>Pilih staf</legend>
            {dipilih.stafTersedia.map((s) => (
              <button type="button" key={s.namaStaf} className="chip" aria-pressed={form.namaStaf === s.namaStaf}
                onClick={() => setForm({ ...form, namaStaf: s.namaStaf })}>
                {s.namaStaf}, +{rp(tarif(s.namaStaf))}
              </button>
            ))}
          </fieldset>
        )}
        {pesan && <p className="error" role="alert">{pesan}</p>}
        <button>Simpan transaksi</button>
      </form>

      {nota && (
        <section className="nota">
          <h2>Salon Nico</h2>
          <p>No. {nota._id.slice(-6).toUpperCase()}<br />{new Date(nota.tanggal).toLocaleString("id-ID")}</p>
          <p>{nota.namaPelanggan}<br />{nota.noTelepon}<br />{nota.email}</p>
          <hr />
          <p><span>{nota.namaLayanan}</span><span>{rp(nota.hargaLayanan)}</span></p>
          <p><span>Terapis {nota.namaStaf}</span><span>{rp(nota.hargaTerapis)}</span></p>
          <hr />
          <p><strong>Total</strong><strong>{rp(nota.total)}</strong></p>
          <p>Terima kasih</p>
          <button type="button" onClick={() => window.print()}>Cetak nota</button>
        </section>
      )}

      <h2>{getUser()?.role === "admin" ? "Semua transaksi" : "Riwayat saya"}</h2>
      <ul className="menu">
        {daftar.map((t) => (
          <li key={t._id}>
            {t.namaPelanggan}: {t.namaLayanan || "data lama"}, {t.namaStaf}, {rp(t.total)}{" "}
            <button type="button" className="link" onClick={() => setNota(t)}>Lihat nota</button>
          </li>
        ))}
      </ul>
    </>
  );
}
