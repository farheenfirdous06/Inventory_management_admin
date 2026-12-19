import { useState } from 'react'
import { Building2 } from 'lucide-react'

function getInitials(name = '') {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return 'SP'
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return `${words[0][0]}${words[1][0]}`.toUpperCase()
}

export function SupplierThumbnail({ supplier, size = 'sm' }) {
  const [imgFailed, setImgFailed] = useState(false)

  const sizeClass =
    size === 'xl'
      ? 'h-32 w-full rounded-xl'
      : size === 'lg'
        ? 'h-16 w-16 rounded-2xl'
        : size === 'md'
          ? 'h-11 w-11 rounded-xl'
          : 'h-9 w-9 rounded-[10px]'

  if (supplier?.logoUrl && !imgFailed) {
    return (
      <img
        src={supplier.logoUrl}
        alt={supplier.name || 'Supplier logo'}
        onError={() => setImgFailed(true)}
        className={`${sizeClass} object-cover border border-slate-200/80 bg-white shrink-0`}
      />
    )
  }

  const isPreferred = Boolean(supplier?.isPreferred)
  const initials = getInitials(supplier?.name)

  return (
    <div
      className={`${sizeClass} flex items-center justify-center border font-semibold shrink-0 ${
        isPreferred
          ? 'border-teal-200/90 bg-teal-50 text-teal-800'
          : 'border-slate-200/90 bg-slate-100/80 text-slate-700'
      }`}
    >
      {size === 'xl' ? (
        <div className="flex flex-col items-center gap-1.5 text-center px-3">
          <Building2 className="h-7 w-7 opacity-80" />
          <span className="text-xs font-semibold tracking-wide">{initials}</span>
        </div>
      ) : (
        <span className={size === 'lg' ? 'text-base' : 'text-xs'}>{initials}</span>
      )}
    </div>
  )
}
