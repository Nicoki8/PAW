const express = require("express");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

const cors = require("cors");
const { router: authRouter, wajibLogin, khususAdmin, seedAdmin } = require("./auth");

const app = express();
app.use(cors());
app.use(express.json());
app.use("/auth", authRouter);

// -----------------------------------------------------------------------------
// 1. KONEKSI KE MONGODB MEMORY SERVER (AUTO-START)
// -----------------------------------------------------------------------------
const startMemoryServer = async () => {
  try {
    // Pakai MONGO_URI bila ada (data permanen), jika tidak pakai Memory Server
    const mongoUri = process.env.MONGO_URI || (await MongoMemoryServer.create()).getUri();
    await mongoose.connect(mongoUri);
    console.log("Terhubung ke MongoDB Memory Server");
    await seedDatabase();
    await seedTerapis();
    await seedAdmin();
  } catch (err) {
    console.error("Koneksi MongoDB gagal:", err);
  }
};

// -----------------------------------------------------------------------------
// 2. SCHEMA & MODEL (EMBEDDING & REFERENCING)
// -----------------------------------------------------------------------------
const StafSchema = new mongoose.Schema({
  namaStaf: { type: String, required: true },
  spesialisasi: { type: String, required: true }
});

const SalonServiceSchema = new mongoose.Schema(
  {
    namaLayanan: { type: String, required: true },
    kategori: { type: String, required: true },
    durasiMenit: { type: Number, required: true },
    harga: { type: Number, required: true },
    tersedia: { type: Boolean, default: true },
    stafTersedia: [StafSchema] // <-- EMBEDDING
  },
  { timestamps: true }
);

const TransaksiPelangganSchema = new mongoose.Schema(
  {
    namaPelanggan: { type: String, required: true },
    tanggal: { type: Date, default: Date.now },
    userId: String,
    noTelepon: { type: String, required: true },
    email: { type: String, required: true },
    // disalin saat transaksi agar nota lama tidak berubah bila harga diubah
    namaLayanan: String,
    hargaLayanan: Number,
    namaStaf: { type: String, required: true },
    hargaTerapis: Number,
    total: Number,
    layananId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SalonService", // <-- REFERENCING
      required: true
    }
  },
  { timestamps: true }
);

const SalonService = mongoose.model("SalonService", SalonServiceSchema);
const TransaksiPelanggan = mongoose.model("TransaksiPelanggan", TransaksiPelangganSchema);

const Terapis = mongoose.model("Terapis", new mongoose.Schema({
  nama: String, spesialisasi: String, harga: Number
}));

const seedTerapis = async () => {
  if (await Terapis.countDocuments()) return;
  await Terapis.insertMany([
    { nama: "Siti", spesialisasi: "Hair Specialist", harga: 25000 },
    { nama: "Budi", spesialisasi: "Skincare Specialist", harga: 30000 },
    { nama: "Rina", spesialisasi: "Nail Artist", harga: 20000 },
    { nama: "Dewi", spesialisasi: "Hair Specialist", harga: 35000 },
    { nama: "Ayu", spesialisasi: "Skincare Specialist", harga: 40000 }
  ]);
};

// Seeding Data Awal
const seedDatabase = async () => {
  const count = await SalonService.countDocuments();
  if (count === 0) {
    await SalonService.insertMany([
      {
        namaLayanan: "Creambath",
        kategori: "rambut",
        durasiMenit: 60,
        harga: 85000,
        tersedia: true,
        stafTersedia: [{ namaStaf: "Siti", spesialisasi: "Hair Specialist" }]
      },
      {
        namaLayanan: "Facial Mask",
        kategori: "wajah",
        durasiMenit: 45,
        harga: 100000,
        tersedia: true,
        stafTersedia: [{ namaStaf: "Budi", spesialisasi: "Skincare Specialist" }]
      },
      {
        namaLayanan: "Manicure",
        kategori: "kuku",
        durasiMenit: 30,
        harga: 50000,
        tersedia: false,
        stafTersedia: [{ namaStaf: "Rina", spesialisasi: "Nail Artist" }]
      }
    ]);
    console.log("Data awal berhasil di-seed ke MongoDB");
  }
};

// -----------------------------------------------------------------------------
// 3. ENDPOINT API
// -----------------------------------------------------------------------------
app.get("/", (req, res) => {
  res.json({
    nama: "Nico Ramadhan Wijaya",
    nim: "2327240083",
    topik: "Salon",
    nomorTopik: 4,
    database: "MongoDB Memory Server",
    endpoints: [
      "GET /salon-services",
      "GET /salon-services/:id",
      "POST /salon-services",
      "PUT /salon-services/:id",
      "DELETE /salon-services/:id",
      "POST /transaksi",
      "GET /transaksi"
    ]
  });
});

// GET /salon-services (Filtering, Pagination, Sorting, Projection)
app.get("/salon-services", async (req, res) => {
  try {
    const { kategori, minHarga, maxHarga, page = 1, limit = 5, sortBy = "createdAt", order = "desc", fields } = req.query;

    const query = {};
    if (kategori) query.kategori = { $regex: kategori, $options: "i" };
    if (minHarga || maxHarga) {
      query.harga = {};
      if (minHarga) query.harga.$gte = Number(minHarga);
      if (maxHarga) query.harga.$lte = Number(maxHarga);
    }

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const sortOptions = {};
    sortOptions[sortBy] = order === "asc" ? 1 : -1;

    let projection = "";
    if (fields) projection = fields.split(",").join(" ");

    const data = await SalonService.find(query).select(projection).sort(sortOptions).skip(skip).limit(limitNum);
    const totalData = await SalonService.countDocuments(query);

    res.json({
      status: "success",
      page: pageNum,
      limit: limitNum,
      totalData,
      totalPages: Math.ceil(totalData / limitNum),
      data
    });
  } catch (error) {
    res.status(500).json({ status: "error", message: error.message, data: null });
  }
});

// GET /salon-services/:id
app.get("/salon-services/:id", async (req, res) => {
  try {
    const service = await SalonService.findById(req.params.id);
    if (!service) return res.status(404).json({ status: "error", message: "Data tidak ditemukan", data: null });
    res.json(service);
  } catch (error) {
    res.status(400).json({ status: "error", message: "ID tidak valid", data: null });
  }
});

// POST /salon-services (Embedding)
app.post("/salon-services", wajibLogin, khususAdmin, async (req, res) => {
  try {
    const { namaLayanan, kategori, durasiMenit, harga, tersedia, stafTersedia } = req.body;
    if (!namaLayanan || !kategori || durasiMenit === undefined || harga === undefined || tersedia === undefined) {
      return res.status(400).json({ status: "error", message: "Semua field wajib diisi", data: null });
    }
    const newService = await SalonService.create({ namaLayanan, kategori, durasiMenit, harga, tersedia, stafTersedia: stafTersedia || [] });
    res.status(201).json({ status: "success", message: "Data berhasil ditambahkan", data: newService });
  } catch (error) {
    res.status(400).json({ status: "error", message: error.message, data: null });
  }
});

// PUT /salon-services/:id
app.put("/salon-services/:id", wajibLogin, khususAdmin, async (req, res) => {
  try {
    const updatedService = await SalonService.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!updatedService) return res.status(404).json({ status: "error", message: "Data tidak ditemukan", data: null });
    res.status(200).json({ status: "success", message: "Data berhasil diubah", data: updatedService });
  } catch (error) {
    res.status(400).json({ status: "error", message: error.message, data: null });
  }
});

// DELETE /salon-services/:id
app.delete("/salon-services/:id", wajibLogin, khususAdmin, async (req, res) => {
  try {
    const deletedService = await SalonService.findByIdAndDelete(req.params.id);
    if (!deletedService) return res.status(404).json({ status: "error", message: "Data tidak ditemukan", data: null });
    res.status(200).json({ status: "success", message: "Data berhasil dihapus", data: null });
  } catch (error) {
    res.status(400).json({ status: "error", message: "ID tidak valid", data: null });
  }
});

app.get("/terapis", async (req, res) => {
  res.json({ status: "success", data: await Terapis.find().sort({ nama: 1 }) });
});

// CRUD terapis (khusus admin). Staf pada layanan (embedding) ikut disinkronkan.
const simpanTerapis = async (req, res) => {
  try {
    const nama = String(req.body.nama || "").trim();
    const spesialisasi = String(req.body.spesialisasi || "").trim();
    const harga = Number(req.body.harga);
    const layananIds = [].concat(req.body.layananIds || []);
    const salah = (code, message) => res.status(code).json({ status: "error", message, data: null });
    if (!nama || !spesialisasi || !(harga > 0)) return salah(400, "Nama, spesialisasi, dan harga wajib diisi");
    const lama = req.params.id ? await Terapis.findById(req.params.id) : null;
    if (req.params.id && !lama) return salah(404, "Terapis tidak ditemukan");
    const kembar = await Terapis.findOne({ nama });
    if (kembar && kembar.id !== lama?.id) return salah(400, "Nama terapis sudah dipakai");

    const terapis = lama || new Terapis();
    const namaLama = lama?.nama || nama;
    terapis.set({ nama, spesialisasi, harga });
    await terapis.save();
    await SalonService.updateMany({}, { $pull: { stafTersedia: { namaStaf: namaLama } } });
    await SalonService.updateMany({ _id: { $in: layananIds } }, { $push: { stafTersedia: { namaStaf: nama, spesialisasi } } });
    res.status(lama ? 200 : 201).json({ status: "success", data: terapis });
  } catch (error) {
    res.status(400).json({ status: "error", message: error.message, data: null });
  }
};
app.post("/terapis", wajibLogin, khususAdmin, simpanTerapis);
app.put("/terapis/:id", wajibLogin, khususAdmin, simpanTerapis);
app.delete("/terapis/:id", wajibLogin, khususAdmin, async (req, res) => {
  try {
    const terapis = await Terapis.findByIdAndDelete(req.params.id);
    if (!terapis) return res.status(404).json({ status: "error", message: "Terapis tidak ditemukan", data: null });
    await SalonService.updateMany({}, { $pull: { stafTersedia: { namaStaf: terapis.nama } } });
    res.json({ status: "success", data: null });
  } catch (error) {
    res.status(400).json({ status: "error", message: error.message, data: null });
  }
});

// POST /transaksi (Referencing). Harga dihitung di server, bukan dari browser.
app.post("/transaksi", wajibLogin, async (req, res) => {
  try {
    const { namaPelanggan, noTelepon, email, layananId, namaStaf } = req.body;
    const layanan = await SalonService.findById(layananId);
    if (!layanan || !layanan.tersedia || !layanan.stafTersedia.some((s) => s.namaStaf === namaStaf))
      return res.status(400).json({ status: "error", message: "Layanan atau staf tidak tersedia", data: null });
    const terapis = await Terapis.findOne({ nama: namaStaf });
    const hargaTerapis = terapis?.harga || 0;
    const transaksi = await TransaksiPelanggan.create({
      userId: req.user.id, namaPelanggan, noTelepon, email, layananId, namaStaf, hargaTerapis,
      namaLayanan: layanan.namaLayanan, hargaLayanan: layanan.harga, total: layanan.harga + hargaTerapis
    });
    res.status(201).json({ status: "success", data: transaksi });
  } catch (error) {
    res.status(400).json({ status: "error", message: error.message, data: null });
  }
});

// Admin melihat semua transaksi, user hanya miliknya
app.get("/transaksi", wajibLogin, async (req, res) => {
  const filter = req.user.role === "admin" ? {} : { userId: req.user.id };
  res.json({ status: "success", data: await TransaksiPelanggan.find(filter).sort({ createdAt: -1 }) });
});

app.use((req, res) => res.status(404).json({ status: "error", message: "Endpoint tidak ditemukan", data: null }));

// -----------------------------------------------------------------------------
// 4. JALANKAN SERVER & MONGODB MEMORY SERVER
// -----------------------------------------------------------------------------
const PORT = process.env.PORT || 3000;
startMemoryServer().then(() => {
  app.listen(PORT, () => console.log(`Server berjalan di http://localhost:${PORT}`));
});

module.exports = app;