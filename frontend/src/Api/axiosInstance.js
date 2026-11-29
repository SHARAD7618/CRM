import axios from "axios";

// A VITE_ variable is required for Vite to expose deployment settings in client builds.
const configuredApiUrl = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://localhost:5000/api";
const apiBaseUrl = `${configuredApiUrl.replace(/\/+$/, "")}${/\/api$/i.test(configuredApiUrl.replace(/\/+$/, "")) ? "" : "/api"}`;

const api = axios.create({
  baseURL: apiBaseUrl,
  withCredentials: true,

  headers: {
    "Content-Type": "application/json",
  },
});

let refreshInProgress = null;

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("accessToken");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const request = error.config;
    const isRefreshRequest = request?.url?.includes("/auth/refresh-token");
    const isLoginRequest = request?.url?.includes("/auth/login");

    if (error.response?.status !== 401 || !request || request._retried || isRefreshRequest || isLoginRequest) {
      return Promise.reject(error);
    }

    request._retried = true;
    try {
      refreshInProgress ??= axios.get(`${api.defaults.baseURL}/auth/refresh-token`, { withCredentials: true });
      const { data } = await refreshInProgress;
      refreshInProgress = null;
      localStorage.setItem("accessToken", data.accessToken);
      request.headers.Authorization = `Bearer ${data.accessToken}`;
      return api(request);
    } catch (refreshError) {
      refreshInProgress = null;
      localStorage.removeItem("accessToken");
      localStorage.removeItem("user");
      if (window.location.pathname !== "/login") window.location.assign("/login");
      return Promise.reject(refreshError);
    }
  },
);

export default api;
