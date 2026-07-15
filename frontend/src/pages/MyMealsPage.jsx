import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'
import { useToast } from '../components/Toast'
import LoadingSpinner from '../components/LoadingSpinner'

function ConfirmModal({ open, title, message, onConfirm, onCancel }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/40 backdrop-blur-sm animate-fade-in" onClick={onCancel}>
      <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 animate-scale-in" onClick={(e) => e.stopPropagation()}>
        <div className="w-12 h-12 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
          <svg className="w-6 h-6 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
        </div>
        <h3 className="text-lg font-bold text-gray-900 text-center">{title}</h3>
        <p className="text-sm text-gray-500 text-center mt-2">{message}</p>
        <div className="flex gap-3 mt-6">
          <button
            onClick={onCancel}
            className="flex-1 py-2.5 text-sm font-medium text-gray-600 bg-gray-100 rounded-xl hover:bg-gray-200 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-2.5 text-sm font-medium text-white bg-red-600 rounded-xl hover:bg-red-700 transition-colors shadow-sm"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  )
}

export default function MyMealsPage() {
  const [meals, setMeals] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const toast = useToast()

  const loadMeals = async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await api.get('/meals/', { params: { mine: true } })
      setMeals(data.results || data)
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not load your meal listings.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadMeals() }, [])

  const removeMeal = async () => {
    if (!deleteTarget) return
    try {
      await api.delete(`/meals/${deleteTarget}/`)
      setMeals((current) => current.filter((meal) => meal.id !== deleteTarget))
      setDeleteTarget(null)
      toast.success('Meal listing deleted.')
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not delete this listing.')
      toast.error('Failed to delete meal listing.')
    }
  }

  return (
    <>
      <section className="space-y-5 animate-fade-up">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-amber-600">Your Kitchen</p>
            <h1 className="text-2xl font-bold text-primary-green">My Meals</h1>
          </div>
          <Link
            to="/meals/new"
            className="rounded-xl bg-gradient-to-r from-primary-green to-primary-green-dark px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary-green/20 hover:from-primary-green-dark hover:to-primary-green transition-all active:scale-95 flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            New Meal
          </Link>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 flex items-center gap-2.5">
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {error}
          </div>
        )}

        {loading ? (
          <LoadingSpinner text="Loading your meals..." />
        ) : meals.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-primary-green/30 bg-gradient-to-b from-white to-primary-green/5 p-12 text-center">
            <div className="w-20 h-20 mx-auto mb-5 bg-gradient-to-br from-primary-green/10 to-primary-green/20 rounded-full flex items-center justify-center shadow-inner">
              <svg className="w-10 h-10 text-primary-green" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </div>
            <p className="font-bold text-gray-800 text-xl">Your kitchen is ready.</p>
            <p className="mt-1 text-gray-500">Publish your first homemade meal for the neighborhood.</p>
            <Link
              to="/meals/new"
              className="inline-flex items-center gap-2 mt-5 px-6 py-2.5 bg-gradient-to-r from-primary-green to-primary-green-dark text-white rounded-xl text-sm font-semibold hover:from-primary-green-dark hover:to-primary-green transition-all shadow-lg shadow-primary-green/20"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Publish Meal
            </Link>
          </div>
        ) : (
          <div className="grid gap-3">
            {meals.map((meal, idx) => (
              <article
                key={meal.id}
                className="rounded-2xl border border-gray-100 bg-white p-4 sm:p-5 shadow-sm transition-all hover:shadow-md animate-fade-up"
                style={{ animationDelay: `${idx * 0.05}s` }}
              >
                <div className="flex items-start gap-4">
                  {meal.image && (
                    <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden shrink-0 shadow-sm">
                      <img src={meal.image} alt={meal.title} className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="font-bold text-gray-900 text-lg leading-tight">{meal.title}</h2>
                        <p className="mt-1 text-sm text-gray-500">
                          <span className={meal.pricing_mode === 'CASH' ? 'text-blue-600 font-semibold' : meal.pricing_mode === 'CREDIT' ? 'text-purple-600 font-semibold' : 'text-primary-green font-semibold'}>
                            {meal.pricing_mode === 'CASH' ? `Rs ${meal.price}` : `${meal.price} credits`}
                          </span>
                          <span className="mx-1.5 text-gray-300">&middot;</span>
                          <span>{meal.portions_available} left</span>
                        </p>
                      </div>
                      <span className={`text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-full font-semibold ${
                        meal.pricing_mode === 'CASH' ? 'bg-blue-50 text-blue-600' :
                        meal.pricing_mode === 'CREDIT' ? 'bg-purple-50 text-purple-600' :
                        'bg-primary-green/10 text-primary-green'
                      }`}>
                        {meal.pricing_mode}
                      </span>
                    </div>

                    {meal.is_preorder && (
                      <p className="mt-1.5 text-xs font-medium text-amber-600 flex items-center gap-1">
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        Pre-order &middot; {new Date(meal.available_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </p>
                    )}

                    <div className="mt-3">
                      <button
                        onClick={() => setDeleteTarget(meal.id)}
                        className="text-xs font-semibold text-red-500 hover:text-red-600 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <ConfirmModal
        open={!!deleteTarget}
        title="Delete Meal"
        message="Are you sure you want to delete this listing? This cannot be undone."
        onConfirm={removeMeal}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  )
}