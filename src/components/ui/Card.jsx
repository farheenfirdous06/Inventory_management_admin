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
  return <div className={`border-b border-slate-100 px-6 py-5 ${className}`}>{children}</div>
}

export function CardTitle({ children, className = '' }) {
  return (
    <h2 className={`text-lg font-semibold tracking-tight text-slate-900 ${className}`}>
      {children}
    </h2>
  )
}

export function CardDescription({ children, className = '' }) {
  return <p className={`mt-1 text-sm text-slate-500 ${className}`}>{children}</p>
}

export function CardContent({ children, className = '' }) {
  return <div className={`p-6 ${className}`}>{children}</div>
}

export function CardFooter({ children, className = '' }) {
  return (
    <div className={`border-t border-slate-100 bg-slate-50/50 px-6 py-4 rounded-b-2xl ${className}`}>
      {children}
    </div>
  )
}
