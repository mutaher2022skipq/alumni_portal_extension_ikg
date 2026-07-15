import { useEffect, useState, useMemo } from 'react'
import useSwapStore from '../stores/swapStore'
import useAuthStore from '../stores/authStore'
import { useToast } from '../components/Toast'
import LoadingSpinner from '../components/LoadingSpinner'

const STATUS_CONFIG = {
  PENDING: { label: 'Pending', color: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200', icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z' },
  ACCEPTED: { label: 'Accepted', color: 'text-green-700', bg: 'bg-green-50', border: 'border-green-200', icon: 'M5 13l4 4L19 7' },
  DECLINED: { label: 'Declined', color: 'text-red-700', bg: 'bg-red-50', border: 'border-red-200', icon: 'M6 18L18 6M6 6l12 12' },
  CANCELLED: { label: 'Cancelled', color: 'text-gray-500', bg: 'bg-gray-50', border: 'border-gray-200', icon: 'M6 18L18 6M6 6l12 12' },
}

export default function SwapPage() {
  const { swapRequests, loading, fetchSwapRequests, acceptSwap, declineSwap, cancelSwap } = useSwapStore()
  const { profile } = useAuthStore()
  const toast = useToast()
  const [tab, setTab] = useState('incoming')

  useEffect(() => { fetchSwapRequests() }, [])

  // Only compute filters when profile is loaded
  const incoming = useMemo(() => 
    profile?.user?.id ? swapRequests.filter((s) => s.target_meal?.chef?.id === profile.user.id) : []
  , [swapRequests, profile?.user?.id])

  const outgoing = useMemo(() => 
    profile?.user?.id ? swapRequests.filter((s) => s.requester?.id === profile.user.id) : []
  , [swapRequests, profile?.user?.id])

  const displaySwaps = tab === 'incoming' ? incoming : outgoing

  const handleAccept = async (id) => {
    const success = await acceptSwap(id)
    if (success) toast.success('Swap accepted! Orders created.')
    else toast.error('Failed to accept swap.')
  }

  const handleDecline = async (id) => {
    const success = await declineSwap(id)
    if (success) toast.success('Swap declined.')
    else toast.error('Failed to decline swap.')
  }

  const handleCancel = async (id) => {
    const success = await cancelSwap(id)
    if (success) toast.success('Swap cancelled.')
    else toast.error('Failed to cancel swap.')
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-amber-600">Community Exchange</p>
        <h1 className="text-2xl font-bold text-primary-green">Swap Requests</h1>
      </div>

      <div className="flex bg-gray-100 rounded-xl p-1">
        <button
          onClick={() => setTab('incoming')}
          className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${
            tab === 'incoming' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          Incoming <span className="text-xs ml-1 text-gray-400">({incoming.length})</span>
        </button>
        <button
          onClick={() => setTab('outgoing')}
          className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${
            tab === 'outgoing' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          Outgoing <span className="text-xs ml-1 text-gray-400">({outgoing.length})</span>
        </button>
      </div>

      {loading ? (
        <LoadingSpinner text="Loading swap requests..." />
      ) : displaySwaps.length === 0 ? (
        <div className="text-center py-16 animate-fade-up">
          <div className="w-24 h-24 mx-auto mb-5 bg-gradient-to-br from-primary-green/10 to-primary-green/20 rounded-full flex items-center justify-center shadow-inner">
            <svg className="w-12 h-12 text-primary-green" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
            </svg>
          </div>
          <p className="text-lg font-semibold text-gray-700">No swap requests</p>
          <p className="text-sm text-gray-400 mt-1.5">
            {tab === 'incoming' ? "Neighbors haven't requested a swap yet" : "You haven't requested any swaps"}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {displaySwaps.map((swap, idx) => {
            const scfg = STATUS_CONFIG[swap.status]

            return (
              <div
                key={swap.id}
                className={`bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden transition-all hover:shadow-md animate-fade-up`}
                style={{ animationDelay: `${idx * 0.05}s` }}
              >
                <div className="p-4 sm:p-5">
                  <div className="flex items-start gap-3">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-sm shrink-0 ${
                      tab === 'incoming'
                        ? 'bg-gradient-to-br from-amber-400 to-amber-600'
                        : 'bg-gradient-to-br from-blue-400 to-blue-600'
                    }`}>
                      {tab === 'incoming'
                        ? (swap.requester?.username?.[0]?.toUpperCase() || '?')
                        : (swap.target_meal?.chef?.username?.[0]?.toUpperCase() || '?')}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-gray-900">{swap.target_meal?.title}</h3>
                        <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full font-semibold ${scfg.bg} ${scfg.color} border ${scfg.border} flex items-center gap-1`}>
                          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d={scfg.icon} />
                          </svg>
                          {scfg.label}
                        </span>
                      </div>

                      <div className="mt-2 flex items-center gap-2 text-sm text-gray-600">
                        {tab === 'incoming' ? (
                          <>
                            <span className="font-medium text-gray-900">{swap.requester?.username}</span>
                            <svg className="w-4 h-4 text-primary-green" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                            </svg>
                            <span className="text-gray-500">wants to swap</span>
                          </>
                        ) : (
                          <>
                            <span className="text-gray-500">Requested from</span>
                            <span className="font-medium text-gray-900">{swap.target_meal?.chef?.username}</span>
                          </>
                        )}
                      </div>

                      {swap.offer_description && (
                        <div className="mt-2.5 p-3 bg-gray-50 rounded-xl border border-gray-100">
                          <p className="text-xs font-medium text-gray-500 mb-0.5">Offer:</p>
                          <p className="text-sm text-gray-700 italic">&ldquo;{swap.offer_description}&rdquo;</p>
                        </div>
                      )}

                      {swap.offered_meal && (
                        <div className="mt-2 flex items-center gap-1.5 text-xs text-primary-green font-medium">
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 15.546c-.523 0-1.046.151-1.5.454a2.704 2.704 0 01-3 0 2.704 2.704 0 00-3 0 2.704 2.704 0 01-3 0 2.704 2.704 0 00-3 0 2.704 2.704 0 01-3 0A1.5 1.5 0 003 15.546M12 2v4m0 0a2 2 0 100 4 2 2 0 000-4z" />
                          </svg>
                          Offering: {swap.offered_meal.title}
                        </div>
                      )}
                    </div>
                  </div>

                  {swap.status === 'PENDING' && (
                    <div className="mt-4 pt-4 border-t border-gray-100 flex gap-2">
                      {tab === 'incoming' && (
                        <>
                          <button
                            onClick={() => handleAccept(swap.id)}
                            className="px-5 py-2.5 bg-gradient-to-r from-primary-green to-primary-green-dark text-white text-sm font-semibold rounded-xl hover:from-primary-green-dark hover:to-primary-green transition-all shadow-sm active:scale-95"
                          >
                            Accept Swap
                          </button>
                          <button
                            onClick={() => handleDecline(swap.id)}
                            className="px-4 py-2.5 bg-red-50 text-red-600 text-sm font-semibold rounded-xl hover:bg-red-100 border border-red-200 transition-all active:scale-95"
                          >
                            Decline
                          </button>
                        </>
                      )}
                      {tab === 'outgoing' && (
                        <button
                          onClick={() => handleCancel(swap.id)}
                          className="px-4 py-2.5 bg-gray-100 text-gray-600 text-sm font-semibold rounded-xl hover:bg-gray-200 transition-all active:scale-95"
                        >
                          Cancel Request
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}