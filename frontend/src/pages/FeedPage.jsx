import { useEffect, useState, useMemo, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import useMealsStore from '../stores/mealsStore'
import useAuthStore from '../stores/authStore'
import useGuestStore from '../stores/guestStore'
import useOrders from '../hooks/useOrders'
import { useToast } from '../components/Toast'
import LoadingSpinner, { SkeletonCard } from '../components/LoadingSpinner'
import TextField from '../components/TextField'
import CityAutocomplete from '../components/CityAutocomplete'
import LoginRequiredModal from '../components/LoginRequiredModal'
import api from '../services/api'

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'marketplace', label: 'Marketplace' },
  { value: 'CASH', label: 'Cash' },
  { value: 'CREDIT', label: 'Credits' },
  { value: 'SWAP', label: 'Swap' },
]

export default function FeedPage() {
  const { meals, fetchMeals, loading } = useMealsStore()
  const { profile, isAuthenticated } = useAuthStore()
  const { city: guestCity, setCity, completeOnboarding } = useGuestStore()
  const { placeOrder } = useOrders()
  const toast = useToast()
  const navigate = useNavigate()
  const [filters, setFilters] = useState({ radius: 1.5, mode: 'all' })
  const [search, setSearch] = useState('')
  const [orderingId, setOrderingId] = useState(null)
  const [loginModal, setLoginModal] = useState({ open: false, message: '' })

  const [welcomeMode, setWelcomeMode] = useState(null)
  const [countries, setCountries] = useState([])
  const [country, setCountry] = useState(null)
  const [welcomeCity, setWelcomeCity] = useState(null)
  const [locating, setLocating] = useState(false)
  const [showChangeCity, setShowChangeCity] = useState(false)

  const hasCity = profile?.city_id != null || guestCity?.id != null
  const locationChosen = hasCity
  const displayCityName = isAuthenticated ? (profile?.city_name || null) : (guestCity?.name || null)

  useEffect(() => {
    api.get('/users/countries/').then(({ data }) => {
      setCountries(data)
      const pk = data.find(c => c.code === 'PK')
      if (pk) setCountry(pk)
    }).catch(() => {})
  }, [])

  useEffect(() => {
    if (locationChosen) loadMeals()
  }, [filters, locationChosen])

  const loadMeals = () => {
    if (!hasCity) return
    const params = { radius: filters.radius, mode: filters.mode }
    if (hasCity) params.city_id = profile?.city_id || guestCity?.id
    fetchMeals(params)
  }

  const handleOrder = async (mealId) => {
    if (!isAuthenticated) {
      setLoginModal({ open: true, message: 'Sign in to place an order.' })
      return
    }
    setOrderingId(mealId)
    const result = await placeOrder(mealId, 1, 'SELF_PICKUP', filters.radius)
    setOrderingId(null)
    if (result === true) toast.success('Order placed successfully!')
    else toast.error(result || 'Failed to place order. Please try again.')
  }

  const handleUseGPS = () => {
    setLocating(true)
    if (!navigator.geolocation) {
      setLocating(false)
      setWelcomeMode('manual')
      return
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        let matched = null
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${pos.coords.latitude}&lon=${pos.coords.longitude}&format=json&accept-language=en`,
            { signal: AbortSignal.timeout(10000) }
          )
          const geo = await res.json()
          const addr = geo.address || {}
          const cityName = addr.city || addr.town || addr.village || addr.county
          if (cityName && country) {
            const { data: cities } = await api.get('/users/cities/', {
              params: { q: cityName, country_id: country.id }
            })
            matched = cities.find(c => c.name.toLowerCase() === cityName.toLowerCase()) || null
            if (matched) {
              setCity(matched)
            }
          }
        } catch { /* silent */ }
        setLocating(false)
        completeOnboarding(matched || { id: null, name: 'GPS location' })
      },
      () => {
        setLocating(false)
        setWelcomeMode('manual')
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 120000 }
    )
  }

  const handleCitySelect = () => {
    if (!welcomeCity) return
    setCity(welcomeCity)
    completeOnboarding(welcomeCity)
    setWelcomeMode(null)
    setShowChangeCity(false)
  }

  const handleChangeCity = () => {
    setWelcomeMode('manual')
    setShowChangeCity(true)
  }

  const filteredMeals = useMemo(() => {
    if (!search.trim()) return meals
    const q = search.toLowerCase()
    return meals.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.description?.toLowerCase().includes(q) ||
        m.wanted_in_exchange?.toLowerCase().includes(q)
    )
  }, [meals, search])

  if (!locationChosen && !locating) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4 relative overflow-hidden">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-20 -left-20 w-72 h-72 bg-primary-green/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-20 -right-20 w-80 h-80 bg-mustard/10 rounded-full blur-3xl" />
        </div>

        <div className="w-full max-w-md relative animate-fade-up">
          <div className="text-center mb-8">
            <div className="w-20 h-20 mx-auto mb-5 bg-gradient-to-br from-primary-green to-primary-green-dark rounded-2xl flex items-center justify-center shadow-lg shadow-primary-green/20 animate-bounce-in">
              <svg className="w-10 h-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-primary-green">Discover Homemade Meals</h1>
            <p className="text-gray-500 mt-2">Choose how you'd like to explore.</p>
          </div>

          <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-xl shadow-gray-200/50 border border-gray-100 p-6 sm:p-8 animate-scale-in">
            {!welcomeMode && (
              <div className="space-y-3">
                <button
                  onClick={handleUseGPS}
                  disabled={locating}
                  className="w-full py-3.5 bg-gradient-to-r from-primary-green to-primary-green-dark text-white rounded-xl font-semibold hover:from-primary-green-dark hover:to-primary-green disabled:opacity-50 transition-all shadow-lg shadow-primary-green/20 active:scale-[0.98] flex items-center justify-center gap-2.5"
                >
                  {locating ? (
                    <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  )}
                  {locating ? 'Detecting location...' : 'Use Current Location'}
                </button>

                <div className="relative flex items-center gap-3">
                  <div className="flex-1 border-t border-gray-200" />
                  <span className="text-xs text-gray-400 font-medium">or</span>
                  <div className="flex-1 border-t border-gray-200" />
                </div>

                <button
                  onClick={() => setWelcomeMode('manual')}
                  className="w-full py-3.5 border-2 border-dashed border-gray-200 text-gray-600 rounded-xl font-semibold hover:border-primary-green/50 hover:text-primary-green hover:bg-primary-green/5 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                  </svg>
                  Choose City
                </button>
              </div>
            )}

            {welcomeMode === 'manual' && (
              <div className="space-y-4 animate-slide-up">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Country</label>
                  <select
                    value={country?.id || ''}
                    onChange={(e) => {
                      const c = countries.find(c => c.id === Number(e.target.value))
                      setCountry(c || null)
                      setWelcomeCity(null)
                    }}
                    className="input appearance-none"
                  >
                    <option value="">Select country...</option>
                    {countries.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">City</label>
                  <CityAutocomplete
                    value={welcomeCity}
                    onChange={setWelcomeCity}
                    placeholder="Search your city..."
                    countryId={country?.id}
                  />
                </div>
                <button
                  onClick={handleCitySelect}
                  disabled={!welcomeCity}
                  className="w-full py-3.5 bg-gradient-to-r from-primary-green to-primary-green-dark text-white rounded-xl font-semibold hover:from-primary-green-dark hover:to-primary-green disabled:opacity-40 transition-all shadow-lg shadow-primary-green/20 active:scale-[0.98] mt-2"
                >
                  Explore Meals
                </button>
                <button
                  onClick={() => setWelcomeMode(null)}
                  className="w-full text-sm text-gray-400 hover:text-gray-600 font-medium transition-colors py-1"
                >
                  Back
                </button>
              </div>
            )}
          </div>

          <p className="text-center text-xs text-gray-400 mt-6">
            You can always change your location later.
          </p>
        </div>
      </div>
    )
  }

  if (locating) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <span className="w-10 h-10 border-3 border-primary-green/30 border-t-primary-green rounded-full animate-spin block mx-auto mb-4" />
          <p className="text-gray-500">Finding meals near you...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4 animate-fade-up">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-amber-600">Discover</p>
        <h1 className="text-2xl font-bold text-primary-green">
          {displayCityName ? `Homemade Meals in ${displayCityName}` : 'Nearby Meals'}
        </h1>
      </div>

      <TextField
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search meals, ingredients, or swaps..."
        prefix={
          <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        }
        suffix={search ? (
          <button type="button" onClick={() => setSearch('')} className="text-gray-400 hover:text-gray-600 p-0.5">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        ) : null}
      />

      <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-hide">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => f.value === 'SWAP' ? navigate('/food-swaps') : setFilters({ ...filters, mode: f.value })}
            className={`shrink-0 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
              f.value === 'SWAP'
                ? 'bg-white text-gray-600 border border-gray-200 hover:border-gray-300 hover:bg-gray-50 shadow-sm'
                : filters.mode === f.value
                  ? 'bg-primary-green text-white shadow-md shadow-primary-green/20'
                  : 'bg-white text-gray-600 border border-gray-200 hover:border-gray-300 hover:bg-gray-50 shadow-sm'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <SkeletonCard key={i} />)}
        </div>
      ) : filteredMeals.length === 0 ? (
        <div className="text-center py-16 animate-fade-up">
          <div className="w-24 h-24 mx-auto mb-5 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center shadow-inner">
            <svg className="w-12 h-12 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 15.546c-.523 0-1.046.151-1.5.454a2.704 2.704 0 01-3 0 2.704 2.704 0 00-3 0 2.704 2.704 0 01-3 0 2.704 2.704 0 00-3 0 2.704 2.704 0 01-3 0A1.5 1.5 0 003 15.546M12 2v4m0 0a2 2 0 100 4 2 2 0 000-4z" />
            </svg>
          </div>
          <p className="text-lg font-semibold text-gray-700">No meals found in your selected area</p>
          <p className="text-sm text-gray-400 mt-1.5">Try increasing the search radius, switching to a different city, or check back later</p>
          {guestCity?.id && (
            <button
              onClick={handleChangeCity}
              className="mt-4 text-sm text-primary-green font-semibold hover:underline"
            >
              Change city
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredMeals.map((meal, idx) => (
            <div
              key={meal.id}
              className={`bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden transition-all hover:shadow-md active:scale-[0.99] animate-fade-up`}
              style={{ animationDelay: `${idx * 0.05}s` }}
            >
              {meal.image && (
                <div className="relative h-44 sm:h-52 overflow-hidden">
                  <img src={meal.image} alt={meal.title} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
                  <span
                    className={`absolute top-3 right-3 text-xs px-3 py-1.5 rounded-full font-semibold shadow-lg backdrop-blur-sm ${
                      meal.pricing_mode === 'CASH' ? 'bg-blue-500/90 text-white' :
                      meal.pricing_mode === 'CREDIT' ? 'bg-purple-500/90 text-white' :
                      'bg-primary-green/90 text-white'
                    }`}
                  >
                    {meal.pricing_mode === 'CASH' ? `Rs ${meal.price}` :
                     meal.pricing_mode === 'CREDIT' ? `${meal.price} credits` :
                     'Swap'}
                  </span>
                  {meal.is_preorder && (
                    <span className="absolute top-3 left-3 text-xs px-3 py-1.5 rounded-full font-semibold shadow-lg bg-amber-500/90 text-white backdrop-blur-sm flex items-center gap-1">
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Pre-order
                    </span>
                  )}
                </div>
              )}
              <div className="p-4 sm:p-5">
                <div className="flex items-start gap-3 mb-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-primary-green-400 to-primary-green-600 rounded-full flex items-center justify-center text-white text-sm font-bold shadow-sm shrink-0">
                    {meal.chef?.username?.[0]?.toUpperCase() || '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-gray-900 text-lg">{meal.title}</h3>
                      <span
                        className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full font-semibold ${
                          meal.pricing_mode === 'CASH' ? 'bg-blue-50 text-blue-600' :
                          meal.pricing_mode === 'CREDIT' ? 'bg-purple-50 text-purple-600' :
                          'bg-primary-green/10 text-primary-green'
                        }`}
                      >
                        {meal.pricing_mode}
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">by {meal.chef?.username}</p>
                  </div>
                </div>

                <p className="text-sm text-gray-600 leading-relaxed line-clamp-2">{meal.description}</p>

                {meal.pricing_mode === 'SWAP' && meal.wanted_in_exchange && (
                  <div className="mt-3 p-3 bg-primary-green/10 rounded-xl border border-primary-green/20">
                    <p className="text-xs font-semibold text-primary-green flex items-center gap-1.5">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                      </svg>
                      Looking for:
                    </p>
                    <p className="text-sm text-primary-green-dark mt-0.5">{meal.wanted_in_exchange}</p>
                  </div>
                )}

                <div className="flex items-center gap-3 mt-3 text-xs text-gray-400 flex-wrap">
                  <span className="flex items-center gap-1">
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                    </svg>
                    {meal.portions_available} portion{meal.portions_available !== 1 ? 's' : ''}
                  </span>
                  {meal.is_preorder && meal.available_at && (
                    <span className="text-amber-500 flex items-center gap-1">
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      {new Date(meal.available_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  )}
                </div>

                <div className="mt-4 pt-4 border-t border-gray-100 flex items-center gap-2">
                  {meal.pricing_mode === 'SWAP' ? (
                    <button
                      onClick={() => navigate('/food-swaps')}
                      className="flex-1 py-2.5 bg-gradient-to-r from-amber-400 to-amber-600 text-white text-sm font-semibold rounded-xl hover:from-amber-500 hover:to-amber-700 transition-all shadow-sm active:scale-[0.98]"
                    >
                      Browse Swaps
                    </button>
                  ) : (
                    <button
                      onClick={() => handleOrder(meal.id)}
                      disabled={meal.portions_available < 1 || meal.chef?.id === profile?.user?.id || orderingId === meal.id}
                      className="flex-1 py-2.5 bg-gradient-to-r from-primary-green to-primary-green-dark text-white text-sm font-semibold rounded-xl hover:from-primary-green-dark hover:to-primary-green disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm shadow-primary-green/20 active:scale-[0.98]"
                    >
                      {orderingId === meal.id ? (
                        <span className="flex items-center justify-center gap-2">
                          <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          Ordering...
                        </span>
                      ) : meal.portions_available < 1 ? 'Sold Out' : meal.chef?.id === profile?.user?.id ? 'Your Meal' : 'Order Now'}
                    </button>
                  )}
                </div>

                {orderingId === meal.id && meal.pricing_mode !== 'SWAP' && (
                  <div className="mt-4 pt-4 border-t border-gray-100 flex gap-3 justify-end animate-slide-up">
                    <button
                      onClick={() => setOrderingId(null)}
                      className="px-4 py-2 text-sm text-gray-500 hover:text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => handleOrder(meal.id)}
                      disabled={orderingId === meal.id}
                      className="px-5 py-2 bg-primary-green text-white text-sm font-semibold rounded-xl hover:bg-primary-green-dark transition-all shadow-sm active:scale-[0.98] disabled:opacity-50 flex items-center gap-2"
                    >
                      {orderingId === meal.id ? (
                        <>
                          <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          Placing...
                        </>
                      ) : (
                        'Confirm Order'
                      )}
                    </button>
                  </div>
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

      {showChangeCity && welcomeMode === 'manual' && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center px-4 animate-fade-in">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => { setShowChangeCity(false); setWelcomeMode(null) }} />
          <div className="relative bg-white rounded-3xl shadow-2xl p-6 sm:p-8 w-full max-w-sm animate-scale-in">
            <h2 className="text-lg font-bold text-gray-900 mb-2">Change City</h2>
            <p className="text-sm text-gray-500 mb-5">Select a new city to discover meals.</p>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Country</label>
                <select
                  value={country?.id || ''}
                  onChange={(e) => {
                    const c = countries.find(c => c.id === Number(e.target.value))
                    setCountry(c || null)
                    setWelcomeCity(null)
                  }}
                  className="input appearance-none"
                >
                  <option value="">Select country...</option>
                  {countries.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">City</label>
                <CityAutocomplete
                  value={welcomeCity}
                  onChange={setWelcomeCity}
                  placeholder="Search your city..."
                  countryId={country?.id}
                />
              </div>
              <button
                onClick={handleCitySelect}
                disabled={!welcomeCity}
                className="w-full py-3 bg-gradient-to-r from-primary-green to-primary-green-dark text-white rounded-xl font-semibold hover:from-primary-green-dark hover:to-primary-green disabled:opacity-40 transition-all shadow-lg shadow-primary-green/20 active:scale-[0.98] mt-2"
              >
                Change City
              </button>
              <button
                onClick={() => { setShowChangeCity(false); setWelcomeMode(null) }}
                className="w-full text-sm text-gray-400 hover:text-gray-600 font-medium transition-colors py-1"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
