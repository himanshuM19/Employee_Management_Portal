import axios from 'axios'

const api = axios.create({
  baseURL: '/api/v1',
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export const authApi = {
  login: (username: string, password: string) =>
    api.post('/auth/login', { username, password }),
  me: () => api.get('/auth/me'),
}

export const employeesApi = {
  list: (params?: Record<string, unknown>) => api.get('/employees', { params }),
  get: (id: number) => api.get(`/employees/${id}`),
  create: (data: unknown) => api.post('/employees', data),
  update: (id: number, data: unknown) => api.put(`/employees/${id}`, data),
  delete: (id: number) => api.delete(`/employees/${id}`),
}

export const departmentsApi = {
  list: (params?: Record<string, unknown>) => api.get('/departments', { params }),
  get: (id: number) => api.get(`/departments/${id}`),
  create: (data: unknown) => api.post('/departments', data),
  update: (id: number, data: unknown) => api.put(`/departments/${id}`, data),
  delete: (id: number) => api.delete(`/departments/${id}`),
}

export const attendanceApi = {
  list: (params?: Record<string, unknown>) => api.get('/attendance', { params }),
  today: () => api.get('/attendance/today'),
  get: (id: number) => api.get(`/attendance/${id}`),
  create: (data: unknown) => api.post('/attendance', data),
  update: (id: number, data: unknown) => api.put(`/attendance/${id}`, data),
  delete: (id: number) => api.delete(`/attendance/${id}`),
}

export const dashboardApi = {
  stats: () => api.get('/dashboard/stats'),
  departmentDistribution: () => api.get('/dashboard/department-distribution'),
  attendanceTrend: () => api.get('/dashboard/attendance-trend'),
  recentEmployees: () => api.get('/dashboard/recent-employees'),
  salaryByDepartment: () => api.get('/dashboard/salary-by-department'),
}

export default api
