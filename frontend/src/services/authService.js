import api from "../Api/axiosInstance.js";

export const registerUser = (data) => api.post("/auth/register", data);
export const loginUser = (data) => api.post("/auth/login", data);
export const verifyEmail = (data) => api.post("/auth/verify-email", data);
export const setPassword = (data) => api.post("/auth/set-password", data);
export const requestPasswordSetup = (data) => api.post("/auth/request-password-setup", data);
export const completePasswordSetup = (data) => api.post("/auth/complete-password-setup", data);
export const resendVerificationEmail = (data) => api.post("/auth/resend-verification", data);
export const getLeads = (params = {}) => api.post("/leads/get-lead", params);
export const createLead = (data) => api.post("/leads/create-lead", data);
export const getLeadById = (id) => api.post("/leads/getleadby-id", { id });
export const updateLead = (id, data) => api.patch(`/leads/${id}`, data);
export const deleteLead = (id) => api.delete(`/leads/${id}`);
export const logoutUser = () => api.get("/auth/logout");
export const logoutAllUsers = () => api.get("/auth/logout-all");
export const refreshAccessToken = () => api.get("/auth/refresh-token");
export const getCurrentUser = () => api.get("/auth/get-me");
