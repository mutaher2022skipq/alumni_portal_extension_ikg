import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import useAuthStore from './stores/authStore'
import useGuestStore from './stores/guestStore'
import { ToastProvider } from './components/Toast'
import ErrorBoundary from './components/ErrorBoundary'
import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import OnboardingPage from './pages/OnboardingPage'
import FeedPage from './pages/FeedPage'
import CreateMealPage from './pages/CreateMealPage'
import OrdersPage from './pages/OrdersPage'
import SwapPage from './pages/SwapPage'
import FoodSwapPage from './pages/FoodSwapPage'
import WalletPage from './pages/WalletPage'
import ProfilePage from './pages/ProfilePage'
import MyMealsPage from './pages/MyMealsPage'

function SessionBootstrap({ children }) {
  const { isAuthenticated, fetchProfile } = useAuthStore()

  useEffect(() => {
    if (isAuthenticated) fetchProfile()
  }, [isAuthenticated, fetchProfile])

  return children
}

function RequireAuth({ children }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  if (!isAuthenticated) return <Navigate to="/login" replace />
  return children
}

function GuestRoute({ children }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  if (isAuthenticated) return <Navigate to="/feed" replace />
  return children
}

function IndexRedirect() {
  const { isAuthenticated } = useAuthStore()
  if (isAuthenticated) return <Navigate to="/feed" replace />
  return <Navigate to="/feed" replace />
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <BrowserRouter>
          <SessionBootstrap>
            <Routes>
              <Route path="/login" element={<GuestRoute><LoginPage /></GuestRoute>} />
              <Route path="/onboarding" element={<GuestRoute><OnboardingPage /></GuestRoute>} />

              <Route element={<Layout />}>
                {/* Guest-accessible routes */}
                <Route path="/feed" element={<FeedPage />} />
                <Route path="/food-swaps" element={<FoodSwapPage />} />

                {/* Protected routes */}
                <Route path="/meals/new" element={<RequireAuth><CreateMealPage /></RequireAuth>} />
                <Route path="/my-meals" element={<RequireAuth><MyMealsPage /></RequireAuth>} />
                <Route path="/orders" element={<RequireAuth><OrdersPage /></RequireAuth>} />
                <Route path="/swaps" element={<RequireAuth><SwapPage /></RequireAuth>} />
                <Route path="/wallet" element={<RequireAuth><WalletPage /></RequireAuth>} />
                <Route path="/profile" element={<RequireAuth><ProfilePage /></RequireAuth>} />
              </Route>

              <Route path="*" element={<IndexRedirect />} />
            </Routes>
          </SessionBootstrap>
        </BrowserRouter>
      </ToastProvider>
    </ErrorBoundary>
  )
}
