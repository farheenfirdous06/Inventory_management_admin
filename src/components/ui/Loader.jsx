import { Loader2 } from 'lucide-react'

export function Spinner({ size = 'md', className = '' }) {
  const sizeClass =
    size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-7 w-7' : 'h-5 w-5'
  return <Loader2 className={`animate-spin text-teal-700 ${sizeClass} ${className}`} />
}

export function PageLoader({ label = 'Loading workspace...' }) {
  return (
    <div className="flex min-h-[240px] flex-col items-center justify-center gap-3 p-8 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white shadow-xs">
        <Spinner size="md" />
      </div>
      <p className="text-sm font-medium text-slate-600">{label}</p>
    </div>
  )
}

export function Skeleton({ className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-lg bg-slate-200/75 ${className}`}
    />
  )
}
