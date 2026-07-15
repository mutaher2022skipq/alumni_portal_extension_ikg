import { useState, useEffect } from 'react'
import useOrders from '../hooks/useOrders'
import useAuthStore from '../stores/authStore'
import { useToast } from '../components/Toast'
import LoadingSpinner from '../components/LoadingSpinner'

const STATUS_CONFIG = {
  PENDING: { label: 'Pending', color: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200', icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z' },
  ACCEPTED: { label: 'Accepted', color: 'text-blue-700', bg: 'bg-blue-50', border: 'border-blue-200', icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z' },
  PREPARING: { color: 'text-indigo-700', bg: 'bg-indigo-50', border: 'border-indigo-200', icon: 'M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15' },
  READY: { color: 'text-primary-green', bg: 'bg-primary-green/10', border: 'border-primary-green/30', icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z' },
  COMPLETED: { color: 'text-green-700', bg: 'bg-green-50', border: 'border-green-200', icon: 'M5 13l4 4L19 7' },
  CANCELLED: { color: 'text-red-700', bg: 'bg-red-50', border: 'border-red-200', icon: 'M6 18L18 6M6 6l12 12' },
}

const CHEF_TRANSITIONS = {
  PENDING: ['ACCEPTED', 'CANCELLED'],
  ACCEPTED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['READY'],
  READY: ['COMPLETED'],
}

export default function OrdersPage() {
  const { orders, loading, fetchOrders, updateStatus, rateOrder } = useOrders()
  const { profile } = useAuthStore()
  const toast = useToast()
  const [tab, setTab] = useState('buyer')
  const [ratingForm, setRatingForm] = useState(null)
  const [scores, setScores] = useState({ hygiene_score: 3, accuracy_score: 3, courtesy_score: 3, review_text: '' })

  const isChef = profile?.user?.user_type === 'CHEF' || profile?.user?.user_type === 'BOTH'
  const buyerOrders = orders.filter((o) => o.buyer?.id === profile?.user?.id)
  const chefOrders = orders.filter((o) => o.meal?.chef?.id === profile?.user?.id)

  const handleRate = async (orderId) => {
    const success = await rateOrder(orderId, {
      hygiene_score: Number(scores.hygiene_score),
      accuracy_score: Number(scores.accuracy_score),
      courtesy_score: Number(scores.courtesy_score),
      review_text: scores.review_text,
    })
    if (success) {
      setRatingForm(null)
      setScores({ hygiene_score: 3, accuracy_score: 3, courtesy_score: 3, review_text: '' })
      toast.success('Rating submitted!')
    } else {
      toast.error('Failed to submit rating.')
    }
  }

  const handleStatusUpdate = async (orderId, status) => {
    const success = await updateStatus(orderId, status)
    if (success) toast.success(`Order ${status.toLowerCase()}`)
    else toast.error('Failed to update order status.')
  }

  const displayOrders = tab === 'buyer' ? buyerOrders : chefOrders

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-amber-600">Transactions</p>
        <h1 className="text-2xl font-bold text-primary-green">My Orders</h1>
      </div>

      {isChef && (
        <div className="flex bg-gray-100 rounded-xl p-1">
          <button
            onClick={() => setTab('buyer')}
            className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${
              tab === 'buyer' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            As Buyer <span className="text-xs ml-1 text-gray-400">({buyerOrders.length})</span>
          </button>
          <button
            onClick={() => setTab('chef')}
            className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${
              tab === 'chef' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            As Chef <span className="text-xs ml-1 text-gray-400">({chefOrders.length})</span>
          </button>
        </div>
      )}

      {loading ? (
        <LoadingSpinner text="Loading orders..." />
      ) : displayOrders.length === 0 ? (
        <div className="text-center py-16 animate-fade-up">
          <div className="w-24 h-24 mx-auto mb-5 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center shadow-inner">
            <svg className="w-12 h-12 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <p className="text-lg font-semibold text-gray-700">No orders yet</p>
          <p className="text-sm text-gray-400 mt-1.5">
            {tab === 'buyer' ? 'Browse the feed to place your first order' : 'Orders from buyers will appear here'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {displayOrders.map((order, idx) => {
            const cfg = STATUS_CONFIG[order.status] || STATUS_CONFIG.PENDING
            const stepIndex = ['PENDING', 'ACCEPTED', 'PREPARING', 'READY', 'COMPLETED'].indexOf(order.status)

            return (
              <div
                key={order.id}
                className={`bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden transition-all hover:shadow-md animate-fade-up`}
                style={{ animationDelay: `${idx * 0.05}s` }}
              >
                <div className={`border-l-4 ${cfg.border}`}>
                  <div className="p-4 sm:p-5">
                    <div className="flex justify-between items-start gap-3">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-gray-900 text-lg">{order.meal?.title}</h3>
                        <p className="text-sm text-gray-500 mt-1">
                          Qty: {order.quantity} &middot;{' '}
                          {order.pricing_mode === 'CASH'
                            ? `Rs ${order.total_price}`
                            : `${order.total_price} credits`}
                        </p>
                        <div className="flex items-center gap-2 mt-2 text-xs text-gray-400">
                          <span className="flex items-center gap-1">
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                            </svg>
                            {order.delivery_type === 'SELF_PICKUP' ? 'Self Pickup' : 'Walking Delivery'}
                          </span>
                          {order.distance_km && (
                            <span>&middot; {order.distance_km.toFixed(1)} km</span>
                          )}
                        </div>
                      </div>
                      <span className={`shrink-0 text-xs px-3 py-1.5 rounded-full font-semibold ${cfg.bg} ${cfg.color} border ${cfg.border} flex items-center gap-1.5`}>
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={cfg.icon} />
                        </svg>
                        {cfg.label}
                      </span>
                    </div>

                    {stepIndex >= 0 && order.status !== 'CANCELLED' && (
                      <div className="mt-4 pt-4 border-t border-gray-100">
                        <div className="flex items-center gap-1">
                          {['PENDING', 'ACCEPTED', 'PREPARING', 'READY', 'COMPLETED'].map((s, i) => {
                            const scfg = STATUS_CONFIG[s] || { color: 'text-gray-400' }
                            return (
                              <div key={s} className="flex-1 flex items-center">
                                <div className={`w-2 h-2 rounded-full ${i <= stepIndex ? scfg.color : 'bg-gray-200'} transition-all`} />
                                {i < 4 && (
                                  <div className={`flex-1 h-0.5 ${i < stepIndex ? scfg.color : 'bg-gray-100'} transition-all`} />
                                )}
                              </div>
                            )
                          })}
                        </div>
                        <div className="flex justify-between mt-1.5">
                          {['PENDING', 'ACCEPTED', 'PREPARING'].map((s) => (
                            <span key={s} className={`text-[9px] font-medium ${STATUS_CONFIG[s]?.color || 'text-gray-400'}`}>
                              {STATUS_CONFIG[s]?.label}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {tab === 'chef' && CHEF_TRANSITIONS[order.status] && (
                      <div className="mt-4 pt-4 border-t border-gray-100 flex gap-2 flex-wrap">
                        {CHEF_TRANSITIONS[order.status].map((next) => (
                          <button
                            key={next}
                            onClick={() => handleStatusUpdate(order.id, next)}
                            className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all active:scale-95 ${
                              next === 'CANCELLED'
                                ? 'bg-red-50 text-red-600 hover:bg-red-100 border border-red-200'
                                : 'bg-gradient-to-r from-primary-green to-primary-green-dark text-white shadow-sm shadow-primary-green/20 hover:from-primary-green-dark hover:to-primary-green'
                            }`}
                          >
                            {next.charAt(0) + next.slice(1).toLowerCase()}
                          </button>
                        ))}
                      </div>
                    )}

                    {tab === 'buyer' && order.status === 'COMPLETED' && !order.rating && (
                      <div className="mt-4 pt-4 border-t border-gray-100 animate-slide-up">
                        {ratingForm === order.id ? (
                          <div className="space-y-4 p-5 bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl border border-amber-100">
                            <p className="font-bold text-gray-900 text-sm flex items-center gap-2">
                              <svg className="w-5 h-5 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                              </svg>
                              Rate this order
                            </p>
                            {['hygiene_score', 'accuracy_score', 'courtesy_score'].map((field) => (
                              <div key={field} className="flex items-center justify-between">
                                <label className="text-sm font-medium text-gray-700 capitalize">
                                  {field.replace('_score', '')}
                                </label>
                                <div className="flex gap-1.5">
                                  {[1, 2, 3, 4, 5].map((n) => (
                                    <button
                                      key={n}
                                      onClick={() => setScores({ ...scores, [field]: n })}
                                      className={`w-9 h-9 rounded-lg text-sm font-semibold transition-all active:scale-90 ${
                                        scores[field] >= n
                                          ? 'bg-amber-400 text-white shadow-sm'
                                          : 'bg-white text-gray-400 border border-gray-200 hover:border-amber-300'
                                      }`}
                                    >
                                      {n}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            ))}
                            <textarea
                              value={scores.review_text}
                              onChange={(e) => setScores({ ...scores, review_text: e.target.value })}
                              placeholder="Write a review (optional)..."
                              rows={2}
                              className="w-full px-4 py-2.5 text-sm border border-amber-200 rounded-xl outline-none resize-none focus:ring-2 focus:ring-amber-500 bg-white"
                            />
                            <div className="flex gap-2 justify-end">
                              <button
                                onClick={() => setRatingForm(null)}
                                className="px-4 py-2 text-sm text-gray-500 hover:text-gray-700 font-medium rounded-lg hover:bg-white transition-colors"
                              >
                                Cancel
                              </button>
                              <button
                                onClick={() => handleRate(order.id)}
                                className="px-5 py-2 bg-amber-500 text-white text-sm font-semibold rounded-xl hover:bg-amber-600 transition-all shadow-sm active:scale-95"
                              >
                                Submit Rating
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            onClick={() => setRatingForm(order.id)}
                            className="text-sm text-amber-600 hover:text-amber-700 font-semibold flex items-center gap-1.5 transition-colors group"
                          >
                            <svg className="w-4 h-4 group-hover:scale-110 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                            </svg>
                            Rate this order
                          </button>
                        )}
                      </div>
                    )}

                    {order.rating && (
                      <div className="mt-4 pt-4 border-t border-gray-100 animate-fade-in">
                        <div className="flex items-center gap-4 text-sm">
                          {[
                            { label: 'Hygiene', value: order.rating.hygiene_score, color: 'text-primary-green' },
                            { label: 'Accuracy', value: order.rating.accuracy_score, color: 'text-blue-600' },
                            { label: 'Courtesy', value: order.rating.courtesy_score, color: 'text-amber-600' },
                          ].map((item) => (
                            <div key={item.label} className="flex items-center gap-1.5">
                              <span className="text-xs text-gray-400">{item.label}</span>
                              <div className="flex">
                                {[1, 2, 3, 4, 5].map((n) => (
                                  <svg
                                    key={n}
                                    className={`w-3.5 h-3.5 ${n <= item.value ? item.color : 'text-gray-200'}`}
                                    fill="currentColor"
                                    viewBox="0 0 20 20"
                                  >
                                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                  </svg>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}