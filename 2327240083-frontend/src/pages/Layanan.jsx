import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { getUser, pesanError } from "@/api";

export default function Layanan() {
  const [filter, setFilter] = useState({ kategori: "", sortBy: "createdAt", order: "desc", page: 1 });
  const [hasil, setHasil] = useState(null);
  const [pesan, setPesan] = useState("");
  const user = getUser();

  const muat = () =>
    api.get("/salon-services", { params: { ...filter, limit: 5 } })
      .then((res) => {
        // halaman jadi kosong setelah hapus: mundur satu halaman
        if (!res.data.data.length && filter.page > 1) setFilter({ ...filter, page: filter.page - 1 });
        else setHasil(res.data);
      })
      .catch((e) => setPesan(pesanError(e)));

  useEffect(() => { muat(); }, [filter]);

  const ubah = (e) => setFilter({ ...filter, [e.target.name]: e.target.value, page: 1 });

  const hapus = async (item) => {
    if (!window.confirm(`Hapus ${item.namaLayanan}?`)) return;
    try {
      await api.delete(`/salon-services/${item._id}`);
      setPesan(`${item.namaLayanan} dihapus`);
      muat();
    } catch (e) {
      setPesan(pesanError(e));
    }
  };

  return (
    <>
      <h1>Daftar layanan</h1>
      <div className="toolbar">
        <select name="kategori" aria-label="Kategori" value={filter.kategori} onChange={ubah}>
          <option value="">Semua kategori</option>
          <option value="rambut">Rambut</option>
          <option value="wajah">Wajah</option>
          <option value="kuku">Kuku</option>
        </select>
        <select name="sortBy" aria-label="Urut berdasarkan" value={filter.sortBy} onChange={ubah}>
          <option value="createdAt">Tanggal dibuat</option>
          <option value="harga">Harga</option>
          <option value="namaLayanan">Nama</option>
        </select>
        <select name="order" aria-label="Arah urutan" value={filter.order} onChange={ubah}>
          <option value="desc">Menurun</option>
          <option value="asc">Menaik</option>
        </select>
        {user?.role === "admin" && <Link className="button" to="/layanan/tambah">Tambah layanan</Link>}
      </div>
      {pesan && <p role="status">{pesan}</p>}
      {!hasil ? <p>Memuat…</p> : !hasil.data.length ? <p>Belum ada layanan pada kategori ini.</p> : (
        <>
          <ul className="menu">
            {hasil.data.map((s) => (
              <li key={s._id}>
                <div className="row">
                  <h2>{s.namaLayanan}</h2><span className="dots" />
                  <strong>Rp{s.harga.toLocaleString("id-ID")}</strong>
                </div>
                <p>
                  {s.kategori}, {s.durasiMenit} menit, {s.tersedia ? "tersedia" : "tidak tersedia"}.
                  {" "}Staf: {s.stafTersedia.map((x) => x.namaStaf).join(", ") || "belum ada"}
                </p>
                {user?.role === "admin" && <Link to={`/layanan/${s._id}/edit`}>Ubah</Link>}
                {user?.role !== "admin" && s.tersedia && <Link className="button" to={`/transaksi?layanan=${s._id}`}>Pilih layanan</Link>}
                {user?.role === "admin" && <button className="link danger" onClick={() => hapus(s)}>Hapus</button>}
              </li>
            ))}
          </ul>
          <div className="toolbar">
            <button disabled={filter.page <= 1} onClick={() => setFilter({ ...filter, page: filter.page - 1 })}>Sebelumnya</button>
            <span>Halaman {filter.page} dari {hasil.totalPages}</span>
            <button disabled={filter.page >= hasil.totalPages} onClick={() => setFilter({ ...filter, page: filter.page + 1 })}>Berikutnya</button>
          </div>
        </>
      )}
    </>
  );
}
