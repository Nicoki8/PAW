import { useEffect, useState } from "react";
import api, { getUser, pesanError } from "@/api";
import Field from "@/Field";

const kosong = { nama: "", spesialisasi: "", harga: "", layananIds: [] };

export default function Terapis() {
  const [daftar, setDaftar] = useState([]);
  const [layanan, setLayanan] = useState([]);
  const [form, setForm] = useState(kosong);
  const [pesan, setPesan] = useState("");
  const admin = getUser()?.role === "admin";
  const gagal = (e) => setPesan(pesanError(e));

  const muat = () => {
    api.get("/terapis").then((r) => setDaftar(r.data.data)).catch(gagal);
    api.get("/salon-services", { params: { limit: 100 } }).then((r) => setLayanan(r.data.data)).catch(gagal);
  };
  useEffect(muat, []);

  const milik = (nama) => layanan.filter((l) => l.stafTersedia.some((s) => s.namaStaf === nama));
  const ubah = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const pilih = (id) => setForm({
    ...form,
    layananIds: form.layananIds.includes(id) ? form.layananIds.filter((x) => x !== id) : [...form.layananIds, id]
  });
  const edit = (t) => {
    setForm({ ...t, layananIds: milik(t.nama).map((l) => l._id) });
    setPesan("");
    window.scrollTo(0, 0);
  };

  const simpan = async (e) => {
    e.preventDefault();
    if (!form.nama.trim() || !form.spesialisasi.trim() || !(Number(form.harga) > 0))
      return setPesan("Isi nama, spesialisasi, dan harga lebih dari 0");
    if (!form.layananIds.length) return setPesan("Pilih minimal satu layanan");
    try {
      if (form._id) await api.put(`/terapis/${form._id}`, form);
      else await api.post("/terapis", form);
      setForm(kosong);
      setPesan("Terapis disimpan");
      muat();
    } catch (err) {
      gagal(err);
    }
  };

  const hapus = async (t) => {
    if (!window.confirm(`Hapus terapis ${t.nama}?`)) return;
    try {
      await api.delete(`/terapis/${t._id}`);
      setForm(kosong);
      setPesan(`${t.nama} dihapus`);
      muat();
    } catch (err) {
      gagal(err);
    }
  };

  return (
    <>
      <h1>Terapis</h1>
      {admin && (
        <form onSubmit={simpan} noValidate>
          <h2>{form._id ? "Ubah terapis" : "Tambah terapis"}</h2>
          <Field label="Nama" name="nama" value={form.nama} onChange={ubah} />
          <Field label="Spesialisasi" name="spesialisasi" value={form.spesialisasi} onChange={ubah} />
          <Field label="Harga (Rp)" type="number" name="harga" value={form.harga} onChange={ubah} />
          <fieldset>
            <legend>Layanan yang ditangani</legend>
            {layanan.map((l) => (
              <button type="button" key={l._id} className="chip" aria-pressed={form.layananIds.includes(l._id)} onClick={() => pilih(l._id)}>
                {l.namaLayanan}
              </button>
            ))}
          </fieldset>
          <button>Simpan terapis</button>
          {form._id && <button type="button" className="link" onClick={() => setForm(kosong)}>Batal</button>}
        </form>
      )}
      {pesan && <p role="status">{pesan}</p>}
      <ul className="menu">
        {daftar.map((t) => (
          <li key={t._id}>
            <div className="row">
              <h2>{t.nama}</h2><span className="dots" />
              <strong>Rp{t.harga.toLocaleString("id-ID")}</strong>
            </div>
            <p>{t.spesialisasi}. Layanan: {milik(t.nama).map((l) => l.namaLayanan).join(", ") || "belum ada"}</p>
            {admin && (
              <>
                <button type="button" className="link" onClick={() => edit(t)}>Ubah</button>{" "}
                <button type="button" className="link danger" onClick={() => hapus(t)}>Hapus</button>
              </>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
