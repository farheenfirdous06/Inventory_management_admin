import { useState } from 'react'
import { getInitials } from '@/utils/userValidation'

const SIZE_CLASSES = {
  sm: 'h-8 w-8 text-[11px]',
  md: 'h-9 w-9 text-xs',
  lg: 'h-14 w-14 text-base',
  xl: 'h-20 w-20 text-xl',
}

export function UserAvatar({ name = '', src = '', size = 'md', className = '' }) {
  const [imgFailed, setImgFailed] = useState(false)
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md

  if (src && !imgFailed) {
    return (
      <img
        src={src}
        alt={name || 'User avatar'}
        onError={() => setImgFailed(true)}
        className={`${sizeClass} shrink-0 rounded-full border border-slate-200 object-cover ${className}`}
      />
    )
  }

  return (
    <div
      className={`${sizeClass} flex shrink-0 items-center justify-center rounded-full bg-slate-900 font-semibold text-teal-300 ring-1 ring-slate-200 ${className}`}
      aria-label={name || 'User avatar'}
    >
      {getInitials(name)}
    </div>
  )
}
