import { useMemo, useState } from 'react'
import { Download, History, Search, X } from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import { PermissionSubNav } from '@/components/permissions/PermissionSubNav'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  PageHeader,
  Pagination,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui'
import { PERMISSIONS } from '@/config/permissions'
import { useAuth } from '@/hooks/useAuth'
import {
  exportPermissionsCsv,
  listPermissionHistory,
} from '@/services/permissionService'

export function PermissionHistoryPage() {
  const { user } = useAuth()
  const basePath = user?.assignedRole?.homePath || '/admin'

  const history = useMemo(() => listPermissionHistory(), [])
  const [searchQuery, setSearchQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('All')
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 12
  const [toast, setToast] = useState(null)

  const roleOptions = useMemo(
    () => Array.from(new Set(history.map((h) => h.roleName).filter(Boolean))).sort(),
    [history],
  )

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return history.filter((h) => {
      const matchSearch =
        !q ||
        h.action.toLowerCase().includes(q) ||
        h.roleName.toLowerCase().includes(q) ||
        h.changedBy.toLowerCase().includes(q) ||
        (h.newValue || '').toLowerCase().includes(q)
      const matchRole = roleFilter === 'All' || h.roleName === roleFilter
      return matchSearch && matchRole
    })
  }, [history, searchQuery, roleFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)
  const paginated = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filtered.slice(start, start + pageSize)
  }, [filtered, safePage])

  const handleExport = () => {
    exportPermissionsCsv(
      ['Action', 'Role', 'Changed By', 'Timestamp', 'Previous Value', 'New Value'],
      filtered.map((h) => [
        h.action,
        h.roleName,
        h.changedBy,
        h.timestamp,
        h.previousValue,
        h.newValue,
      ]),
      'stockflow-permission-history.csv',
    )
    setToast({ tone: 'info', message: `Exported ${filtered.length} history events.` })
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Permission History"
        description="Audit log of role permission changes and template updates."
        actions={
          <PermissionGate anyOf={[PERMISSIONS.PERMISSIONS_EXPORT, PERMISSIONS.REPORTS_EXPORT]}>
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="h-3.5 w-3.5" />
              Export History CSV
            </Button>
          </PermissionGate>
        }
      />

      <PermissionSubNav basePath={basePath} />

      {toast && (
        <AlertBanner tone={toast.tone} message={toast.message} onDismiss={() => setToast(null)} />
      )}

      <Card>
        <CardHeader className="border-b border-slate-100">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-teal-600" />
              <CardTitle>Activity Log</CardTitle>
              <Badge tone="neutral">{filtered.length}</Badge>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value)
                    setCurrentPage(1)
                  }}
                  placeholder="Search action, role, user..."
                  className="h-9 w-56 rounded-xl border border-slate-200 bg-white pl-8 pr-3 text-xs outline-none focus:border-teal-500"
                />
              </div>

              <select
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
              >
                <option value="All">All Roles / Targets</option>
                {roleOptions.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>

              {(searchQuery || roleFilter !== 'All') && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setSearchQuery('')
                    setRoleFilter('All')
                    setCurrentPage(1)
                  }}
                >
                  <X className="h-3.5 w-3.5" />
                  Clear
                </Button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {paginated.length === 0 ? (
            <div className="py-12 text-center">
              <History className="mx-auto h-9 w-9 text-slate-300" />
              <p className="mt-2 text-sm font-semibold text-slate-700">
                No permission history events found
              </p>
            </div>
          ) : (
            <Table>
              <TableHead>
                <TableHeaderCell>Action</TableHeaderCell>
                <TableHeaderCell>Role / Target</TableHeaderCell>
                <TableHeaderCell>Changed By</TableHeaderCell>
                <TableHeaderCell>Date & Time</TableHeaderCell>
                <TableHeaderCell>Previous Value</TableHeaderCell>
                <TableHeaderCell>New Value</TableHeaderCell>
              </TableHead>
              <TableBody>
                {paginated.map((evt) => (
                  <TableRow key={evt.id}>
                    <TableCell className="text-xs font-semibold text-slate-900">
                      {evt.action}
                    </TableCell>
                    <TableCell>
                      <Badge tone="info">{evt.roleName}</Badge>
                    </TableCell>
                    <TableCell className="text-xs text-slate-700">{evt.changedBy}</TableCell>
                    <TableCell className="whitespace-nowrap text-[11px] text-slate-500">
                      {evt.timestamp ? evt.timestamp.slice(0, 16).replace('T', ' ') : ''}
                    </TableCell>
                    <TableCell className="max-w-[220px] text-xs text-slate-500">
                      {evt.previousValue}
                    </TableCell>
                    <TableCell className="max-w-[240px] text-xs font-medium text-slate-800">
                      {evt.newValue}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>

        {totalPages > 1 && (
          <div className="border-t border-slate-100 px-5 py-3">
            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              totalItems={filtered.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
            />
          </div>
        )}
      </Card>
    </div>
  )
}
