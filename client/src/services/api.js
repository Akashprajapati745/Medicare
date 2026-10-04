import axios from "axios";

// All requests go to the Express API on the same origin (Vite proxies /api in
// development, Express serves the build in production). The session cookie set
// by express-session is sent automatically; no tokens or secrets live here.
const api = axios.create({
  baseURL: "/api",
  withCredentials: true,
  timeout: 30000
});

/**
 * Normalises every failure into an Error with a user-friendly message plus the
 * extra fields the server may send (status, code, redirect).
 * Backend internals are never shown: 5xx and network failures get generic text.
 */
api.interceptors.response.use(
  (res) => res,
  (error) => {
    const res = error.response;
    let message;

    if (!res) {
      message =
        error.code === "ECONNABORTED"
          ? "The request took too long. Please try again."
          : "Cannot reach the server. Check your internet connection and try again.";
    } else if (res.status >= 500) {
      message = res.data?.message || res.data?.error || "Something went wrong on our side. Please try again later.";
    } else {
      message = res.data?.message || res.data?.error || "Something went wrong.";
    }

    const err = new Error(message);
    err.status = res?.status || 0;
    err.code = res?.data?.code;
    err.redirect = res?.data?.redirect;
    err.data = res?.data;
    err.network = !res;
    return Promise.reject(err);
  }
);

export default api;
