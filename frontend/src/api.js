import axios from "axios";

export const api = axios.create({
  baseURL: "http://127.0.0.1:8000", // your Django backend
   withCredentials: true,
  timeout: 0,
});

// optional: if you use CSRF/session later
// api.defaults.withCredentials = true;