import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'

const TONE_MAP = {
  error: {
    container: 'border-rose-200/90 bg-rose-50/80 text-rose-900',
    iconColor: 'text-rose-600',
    Icon: AlertCircle,
  },
  success: {
    container: 'border-emerald-200/90 bg-emerald-50/80 text-emerald-900',
    iconColor: 'text-emerald-600',
    Icon: CheckCircle2,
  },
  warning: {
    container: 'border-amber-200/90 bg-amber-50/80 text-amber-900',
    iconColor: 'text-amber-600',
    Icon: AlertTriangle,
  },
  info: {
    container: 'border-teal-200/90 bg-teal-50/70 text-teal-950',
    iconColor: 'text-teal-700',
    Icon: Info,
  },
}

export function AlertBanner({
  tone = 'info',
  title,
  message,
  onDismiss,
  className = '',
}) {
  const config = TONE_MAP[tone] || TONE_MAP.info
  const Icon = config.Icon

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`animate-sf-dropdown flex items-start justify-between gap-3 rounded-[10px] border p-3.5 text-xs ${config.container} ${className}`}
    >
      <div className="flex items-start gap-2.5">
        <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${config.iconColor}`} />
        <div className="space-y-0.5">
          {title && <p className="font-semibold">{title}</p>}
          {message && <p className="leading-relaxed opacity-95">{message}</p>}
        </div>
      </div>

      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="rounded-md p-1 opacity-70 transition-opacity hover:opacity-100 cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  )
}
