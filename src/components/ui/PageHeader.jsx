export function PageHeader({ title, description, badge, actions, className = '' }) {
  return (
    <div
      className={`flex flex-wrap items-start justify-between gap-4 border-b border-slate-200/80 pb-5 ${className}`}
    >
      <div>
        {badge && <div className="mb-2">{badge}</div>}
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">
          {title}
        </h1>
        {description && (
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  )
}
