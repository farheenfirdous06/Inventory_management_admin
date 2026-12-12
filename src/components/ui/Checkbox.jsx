import { AlertCircle, Check } from 'lucide-react'

export function Checkbox({
  id,
  checked,
  onChange,
  label,
  error,
  className = '',
}) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <label
        htmlFor={id}
        className="group inline-flex items-start gap-2.5 text-sm text-slate-600 cursor-pointer select-none"
      >
        <span className="relative mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center">
          <input
            id={id}
            type="checkbox"
            checked={checked}
            onChange={onChange}
            aria-invalid={Boolean(error)}
            className="peer sr-only"
          />
          <span
            className={`flex h-4 w-4 items-center justify-center rounded-[5px] border transition-all duration-150 peer-focus-visible:ring-2 peer-focus-visible:ring-slate-900 peer-focus-visible:ring-offset-1 ${
              checked
                ? 'border-slate-950 bg-slate-950 text-white shadow-2xs'
                : error
                  ? 'border-rose-400 bg-rose-50/30'
                  : 'border-slate-300 bg-white group-hover:border-slate-400'
            }`}
          >
            {checked && <Check className="h-3 w-3 stroke-[2.75]" />}
          </span>
        </span>
        <span className="leading-snug">{label}</span>
      </label>

      {error && (
        <p
          role="alert"
          className="animate-sf-dropdown flex items-center gap-1.5 text-xs font-medium text-rose-600"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  )
}
