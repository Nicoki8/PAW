const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString("hex");

const User = mongoose.model("User", new mongoose.Schema({
  nama: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  alamat: { jalan: String, kota: { type: String, required: true }, kodePos: String },
  role: { type: String, enum: ["user", "admin"], default: "user" }
}));

const kirim = (res, code, message, data = null) =>
  res.status(code).json({ status: code < 400 ? "success" : "error", message, data });

const router = express.Router();

router.post("/register", async (req, res) => {
  try {
    const { nama, email, password, alamat } = req.body || {};
    if (!nama || !email || !alamat?.kota || typeof password !== "string" || password.length < 6)
      return kirim(res, 400, "Nama, email, kota, dan password (min. 6 karakter) wajib diisi");
    // role sengaja tidak diambil dari body agar tidak bisa mendaftar sebagai admin
    await User.create({ nama, email, alamat, password: await bcrypt.hash(password, 10) });
    kirim(res, 201, "Registrasi berhasil");
  } catch (e) {
    kirim(res, 400, e.code === 11000 ? "Email sudah terdaftar" : e.message);
  }
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body || {};
  const user = await User.findOne({ email: String(email).toLowerCase() });
  if (!user || !(await bcrypt.compare(String(password), user.password)))
    return kirim(res, 401, "Email atau password salah");
  const data = { id: user.id, nama: user.nama, role: user.role };
  res.json({ status: "success", token: jwt.sign(data, SECRET, { expiresIn: "2h" }), data });
});

const wajibLogin = (req, res, next) => {
  try {
    req.user = jwt.verify((req.headers.authorization || "").replace("Bearer ", ""), SECRET);
    next();
  } catch {
    kirim(res, 401, "Silakan login terlebih dahulu");
  }
};

const khususAdmin = (req, res, next) =>
  req.user.role === "admin" ? next() : kirim(res, 403, "Hanya admin yang boleh melakukan ini");

const seedAdmin = async () => {
  const email = process.env.ADMIN_EMAIL || "admin@salon.com";
  if (await User.exists({ email })) return;
  await User.create({
    nama: "Admin Salon", email, role: "admin", alamat: { kota: "Palembang" },
    password: await bcrypt.hash(process.env.ADMIN_PASSWORD || "admin123", 10)
  });
};

module.exports = { router, wajibLogin, khususAdmin, seedAdmin };
