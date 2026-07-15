import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { BRAND_MOTTO } from '../constants'
import useGuestStore from '../stores/guestStore'
import CityAutocomplete from '../components/CityAutocomplete'
import api from '../services/api'

export default function OnboardingPage() {
  const navigate = useNavigate()
  const { setCity, completeOnboarding } = useGuestStore()
  const [countries, setCountries] = useState([])
  const [country, setCountry] = useState(null)
  const [city, setCityState] = useState(null)
  const [loading, setLoading] = useState(false)
  const [mode, setMode] = useState(null)

  useEffect(() => {
    api.get('/users/countries/').then(({ data }) => {
      setCountries(data)
      const pk = data.find(c => c.code === 'PK')
      if (pk) setCountry(pk)
    }).catch(() => {})
  }, [])

  const handleUseGPS = () => {
    setLoading(true)
    if (!navigator.geolocation) {
      setMode('manual')
      setLoading(false)
      return
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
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
            const match = cities.find(c => c.name.toLowerCase() === cityName.toLowerCase()) || null
            if (match) {
              setCityState(match)
            }
          }
        } catch { /* silent */ }
        setLoading(false)
        completeOnboarding(city || { id: null, name: 'GPS location' })
        navigate('/feed', { replace: true })
      },
      () => {
        setLoading(false)
        setMode('manual')
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 120000 }
    )
  }

  const handleManualSubmit = () => {
    if (!city) return
    completeOnboarding(city)
    navigate('/feed', { replace: true })
  }

  return (
    <div className="min-h-screen bg-cream flex items-center justify-center px-4 relative overflow-hidden">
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
          <h1 className="text-3xl font-extrabold tracking-tight text-primary-green">ikGhar</h1>
           <p className="mt-2 font-serif text-lg italic text-amber-700">{BRAND_MOTTO}</p>
          <p className="text-gray-400 mt-3 text-sm">Discover home-cooked meals near you</p>
        </div>

        <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-xl shadow-gray-200/50 border border-gray-100 p-8 animate-scale-in">
          <h2 className="text-lg font-bold text-gray-900 mb-2">Where are you?</h2>
          <p className="text-sm text-gray-500 mb-6">Set your location to find meals near you.</p>

          {!mode && (
            <div className="space-y-3">
              <button
                onClick={handleUseGPS}
                disabled={loading}
                className="w-full py-3.5 bg-gradient-to-r from-primary-green to-primary-green-dark text-white rounded-xl font-semibold hover:from-primary-green-dark hover:to-primary-green disabled:opacity-50 transition-all shadow-lg shadow-primary-green/20 active:scale-[0.98] flex items-center justify-center gap-2.5"
              >
                {loading ? (
                  <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                )}
                {loading ? 'Detecting location...' : 'Use Current Location'}
              </button>

              <div className="relative flex items-center gap-3">
                <div className="flex-1 border-t border-gray-200" />
                <span className="text-xs text-gray-400 font-medium">or</span>
                <div className="flex-1 border-t border-gray-200" />
              </div>

              <button
                onClick={() => setMode('manual')}
                className="w-full py-3.5 border-2 border-dashed border-gray-200 text-gray-600 rounded-xl font-semibold hover:border-primary-green/50 hover:text-primary-green hover:bg-primary-green/5 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
                Select City Manually
              </button>
            </div>
          )}

          {mode === 'manual' && (
            <div className="space-y-4 animate-slide-up">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Country</label>
                <select
                  value={country?.id || ''}
                  onChange={(e) => {
                    const c = countries.find(c => c.id === Number(e.target.value))
                    setCountry(c || null)
                    setCityState(null)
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
                  value={city}
                  onChange={setCityState}
                  placeholder="Search your city..."
                  countryId={country?.id}
                />
              </div>
              <button
                onClick={handleManualSubmit}
                disabled={!city}
                className="w-full py-3.5 bg-gradient-to-r from-primary-green to-primary-green-dark text-white rounded-xl font-semibold hover:from-primary-green-dark hover:to-primary-green disabled:opacity-40 transition-all shadow-lg shadow-primary-green/20 active:scale-[0.98] mt-2"
              >
                Continue
              </button>
              <button
                onClick={() => setMode(null)}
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
