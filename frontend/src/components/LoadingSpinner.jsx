export default function LoadingSpinner({ size = 'md', text = '', className = '' }) {
  const sizeClasses = {
    sm: 'w-5 h-5',
    md: 'w-9 h-9',
    lg: 'w-14 h-14',
  }

  return (
    <div className={`flex flex-col items-center justify-center py-14 gap-4 ${className}`}>
      <div className="relative">
        <div className={`${sizeClasses[size]} border-[3px] border-emerald-100 rounded-full`} />
        <div className={`${sizeClasses[size]} border-[3px] border-transparent border-t-emerald-500 rounded-full animate-spin absolute inset-0`} />
      </div>
      {text && (
        <p className="text-sm text-gray-400 font-medium animate-pulse-soft">{text}</p>
      )}
    </div>
  )
}

export function SkeletonCard() {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden animate-pulse">
      <div className="h-48 bg-gradient-to-r from-gray-100 via-gray-200 to-gray-100 bg-[length:200%_100%] animate-shimmer" />
      <div className="p-4 space-y-3">
        <div className="h-5 bg-gray-100 rounded-lg w-2/3" />
        <div className="h-4 bg-gray-100 rounded-lg w-full" />
        <div className="h-4 bg-gray-100 rounded-lg w-1/2" />
        <div className="flex gap-2">
          <div className="h-8 bg-gray-100 rounded-xl w-20" />
          <div className="h-8 bg-gray-100 rounded-xl w-24" />
        </div>
      </div>
    </div>
  )
}

export function SkeletonLine({ width = 'full', height = 4, className = '' }) {
  return (
    <div
      className={`bg-gradient-to-r from-gray-100 via-gray-200 to-gray-100 bg-[length:200%_100%] animate-shimmer rounded-lg ${className}`}
      style={{ width: width === 'full' ? '100%' : width, height }}
    />
  )
}
