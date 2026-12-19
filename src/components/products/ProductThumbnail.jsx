import { Box, Cpu, HardHat, Layers, Package, Tag } from 'lucide-react'

const CATEGORY_STYLE = {
  'CAT-EL': { Icon: Cpu, bg: 'bg-teal-50 text-teal-700 border-teal-200/70' },
  'CAT-HW': { Icon: Layers, bg: 'bg-indigo-50 text-indigo-700 border-indigo-200/70' },
  'CAT-PK': { Icon: Box, bg: 'bg-sky-50 text-sky-700 border-sky-200/70' },
  'CAT-SF': { Icon: HardHat, bg: 'bg-amber-50 text-amber-700 border-amber-200/70' },
  'CAT-CM': { Icon: Tag, bg: 'bg-violet-50 text-violet-700 border-violet-200/70' },
}

export function ProductThumbnail({ product, size = 'sm' }) {
  const sizeClass =
    size === 'lg'
      ? 'h-44 w-full rounded-xl'
      : size === 'md'
        ? 'h-14 w-14 rounded-xl'
        : 'h-10 w-10 rounded-[10px]'

  if (product?.imageUrl) {
    return (
      <img
        src={product.imageUrl}
        alt={product.name}
        className={`${sizeClass} object-cover border border-slate-200/80 bg-white shrink-0`}
      />
    )
  }

  const style = CATEGORY_STYLE[product?.categoryId] || {
    Icon: Package,
    bg: 'bg-slate-100 text-slate-600 border-slate-200',
  }
  const Icon = style.Icon
  const iconSize = size === 'lg' ? 'h-12 w-12' : size === 'md' ? 'h-6 w-6' : 'h-4.5 w-4.5'

  return (
    <div
      className={`${sizeClass} ${style.bg} flex items-center justify-center border shrink-0`}
    >
      <Icon className={iconSize} />
    </div>
  )
}
