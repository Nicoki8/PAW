import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import api, { pesanError } from "@/api";
import Field from "@/Field";

export default function Login() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [pesan, setPesan] = useState("");
  const ubah = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const masuk = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) return setPesan("Email dan password wajib diisi");
    try {
      const { data } = await api.post("/auth/login", form);
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.data));
      navigate(state?.dari || "/");
    } catch (err) {
      setPesan(pesanError(err));
    }
  };

  return (
    <form onSubmit={masuk} noValidate>
      <h1>Masuk</h1>
      {state?.info && <p role="status">{state.info}</p>}
      <Field label="Email" type="email" name="email" value={form.email} onChange={ubah} />
      <Field label="Password" type="password" name="password" value={form.password} onChange={ubah} />
      {pesan && <p className="error" role="alert">{pesan}</p>}
      <button>Masuk</button>
    </form>
  );
}
