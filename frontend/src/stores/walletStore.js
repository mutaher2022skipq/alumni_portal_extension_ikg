import { create } from 'zustand'
import api from '../services/api'

const useWalletStore = create((set, get) => ({
  balance: 0,
  cashBalance: 0,
  transactions: [],
  loading: false,
  error: null,

  fetchWallet: async () => {
    set({ loading: true })
    try {
      const { data } = await api.get('/wallet/')
      set({ 
        balance: Number(data.balance), 
        cashBalance: Number(data.cash_balance), 
        transactions: data.transactions, 
        loading: false 
      })
    } catch {
      set({ loading: false })
    }
  },

  buyCredits: async (amountPkr, reference) => {
    set({ loading: true, error: null })
    try {
      await api.post('/wallet/buy/', { amount_pkr: amountPkr, reference })
      await get().fetchWallet()
      set({ loading: false })
      return true
    } catch (err) {
      set({ error: err.response?.data?.error || 'Purchase failed', loading: false })
      return false
    }
  },

  cashOut: async (credits) => {
    set({ loading: true, error: null })
    try {
      await api.post('/wallet/cashout/', { credits })
      await get().fetchWallet()
      set({ loading: false })
      return true
    } catch (err) {
      set({ error: err.response?.data?.error || 'Cashout failed', loading: false })
      return false
    }
  },

  depositCash: async (amountPkr, reference) => {
    set({ loading: true, error: null })
    try {
      await api.post('/wallet/deposit/', { amount_pkr: amountPkr, reference })
      await get().fetchWallet()
      set({ loading: false })
      return true
    } catch (err) {
      set({ error: err.response?.data?.error || 'Deposit failed', loading: false })
      return false
    }
  },

  withdrawCash: async (amountPkr) => {
    set({ loading: true, error: null })
    try {
      await api.post('/wallet/withdraw/', { amount_pkr: amountPkr })
      await get().fetchWallet()
      set({ loading: false })
      return true
    } catch (err) {
      set({ error: err.response?.data?.error || 'Withdrawal failed', loading: false })
      return false
    }
  },
}))

export default useWalletStore