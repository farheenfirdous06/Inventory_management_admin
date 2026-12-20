export function Card({ children, className = '', elevated = false }) {
  return (
    <div
      className={`rounded-2xl border border-slate-200/90 bg-white ${
        elevated ? 'shadow-lg shadow-slate-900/5' : 'shadow-xs'
      } ${className}`}
    >
      {children}
    </div>
  )
}

export function CardHeader({ children, className = '' }) {
  return <div className={`border-b border-slate-100 px-4 py-3 sm:px-5 sm:py-3.5 ${className}`}>{children}</div>
}

export function CardTitle({ children, className = '' }) {
  return (
    <h2 className={`text-[15px] font-semibold tracking-tight text-slate-900 ${className}`}>
      {children}
    </h2>
  )
}

export function CardDescription({ children, className = '' }) {
  return <p className={`mt-0.5 text-xs text-slate-500 ${className}`}>{children}</p>
}

export function CardContent({ children, className = '' }) {
  return <div className={`p-4 sm:p-5 ${className}`}>{children}</div>
}

export function CardFooter({ children, className = '' }) {
  return (
    <div className={`border-t border-slate-100 bg-slate-50/50 px-4 py-2.5 sm:px-5 sm:py-3 rounded-b-2xl ${className}`}>
      {children}
    </div>
  )
}
