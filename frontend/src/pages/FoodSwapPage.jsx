import { useState, useEffect, useCallback, useRef } from 'react'
import useAuthStore from '../stores/authStore'
import useSwapStore from '../stores/swapStore'
import { useToast } from '../components/Toast'
import LoadingSpinner, { SkeletonCard } from '../components/LoadingSpinner'
import LoginRequiredModal from '../components/LoginRequiredModal'
import api from '../services/api'

const RADIUS_OPTIONS = [
  { value: 0.5, label: '500 m' },
  { value: 1.0, label: '1 km' },
  { value: 1.5, label: '1.5 km' },
]

export default function FoodSwapPage() {
  const { profile, isAuthenticated } = useAuthStore()
  const { createSwapRequest } = useSwapStore()
  const toast = useToast()

  const [location, setLocation] = useState(null)
  const [locationError, setLocationError] = useState(null)
  const [locationAttempted, setLocationAttempted] = useState(false)
  const [radius, setRadius] = useState(1.5)
  const [swaps, setSwaps] = useState([])
  const [loading, setLoading] = useState(false)
  const [requestingId, setRequestingId] = useState(null)
  const [swapForm, setSwapForm] = useState({ mealId: null, offer: '', offeredMealId: null })
  const [showForm, setShowForm] = useState(false)
  const [userMeals, setUserMeals] = useState([])
  const [loginModal, setLoginModal] = useState({ open: false, message: '' })
  const initRef = useRef(false)

  const fetchUserMeals = useCallback(async () => {
    try {
      const { data } = await api.get('/meals/', { params: { mine: true } })
      setUserMeals(data.results || data)
    } catch { /* silent */ }
  }, [])

  useEffect(() => {
    if (isAuthenticated) fetchUserMeals()
  }, [isAuthenticated, fetchUserMeals])

  const fetchNearbySwaps = useCallback(async (coords, radiusKm) => {
    if (!coords) return
    setLoading(true)
    try {
      const { data } = await api.get('/meals/food-swaps/', {
        params: { lat: coords.lat, lon: coords.lon, radius: radiusKm }
      })
      setSwaps(data.results || data)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to load nearby swaps.')
    } finally {
      setLoading(false)
    }
  }, [toast])

  const getLocation = useCallback(() => {
    setLocationError(null)
    setLocationAttempted(true)
    if (!navigator.geolocation) {
      setLocationError('Location is not supported by your browser.')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lon: pos.coords.longitude }
        setLocation(coords)
        fetchNearbySwaps(coords, radius)
      },
      (err) => {
        if (err.code === 1) {
          setLocationError('Allow location access to discover nearby food swaps.')
        } else {
          setLocationError('Could not get your location. Please try again.')
        }
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 120000 }
    )
  }, [radius, fetchNearbySwaps])

  useEffect(() => {
    if (!initRef.current && !locationAttempted) {
      initRef.current = true
      getLocation()
    }
  }, [getLocation, locationAttempted])

  useEffect(() => {
    if (location) fetchNearbySwaps(location, radius)
  }, [radius, location, fetchNearbySwaps])

  const handleRequestSwap = async (mealId) => {
    if (!isAuthenticated) {
      setLoginModal({ open: true, message: 'Sign in to send a swap request.' })
      return
    }
    if (!swapForm.offer.trim()) {
      toast.error('Please describe what you\'re offering in exchange.')
      return
    }
    setRequestingId(mealId)
    const result = await createSwapRequest(mealId, swapForm.offer, swapForm.offeredMealId, location?.lat, location?.lon)
    setRequestingId(null)
    setSwapForm({ mealId: null, offer: '', offeredMealId: null })
    setShowForm(false)
    if (result === true) toast.success('Swap request sent!')
    else toast.error(result || 'Failed to send swap request.')
  }

  const openForm = (meal) => {
    if (!isAuthenticated) {
      setLoginModal({ open: true, message: 'Sign in to request a food swap.' })
      return
    }
    setSwapForm({ mealId: meal.id, offer: '', offeredMealId: null })
    setShowForm(true)
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-amber-600">Community Exchange</p>
          <h1 className="text-2xl font-bold text-primary-green">Nearby Food Swaps</h1>
          {location && <p className="text-xs text-gray-400 mt-0.5">Within {radius} km</p>}
        </div>
        <div className="flex items-center gap-2">
          <select
            value={radius}
            onChange={(e) => setRadius(Number(e.target.value))}
            className="text-sm border border-gray-200 rounded-xl px-3 py-2.5 bg-white/80 backdrop-blur-sm focus:ring-2 focus:ring-primary-green focus:border-primary-green outline-none transition-all shadow-sm appearance-none"
          >
            {RADIUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          <button
            onClick={getLocation}
            className="px-3 py-2.5 bg-gradient-to-r from-primary-green to-primary-green-dark text-white text-sm font-semibold rounded-xl hover:from-primary-green-dark hover:to-primary-green transition-all shadow-sm active:scale-95"
            title="Refresh Nearby Swaps"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
        </div>
      </div>

      {locationError && (
        <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200/80 text-amber-700 px-4 py-3.5 rounded-2xl text-sm flex items-center gap-3 shadow-sm">
          <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
          <span>{locationError}</span>
          <button onClick={getLocation} className="ml-auto shrink-0 px-3 py-1.5 bg-amber-100 text-amber-700 rounded-lg text-xs font-semibold hover:bg-amber-200 transition-all">
            Retry
          </button>
        </div>
      )}

      {!location && !locationError && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8 text-center animate-fade-up">
          <div className="w-20 h-20 mx-auto mb-4 bg-gradient-to-br from-primary-green/10 to-primary-green/20 rounded-full flex items-center justify-center shadow-inner">
            <svg className="w-10 h-10 text-primary-green" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <p className="text-gray-600 font-medium mb-4">Allow location access to discover nearby food swaps.</p>
          <button
            onClick={getLocation}
            className="px-6 py-3 bg-gradient-to-r from-primary-green to-primary-green-dark text-white font-semibold rounded-xl hover:from-primary-green-dark hover:to-primary-green transition-all shadow-lg shadow-primary-green/20 active:scale-95"
          >
            Use My Location
          </button>
        </div>
      )}

      {loading && (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <SkeletonCard key={i} />)}
        </div>
      )}

      {!loading && location && swaps.length === 0 && (
        <div className="text-center py-16 animate-fade-up">
          <div className="w-24 h-24 mx-auto mb-5 bg-gradient-to-br from-primary-green/10 to-primary-green/20 rounded-full flex items-center justify-center shadow-inner">
            <svg className="w-12 h-12 text-primary-green" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
            </svg>
          </div>
          <p className="text-lg font-semibold text-gray-700">No nearby food swaps within {radius} km.</p>
          <p className="text-sm text-gray-400 mt-1.5">Try refreshing your location or check back later.</p>
        </div>
      )}

      {!loading && swaps.length > 0 && (
        <div className="space-y-3">
          {swaps.map((meal, idx) => (
            <div
              key={meal.id}
              className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden transition-all hover:shadow-md animate-fade-up"
              style={{ animationDelay: `${idx * 0.05}s` }}
            >
              {meal.image && (
                <div className="relative h-36 overflow-hidden">
                  <img src={meal.image} alt={meal.title} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />
                </div>
              )}
              <div className="p-4 sm:p-5">
                <div className="flex items-start gap-3 mb-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-white font-bold text-sm shadow-sm shrink-0">
                    {meal.chef?.username?.[0]?.toUpperCase() || '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-gray-900">{meal.title}</h3>
                    <p className="text-sm text-gray-500">by {meal.chef?.username}</p>
                  </div>
                  <span className="text-xs px-2.5 py-1 rounded-full font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                    Swap
                  </span>
                </div>

                {meal.wanted_in_exchange && (
                  <div className="mb-3 p-3 bg-gray-50 rounded-xl border border-gray-100">
                    <p className="text-xs font-medium text-gray-500 mb-0.5">Looking for:</p>
                    <p className="text-sm text-gray-700">{meal.wanted_in_exchange}</p>
                  </div>
                )}

                {showForm && swapForm.mealId === meal.id ? (
                  <div className="space-y-3 pt-3 border-t border-gray-100">
                    {userMeals.length > 0 && (
                      <select
                        value={swapForm.offeredMealId || ''}
                        onChange={(e) => setSwapForm({ ...swapForm, offeredMealId: e.target.value || null })}
                        className="input text-sm"
                      >
                        <option value="">No specific meal — just offer description</option>
                        {userMeals.filter(m => m.portions_available > 0).map(m => (
                          <option key={m.id} value={m.id}>{m.title}</option>
                        ))}
                      </select>
                    )}
                    <textarea
                      value={swapForm.offer}
                      onChange={(e) => setSwapForm({ ...swapForm, offer: e.target.value })}
                      placeholder="Describe what you're offering in exchange..."
                      className="input text-sm min-h-[80px]"
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={() => { setSwapForm({ mealId: null, offer: '', offeredMealId: null }); setShowForm(false) }}
                        className="flex-1 py-2.5 bg-gray-100 text-gray-600 text-sm font-semibold rounded-xl hover:bg-gray-200 transition-all active:scale-95"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleRequestSwap(meal.id)}
                        disabled={requestingId === meal.id}
                        className="flex-1 py-2.5 bg-gradient-to-r from-primary-green to-primary-green-dark text-white text-sm font-semibold rounded-xl hover:from-primary-green-dark hover:to-primary-green transition-all shadow-sm active:scale-95 disabled:opacity-50"
                      >
                        {requestingId === meal.id ? 'Sending...' : 'Send Request'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => openForm(meal)}
                    disabled={meal.chef?.id === profile?.user?.id}
                    className="w-full py-2.5 bg-gradient-to-r from-amber-400 to-amber-600 text-white text-sm font-semibold rounded-xl hover:from-amber-500 hover:to-amber-700 transition-all shadow-sm active:scale-95 disabled:opacity-50"
                  >
                    {meal.chef?.id === profile?.user?.id ? 'Your Listing' : 'Request Swap'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <LoginRequiredModal
        open={loginModal.open}
        onClose={() => setLoginModal({ open: false, message: '' })}
        message={loginModal.message}
      />
    </div>
  )
}
