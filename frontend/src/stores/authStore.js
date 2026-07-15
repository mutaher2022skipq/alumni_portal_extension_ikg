import { create } from 'zustand'
import api from '../services/api'

const useAuthStore = create((set, get) => ({
  user: null,
  profile: null,
  isAuthenticated: !!localStorage.getItem('access_token'),
  loading: false,
  error: null,

  login: async (username, password) => {
    set({ loading: true, error: null })
    try {
      const { data } = await api.post('/token/', { username, password })
      localStorage.setItem('access_token', data.access)
      localStorage.setItem('refresh_token', data.refresh)
      set({ isAuthenticated: true, loading: false })
      await get().fetchProfile()
      return true
    } catch (err) {
      set({ error: err.response?.data?.detail || 'Login failed', loading: false })
      return false
    }
  },

  register: async (userData) => {
    set({ loading: true, error: null })
    try {
      const { data } = await api.post('/users/register/', userData)
      // RegisterView returns the JWTs at the top level, matching Django
      // SimpleJWT's login response shape.
      localStorage.setItem('access_token', data.access)
      localStorage.setItem('refresh_token', data.refresh)
      set({ isAuthenticated: true, user: data.user, loading: false })
      await get().fetchProfile()
      return true
    } catch (err) {
      const msg = err.response?.data
      let errorMsg = 'Registration failed'
      if (typeof msg === 'object') {
        errorMsg = Object.entries(msg).map(([field, errors]) => {
          const label = field.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
          const errs = Array.isArray(errors) ? errors : [errors]
          return errs.map(e => `${label}: ${e}`).join(' ')
        }).join(' ')
      }
      set({ error: errorMsg, loading: false })
      return false
    }
  },

  fetchProfile: async () => {
    try {
      const { data } = await api.get('/users/profile/')
      set({ user: data.user, profile: data, isAuthenticated: true })
    } catch {
      set({ isAuthenticated: false })
    }
  },

  updateProfile: async (payload) => {
    set({ loading: true, error: null })
    try {
      const { data } = await api.patch('/users/profile/', payload)
      console.log('[UPDATEPROFILE] request payload:', JSON.stringify(payload))
      console.log('[UPDATEPROFILE] response data:', JSON.stringify(data))
      set({ profile: data, loading: false })
      return true
    } catch (err) {
      console.error('[UPDATEPROFILE] error:', err.response?.data || err.message)
      set({ error: 'Update failed', loading: false })
      return false
    }
  },

  logout: () => {
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
    set({ user: null, profile: null, isAuthenticated: false })
  },
}))

export default useAuthStore
