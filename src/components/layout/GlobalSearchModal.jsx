import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, CornerDownLeft, Search, X } from 'lucide-react'

export function GlobalSearchModal({ open, onClose, navigationGroups = [] }) {
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef(null)
  const navigate = useNavigate()

  const searchableItems = useMemo(() => {
    return navigationGroups.flatMap((group) =>
      group.items.map((item) => ({
        ...item,
        groupLabel: group.label,
      })),
    )
  }, [navigationGroups])

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return searchableItems
    return searchableItems.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.groupLabel.toLowerCase().includes(q) ||
        (item.description && item.description.toLowerCase().includes(q)),
    )
  }, [searchableItems, query])

  const safeActiveIndex = results.length > 0 ? Math.min(activeIndex, results.length - 1) : 0

  useEffect(() => {
    if (!open) return undefined
    const timer = setTimeout(() => inputRef.current?.focus(), 20)
    return () => clearTimeout(timer)
  }, [open])

  const handleClose = () => {
    setQuery('')
    setActiveIndex(0)
    onClose?.()
  }

  const handleSelect = (item) => {
    if (!item) return
    handleClose()
    navigate(item.to)
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      handleClose()
    } else if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((prev) => (results.length > 0 ? (prev + 1) % results.length : 0))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((prev) =>
        results.length > 0 ? (prev - 1 + results.length) % results.length : 0,
      )
    } else if (event.key === 'Enter' && results[safeActiveIndex]) {
      event.preventDefault()
      handleSelect(results[safeActiveIndex])
    }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-[12vh] sm:p-6 sm:pt-[14vh]">
      <div
        className="animate-sf-fade fixed inset-0 bg-slate-950/55 backdrop-blur-xs"
        onClick={handleClose}
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Global workspace search"
        onKeyDown={handleKeyDown}
        className="animate-sf-modal relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setActiveIndex(0)
            }}
            placeholder="Search accessible modules, workflows, or views..."
            className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close search"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <p className="text-sm font-medium text-slate-700">No matching modules</p>
              <p className="mt-1 text-xs text-slate-500">
                Results are scoped to your assigned dynamic permissions.
              </p>
            </div>
          ) : (
            <ul role="listbox" className="space-y-0.5">
              {results.map((item, idx) => {
                const Icon = item.icon
                const isSelected = idx === safeActiveIndex
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => handleSelect(item)}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-slate-950 text-white'
                          : 'text-slate-700 hover:bg-slate-100/80'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        {Icon && (
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              isSelected ? 'text-teal-400' : 'text-slate-400'
                            }`}
                          />
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold">{item.label}</p>
                          <p
                            className={`truncate text-[11px] ${
                              isSelected ? 'text-slate-300' : 'text-slate-500'
                            }`}
                          >
                            {item.groupLabel}
                            {item.description ? ` • ${item.description}` : ''}
                          </p>
                        </div>
                      </div>

                      <ArrowRight
                        className={`h-3.5 w-3.5 shrink-0 ${
                          isSelected ? 'text-teal-400' : 'text-slate-300'
                        }`}
                      />
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/80 px-4 py-2.5 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <CornerDownLeft className="h-3 w-3" />
            Enter to open
          </span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  )
}
