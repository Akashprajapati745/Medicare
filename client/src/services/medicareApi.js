import api from "./api";

const d = (p) => p.then((r) => r.data);

export const authApi = {
  me: () => d(api.get("/auth/me"))
};

export const medicineApi = {
  suggestions: (q, signal) => d(api.get("/medicines/suggestions", { params: { q }, signal })),
  search: (q, type) => d(api.get("/medicines/search", { params: { q, type } })),
  details: (name, type) => d(api.get(`/medicines/${encodeURIComponent(name)}`, { params: { type } })),
  ai: (name) => d(api.get(`/ai/${encodeURIComponent(name)}`)),
  nearby: (lat, lng, medicine) => d(api.get("/location/nearby", { params: { lat, lng, medicine }, timeout: 40000 }))
};

export const userApi = {
  signup: (user) => d(api.post("/user/signup", { user })),
  login: (username, password) => d(api.post("/user/login", { username, password })),
  logout: () => d(api.post("/user/logout")),
  dashboard: () => d(api.get("/user/dashboard")),
  prescriptions: () => d(api.get("/user/prescriptions")),
  prescription: (id) => d(api.get(`/user/prescriptions/${id}`)),
  deletePrescription: (id) => d(api.post(`/user/prescriptions/${id}/delete`)),
  uploadPrescription: (formData) =>
    d(api.post("/user/prescription/upload", formData, { timeout: 90000 })),
  suspended: () => d(api.get("/user/suspended")),
  completeSuspension: () => d(api.post("/user/complete-suspension"))
};

export const shopApi = {
  register: (medicalShop) => d(api.post("/medical-shop/register", { medicalShop })),
  login: (username, password) => d(api.post("/medical-shop/login", { username, password })),
  logout: () => d(api.post("/medical-shop/logout")),
  dashboard: () => d(api.get("/medical-shop/dashboard")),
  prescriptions: () => d(api.get("/medical-shop/prescriptions")),
  prescription: (id) => d(api.get(`/medical-shop/prescriptions/${id}`)),
  respond: (id, medicines, note) =>
    d(api.post(`/medical-shop/prescriptions/${id}/respond`, { medicines, note })),
  reportUser: (id) => d(api.post(`/medical-shop/prescriptions/${id}/report-user`)),
  responses: () => d(api.get("/medical-shop/responses")),
  verificationStatus: () => d(api.get("/medical-shop/verification-status")),
  completeRejection: () => d(api.post("/medical-shop/complete-rejection"))
};

export const adminApi = {
  login: (username, password) => d(api.post("/admin/login", { username, password })),
  logout: () => d(api.post("/admin/logout")),
  dashboard: () => d(api.get("/admin/dashboard")),
  approve: (id) => d(api.post(`/admin/shops/${id}/approve`)),
  reject: (id) => d(api.post(`/admin/shops/${id}/reject`))
};
