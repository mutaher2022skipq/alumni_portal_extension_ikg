import { useState, useEffect, useCallback } from 'react'
import api from '../services/api'

const useOrders = () => {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(false)

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/orders/')
      setOrders(data.results || data)
    } catch {
      // silent
    } finally {
      setLoading(false)
    }
  }, [])

  const placeOrder = useCallback(async (mealId, quantity = 1, deliveryType = 'SELF_PICKUP', radius = null) => {
    try {
      const payload = { meal_id: mealId, quantity, delivery_type: deliveryType }
      if (radius != null) payload.radius = radius
      await api.post('/orders/', payload)
      await fetchOrders()
      return true
    } catch (err) {
      const data = err.response?.data
      if (data?.detail) return data.detail
      if (typeof data === 'object') {
        return Object.values(data).flat().join(' ')
      }
      return 'Failed to place order'
    }
  }, [fetchOrders])

  const updateStatus = useCallback(async (orderId, status) => {
    try {
      await api.patch(`/orders/${orderId}/status/`, { status })
      await fetchOrders()
      return true
    } catch {
      return false
    }
  }, [fetchOrders])

  const rateOrder = useCallback(async (orderId, scores) => {
    try {
      await api.post(`/orders/${orderId}/rate/`, scores)
      await fetchOrders()
      return true
    } catch {
      return false
    }
  }, [fetchOrders])

  useEffect(() => {
    fetchOrders()
  }, [fetchOrders])

  return { orders, loading, fetchOrders, placeOrder, updateStatus, rateOrder }
}

export default useOrders
