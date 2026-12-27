import axios from "axios";

const baseURL = import.meta.env.VITE_API_URL || "/api";

const axiosInstance = axios.create({
  baseURL,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
});

axiosInstance.interceptors.request.use(
  (config) => {
    const authStorage = localStorage.getItem("auth-storage");
    if (authStorage) {
      try {
        const { state } = JSON.parse(authStorage);
        if (state?.token) {
          config.headers.Authorization = `Bearer ${state.token}`;
        }
      } catch {
        localStorage.removeItem("auth-storage");
      }
    }
    return config;
  },
  (error) => Promise.reject(error),
);

let authRedirectInFlight = false;

axiosInstance.interceptors.response.use(
  (response) => {
    // Blob requests (CSV export) need the full response so callers can
    // read headers / the Blob itself. Previously unwrapping here made
    // `response.data` undefined for exports, producing empty files.
    if (response.config?.responseType === "blob") {
      return response;
    }
    return response.data;
  },
  (error) => {
    if (!error.response) {
      return Promise.reject({
        response: {
          data: {
            message: "Network error. Please check your connection.",
          },
        },
        message: "Network error. Please check your connection.",
      });
    }

    if (error.response.status === 401) {
      const isLoginRequest =
        error.config?.url?.includes("/auth/login") ||
        error.config?.url?.includes("/auth/register");

      if (!isLoginRequest && !authRedirectInFlight) {
        authRedirectInFlight = true;
        localStorage.removeItem("auth-storage");
        if (window.location.pathname !== "/login") {
          window.location.href = "/login";
        } else {
          authRedirectInFlight = false;
        }
      }
    }

    return Promise.reject(error);
  },
);

export default axiosInstance;
