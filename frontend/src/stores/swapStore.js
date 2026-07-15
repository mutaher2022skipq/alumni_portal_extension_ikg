import { create } from 'zustand'
import api from '../services/api'

const useSwapStore = create((set, get) => ({
  swapRequests: [],
  loading: false,
  error: null,

  fetchSwapRequests: async () => {
    set({ loading: true })
    try {
      const { data } = await api.get('/orders/swaps/')
      set({ swapRequests: data.results || data, loading: false })
    } catch {
      set({ loading: false })
    }
  },

  createSwapRequest: async (targetMealId, offerDescription, offeredMealId = null, lat = null, lon = null) => {
    set({ loading: true, error: null })
    try {
      const payload = { target_meal_id: targetMealId, offer_description: offerDescription }
      if (offeredMealId) payload.offered_meal_id = offeredMealId
      if (lat != null && lon != null) { payload.lat = lat; payload.lon = lon }
      await api.post('/orders/swaps/', payload)
      await get().fetchSwapRequests()
      set({ loading: false })
      return true
    } catch (err) {
      const msg = err.response?.data
      const errorMsg = msg?.detail || (typeof msg === 'object' ? Object.values(msg).flat().join(' ') : 'Failed to create swap request')
      set({ error: errorMsg, loading: false })
      return errorMsg
    }
  },

  acceptSwap: async (id) => {
    try {
      await api.post(`/orders/swaps/${id}/accept/`)
      await get().fetchSwapRequests()
      return true
    } catch (err) {
      set({ error: err.response?.data?.error || 'Failed to accept swap' })
      return false
    }
  },

  declineSwap: async (id) => {
    try {
      await api.post(`/orders/swaps/${id}/decline/`)
      await get().fetchSwapRequests()
      return true
    } catch (err) {
      set({ error: err.response?.data?.error || 'Failed to decline swap' })
      return false
    }
  },

  cancelSwap: async (id) => {
    try {
      await api.post(`/orders/swaps/${id}/cancel/`)
      await get().fetchSwapRequests()
      return true
    } catch (err) {
      set({ error: err.response?.data?.error || 'Failed to cancel swap' })
      return false
    }
  },
}))

export default useSwapStore
