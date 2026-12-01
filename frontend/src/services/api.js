import axios from "axios";

const baseURL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV
    ? "http://localhost:5000/api"
    : "");

if (!baseURL) {
  throw new Error(
    "VITE_API_URL is missing. Configure the backend API URL."
  );
}

const api = axios.create({
  baseURL: baseURL.replace(/\/+$/, ""),

  headers: {
    "Content-Type": "application/json",
  },

  timeout: 60000,
});

api.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem(
      "careflow_token"
    );

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },

  (error) => Promise.reject(error)
);

export default api;