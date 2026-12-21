export function PageHeader({ title, description, badge, actions, className = '' }) {
  return (
    <div
      className={`flex flex-wrap items-start justify-between gap-3 border-b border-slate-200/80 pb-3 ${className}`}
    >
      <div className="min-w-0">
        {badge && <div className="mb-1.5">{badge}</div>}
        <h1 className="text-[clamp(1.125rem,1.2vw,1.35rem)] font-semibold tracking-tight text-slate-900">
          {title}
        </h1>
        {description && (
          <p className="mt-0.5 text-xs sm:text-[13px] text-slate-500">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}
