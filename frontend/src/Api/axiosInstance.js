// axios library import (pehle terminal me: npm i axios)
import axios from "axios";

// axios.create() ek customized axios banata hai jisme settings pehle se lagi hoti hain
const api = axios.create({
  // .env se backend ka common URL aa raha hai
  // Vite me env variable aise padhte hain: import.meta.env.NAAM
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000/api",
  withCredentials: true,

  headers: {
    // Backend ko bata rahe hain ki hum JSON data bhej rahe hain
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

// Export kar rahe hain taaki dusri files me import kar sake
export default api;
