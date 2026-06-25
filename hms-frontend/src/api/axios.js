import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

// Attach JWT token to every request from Zustand store
api.interceptors.request.use((config) => {
  // Zustand persists state in a serialized JSON object
  try {
    const storeStr = localStorage.getItem('hms-auth')
    if (storeStr) {
      const store = JSON.parse(storeStr)
      const token = store?.state?.token
      if (token) {
        config.headers.Authorization = `Bearer ${token}`
      }
    }
  } catch (err) {
    console.error('Failed to parse auth token', err)
  }
  return config
})

// Global 401 handler — clear auth and redirect to login
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('hms-auth') // Clear the Zustand persist store
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default api
