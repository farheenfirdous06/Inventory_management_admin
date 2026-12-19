import { Link } from 'react-router-dom'
import { Edit3, Eye, Mail, MapPin, Phone, Power, Star, Trash2 } from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import { SupplierThumbnail } from '@/components/suppliers/SupplierThumbnail'
import { getSupplierStatusTone } from '@/utils/supplierValidation'
import { Badge, Card, CardContent } from '@/components/ui'
import { PERMISSIONS } from '@/config/permissions'

export function SupplierGrid({
  suppliers = [],
  basePath = '/admin',
  onToggleStatus,
  onTogglePreferred,
  onDeleteRequest,
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {suppliers.map((sup, index) => (
        <Card
          key={sup.id}
          style={{ animationDelay: `${index * 40}ms` }}
          className="animate-sf-card group overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md hover:shadow-slate-900/5"
        >
          <CardContent className="p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <SupplierThumbnail supplier={sup} size="md" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[11px] font-semibold text-slate-500">
                      {sup.code}
                    </span>
                    {sup.isPreferred && (
                      <Badge tone="brand" className="px-1.5 py-0 text-[10px]">
                        <Star className="h-2.5 w-2.5 fill-teal-600 text-teal-600" />
                        Preferred
                      </Badge>
                    )}
                  </div>
                  <Link
                    to={`${basePath}/suppliers/${sup.id}`}
                    className="mt-0.5 block truncate text-sm font-semibold text-slate-950 transition-colors hover:text-teal-700"
                  >
                    {sup.name}
                  </Link>
                </div>
              </div>

              <Badge tone={getSupplierStatusTone(sup.status)} dot>
                {sup.status}
              </Badge>
            </div>

            <div className="space-y-1.5 text-xs text-slate-600">
              <p className="font-medium text-slate-800 truncate">
                {sup.primaryContactName}
                {sup.designation ? (
                  <span className="font-normal text-slate-400"> • {sup.designation}</span>
                ) : null}
              </p>
              <p className="flex items-center gap-1.5 truncate">
                <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span className="truncate">{sup.email}</span>
              </p>
              <p className="flex items-center gap-1.5 font-mono text-[11px]">
                <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span>{sup.phone}</span>
              </p>
              <p className="flex items-center gap-1.5 truncate">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span className="truncate">{sup.locationLabel}</span>
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-100 bg-slate-50/80 p-2.5 text-center text-xs">
              <div>
                <p className="text-[10px] text-slate-400">Type</p>
                <p className="truncate font-semibold text-slate-800">{sup.supplierType}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-400">Products</p>
                <p className="font-mono font-semibold tabular-nums text-teal-700">
                  {sup.productCount}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-400">Terms</p>
                <p className="font-semibold text-slate-700">{sup.paymentTerms}</p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
              <Link
                to={`${basePath}/suppliers/${sup.id}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800"
              >
                <Eye className="h-3.5 w-3.5" />
                View Profile
              </Link>

              <div className="flex items-center gap-1">
                <PermissionGate requires={PERMISSIONS.SUPPLIERS_MANAGE}>
                  <Link
                    to={`${basePath}/suppliers/${sup.id}/edit`}
                    title="Edit supplier"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </Link>

                  <button
                    type="button"
                    onClick={() => onTogglePreferred?.(sup)}
                    title={sup.isPreferred ? 'Unmark preferred' : 'Mark preferred'}
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border cursor-pointer ${
                      sup.isPreferred
                        ? 'border-amber-300 bg-amber-50 text-amber-600'
                        : 'border-slate-200 bg-white text-slate-500 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-600'
                    }`}
                  >
                    <Star className={`h-3.5 w-3.5 ${sup.isPreferred ? 'fill-amber-400' : ''}`} />
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleStatus?.(sup)}
                    title="Toggle status"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700 cursor-pointer"
                  >
                    <Power className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteRequest?.(sup)}
                    title="Delete supplier"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </PermissionGate>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
