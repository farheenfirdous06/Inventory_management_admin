import { useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Building2,
  CheckCircle2,
  Clock,
  Download,
  LayoutGrid,
  List,
  PauseCircle,
  Plus,
  Search,
  Sparkles,
  Star,
  X,
} from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import { DeleteSupplierModal } from '@/components/suppliers/DeleteSupplierModal'
import { SupplierGrid } from '@/components/suppliers/SupplierGrid'
import { SupplierTable } from '@/components/suppliers/SupplierTable'
import {
  AlertBanner,
  Button,
  Card,
  CardContent,
  PageHeader,
  Pagination,
  Skeleton,
} from '@/components/ui'
import { PERMISSIONS } from '@/config/permissions'
import { SUPPLIER_STATUSES, SUPPLIER_TYPES } from '@/data/mockSuppliers'
import { useAuth } from '@/hooks/useAuth'
import {
  deleteSupplier,
  exportSuppliersToCsv,
  getSupplierOverviewStats,
  listSuppliers,
  togglePreferredSupplier,
  toggleSupplierStatus,
} from '@/services/supplierService'

const SORT_OPTIONS = [
  { value: 'updated-desc', label: 'Recently Updated' },
  { value: 'reg-desc', label: 'Registered: Newest First' },
  { value: 'name-asc', label: 'Name: A → Z' },
  { value: 'name-desc', label: 'Name: Z → A' },
  { value: 'code-asc', label: 'Code: A → Z' },
  { value: 'products-desc', label: 'Products: High → Low' },
  { value: 'products-asc', label: 'Products: Low → High' },
]

export function SupplierListPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const basePath = user?.assignedRole?.homePath || '/admin'

  const [suppliers, setSuppliers] = useState(() => listSuppliers())
  const [stats, setStats] = useState(() => getSupplierOverviewStats())

  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [typeFilter, setTypeFilter] = useState('All')
  const [locationFilter, setLocationFilter] = useState('All')
  const [preferredOnly, setPreferredOnly] = useState(false)
  const [sortBy, setSortBy] = useState('updated-desc')
  const [viewMode, setViewMode] = useState('table')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(6)
  const [isLoading] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [notice, setNotice] = useState(() => location.state?.notice || '')
  const [errorBanner, setErrorBanner] = useState('')

  const reloadData = () => {
    setSuppliers(listSuppliers())
    setStats(getSupplierOverviewStats())
  }

  const locationOptions = useMemo(() => {
    const cities = Array.from(new Set(suppliers.map((s) => s.city).filter(Boolean))).sort((a, b) =>
      a.localeCompare(b),
    )
    return cities
  }, [suppliers])

  const filteredSuppliers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const filtered = suppliers.filter((sup) => {
      const matchesSearch =
        !q ||
        sup.name.toLowerCase().includes(q) ||
        sup.code.toLowerCase().includes(q) ||
        sup.email.toLowerCase().includes(q) ||
        sup.phone.toLowerCase().includes(q) ||
        (sup.primaryContactName || '').toLowerCase().includes(q)

      const matchesStatus = statusFilter === 'All' || sup.status === statusFilter
      const matchesType = typeFilter === 'All' || sup.supplierType === typeFilter
      const matchesLocation = locationFilter === 'All' || sup.city === locationFilter
      const matchesPreferred = !preferredOnly || Boolean(sup.isPreferred)

      return (
        matchesSearch &&
        matchesStatus &&
        matchesType &&
        matchesLocation &&
        matchesPreferred
      )
    })

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'reg-desc':
          return (b.registrationDate || '').localeCompare(a.registrationDate || '')
        case 'name-asc':
          return a.name.localeCompare(b.name)
        case 'name-desc':
          return b.name.localeCompare(a.name)
        case 'code-asc':
          return a.code.localeCompare(b.code)
        case 'products-desc':
          return b.productCount - a.productCount || a.name.localeCompare(b.name)
        case 'products-asc':
          return a.productCount - b.productCount || a.name.localeCompare(b.name)
        case 'updated-desc':
        default:
          return new Date(b.updatedAt) - new Date(a.updatedAt)
      }
    })
  }, [suppliers, searchQuery, statusFilter, typeFilter, locationFilter, preferredOnly, sortBy])

  const totalPages = Math.max(1, Math.ceil(filteredSuppliers.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedSuppliers = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredSuppliers.slice(start, start + pageSize)
  }, [filteredSuppliers, safePage, pageSize])

  const hasActiveFilters =
    Boolean(searchQuery) ||
    statusFilter !== 'All' ||
    typeFilter !== 'All' ||
    locationFilter !== 'All' ||
    preferredOnly

  const resetFilters = () => {
    setSearchQuery('')
    setStatusFilter('All')
    setTypeFilter('All')
    setLocationFilter('All')
    setPreferredOnly(false)
    setCurrentPage(1)
  }

  const handleToggleStatus = (supplier) => {
    const nextStatus = supplier.status === 'Active' ? 'Inactive' : 'Active'
    const updated = toggleSupplierStatus(supplier.id, nextStatus, user?.fullName)
    reloadData()
    setNotice(`Supplier "${updated.name}" status changed to ${updated.status}.`)
  }

  const handleTogglePreferred = (supplier) => {
    const updated = togglePreferredSupplier(supplier.id, user?.fullName)
    reloadData()
    setNotice(
      updated.isPreferred
        ? `Marked "${updated.name}" as a Preferred Supplier.`
        : `Removed Preferred status from "${updated.name}".`,
    )
  }

  const handleConfirmDelete = (supplierId, reassignProductsToSupplierId) => {
    const targetName = deleteTarget?.name || 'Supplier'
    deleteSupplier(supplierId, {
      reassignProductsToSupplierId,
      actorName: user?.fullName,
    })
    reloadData()
    setDeleteTarget(null)
    setNotice(
      reassignProductsToSupplierId
        ? `Reassigned products and deleted supplier "${targetName}".`
        : `Deleted supplier "${targetName}".`,
    )
  }

  const overviewCards = [
    {
      label: 'Total Suppliers',
      value: stats.totalSuppliers,
      icon: Building2,
      onClick: resetFilters,
      style: 'from-indigo-50/70 via-white to-white border-indigo-200/70',
      iconStyle: 'bg-indigo-600 text-white',
    },
    {
      label: 'Active Suppliers',
      value: stats.activeSuppliers,
      icon: CheckCircle2,
      onClick: () => {
        setStatusFilter('Active')
        setPreferredOnly(false)
        setCurrentPage(1)
      },
      style: 'from-emerald-50/70 via-white to-white border-emerald-200/70',
      iconStyle: 'bg-emerald-600 text-white',
    },
    {
      label: 'Inactive Suppliers',
      value: stats.inactiveSuppliers,
      icon: PauseCircle,
      onClick: () => {
        setStatusFilter('Inactive')
        setPreferredOnly(false)
        setCurrentPage(1)
      },
      style: 'from-slate-100/80 via-white to-white border-slate-200',
      iconStyle: 'bg-slate-700 text-white',
    },
    {
      label: 'Pending Verification',
      value: stats.pendingVerification,
      icon: Clock,
      onClick: () => {
        setStatusFilter('Pending Verification')
        setPreferredOnly(false)
        setCurrentPage(1)
      },
      style: 'from-amber-50/80 via-white to-white border-amber-200/80',
      iconStyle: 'bg-amber-500 text-white',
    },
    {
      label: 'Preferred Suppliers',
      value: stats.preferredSuppliers,
      icon: Star,
      onClick: () => {
        setStatusFilter('All')
        setPreferredOnly(true)
        setCurrentPage(1)
      },
      style: 'from-teal-50/70 via-white to-white border-teal-200/70',
      iconStyle: 'bg-teal-600 text-white',
    },
    {
      label: 'New This Month',
      value: stats.newThisMonth,
      icon: Sparkles,
      onClick: () => {
        resetFilters()
        setSortBy('reg-desc')
      },
      style: 'from-sky-50/70 via-white to-white border-sky-200/70',
      iconStyle: 'bg-sky-600 text-white',
    },
  ]

  return (
    <div className="space-y-4">
      <PageHeader
        title="Suppliers"
        description="Manage supplier contacts, tax details, and payment terms."
        actions={
          <>
            <PermissionGate anyOf={[PERMISSIONS.SUPPLIERS_EXPORT, PERMISSIONS.REPORTS_EXPORT]}>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  exportSuppliersToCsv(filteredSuppliers)
                  setNotice(`Exported ${filteredSuppliers.length} suppliers to CSV.`)
                }}
              >
                <Download className="h-3.5 w-3.5" />
                Export Suppliers
              </Button>
            </PermissionGate>

            <PermissionGate anyOf={[PERMISSIONS.SUPPLIERS_CREATE, PERMISSIONS.SUPPLIERS_MANAGE]}>
              <Button
                size="sm"
                onClick={() => navigate(`${basePath}/suppliers/new`)}
              >
                <Plus className="h-3.5 w-3.5" />
                Add Supplier
              </Button>
            </PermissionGate>
          </>
        }
      />

      {notice && (
        <AlertBanner
          tone="success"
          message={notice}
          onDismiss={() => setNotice('')}
        />
      )}

      {errorBanner && (
        <AlertBanner
          tone="error"
          message={errorBanner}
          onDismiss={() => setErrorBanner('')}
        />
      )}

      {/* Supplier Overview KPI Cards */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {overviewCards.map((card, index) => {
          const Icon = card.icon
          return (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              style={{ animationDelay: `${index * 45}ms` }}
              className={`animate-sf-card rounded-2xl border bg-gradient-to-br p-4 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md cursor-pointer ${card.style}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-600">
                  {card.label}
                </span>
                <div
                  className={`flex h-7 w-7 items-center justify-center rounded-lg ${card.iconStyle}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </div>
              </div>
              <p className="mt-2 font-mono text-2xl font-bold tracking-tight tabular-nums text-slate-950">
                {card.value}
              </p>
            </button>
          )
        })}
      </div>

      {/* Search, Filters & View Controls */}
      <Card>
        <CardContent className="p-4 space-y-3.5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 min-w-0 w-full sm:min-w-[200px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setCurrentPage(1)
                }}
                placeholder="Search by supplier name, code, email, or phone..."
                className="h-9 w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 pl-9 pr-3 text-[13px] text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-300 hover:bg-white focus:border-slate-900 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="h-9 rounded-[10px] border border-slate-200/90 bg-white px-3 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none cursor-pointer"
              >
                <option value="All">All Statuses</option>
                {SUPPLIER_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by supplier type"
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="h-9 rounded-[10px] border border-slate-200/90 bg-white px-3 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none cursor-pointer"
              >
                <option value="All">All Types</option>
                {SUPPLIER_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by location"
                value={locationFilter}
                onChange={(e) => {
                  setLocationFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="h-9 rounded-[10px] border border-slate-200/90 bg-white px-3 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none cursor-pointer"
              >
                <option value="All">All Locations</option>
                {locationOptions.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => {
                  setPreferredOnly((prev) => !prev)
                  setCurrentPage(1)
                }}
                className={`inline-flex h-9 items-center gap-1.5 rounded-[10px] border px-3 text-xs font-medium transition-colors cursor-pointer ${
                  preferredOnly
                    ? 'border-amber-300 bg-amber-50 text-amber-800'
                    : 'border-slate-200/90 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Star className={`h-3.5 w-3.5 ${preferredOnly ? 'fill-amber-400 text-amber-500' : 'text-slate-400'}`} />
                Preferred
              </button>

              <select
                aria-label="Sort suppliers"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="h-9 rounded-[10px] border border-slate-200/90 bg-white px-3 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none cursor-pointer"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <div className="inline-flex rounded-[10px] border border-slate-200/90 bg-slate-50 p-1">
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  aria-label="Table view"
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    viewMode === 'table'
                      ? 'bg-white text-slate-950 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <List className="h-3.5 w-3.5" />
                  Table
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-label="Grid view"
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    viewMode === 'grid'
                      ? 'bg-white text-slate-950 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  Grid
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>
              Showing{' '}
              <strong className="font-semibold text-slate-800">
                {filteredSuppliers.length}
              </strong>{' '}
              of {suppliers.length} suppliers
            </span>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 font-medium text-teal-700 hover:text-teal-800 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                Clear all filters
              </button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Main Content */}
      {isLoading ? (
        <Card>
          <CardContent className="p-6 space-y-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </CardContent>
        </Card>
      ) : filteredSuppliers.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
              <Building2 className="h-6 w-6" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">
              No suppliers match your criteria
            </h3>
            <p className="mx-auto max-w-md text-xs text-slate-500">
              Try adjusting your search query, status, supplier type, or location
              filter, or onboard a new supplier.
            </p>
            <div className="flex items-center justify-center gap-2 pt-2">
              {hasActiveFilters && (
                <Button variant="outline" size="sm" onClick={resetFilters}>
                  Reset Filters
                </Button>
              )}
              <PermissionGate requires={PERMISSIONS.SUPPLIERS_MANAGE}>
                <Button
                  size="sm"
                  onClick={() => navigate(`${basePath}/suppliers/new`)}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Supplier
                </Button>
              </PermissionGate>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {viewMode === 'table' ? (
            <SupplierTable
              suppliers={paginatedSuppliers}
              basePath={basePath}
              onToggleStatus={handleToggleStatus}
              onTogglePreferred={handleTogglePreferred}
              onDeleteRequest={setDeleteTarget}
            />
          ) : (
            <SupplierGrid
              suppliers={paginatedSuppliers}
              basePath={basePath}
              onToggleStatus={handleToggleStatus}
              onTogglePreferred={handleTogglePreferred}
              onDeleteRequest={setDeleteTarget}
            />
          )}

          <Pagination
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={filteredSuppliers.length}
            pageSize={pageSize}
            pageSizeOptions={[6, 12, 24]}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size)
              setCurrentPage(1)
            }}
          />
        </>
      )}

      <DeleteSupplierModal
        supplier={deleteTarget}
        allSuppliers={suppliers}
        onClose={() => setDeleteTarget(null)}
        onConfirmDelete={handleConfirmDelete}
        onDeactivateInstead={(sup) => {
          toggleSupplierStatus(sup.id, 'Inactive', user?.fullName)
          reloadData()
          setNotice(
            `Deactivated "${sup.name}". Historical purchase records remain preserved.`,
          )
        }}
      />
    </div>
  )
}
