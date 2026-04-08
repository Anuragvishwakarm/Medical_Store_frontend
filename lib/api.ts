import axios from 'axios'

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
  headers: { 'Content-Type': 'application/json' },
})

// ── Medicines ────────────────────────────────────────────────
export const medicinesApi = {
  list: (params?: any) => api.get('/medicines/', { params }),
  get: (id: number) => api.get(`/medicines/${id}`),
  create: (data: any) => api.post('/medicines/', data),
  update: (id: number, data: any) => api.patch(`/medicines/${id}`, data),
  delete: (id: number) => api.delete(`/medicines/${id}`),
}

// ── Suppliers ────────────────────────────────────────────────
export const suppliersApi = {
  list: (params?: any) => api.get('/suppliers/', { params }),
  get: (id: number) => api.get(`/suppliers/${id}`),
  create: (data: any) => api.post('/suppliers/', data),
  update: (id: number, data: any) => api.patch(`/suppliers/${id}`, data),
}

// ── Purchases ────────────────────────────────────────────────
export const purchasesApi = {
  list: (params?: any) => api.get('/purchases/', { params }),
  get: (id: number) => api.get(`/purchases/${id}`),
  create: (data: any) => api.post('/purchases/', data),
}

// ── Customers ────────────────────────────────────────────────
export const customersApi = {
  list: (params?: any) => api.get('/customers/', { params }),
  get: (id: number) => api.get(`/customers/${id}`),
  create: (data: any) => api.post('/customers/', data),
  update: (id: number, data: any) => api.patch(`/customers/${id}`, data),
}

// ── Orders ───────────────────────────────────────────────────
export const ordersApi = {
  list: (params?: any) => api.get('/orders/', { params }),
  get: (id: number) => api.get(`/orders/${id}`),
  create: (data: any) => api.post('/orders/', data),
  confirm: (id: number, data: any) => api.post(`/orders/${id}/confirm`, data),
  cancel: (id: number) => api.post(`/orders/${id}/cancel`),
}

// ── Payments ─────────────────────────────────────────────────
export const paymentsApi = {
  add: (data: any) => api.post('/payments/', data),
  listByOrder: (orderId: number) => api.get(`/payments/order/${orderId}`),
}

// ── Alerts ───────────────────────────────────────────────────
export const alertsApi = {
  expiry: (days = 30) => api.get('/alerts/expiry', { params: { days } }),
  lowStock: () => api.get('/alerts/low-stock'),
  expired: () => api.get('/alerts/expired'),
}

// ── Reports ──────────────────────────────────────────────────
export const reportsApi = {
  dashboard: () => api.get('/reports/dashboard'),
  salesSummary: (params?: any) => api.get('/reports/sales-summary', { params }),
  topMedicines: (params?: any) => api.get('/reports/top-medicines', { params }),
}

// ── Invoice ──────────────────────────────────────────────────
export const invoiceUrl = (orderId: number) =>
  `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/invoices/${orderId}`

export default api
