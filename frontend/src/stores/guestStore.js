import { create } from 'zustand'

function load(key) {
  try { return JSON.parse(localStorage.getItem(key)) } catch { return null }
}

const useGuestStore = create((set) => ({
  city: load('guest_city'),
  hasOnboarded: localStorage.getItem('guest_onboarded') === 'true',

  setCity: (city) => {
    localStorage.setItem('guest_city', JSON.stringify(city))
    set({ city })
  },

  completeOnboarding: (city) => {
    localStorage.setItem('guest_onboarded', 'true')
    if (city) {
      localStorage.setItem('guest_city', JSON.stringify(city))
      set({ city, hasOnboarded: true })
    } else {
      set({ hasOnboarded: true })
    }
  },

  clear: () => {
    localStorage.removeItem('guest_city')
    localStorage.removeItem('guest_onboarded')
    set({ city: null, hasOnboarded: false })
  },
}))

export default useGuestStore
