import { useState, useEffect, useRef } from 'react'
import useAuthStore from '../stores/authStore'
import { useToast } from '../components/Toast'
import LoadingSpinner from '../components/LoadingSpinner'
import CityAutocomplete from '../components/CityAutocomplete'
import TextField from '../components/TextField'
import api from '../services/api'
import { reverseGeocode, formatAddress, extractCountry, extractCountryCode, extractCity } from '../services/geocode'

export default function ProfilePage() {
  const { profile, fetchProfile, updateProfile, loading } = useAuthStore()
  const toast = useToast()
  const fileInputRef = useRef(null)
  const [form, setForm] = useState({
    address_text: '',
    lat: '',
    lon: '',
    country: null,
    city: null,
  })
  const [countries, setCountries] = useState([])
  const [coordError, setCoordError] = useState('')
  const [cnicUploading, setCnicUploading] = useState(false)
  const [cnicResult, setCnicResult] = useState(null)

  useEffect(() => {
    api.get('/users/countries/').then(({ data }) => setCountries(data)).catch(() => {})
  }, [])

  useEffect(() => {
    if (profile) {
      const next = {
        address_text: profile.address_text || '',
        lat: profile.latitude != null ? String(profile.latitude) : '',
        lon: profile.longitude != null ? String(profile.longitude) : '',
        country: profile.country_id ? { id: profile.country_id, name: profile.country_name } : null,
        city: profile.city_id ? { id: profile.city_id, name: profile.city_name } : null,
      }
      console.log('[PROFILE EFFECT] profile loaded → form:', JSON.stringify(next))
      setForm(next)
    }
  }, [profile])

  useEffect(() => {
    if (countries.length > 0 && profile && !profile.country_id) {
      const pk = countries.find(c => c.code === 'PK')
      if (pk) setForm(prev => ({ ...prev, country: pk }))
    }
  }, [countries, profile])

  const validateCoordinates = (lon, lat) => {
    if (!lon && !lat) return true
    const lonNum = parseFloat(lon)
    const latNum = parseFloat(lat)
    if (isNaN(lonNum) || isNaN(latNum)) {
      setCoordError('Coordinates must be valid numbers.')
      return false
    }
    if (lonNum < -180 || lonNum > 180) {
      setCoordError('Longitude must be between -180 and 180.')
      return false
    }
    if (latNum < -90 || latNum > 90) {
      setCoordError('Latitude must be between -90 and 90.')
      return false
    }
    setCoordError('')
    return true
  }

  const handleChange = (field, value) => {
    const newForm = { ...form, [field]: value }
    setForm(newForm)
    if (newForm.lat && newForm.lon) {
      validateCoordinates(newForm.lon, newForm.lat)
    } else {
      setCoordError('')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (form.lat && form.lon && !validateCoordinates(form.lon, form.lat)) return

    const payload = { address_text: form.address_text }
    if (form.country?.id) payload.country_id = form.country.id
    if (form.city?.id) payload.city_id = form.city.id
    if (form.lat && form.lon) {
      payload.coordinates = [Number(form.lon), Number(form.lat)]
    }
    console.log('[SUBMIT] form state:', JSON.stringify(form))
    console.log('[SUBMIT] payload → backend:', JSON.stringify(payload))
    const success = await updateProfile(payload)
    console.log('[SUBMIT] updateProfile returned:', success)
    console.log('[SUBMIT] profile in store after save:', JSON.stringify(useAuthStore.getState().profile))
    if (success) {
      toast.success('Profile updated successfully!')
    } else {
      toast.error('Failed to update profile.')
    }
  }

  const useCurrentLocation = () => {
    const matchCity = async (cityName, country) => {
      if (!cityName || !country?.id) return null
      try {
        const { data: cities } = await api.get('/users/cities/', {
          params: { q: cityName, country_id: country.id }
        })
        return cities.find(c => c.name.toLowerCase() === cityName.toLowerCase()) || null
      } catch {
        return null
      }
    }

    const updateLocation = async (lon, lat, ipData) => {
      setForm((prev) => ({ ...prev, lat: lat.toFixed(6), lon: lon.toFixed(6) }))
      setCoordError('')

      try {
        let country = null
        let city = null
        let addressText = ''

        if (ipData) {
          const { city: cityName, region, country_name, country_code } = ipData
          addressText = [cityName, region, country_name].filter(Boolean).join(', ')
          country = countries.find(c => c.name === country_name || c.code === country_code) || null
          city = await matchCity(cityName, country)
        } else {
          const result = await reverseGeocode(lat, lon)
          const addr = result.address || {}
          addressText = formatAddress(result)

          const name = extractCountry(addr)
          const code = extractCountryCode(addr)
          country = countries.find(c => c.name.toLowerCase() === name?.toLowerCase() || c.code === code) || null
          city = await matchCity(extractCity(addr), country)
        }

        setForm((prev) => ({
          ...prev,
          address_text: addressText,
          country: country || prev.country,
          city: city || prev.city,
        }))
        toast.success('Location found: ' + (addressText || `${lat}, ${lon}`))
      } catch (e) {
        console.warn('Reverse geocoding failed:', e)
        toast.info('Unable to determine your address automatically. Please enter it manually.')
      }
    }

    const tryIpGeolocation = async () => {
      try {
        const res = await fetch('https://ipapi.co/json/', { signal: AbortSignal.timeout(10000) })
        if (!res.ok) throw new Error(res.statusText)
        const data = await res.json()
        if (data.latitude && data.longitude) {
          await updateLocation(data.longitude, data.latitude, data)
          return true
        }
      } catch (e) {
        console.warn('IP geolocation failed:', e)
      }
      return false
    }

    const tryBrowser = () => {
      if (!navigator.geolocation) {
        toast.info('Trying IP-based location...')
        tryIpGeolocation().then((ok) => {
          if (!ok) toast.error('Location unavailable. Enter coordinates manually.')
        })
        return
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => updateLocation(pos.coords.longitude, pos.coords.latitude),
        async (err) => {
          console.warn('Browser geolocation failed:', err.code, err.message)
          if (err.code === 1) {
            toast.info('Location permission denied. Trying IP-based location...')
            const ok = await tryIpGeolocation()
            if (!ok) toast.error('Enable location access in browser settings or enter manually.')
          } else {
            toast.info('GPS unavailable. Trying IP-based location...')
            const ok = await tryIpGeolocation()
            if (!ok) toast.error('Could not get location. Enter coordinates manually.')
          }
        },
        { enableHighAccuracy: false, timeout: 15000, maximumAge: 120000 }
      )
    }

    toast.info('Fetching your location...')
    if (window.Capacitor?.isNativePlatform()) {
      import('@capacitor/geolocation').then(({ Geolocation }) => {
        Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 30000 })
          .then((pos) => updateLocation(pos.coords.longitude, pos.coords.latitude))
          .catch(() => tryBrowser())
      }).catch(() => tryBrowser())
    } else {
      tryBrowser()
    }
  }

  const handleCnicUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    const formData = new FormData()
    formData.append('image', file)

    setCnicUploading(true)
    setCnicResult(null)
    try {
      const { data } = await api.post('/users/verify-cnic/', formData)
      setCnicResult(data)
      if (data.is_verified) {
        toast.success(data.message || 'Identity verified!')
        fetchProfile()
      } else {
        toast.error(data.message || 'Could not detect CNIC. Try a clearer photo.')
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Verification failed. Please try again.')
    } finally {
      setCnicUploading(false)
    }
  }

  if (!profile) return <LoadingSpinner text="Loading profile..." />

  const user = profile?.user || {}

  return (
    <div className="max-w-lg mx-auto space-y-6 animate-fade-in">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-amber-600">Account</p>
        <h1 className="text-2xl font-bold text-primary-green">Profile</h1>
      </div>

      <div className="bg-gradient-to-br from-primary-green to-primary-green-dark rounded-2xl p-6 text-white relative overflow-hidden shadow-xl shadow-primary-green/20">
        <div className="absolute top-0 right-0 w-40 h-40 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />
        <div className="relative flex items-center gap-4">
          <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center text-white font-bold text-2xl shadow-inner ring-2 ring-white/30">
            {profile?.user?.username?.[0]?.toUpperCase() || '?'}
          </div>
          <div>
            <p className="font-bold text-xl">{profile?.user?.username}</p>
            <p className="text-primary-green/50 text-sm">{profile?.user?.phone_number}</p>
            <span className="inline-block mt-1 text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/20 text-white font-semibold">
              {profile?.user?.user_type}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="bg-gradient-to-br from-primary-green/10 to-primary-green/20 rounded-2xl p-4 text-center shadow-sm border border-primary-green/20">
          <p className="text-2xl font-extrabold text-primary-green">{Number(profile?.average_hygiene_rating || 0).toFixed(1)}</p>
          <p className="text-xs text-primary-green/80 font-medium mt-1">Hygiene</p>
          <div className="flex justify-center gap-0.5 mt-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <svg key={n} className={`w-3 h-3 ${n <= Math.round(Number(profile?.average_hygiene_rating || 0)) ? 'text-primary-green' : 'text-gray-200'}`} fill="currentColor" viewBox="0 0 20 20">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
            ))}
          </div>
        </div>
        <div className="bg-gradient-to-br from-blue-50 to-blue-100/50 rounded-2xl p-4 text-center shadow-sm border border-blue-100/50">
          <p className="text-2xl font-extrabold text-blue-700">{Number(profile?.average_accuracy_rating || 0).toFixed(1)}</p>
          <p className="text-xs text-blue-600 font-medium mt-1">Accuracy</p>
          <div className="flex justify-center gap-0.5 mt-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <svg key={n} className={`w-3 h-3 ${n <= Math.round(Number(profile?.average_accuracy_rating || 0)) ? 'text-blue-400' : 'text-gray-200'}`} fill="currentColor" viewBox="0 0 20 20">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
            ))}
          </div>
        </div>
        <div className="bg-gradient-to-br from-amber-50 to-amber-100/50 rounded-2xl p-4 text-center shadow-sm border border-amber-100/50">
          <p className="text-2xl font-extrabold text-amber-700">{Number(profile?.average_courtesy_rating || 0).toFixed(1)}</p>
          <p className="text-xs text-amber-600 font-medium mt-1">Courtesy</p>
          <div className="flex justify-center gap-0.5 mt-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <svg key={n} className={`w-3 h-3 ${n <= Math.round(Number(profile?.average_courtesy_rating || 0)) ? 'text-amber-400' : 'text-gray-200'}`} fill="currentColor" viewBox="0 0 20 20">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
        <h2 className="font-bold text-gray-900 flex items-center gap-2.5">
          <div className="w-8 h-8 bg-purple-100 rounded-xl flex items-center justify-center">
            <svg className="w-4 h-4 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" />
            </svg>
          </div>
          Identity Verification
          {user.is_cnic_verified && (
            <span className="ml-auto text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-full bg-green-100 text-green-700 font-bold flex items-center gap-1">
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
              Verified
            </span>
          )}
        </h2>

        {user.is_cnic_verified ? (
          <div className="bg-green-50 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Gender</span>
              <span className="text-sm font-bold text-gray-900 capitalize">{user.gender?.toLowerCase() === 'male' ? 'Male' : user.gender?.toLowerCase() === 'female' ? 'Female' : user.gender || '-'}</span>
            </div>
            {user.cnic_number && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">CNIC Number</span>
                <span className="text-sm font-mono text-gray-900">{user.cnic_number}</span>
              </div>
            )}
            {cnicResult && (
              <div className="text-xs text-gray-500 mt-2 pt-2 border-t border-green-100">
                OCR confidence: {(Number(cnicResult.confidence) * 100).toFixed(0)}%
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-gray-500">Upload your CNIC front photo to verify your identity and gender.</p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleCnicUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={cnicUploading}
              className="w-full py-8 border-2 border-dashed border-purple-200 rounded-xl text-purple-500 hover:border-purple-400 hover:bg-purple-50 transition-all flex flex-col items-center justify-center gap-2 disabled:opacity-50"
            >
              {cnicUploading ? (
                <>
                  <span className="w-8 h-8 border-3 border-purple-200 border-t-purple-600 rounded-full animate-spin" />
                  <span className="text-sm font-medium">Analyzing CNIC...</span>
                  <span className="text-xs text-gray-400">AI extracting identity details</span>
                </>
              ) : (
                <>
                  <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                    <svg className="w-6 h-6 text-purple-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <span className="text-sm font-medium">Tap to upload CNIC front photo</span>
                  <span className="text-xs text-gray-400">AI-powered gender & identity verification</span>
                </>
              )}
            </button>
            {cnicResult && !user.is_cnic_verified && (
              <div className="bg-amber-50 rounded-xl p-3 text-sm text-amber-700 flex items-start gap-2">
                <svg className="w-5 h-5 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
                <span>{cnicResult.message || 'Could not detect CNIC. Try uploading a clearer front-facing photo with good lighting.'}</span>
              </div>
            )}
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-5">
        <h2 className="font-bold text-gray-900 flex items-center gap-2.5">
          <div className="w-8 h-8 bg-primary-green/10 rounded-xl flex items-center justify-center">
            <svg className="w-4 h-4 text-primary-green" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          Location
        </h2>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Country</label>
            <select
              value={form.country?.id || ''}
              onChange={(e) => {
                const c = countries.find(c => c.id === Number(e.target.value))
                setForm({...form, country: c || null, city: null})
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
              value={form.city}
              onChange={(city) => {
                if (city?.id !== form.city?.id) {
                  setForm({...form, city, address_text: '', lat: '', lon: ''})
                } else {
                  setForm({...form, city})
                }
              }}
              placeholder="Search city..."
              countryId={form.country?.id}
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Address</label>
          <TextField
            value={form.address_text}
            onChange={(e) => handleChange('address_text', e.target.value)}
            placeholder="Street, sector, or landmark"
            prefix={
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              </svg>
            }
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Latitude</label>
            <input
              value={form.lat}
              onChange={(e) => handleChange('lat', e.target.value)}
              placeholder="33.6844"
              className="input"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Longitude</label>
            <input
              value={form.lon}
              onChange={(e) => handleChange('lon', e.target.value)}
              placeholder="73.0479"
              className="input"
            />
          </div>
        </div>

        {coordError && (
          <p className="text-sm text-red-500 flex items-center gap-1.5">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {coordError}
          </p>
        )}

        <button
          type="button"
          onClick={useCurrentLocation}
          className="w-full py-2.5 border-2 border-dashed border-gray-200 text-gray-500 rounded-xl text-sm font-medium hover:border-primary-green/50 hover:text-primary-green hover:bg-primary-green/5 transition-all flex items-center justify-center gap-2 group"
        >
          <svg className="w-4 h-4 group-hover:scale-110 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          Use Current Location
        </button>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 bg-gradient-to-r from-primary-green to-primary-green-dark text-white rounded-xl font-medium hover:from-primary-green-dark hover:to-primary-green disabled:opacity-50 transition-all shadow-lg shadow-primary-green/20 active:scale-[0.98] flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              Save Changes
            </>
          )}
        </button>
      </form>
    </div>
  )
}