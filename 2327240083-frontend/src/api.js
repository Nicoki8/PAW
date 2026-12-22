import axios from "axios";

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL });

// Kirim token di setiap request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Token kedaluwarsa/tidak valid: keluar lalu ke halaman login
api.interceptors.response.use(undefined, (error) => {
  if (error.response?.status === 401 && localStorage.getItem("token")) {
    localStorage.clear();
    window.location.assign("/login");
  }
  return Promise.reject(error);
});

export const pesanError = (e) => e.response?.data?.message || "Server tidak dapat dihubungi";
export const getUser = () => JSON.parse(localStorage.getItem("user") || "null");
export default api;
