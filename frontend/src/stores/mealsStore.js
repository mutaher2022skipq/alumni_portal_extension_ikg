import { create } from 'zustand'
import api from '../services/api'

const useMealsStore = create((set) => ({
  meals: [],
  loading: false,
  error: null,

  setMeals: (meals) => set({ meals, loading: false }),

  fetchMeals: async (params = {}) => {
    set({ loading: true })
    try {
      const { data } = await api.get('/meals/', { params })
      set({ meals: data.results || data, loading: false })
    } catch {
      set({ loading: false })
    }
  },

  createMeal: async (mealData) => {
    set({ loading: true, error: null })
    try {
      await api.post('/meals/', mealData)
      set({ loading: false })
      return true
    } catch (err) {
      const msg = err.response?.data
      const errorMsg = typeof msg === 'object' ? Object.values(msg).flat().join(' ') : 'Failed to create meal'
      set({ error: errorMsg, loading: false })
      return false
    }
  },

  deleteMeal: async (id) => {
    try {
      await api.delete(`/meals/${id}/`)
      set((state) => ({ meals: state.meals.filter((m) => m.id !== id) }))
      return true
    } catch {
      return false
    }
  },
}))

export default useMealsStore
