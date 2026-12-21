import { Link } from 'react-router-dom'
import { Edit3, Eye, Mail, MapPin, Package, Phone, Power, Star, Trash2 } from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import { SupplierThumbnail } from '@/components/suppliers/SupplierThumbnail'
import { getSupplierStatusTone } from '@/utils/supplierValidation'
import {
  Badge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui'
import { PERMISSIONS } from '@/config/permissions'

export function SupplierTable({
  suppliers = [],
  basePath = '/admin',
  onToggleStatus,
  onTogglePreferred,
  onDeleteRequest,
}) {
  return (
    <Table>
      <TableHead>
        <TableHeaderCell>Supplier</TableHeaderCell>
        <TableHeaderCell>Code</TableHeaderCell>
        <TableHeaderCell>Contact Person</TableHeaderCell>
        <TableHeaderCell>Email & Phone</TableHeaderCell>
        <TableHeaderCell>Location</TableHeaderCell>
        <TableHeaderCell>GSTIN</TableHeaderCell>
        <TableHeaderCell className="text-right">Products</TableHeaderCell>
        <TableHeaderCell>Type</TableHeaderCell>
        <TableHeaderCell>Status</TableHeaderCell>
        <TableHeaderCell className="text-right">Actions</TableHeaderCell>
      </TableHead>
      <TableBody>
        {suppliers.map((sup) => (
          <TableRow key={sup.id}>
            <TableCell className="min-w-[220px]">
              <div className="flex items-center gap-3">
                <SupplierThumbnail supplier={sup} size="sm" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <Link
                      to={`${basePath}/suppliers/${sup.id}`}
                      className="truncate text-xs sm:text-sm font-semibold text-slate-900 transition-colors hover:text-teal-700"
                    >
                      {sup.name}
                    </Link>
                    {sup.isPreferred && (
                      <Star
                        className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-500"
                        aria-label="Preferred supplier"
                      />
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 truncate">
                    {sup.paymentTerms} • {sup.contacts?.length || 1} contact(s)
                  </p>
                </div>
              </div>
            </TableCell>

            <TableCell className="font-mono text-xs font-semibold text-slate-800 whitespace-nowrap">
              {sup.code}
            </TableCell>

            <TableCell className="min-w-[150px]">
              <p className="text-xs font-medium text-slate-900 truncate">
                {sup.primaryContactName}
              </p>
              <p className="text-[11px] text-slate-400 truncate">
                {sup.designation || 'Primary Contact'}
              </p>
            </TableCell>

            <TableCell className="min-w-[190px]">
              <div className="space-y-0.5 text-xs">
                <p className="flex items-center gap-1.5 text-slate-700 truncate">
                  <Mail className="h-3 w-3 shrink-0 text-slate-400" />
                  <span className="truncate">{sup.email}</span>
                </p>
                <p className="flex items-center gap-1.5 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                  <Phone className="h-3 w-3 shrink-0 text-slate-400" />
                  {sup.phone}
                </p>
              </div>
            </TableCell>

            <TableCell className="text-xs text-slate-600 whitespace-nowrap">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3 w-3 text-slate-400" />
                {sup.locationLabel}
              </span>
            </TableCell>

            <TableCell className="font-mono text-xs text-slate-700 whitespace-nowrap">
              {sup.gstin || <span className="text-slate-400">—</span>}
            </TableCell>

            <TableCell className="text-right whitespace-nowrap">
              <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800">
                <Package className="h-3 w-3 text-teal-700" />
                {sup.productCount}
              </span>
            </TableCell>

            <TableCell className="whitespace-nowrap">
              <Badge tone="info">{sup.supplierType}</Badge>
            </TableCell>

            <TableCell className="whitespace-nowrap">
              <Badge tone={getSupplierStatusTone(sup.status)} dot>
                {sup.status}
              </Badge>
            </TableCell>

            <TableCell className="text-right whitespace-nowrap">
              <div className="inline-flex items-center gap-1">
                <Link
                  to={`${basePath}/suppliers/${sup.id}`}
                  title="View supplier profile"
                  aria-label={`View ${sup.name}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
                >
                  <Eye className="h-3.5 w-3.5" />
                </Link>

                <PermissionGate anyOf={[PERMISSIONS.SUPPLIERS_EDIT, PERMISSIONS.SUPPLIERS_MANAGE]}>
                  <Link
                    to={`${basePath}/suppliers/${sup.id}/edit`}
                    title="Edit supplier"
                    aria-label={`Edit ${sup.name}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </Link>

                  <button
                    type="button"
                    onClick={() => onTogglePreferred?.(sup)}
                    title={sup.isPreferred ? 'Remove preferred status' : 'Mark as preferred'}
                    aria-label={`Toggle preferred status for ${sup.name}`}
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                      sup.isPreferred
                        ? 'border-amber-300 bg-amber-50 text-amber-600 hover:bg-amber-100'
                        : 'border-slate-200 bg-white text-slate-500 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-600'
                    }`}
                  >
                    <Star className={`h-3.5 w-3.5 ${sup.isPreferred ? 'fill-amber-400' : ''}`} />
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleStatus?.(sup)}
                    title={sup.status === 'Active' ? 'Deactivate supplier' : 'Activate supplier'}
                    aria-label={`Toggle active status for ${sup.name}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700 cursor-pointer"
                  >
                    <Power className="h-3.5 w-3.5" />
                  </button>
                </PermissionGate>

                <PermissionGate anyOf={[PERMISSIONS.SUPPLIERS_DELETE, PERMISSIONS.SUPPLIERS_MANAGE]}>
                  <button
                    type="button"
                    onClick={() => onDeleteRequest?.(sup)}
                    title="Delete supplier"
                    aria-label={`Delete ${sup.name}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </PermissionGate>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
