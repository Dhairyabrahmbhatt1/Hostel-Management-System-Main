import api from '../api/axios'

export const authService = {
  login: async (username, password) => {
    const { data } = await api.post('/auth/login', { username, password })
    return data
  },
  me: async () => {
    const { data } = await api.get('/auth/me')
    return data
  },
  logout: async () => {
    await api.post('/auth/logout').catch(() => {})
  },
  changePassword: async (current_password, new_password) => {
    const { data } = await api.post('/auth/change-password', { current_password, new_password })
    return data
  },
  requestResetOTP: async (username) => {
    const { data } = await api.post('/auth/forgot-password/request', { username })
    return data
  },
  verifyResetOTP: async (username, otp_code) => {
    const { data } = await api.post('/auth/forgot-password/verify', { username, otp_code })
    return data
  },
  resetPassword: async (username, otp_code, new_password) => {
    const { data } = await api.post('/auth/forgot-password/reset', { username, otp_code, new_password })
    return data
  },
}

export const studentService = {
  getAll: async (q = '') => {
    const { data } = await api.get(`/students${q ? `?q=${q}` : ''}`)
    return data
  },
  getMe: async () => {
    const { data } = await api.get('/students/me')
    return data
  },
  getById: async (id) => {
    const { data } = await api.get(`/students/${id}`)
    return data
  },
  create: async (payload) => {
    const { data } = await api.post('/students', payload)
    return data
  },
  update: async (id, payload) => {
    const { data } = await api.put(`/students/${id}`, payload)
    return data
  },
  delete: async (id) => {
    const { data } = await api.delete(`/students/${id}`)
    return data
  },
}

export const roomService = {
  getAll: async () => {
    const { data } = await api.get('/rooms')
    return data
  },
  getAvailable: async () => {
    const { data } = await api.get('/rooms/available')
    return data
  },
  create: async (payload) => {
    const { data } = await api.post('/rooms', payload)
    return data
  },
  delete: async (id) => {
    const { data } = await api.delete(`/rooms/${id}`)
    return data
  },
  assign: async (studentId, roomId) => {
    const { data } = await api.post('/rooms/assign', { student_id: studentId, room_id: roomId })
    return data
  },
  vacate: async (studentId) => {
    const { data } = await api.post('/rooms/vacate', { student_id: studentId })
    return data
  },
}

export const complaintService = {
  getAll: async (params) => {
    if (typeof params === 'string') params = { status: params }
    const q = new URLSearchParams(params || {}).toString()
    const { data } = await api.get(`/complaints${q ? `?${q}` : ''}`)
    return data
  },
  submit: async (payload) => {
    const { data } = await api.post('/complaints', payload)
    return data
  },
  update: async (id, payload) => {
    const { data } = await api.put(`/complaints/${id}`, payload)
    return data
  },
  edit: async (id, payload) => {
    const { data } = await api.patch(`/complaints/${id}/edit`, payload)
    return data
  },
  withdraw: async (id) => {
    const { data } = await api.patch(`/complaints/${id}/withdraw`)
    return data
  },
  softDelete: async (id) => {
    const { data } = await api.delete(`/complaints/${id}`)
    return data
  },
}

export const dashboardService = {
  admin: async () => {
    const { data } = await api.get('/dashboard/admin')
    return data
  },
  warden: async () => {
    const { data } = await api.get('/dashboard/warden')
    return data
  },
  student: async () => {
    const { data } = await api.get('/dashboard/student')
    return data
  },
}

export const paymentService = {
  getAll: async () => {
    const { data } = await api.get('/payments')
    return data
  },
  getSummary: async () => {
    const { data } = await api.get('/payments/summary')
    return data
  },
  create: async (payload) => {
    const { data } = await api.post('/payments', payload)
    return data
  },
  pay: async (paymentId, amount) => {
    const { data } = await api.post('/payments/pay', { payment_id: paymentId, amount })
    return data
  },
  getReceipt: async (id) => {
    const { data } = await api.get(`/payments/${id}/receipt`)
    return data
  },
}

export const userService = {
  getAll: async () => {
    const { data } = await api.get('/users')
    return data
  },
  create: async (payload) => {
    const { data } = await api.post('/users', payload)
    return data
  },
  deactivate: async (id) => {
    const { data } = await api.delete(`/users/${id}`)
    return data
  },
}

export const leaveService = {
  getAll: async (status = '') => {
    const { data } = await api.get(`/leave${status ? `?status=${status}` : ''}`)
    return data
  },
  apply: async (payload) => {
    const { data } = await api.post('/leave/apply', payload).catch(() =>
      api.post('/leave', { start_date: payload.from_date, end_date: payload.to_date, reason: payload.reason })
    )
    return data
  },
  review: async (id, status, notes = '') => {
    const { data } = await api.put(`/leave/${id}`, { status, notes })
    return data
  },
}

export const inventoryService = {
  getAll: async () => {
    const { data } = await api.get('/inventory')
    return data
  },
  getAlerts: async () => {
    const { data } = await api.get('/inventory/alerts')
    return data
  },
  create: async (payload) => {
    const { data } = await api.post('/inventory', payload)
    return data
  },
  update: async (id, payload) => {
    const { data } = await api.put(`/inventory/${id}`, payload)
    return data
  },
  updateStatus: async (id, status) => {
    const { data } = await api.patch(`/inventory/${id}/status`, { status })
    return data
  },
  delete: async (id) => {
    const { data } = await api.delete(`/inventory/${id}`)
    return data
  },
}

export const visitorService = {
  getAll: async () => {
    const { data } = await api.get('/visitors')
    return data
  },
  log: async (payload) => {
    const { data } = await api.post('/visitors', payload)
    return data
  },
  checkout: async (id) => {
    const { data } = await api.put(`/visitors/${id}/checkout`)
    return data
  },
}

export const messService = {
  getMenu: async () => {
    const { data } = await api.get('/mess')
    return data
  },
  update: async (payload) => {
    const { data } = await api.put('/mess', payload)
    return data
  },
  getDailyMenu: async (date) => {
    const { data } = await api.get(`/mess/daily?date=${date}`)
    return data
  },
  updateDaily: async (payload) => {
    const { data } = await api.put('/mess/daily', payload)
    return data
  },
  uploadImage: async (formData) => {
    const { data } = await api.post('/mess/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return data
  },
  markMessOff: async (date) => {
    const { data } = await api.post('/mess/off', { date })
    return data
  },
  unmarkMessOff: async (date) => {
    const { data } = await api.delete(`/mess/off/${date}`)
    return data
  },
  getMessOffStatus: async (date) => {
    const { data } = await api.get(`/mess/off/status?date=${date}`)
    return data
  },
}

export const reportService = {
  get: async () => {
    const { data } = await api.get('/reports')
    return data
  },
}

export const roomChangeService = {
  getAll: async () => {
    const { data } = await api.get('/room-requests')
    return data
  },
  submit: async (payload) => {
    const { data } = await api.post('/room-requests', payload)
    return data
  },
  review: async (id, status, notes = '') => {
    const { data } = await api.put(`/room-requests/${id}`, { status, notes })
    return data
  },
}

export const notificationService = {
  getAll: async () => {
    const { data } = await api.get('/notifications')
    return data
  },
  getCount: async () => {
    const { data } = await api.get('/notifications/count')
    return data
  },
  markRead: async (id) => {
    const { data } = await api.patch(`/notifications/${id}/read`)
    return data
  },
  markAllRead: async () => {
    const { data } = await api.post('/notifications/read-all')
    return data
  },
}

export const exportService = {
  payments: (params = {}) => {
    const q = new URLSearchParams(params).toString()
    const token = (() => {
      try {
        return JSON.parse(localStorage.getItem('hms-auth'))?.state?.token
      } catch { return null }
    })()
    const url = `/api/export/payments${q ? `?${q}` : ''}`
    const a = document.createElement('a')
    a.href = url
    // Trigger with fetch to attach Bearer token
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => res.blob())
      .then(blob => {
        const bUrl = URL.createObjectURL(blob)
        a.href = bUrl
        a.download = 'payments_export.csv'
        a.click()
        URL.revokeObjectURL(bUrl)
      })
  },
  students: () => {
    const token = (() => {
      try { return JSON.parse(localStorage.getItem('hms-auth'))?.state?.token }
      catch { return null }
    })()
    fetch('/api/export/students', { headers: { Authorization: `Bearer ${token}` } })
      .then(res => res.blob())
      .then(blob => {
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url; a.download = 'students_export.csv'; a.click()
        URL.revokeObjectURL(url)
      })
  },
  complaints: (params = {}) => {
    const q = new URLSearchParams(params).toString()
    const token = (() => {
      try { return JSON.parse(localStorage.getItem('hms-auth'))?.state?.token }
      catch { return null }
    })()
    fetch(`/api/export/complaints${q ? `?${q}` : ''}`, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => res.blob())
      .then(blob => {
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url; a.download = 'complaints_export.csv'; a.click()
        URL.revokeObjectURL(url)
      })
  },
}

export const attendanceService = {
  getAll: async (params = {}) => {
    const q = new URLSearchParams(params).toString()
    const { data } = await api.get(`/attendance${q ? `?${q}` : ''}`)
    return data
  },
  getMe: async () => {
    const { data } = await api.get('/attendance/me')
    return data
  },
  getByStudent: async (id) => {
    const { data } = await api.get(`/attendance/student/${id}`)
    return data
  },
  getSummary: async (date) => {
    const { data } = await api.get(`/attendance/summary${date ? `?date=${date}` : ''}`)
    return data
  },
  getTrends: async (period = 'weekly') => {
    const { data } = await api.get(`/attendance/trends?period=${period}`)
    return data
  },
  getAbsentees: async (limit = 10) => {
    const { data } = await api.get(`/attendance/absentees?limit=${limit}`)
    return data
  },
  markSingle: async (payload) => {
    const { data } = await api.post('/attendance/mark', payload)
    return data
  },
  markBulk: async (records, date) => {
    const { data } = await api.post('/attendance/mark', { records, date })
    return data
  },
  override: async (id, status, remarks) => {
    const { data } = await api.patch(`/attendance/${id}/override`, { status, remarks })
    return data
  },
  generateQR: async (validity_minutes = 5) => {
    const { data } = await api.post('/attendance/qr/generate', { validity_minutes })
    return data
  },
  redeemQR: async (token) => {
    const { data } = await api.post('/attendance/qr/redeem', { token })
    return data
  },
  autoAbsent: async (date) => {
    const { data } = await api.post('/attendance/auto-absent', { date })
    return data
  },
  getStudentsForDate: async (date) => {
    const { data } = await api.get(`/attendance/students${date ? `?date=${date}` : ''}`)
    return data
  },
}
