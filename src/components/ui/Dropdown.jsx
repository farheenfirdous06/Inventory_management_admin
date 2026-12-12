import { useEffect, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'

export function Dropdown({
  triggerLabel,
  triggerIcon: TriggerIcon,
  items = [],
  onSelect,
  align = 'right',
  className = '',
}) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false)
      }
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-2xs transition-colors hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer"
      >
        {TriggerIcon && <TriggerIcon className="h-3.5 w-3.5 text-indigo-600" />}
        <span>{triggerLabel}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-slate-400 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="menu"
          className={`animate-sf-dropdown absolute z-30 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/10 ${
            align === 'left' ? 'left-0' : 'right-0'
          }`}
        >
          {items.map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.id || item.label}
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false)
                  item.onSelect?.(item)
                  onSelect?.(item)
                }}
                className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2 text-left transition-colors hover:bg-slate-50 focus-visible:bg-indigo-50 focus-visible:outline-none cursor-pointer"
              >
                {Icon && <Icon className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-slate-900">
                    {item.label}
                  </p>
                  {item.description && (
                    <p className="truncate text-[11px] text-slate-500">
                      {item.description}
                    </p>
                  )}
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
