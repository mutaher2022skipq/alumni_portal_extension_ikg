import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import useAuthStore from '../stores/authStore'
import useGuestStore from '../stores/guestStore'
import useSwapStore from '../stores/swapStore'
import useOrders from '../hooks/useOrders'
import LoginRequiredModal from './LoginRequiredModal'
import CityAutocomplete from './CityAutocomplete'
import api from '../services/api'
import { useState, useEffect, useMemo, useCallback } from 'react'
import { BRAND_MOTTO } from '../constants'

const guestNav = [
  { to: '/feed', label: 'Feed', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' },
  { to: '/meals/new', label: 'Sell', icon: 'M12 6v6m0 0v6m0-6h6m-6 0H6' },
  { to: '/wallet', label: 'Wallet', icon: 'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z' },
  { to: '/food-swaps', label: 'Swap', icon: 'M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4' },
]

const authNav = [
  { to: '/feed', label: 'Feed', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' },
  { to: '/meals/new', label: 'Sell', icon: 'M12 6v6m0 0v6m0-6h6m-6 0H6' },
  { to: '/wallet', label: 'Wallet', icon: 'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z' },
  { to: '/food-swaps', label: 'Swap', icon: 'M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4' },
  { to: '/orders', label: 'Orders', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2' },
  { to: '/profile', label: 'Profile', icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z' },
]

const protectedActions = [
  { to: '/meals/new', message: 'Sign in to start sharing your homemade meals.' },
  { to: '/wallet', message: 'Sign in to manage your Food Credits.' },
  { to: '/orders', message: 'Sign in to track your orders.' },
  { to: '/swaps', message: 'Sign in to manage your swap requests.' },
  { to: '/profile', message: 'Sign in to edit your profile.' },
]

export default function Layout() {
  const { user, profile, isAuthenticated, logout } = useAuthStore()
  const { city: guestCity, hasOnboarded, setCity, completeOnboarding } = useGuestStore()
  const { swapRequests, fetchSwapRequests } = useSwapStore()
  const { orders, loading: ordersLoading, fetchOrders } = useOrders()
  const navigate = useNavigate()
  const [isScrolled, setIsScrolled] = useState(false)
  const [loginModal, setLoginModal] = useState({ open: false, message: '' })
  const [showCityDialog, setShowCityDialog] = useState(false)
  const [cityCountries, setCityCountries] = useState([])
  const [cityCountry, setCityCountry] = useState(null)
  const [citySelection, setCitySelection] = useState(null)

  // Fetch swap requests periodically for notification badge
  useEffect(() => {
    if (user) {
      fetchSwapRequests()
      const interval = setInterval(fetchSwapRequests, 30000)
      return () => clearInterval(interval)
    }
  }, [user, fetchSwapRequests])

  // Fetch orders periodically for notification badge
  useEffect(() => {
    if (user) {
      fetchOrders()
      const interval = setInterval(fetchOrders, 30000)
      return () => clearInterval(interval)
    }
  }, [user, fetchOrders])

  const incomingSwaps = useMemo(() => {
    if (!profile?.user?.id || !swapRequests.length) return 0
    return swapRequests.filter(s => s.target_meal?.chef?.id === profile.user.id && s.status === 'PENDING').length
  }, [swapRequests, profile?.user?.id])

  const incomingOrders = useMemo(() => {
    if (!profile?.user?.id || !orders.length || ordersLoading) return 0
    return orders.filter(o => o.meal?.chef?.id === profile.user.id && o.status === 'PENDING').length
  }, [orders, ordersLoading, profile?.user?.id])

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const handleNavClick = useCallback((e, item) => {
    if (isAuthenticated) return
    const action = protectedActions.find(a => a.to === item.to)
    if (action) {
      e.preventDefault()
      setLoginModal({ open: true, message: action.message })
    }
  }, [isAuthenticated])

  useEffect(() => {
    if (showCityDialog && cityCountries.length === 0) {
      api.get('/users/countries/').then(({ data }) => {
        setCityCountries(data)
        const pk = data.find(c => c.code === 'PK')
        if (pk) setCityCountry(pk)
      }).catch(() => {})
    }
  }, [showCityDialog, cityCountries.length])

  const handleCityChange = () => {
    if (!citySelection) return
    setCity(citySelection)
    completeOnboarding(citySelection)
    setShowCityDialog(false)
    setCitySelection(null)
  }

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 10)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const navItems = isAuthenticated ? authNav : guestNav

  return (
    <div className="min-h-screen bg-cream flex flex-col">
      <header className={`sticky top-0 z-50 transition-all duration-200 ${
        isScrolled ? 'shadow-card bg-cream/95 backdrop-blur-md' : 'bg-transparent'
      }`}>
        <div className="max-w-screen-xl mx-auto px-4 py-3 flex items-center justify-between">
          <NavLink to="/feed" className="flex items-center gap-2">
            <div className="w-9 h-9 bg-primary-green rounded-xl flex items-center justify-center shadow-sm">
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
            <div className="hidden sm:block leading-tight">
              <span className="block text-lg font-extrabold tracking-tight text-primary-green">ikGhar</span>
              <span className="block text-[10px] font-medium tracking-wider text-amber-600 -mt-0.5">{BRAND_MOTTO}</span>
            </div>
          </NavLink>

          {guestCity && !isAuthenticated && (
            <button
              onClick={() => {
                setCitySelection(null)
                setShowCityDialog(true)
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded-full text-xs text-gray-500 transition-colors"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              </svg>
              {guestCity.name}
            </button>
          )}

          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <>
                <NavLink to="/wallet" className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-primary-green/10 rounded-full">
                  <div className="w-6 h-6 bg-primary-green rounded-full flex items-center justify-center text-white text-xs font-bold">
                    {user?.username?.[0]?.toUpperCase()}
                  </div>
                  <span className="text-sm text-primary-green font-medium">{user?.username}</span>
                </NavLink>
                <button
                  onClick={handleLogout}
                  className="text-sm text-gray-400 hover:text-red-500 font-medium transition-colors px-3 py-1.5 rounded-lg hover:bg-red-50"
                >
                  <svg className="w-5 h-5 sm:hidden" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                  </svg>
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </>
            ) : (
              <button
                onClick={() => navigate('/login')}
                className="text-sm bg-gradient-to-r from-primary-green to-primary-green-dark text-white font-semibold px-4 py-1.5 rounded-lg hover:from-primary-green-dark hover:to-primary-green transition-all shadow-sm"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-screen-xl w-full mx-auto px-4 pb-28">
        <Outlet />
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-cream/95 backdrop-blur-md border-t border-gray-200 safe-area-inset-bottom">
        <div className="max-w-screen-xl mx-auto flex justify-around">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/feed'}
              onClick={(e) => handleNavClick(e, item)}
              className={({ isActive }) =>
                `flex flex-col items-center py-2.5 px-3 text-[10px] font-medium transition-all min-w-[56px] ${
                  isActive
                    ? 'text-primary-green'
                    : 'text-gray-400'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <div className={`p-1.5 rounded-xl transition-all ${isActive ? 'bg-primary-green/10' : ''} relative`}>
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={isActive ? 2.5 : 1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d={item.icon} />
                    </svg>
                    {item.to === '/food-swaps' && incomingSwaps > 0 && (
                      <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center animate-bounce-in">
                        {incomingSwaps > 9 ? '9+' : incomingSwaps}
                      </span>
                    )}
                    {item.to === '/orders' && incomingOrders > 0 && (
                      <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center animate-bounce-in">
                        {incomingOrders > 9 ? '9+' : incomingOrders}
                      </span>
                    )}
                  </div>
                  <span className="mt-0.5">{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      <LoginRequiredModal
        open={loginModal.open}
        onClose={() => setLoginModal({ open: false, message: '' })}
        message={loginModal.message}
      />

      {showCityDialog && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center px-4 animate-fade-in">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowCityDialog(false)} />
          <div className="relative bg-white rounded-3xl shadow-2xl p-6 sm:p-8 w-full max-w-sm animate-scale-in">
            <h2 className="text-lg font-bold text-gray-900 mb-2">Change City</h2>
            <p className="text-sm text-gray-500 mb-5">Select a new city to discover meals.</p>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Country</label>
                <select
                  value={cityCountry?.id || ''}
                  onChange={(e) => {
                    const c = cityCountries.find(c => c.id === Number(e.target.value))
                    setCityCountry(c || null)
                    setCitySelection(null)
                  }}
                  className="input appearance-none"
                >
                  <option value="">Select country...</option>
                  {cityCountries.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">City</label>
                <CityAutocomplete
                  value={citySelection}
                  onChange={setCitySelection}
                  placeholder="Search your city..."
                  countryId={cityCountry?.id}
                />
              </div>
              <button
                onClick={handleCityChange}
                disabled={!citySelection}
                className="w-full py-3 bg-gradient-to-r from-primary-green to-primary-green-dark text-white rounded-xl font-semibold hover:from-primary-green-dark hover:to-primary-green disabled:opacity-40 transition-all shadow-lg shadow-primary-green/20 active:scale-[0.98] mt-2"
              >
                Change City
              </button>
              <button
                onClick={() => setShowCityDialog(false)}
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
