export function Table({ children, className = '' }) {
  return (
    <div className={`w-full overflow-x-auto ${className}`}>
      <table className="w-full border-collapse text-left text-[13px]">{children}</table>
    </div>
  )
}

export function TableHead({ children }) {
  return (
    <thead>
      <tr className="border-b border-slate-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        {children}
      </tr>
    </thead>
  )
}

export function TableBody({ children }) {
  return <tbody className="divide-y divide-slate-100">{children}</tbody>
}

export function TableRow({ children, className = '' }) {
  return (
    <tr className={`transition-colors hover:bg-slate-50/80 ${className}`}>
      {children}
    </tr>
  )
}

export function TableHeaderCell({ children, className = '' }) {
  return <th className={`py-2.5 px-3 font-medium ${className}`}>{children}</th>
}

export function TableCell({ children, className = '' }) {
  return <td className={`py-2.5 px-3 text-slate-700 ${className}`}>{children}</td>
}
