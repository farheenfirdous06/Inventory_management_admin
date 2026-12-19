import { AlertCircle, ChevronDown } from 'lucide-react'

export function Select({
  id,
  label,
  icon: Icon,
  options = [],
  children,
  error,
  helperText,
  required,
  className = '',
  ...props
}) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label htmlFor={id} className="block text-[13px] font-medium text-slate-700">
          {label}
          {required && <span className="ml-0.5 text-rose-500">*</span>}
        </label>
      )}

      <div className="group relative">
        {Icon && (
          <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500" />
        )}
        <select
          id={id}
          aria-invalid={Boolean(error)}
          required={required}
          className={`w-full appearance-none rounded-xl border bg-white py-2.5 pr-9 text-sm text-slate-900 shadow-2xs transition-all duration-150 focus:outline-none focus:ring-3 ${
            Icon ? 'pl-10' : 'pl-3.5'
          } ${
            error
              ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
              : 'border-slate-200 hover:border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/15'
          }`}
          {...props}
        >
          {options.length > 0
            ? options.map((opt) => {
                const value = typeof opt === 'string' ? opt : opt.value
                const text = typeof opt === 'string' ? opt : opt.label
                return (
                  <option key={value} value={value}>
                    {text}
                  </option>
                )
              })
            : children}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      </div>

      {error ? (
        <p className="animate-sf-dropdown flex items-center gap-1.5 text-xs font-medium text-rose-600">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      ) : (
        helperText && <p className="text-xs text-slate-500">{helperText}</p>
      )}
    </div>
  )
}
