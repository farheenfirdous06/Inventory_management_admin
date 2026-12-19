import { Folder, FolderTree } from 'lucide-react'

export function CategoryThumbnail({ category, size = 'sm' }) {
  const sizeClass =
    size === 'lg'
      ? 'h-40 w-full rounded-xl'
      : size === 'md'
        ? 'h-12 w-12 rounded-xl'
        : 'h-9 w-9 rounded-[10px]'

  if (category?.imageUrl) {
    return (
      <img
        src={category.imageUrl}
        alt={category.name}
        className={`${sizeClass} object-cover border border-slate-200/80 bg-white shrink-0`}
      />
    )
  }

  const isRoot = !category?.parentId
  const Icon = isRoot ? FolderTree : Folder
  const iconSize = size === 'lg' ? 'h-10 w-10' : size === 'md' ? 'h-5 w-5' : 'h-4 w-4'

  return (
    <div
      className={`${sizeClass} flex items-center justify-center border shrink-0 ${
        isRoot
          ? 'border-teal-200/80 bg-teal-50 text-teal-700'
          : 'border-indigo-200/80 bg-indigo-50 text-indigo-700'
      }`}
    >
      <Icon className={iconSize} />
    </div>
  )
}
