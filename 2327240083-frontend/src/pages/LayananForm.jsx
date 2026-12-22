import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api, { pesanError } from "@/api";
import Field from "@/Field";

const kosong = { namaLayanan: "", kategori: "", durasiMenit: "", harga: "", tersedia: true, stafTersedia: [] };

export default function LayananForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(kosong);
  const [terapis, setTerapis] = useState([]);
  useEffect(() => {
    api.get("/terapis").then((r) => setTerapis(r.data.data)).catch((e) => setPesan(pesanError(e)));
  }, []);
  const [errors, setErrors] = useState({});
  const [pesan, setPesan] = useState("");

  useEffect(() => {
    setForm(kosong);
    if (!id) return;
    api.get(`/salon-services/${id}`)
      .then(({ data }) => setForm(data))
      .catch((e) => setPesan(pesanError(e)));
  }, [id]);

  const pilihStaf = (t) =>
    setForm((f) => ({
      ...f,
      stafTersedia: f.stafTersedia.some((s) => s.namaStaf === t.nama)
        ? f.stafTersedia.filter((s) => s.namaStaf !== t.nama)
        : [...f.stafTersedia, { namaStaf: t.nama, spesialisasi: t.spesialisasi }]
    }));

  const ubah = (e) => {
    const { name, value, type, checked } = e.target;
    const [induk, anak] = name.split(".");
    const nilai = type === "checkbox" ? checked : value;
    setForm((f) => (anak ? { ...f, [induk]: { ...f[induk], [anak]: nilai } } : { ...f, [induk]: nilai }));
  };

  const validasi = () => {
    const e = {};
    if (form.namaLayanan.trim().length < 3) e.namaLayanan = "Minimal 3 karakter";
    if (!form.kategori) e.kategori = "Pilih kategori";
    if (!(Number(form.durasiMenit) > 0)) e.durasiMenit = "Harus lebih dari 0";
    if (!(Number(form.harga) > 0)) e.harga = "Harus lebih dari 0";
    if (!form.stafTersedia.length) e.staf = "Pilih minimal satu staf";
    return e;
  };

  const simpan = async (event) => {
    event.preventDefault();
    const e = validasi();
    setErrors(e);
    if (Object.keys(e).length) return;
    const { namaLayanan, kategori, durasiMenit, harga, tersedia, stafTersedia } = form;
    const body = {
      namaLayanan: namaLayanan.trim(), kategori, tersedia,
      durasiMenit: Number(durasiMenit), harga: Number(harga),
      stafTersedia
    };
    try {
      if (id) await api.put(`/salon-services/${id}`, body);
      else await api.post("/salon-services", body);
      navigate("/");
    } catch (err) {
      setPesan(pesanError(err));
    }
  };

  return (
    <form onSubmit={simpan} noValidate>
      <h1>{id ? "Ubah layanan" : "Tambah layanan"}</h1>
      <Field label="Nama layanan" name="namaLayanan" value={form.namaLayanan} onChange={ubah} error={errors.namaLayanan} />
      <label>
        Kategori
        <select name="kategori" value={form.kategori} onChange={ubah}>
          <option value="">Pilih kategori</option>
          <option value="rambut">Rambut</option>
          <option value="wajah">Wajah</option>
          <option value="kuku">Kuku</option>
        </select>
        {errors.kategori && <small className="error">{errors.kategori}</small>}
      </label>
      <Field label="Durasi (menit)" type="number" name="durasiMenit" value={form.durasiMenit} onChange={ubah} error={errors.durasiMenit} />
      <Field label="Harga (Rp)" type="number" name="harga" value={form.harga} onChange={ubah} error={errors.harga} />
      <fieldset>
        <legend>Staf dan spesialisasi</legend>
        {terapis.map((t) => {
          const aktif = form.stafTersedia.some((x) => x.namaStaf === t.nama);
          return (
            <button type="button" key={t._id} className="chip" aria-pressed={aktif} onClick={() => pilihStaf(t)}>
              {t.nama}, {t.spesialisasi}
            </button>
          );
        })}
        {errors.staf && <small className="error">{errors.staf}</small>}
      </fieldset>
      <label className="check">
        <input type="checkbox" name="tersedia" checked={form.tersedia} onChange={ubah} /> Layanan tersedia
      </label>
      {pesan && <p className="error" role="alert">{pesan}</p>}
      <button>Simpan layanan</button>
    </form>
  );
}
