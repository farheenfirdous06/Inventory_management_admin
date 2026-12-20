import { Loader2 } from 'lucide-react'

const VARIANT_CLASSES = {
  primary:
    'bg-slate-950 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_1px_2px_rgba(15,23,42,0.18)] hover:bg-slate-800 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_4px_12px_rgba(15,23,42,0.16)] active:scale-[0.99] focus-visible:ring-slate-900',
  accent:
    'bg-teal-700 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_1px_2px_rgba(15,118,110,0.2)] hover:bg-teal-800 active:scale-[0.99] focus-visible:ring-teal-700',
  secondary:
    'bg-slate-100 text-slate-900 hover:bg-slate-200/80 active:scale-[0.99] focus-visible:ring-slate-400',
  outline:
    'border border-slate-200 bg-white text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-slate-300 hover:bg-slate-50/80 hover:text-slate-900 active:scale-[0.99] focus-visible:ring-slate-900',
  ghost:
    'bg-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:ring-slate-400',
  danger:
    'bg-rose-600 text-white shadow-xs hover:bg-rose-700 active:scale-[0.99] focus-visible:ring-rose-500',
}

const SIZE_CLASSES = {
  xs: 'h-7 px-2.5 text-xs rounded-lg gap-1.5',
  sm: 'h-8 px-3 text-xs rounded-lg',
  md: 'h-9 px-3.5 text-[13px] rounded-[10px]',
  lg: 'h-10 px-4.5 text-sm rounded-[10px]',
}

export function Button({
  children,
  type = 'button',
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-medium tracking-[-0.01em] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-55 disabled:active:scale-100 cursor-pointer select-none ${VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary} ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin shrink-0" />}
      {children}
    </button>
  )
}
