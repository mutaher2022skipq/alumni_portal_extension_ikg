import { useState, useEffect, useCallback, createContext, useContext } from 'react'

const ToastContext = createContext(null)

let toastId = 0

const ICONS = {
  success: 'M5 13l4 4L19 7',
  error: 'M6 18L18 6M6 6l12 12',
  info: 'M13 16h-1v-4h-1m1-4h.01M12 2a10 10 0 100 20 10 10 0 000-20z',
  warning: 'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z',
}

const STYLES = {
  success: { bg: 'bg-emerald-600', border: 'border-emerald-500' },
  error: { bg: 'bg-red-600', border: 'border-red-500' },
  info: { bg: 'bg-gray-800', border: 'border-gray-700' },
  warning: { bg: 'bg-amber-500', border: 'border-amber-400' },
}

function ToastItem({ toast, onRemove }) {
  const [progress, setProgress] = useState(100)

  useEffect(() => {
    if (toast.duration <= 0) return
    const start = Date.now()
    const interval = setInterval(() => {
      const elapsed = Date.now() - start
      const remaining = Math.max(0, 100 - (elapsed / toast.duration) * 100)
      setProgress(remaining)
      if (remaining <= 0) clearInterval(interval)
    }, 30)
    return () => clearInterval(interval)
  }, [toast.duration])

  const style = STYLES[toast.type] || STYLES.info

  return (
    <div
      className={`pointer-events-auto rounded-2xl shadow-xl border text-sm font-medium flex items-start gap-3 p-4 animate-slide-in-right ${style.bg} text-white ${style.border} overflow-hidden relative`}
    >
      <svg className="w-5 h-5 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d={ICONS[toast.type] || ICONS.info} />
      </svg>
      <div className="flex-1 min-w-0">
        <p className="leading-snug">{toast.message}</p>
      </div>
      <button onClick={() => onRemove(toast.id)} className="text-white/60 hover:text-white shrink-0 transition-colors">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
      {toast.duration > 0 && (
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20">
          <div className="h-full bg-white/40 transition-all rounded-full" style={{ width: `${progress}%` }} />
        </div>
      )}
    </div>
  )
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const addToast = useCallback((message, type = 'info', duration = 3500) => {
    const id = ++toastId
    setToasts((prev) => [...prev, { id, message, type, duration }])
    if (duration > 0) {
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id))
      }, duration)
    }
    return id
  }, [])

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const toast = {
    success: (msg, dur) => addToast(msg, 'success', dur),
    error: (msg, dur) => addToast(msg, 'error', dur),
    info: (msg, dur) => addToast(msg, 'info', dur),
    warning: (msg, dur) => addToast(msg, 'warning', dur),
  }

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none">
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} onRemove={removeToast} />
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}
