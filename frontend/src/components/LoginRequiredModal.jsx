import { useNavigate } from 'react-router-dom'

export default function LoginRequiredModal({ open, onClose, message }) {
  const navigate = useNavigate()
  if (!open) return null

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center px-4 animate-fade-in">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-3xl shadow-2xl p-8 w-full max-w-sm text-center animate-scale-in">
        <div className="w-16 h-16 mx-auto mb-4 bg-amber-100 rounded-full flex items-center justify-center">
          <svg className="w-8 h-8 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
        </div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">Sign In Required</h2>
        <p className="text-sm text-gray-500 mb-6">{message || 'Please sign in to continue.'}</p>
        <div className="flex flex-col gap-3">
          <button
            onClick={() => { onClose(); navigate('/login') }}
            className="w-full py-3 bg-gradient-to-r from-primary-green to-primary-green-dark text-white rounded-xl font-semibold hover:from-primary-green-dark hover:to-primary-green transition-all shadow-lg shadow-primary-green/20 active:scale-[0.98]"
          >
            Sign In
          </button>
          <button
            onClick={() => { onClose(); navigate('/login?register=1') }}
            className="w-full py-3 border border-gray-200 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-all active:scale-[0.98]"
          >
            Create Account
          </button>
          <button
            onClick={onClose}
            className="text-sm text-gray-400 hover:text-gray-600 font-medium transition-colors py-1"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}
