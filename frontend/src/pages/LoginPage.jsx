import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import useAuthStore from '../stores/authStore'
import CityAutocomplete from '../components/CityAutocomplete'
import TextField from '../components/TextField'
import { BRAND_MOTTO } from '../constants'

export default function LoginPage() {
  const [isRegister, setIsRegister] = useState(false)
  const [form, setForm] = useState({
    username: '',
    password: '',
    phone_number: '',
    user_type: 'BOTH',
    country: null,
    city: null,
  })
  const [countries, setCountries] = useState([])
  const { login, register, loading, error } = useAuthStore()
  const navigate = useNavigate()

  useEffect(() => {
    if (isRegister) {
      import('../services/api').then(({ default: api }) =>
        api.get('/users/countries/').then(({ data }) => {
          setCountries(data)
          const pk = data.find(c => c.code === 'PK')
          if (pk && !form.country) setForm(prev => ({ ...prev, country: pk }))
        }).catch(() => {})
      )
    }
  }, [isRegister])

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    let success
    if (isRegister) {
      const payload = { ...form }
      if (payload.city?.id) {
        payload.city_id = payload.city.id
      }
      delete payload.city
      if (payload.country?.id) {
        payload.country_id = payload.country.id
      }
      delete payload.country
      success = await register(payload)
    } else {
      success = await login(form.username, form.password)
    }
    if (success) navigate('/feed')
  }

  return (
    <div className="min-h-screen bg-cream flex items-center justify-center px-4 relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-20 -left-20 w-72 h-72 bg-primary-green/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-20 -right-20 w-80 h-80 bg-mustard/10 rounded-full blur-3xl" />
        <div className="absolute top-1/3 left-1/4 w-4 h-4 bg-primary-green/20 rounded-full" />
        <div className="absolute top-1/4 right-1/3 w-3 h-3 bg-mustard/20 rounded-full" />
        <div className="absolute bottom-1/3 right-1/4 w-5 h-5 bg-primary-green/10 rounded-full" />
      </div>

      <div className="w-full max-w-md relative animate-fade-up">
        <div className="text-center mb-10">
          <div className="w-20 h-20 mx-auto mb-5 bg-gradient-to-br from-primary-green to-primary-green-dark rounded-2xl flex items-center justify-center shadow-lg shadow-primary-green/20 animate-bounce-in">
            <svg className="w-10 h-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-primary-green">ikGhar</h1>
          <p className="mt-2 font-serif text-lg italic text-amber-700">{BRAND_MOTTO}</p>
          <p className="text-gray-400 mt-2 text-sm">Share home-cooked meals with your neighbors</p>
        </div>

        <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-xl shadow-gray-200/50 border border-gray-100 p-8 relative animate-scale-in">
          <div className="flex mb-7 bg-gray-100 rounded-xl p-1">
            <button
              onClick={() => setIsRegister(false)}
              className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all duration-300 ${
                !isRegister ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => setIsRegister(true)}
              className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all duration-300 ${
                isRegister ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="mb-5 p-3 bg-red-50 text-red-600 text-sm rounded-xl flex items-center gap-2.5 border border-red-100 animate-scale-in">
              <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Username</label>
              <TextField
                name="username"
                value={form.username}
                onChange={handleChange}
                required
                placeholder="Enter your username"
                prefix={
                  <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                }
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Password</label>
              <TextField
                name="password"
                type="password"
                value={form.password}
                onChange={handleChange}
                required
                minLength="8"
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                placeholder="Enter your password"
                prefix={
                  <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                }
              />
            </div>

            {isRegister && (
              <div className="space-y-4 animate-slide-up">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Phone Number</label>
                  <TextField
                    name="phone_number"
                    value={form.phone_number}
                    onChange={handleChange}
                    required
                    autoComplete="tel"
                    placeholder="3XX-XXXXXXX"
                    prefix={
                      <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                      </svg>
                    }
                  />
                </div>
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
                      onChange={(city) => setForm({...form, city})}
                      placeholder="Search city..."
                      countryId={form.country?.id}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">I want to</label>
                  <TextField
                    as="select"
                    name="user_type"
                    value={form.user_type}
                    onChange={handleChange}
                    prefix={
                      <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                    }
                  >
                    <option value="BOTH">Cook & Order</option>
                    <option value="CHEF">Cook only</option>
                    <option value="BUYER">Order only</option>
                  </TextField>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-gradient-to-r from-primary-green to-primary-green-dark text-white rounded-xl font-semibold hover:from-primary-green-dark hover:to-primary-green disabled:opacity-50 transition-all shadow-lg shadow-primary-green/20 active:scale-[0.98] flex items-center justify-center gap-2 mt-6"
            >
              {loading ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Please wait...
                </>
              ) : isRegister ? (
                'Create Account'
              ) : (
                'Sign In'
              )}
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-gray-400 mt-6 animate-fade-in">
          Share home-cooked meals with your neighbors
        </p>
      </div>
    </div>
  )
}