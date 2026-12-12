import { useEffect, useRef, useState } from 'react'
import { Bell, CheckCheck, Inbox } from 'lucide-react'
import { Badge } from '@/components/ui'
import { INITIAL_NOTIFICATIONS } from '@/data/mockNotifications'

const TONE_DOT = {
  warning: 'bg-amber-500',
  success: 'bg-emerald-500',
  info: 'bg-teal-600',
  danger: 'bg-rose-500',
}

export function NotificationsPanel() {
  const [open, setOpen] = useState(false)
  const [filter, setFilter] = useState('all')
  const [items, setItems] = useState(INITIAL_NOTIFICATIONS)
  const containerRef = useRef(null)

  const unreadCount = items.filter((item) => item.unread).length
  const visibleItems =
    filter === 'unread' ? items.filter((item) => item.unread) : items

  useEffect(() => {
    if (!open) return undefined
    const handleOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false)
      }
    }
    const handleEsc = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEsc)
    }
  }, [open])

  const markAllRead = () => {
    setItems((prev) => prev.map((item) => ({ ...item, unread: false })))
  }

  const markOneRead = (id) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, unread: false } : item)),
    )
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Notifications"
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-slate-200 bg-white text-slate-600 shadow-2xs transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 cursor-pointer"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-teal-700 px-1 text-[10px] font-semibold text-white ring-2 ring-white">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notifications panel"
          className="animate-sf-dropdown absolute right-0 z-40 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10 overflow-hidden"
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-slate-950">Notifications</h2>
              {unreadCount > 0 && <Badge tone="brand">{unreadCount} new</Badge>}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 transition-colors hover:text-teal-800 cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 border-b border-slate-100 bg-slate-50/70 px-4 py-2">
            {['all', 'unread'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium capitalize transition-colors cursor-pointer ${
                  filter === tab
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {visibleItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 px-6 py-10 text-center">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                  <Inbox className="h-5 w-5" />
                </div>
                <p className="text-xs font-medium text-slate-700">
                  All caught up
                </p>
                <p className="text-[11px] text-slate-500">
                  No unread workspace notifications.
                </p>
              </div>
            ) : (
              visibleItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => markOneRead(item.id)}
                  className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50 cursor-pointer ${
                    item.unread ? 'bg-teal-50/25' : ''
                  }`}
                >
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                      item.unread
                        ? TONE_DOT[item.tone] || TONE_DOT.info
                        : 'bg-slate-200'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-semibold text-slate-900">
                        {item.title}
                      </p>
                      <span className="shrink-0 text-[11px] text-slate-400">
                        {item.time}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                      {item.message}
                    </p>
                    <span className="mt-1 inline-block text-[10px] font-medium uppercase tracking-wider text-slate-400">
                      {item.category}
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
