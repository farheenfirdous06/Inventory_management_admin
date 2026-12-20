import { useState } from 'react'
import { AlertCircle, CheckCircle2, Eye, EyeOff } from 'lucide-react'

export function FormField({
  id,
  label,
  type = 'text',
  icon: Icon,
  error,
  valid = false,
  helperText,
  rightAction,
  required,
  className = '',
  ...props
}) {
  const [showPassword, setShowPassword] = useState(false)
  const isPassword = type === 'password'
  const inputType = isPassword && showPassword ? 'text' : type
  const feedbackId = error ? `${id}-error` : helperText ? `${id}-helper` : undefined

  return (
    <div className={`space-y-1.5 ${className}`}>
      {(label || rightAction) && (
        <div className="flex items-center justify-between gap-2">
          {label && (
            <label
              htmlFor={id}
              className="block text-xs font-medium tracking-[-0.005em] text-slate-700"
            >
              {label}
              {required && <span className="ml-0.5 text-rose-500">*</span>}
            </label>
          )}
          {rightAction}
        </div>
      )}

      <div className="group relative">
        {Icon && (
          <Icon
            className={`pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 transition-colors duration-150 ${
              error
                ? 'text-rose-500'
                : valid
                  ? 'text-emerald-600'
                  : 'text-slate-400 group-focus-within:text-slate-800'
            }`}
          />
        )}

        <input
          id={id}
          type={inputType}
          aria-invalid={Boolean(error)}
          aria-describedby={feedbackId}
          required={required}
          className={`h-9.5 w-full rounded-[10px] border text-[13px] text-slate-900 placeholder:text-slate-400 transition-all duration-150 focus:outline-none focus:ring-4 ${
            Icon ? 'pl-10' : 'pl-3.5'
          } ${isPassword ? 'pr-11' : valid && !error ? 'pr-10' : 'pr-3.5'} ${
            error
              ? 'border-rose-400 bg-rose-50/30 focus:border-rose-500 focus:bg-white focus:ring-rose-500/12'
              : valid
                ? 'border-emerald-300/90 bg-white focus:border-slate-900 focus:ring-slate-900/8'
                : 'border-slate-200/90 bg-slate-50/70 hover:border-slate-300 hover:bg-white focus:border-slate-900 focus:bg-white focus:ring-slate-900/8'
          }`}
          {...props}
        />

        {!isPassword && valid && !error && (
          <CheckCircle2
            className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-600 animate-sf-fade"
            aria-hidden="true"
          />
        )}

        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 cursor-pointer"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>

      {error ? (
        <p
          id={feedbackId}
          role="alert"
          className="animate-sf-dropdown flex items-center gap-1.5 text-xs font-medium text-rose-600"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      ) : (
        helperText && (
          <p id={feedbackId} className="text-xs text-slate-500">
            {helperText}
          </p>
        )
      )}
    </div>
  )
}
