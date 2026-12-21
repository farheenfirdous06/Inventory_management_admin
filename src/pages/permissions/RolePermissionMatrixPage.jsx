import { Fragment, useMemo, useState } from 'react'
import {
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Copy,
  Layers,
  RotateCcw,
  Save,
  Search,
  Square,
} from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import {
  ApplyTemplateModal,
  CopyPermissionsModal,
} from '@/components/permissions/PermissionModals'
import { PermissionSubNav } from '@/components/permissions/PermissionSubNav'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Modal,
  PageHeader,
} from '@/components/ui'
import { PERMISSIONS, PERMISSION_ACTIONS } from '@/config/permissions'
import { useAuth } from '@/hooks/useAuth'
import {
  applyTemplateToRole,
  copyRolePermissions,
  getRolePermissionMatrixData,
  listPermissionTemplates,
  listPermissions,
  updateRolePermissions,
} from '@/services/permissionService'
import { listRoles } from '@/services/roleService'

export function RolePermissionMatrixPage() {
  const { user } = useAuth()
  const basePath = user?.assignedRole?.homePath || '/admin'
  const actorName = user?.fullName || 'Aarav Mehta'

  const [roles, setRoles] = useState(() => listRoles())
  const templates = useMemo(() => listPermissionTemplates(), [])
  const allActivePerms = useMemo(
    () => listPermissions().filter((p) => p.status === 'Active'),
    [],
  )

  const [matrix, setMatrix] = useState(() =>
    getRolePermissionMatrixData(roles[1]?.id || roles[0]?.id || ''),
  )

  const [draftKeys, setDraftKeys] = useState(() => matrix.grantedKeys)
  const [expandedGroups, setExpandedGroups] = useState(() =>
    Object.fromEntries(matrix.rows.map((r) => [r.group.key, false])),
  )
  const [searchQuery, setSearchQuery] = useState('')
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false)
  const [copyOpen, setCopyOpen] = useState(false)
  const [templateOpen, setTemplateOpen] = useState(false)
  const [toast, setToast] = useState(null)

  const selectedRole = matrix.role
  const savedSet = useMemo(() => new Set(matrix.grantedKeys), [matrix.grantedKeys])
  const draftSet = useMemo(() => new Set(draftKeys), [draftKeys])

  const hasUnsavedChanges = useMemo(() => {
    if (savedSet.size !== draftSet.size) return true
    for (const k of draftSet) {
      if (!savedSet.has(k)) return true
    }
    return false
  }, [savedSet, draftSet])

  const handleSelectRole = (roleId) => {
    const nextMatrix = getRolePermissionMatrixData(roleId)
    setMatrix(nextMatrix)
    setDraftKeys(nextMatrix.grantedKeys)
  }

  const refreshAfterMutation = (roleId, message) => {
    const updatedRoles = listRoles()
    setRoles(updatedRoles)
    const nextMatrix = getRolePermissionMatrixData(roleId)
    setMatrix(nextMatrix)
    setDraftKeys(nextMatrix.grantedKeys)
    setToast({ tone: 'success', message })
  }

  const togglePermissionKey = (key) => {
    setDraftKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    )
  }

  const toggleModuleAll = (row, enable) => {
    const keys = row.permissions.map((p) => p.key)
    setDraftKeys((prev) => {
      const set = new Set(prev)
      keys.forEach((k) => {
        if (enable) set.add(k)
        else set.delete(k)
      })
      return Array.from(set)
    })
  }

  const handleSelectAllForRole = () => {
    setDraftKeys(allActivePerms.map((p) => p.key))
  }

  const handleClearAllForRole = () => {
    setDraftKeys([])
  }

  const handleResetUnsaved = () => {
    setDraftKeys(matrix.grantedKeys)
    setToast({ tone: 'info', message: 'Reverted unsaved matrix changes.' })
  }

  const handleConfirmSave = () => {
    const updated = updateRolePermissions(selectedRole.id, draftKeys, { actorName })
    setConfirmSaveOpen(false)
    refreshAfterMutation(
      selectedRole.id,
      `Saved ${(updated.permissionKeys || []).length} permissions for "${updated.name}".`,
    )
  }

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return matrix.rows
    return matrix.rows.filter(
      (r) =>
        r.group.name.toLowerCase().includes(q) ||
        r.permissions.some(
          (p) => p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q),
        ),
    )
  }, [matrix.rows, searchQuery])

  const expandAll = (value) => {
    setExpandedGroups(Object.fromEntries(matrix.rows.map((r) => [r.group.key, value])))
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Role Permission Matrix"
        description="Assign module and action-level permissions per role."
        actions={
          <PermissionGate anyOf={[PERMISSIONS.PERMISSIONS_EDIT, PERMISSIONS.PERMISSIONS_MANAGE]}>
            <div className="flex flex-wrap gap-2">
              {hasUnsavedChanges && (
                <Button variant="outline" size="sm" onClick={handleResetUnsaved}>
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Changes
                </Button>
              )}
              <Button
                size="sm"
                disabled={!hasUnsavedChanges}
                onClick={() => setConfirmSaveOpen(true)}
              >
                <Save className="h-3.5 w-3.5" />
                Save Changes
              </Button>
            </div>
          </PermissionGate>
        }
      />

      <PermissionSubNav basePath={basePath} />

      {toast && (
        <AlertBanner tone={toast.tone} message={toast.message} onDismiss={() => setToast(null)} />
      )}

      {/* Role Selector & Bulk Operations Toolbar */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <label htmlFor="matrix-role" className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Configuring Role
              </label>
              <select
                id="matrix-role"
                value={selectedRole?.id || ''}
                onChange={(e) => handleSelectRole(e.target.value)}
                className="h-9 w-full min-w-0 sm:min-w-[220px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-900 outline-none focus:border-teal-500"
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.roleCode}) • {r.roleType}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 pt-4">
              <Badge tone="brand">{draftKeys.length} selected</Badge>
              {hasUnsavedChanges && <Badge tone="warning">Unsaved changes</Badge>}
            </div>
          </div>

          <PermissionGate anyOf={[PERMISSIONS.PERMISSIONS_EDIT, PERMISSIONS.PERMISSIONS_MANAGE]}>
            <div className="flex flex-wrap items-center gap-1.5">
              <Button size="xs" variant="outline" onClick={handleSelectAllForRole}>
                <CheckSquare className="h-3.5 w-3.5 text-emerald-600" />
                Select All
              </Button>
              <Button size="xs" variant="outline" onClick={handleClearAllForRole}>
                <Square className="h-3.5 w-3.5 text-slate-500" />
                Clear All
              </Button>
              <Button size="xs" variant="outline" onClick={() => setCopyOpen(true)}>
                <Copy className="h-3.5 w-3.5 text-indigo-600" />
                Copy From Role
              </Button>
              <Button size="xs" variant="outline" onClick={() => setTemplateOpen(true)}>
                <Layers className="h-3.5 w-3.5 text-teal-600" />
                Apply Template
              </Button>
            </div>
          </PermissionGate>
        </CardContent>
      </Card>

      {/* Matrix Table Card */}
      <Card>
        <CardHeader className="border-b border-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle>Module Permission Matrix</CardTitle>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search module or permission code..."
                  className="h-9 w-60 rounded-xl border border-slate-200 bg-white pl-8 pr-3 text-xs outline-none focus:border-teal-500"
                />
              </div>
              <Button size="xs" variant="ghost" onClick={() => expandAll(true)}>
                Expand All
              </Button>
              <Button size="xs" variant="ghost" onClick={() => expandAll(false)}>
                Collapse All
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="max-h-[540px] overflow-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="sticky top-0 z-10 bg-slate-50 shadow-2xs">
                <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="sticky left-0 z-20 min-w-[140px] sm:min-w-[210px] bg-slate-50 px-3 sm:px-4 py-2.5">
                    Module / Group
                  </th>
                  {PERMISSION_ACTIONS.map((action) => (
                    <th key={action} className="px-2.5 py-3 text-center whitespace-nowrap">
                      {action}
                    </th>
                  ))}
                  <th className="px-3 py-3 text-right whitespace-nowrap">Quick Select</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={PERMISSION_ACTIONS.length + 2}
                      className="py-12 text-center text-slate-500"
                    >
                      No modules match your search.
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((row) => {
                    const isExpanded = Boolean(expandedGroups[row.group.key])
                    const enabledInDraft = row.permissions.filter((p) =>
                      draftSet.has(p.key),
                    ).length
                    const allModuleSelected =
                      row.permissions.length > 0 && enabledInDraft === row.permissions.length

                    return (
                      <Fragment key={row.group.key}>
                        <tr className="hover:bg-slate-50/70">
                          <td className="sticky left-0 bg-white px-4 py-3 font-semibold text-slate-900">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedGroups((prev) => ({
                                  ...prev,
                                  [row.group.key]: !prev[row.group.key],
                                }))
                              }
                              className="flex w-full items-center gap-2 text-left"
                            >
                              {isExpanded ? (
                                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                              ) : (
                                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                              )}
                              <span>{row.group.name}</span>
                              <span className="ml-auto rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                                {enabledInDraft}/{row.totalCount}
                              </span>
                            </button>
                          </td>

                          {PERMISSION_ACTIONS.map((action) => {
                            const perm = row.actionsMap[action]
                            if (!perm) {
                              return (
                                <td key={action} className="px-2.5 py-3 text-center text-slate-300">
                                  —
                                </td>
                              )
                            }
                            const checked = draftSet.has(perm.key)
                            return (
                              <td key={action} className="px-2.5 py-3 text-center">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  aria-label={`${row.group.name} ${action}`}
                                  title={`${perm.code}: ${perm.description}`}
                                  onChange={() => togglePermissionKey(perm.key)}
                                  className="h-4 w-4 cursor-pointer accent-teal-600"
                                />
                              </td>
                            )
                          })}

                          <td className="px-3 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex gap-1">
                              <Button
                                size="xs"
                                variant={allModuleSelected ? 'secondary' : 'ghost'}
                                onClick={() => toggleModuleAll(row, !allModuleSelected)}
                              >
                                {allModuleSelected ? 'Clear' : 'All'}
                              </Button>
                            </div>
                          </td>
                        </tr>

                        {isExpanded && (
                          <tr className="bg-slate-50/70">
                            <td colSpan={PERMISSION_ACTIONS.length + 2} className="px-6 py-3">
                              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                                {row.permissions.map((perm) => (
                                  <label
                                    key={perm.code}
                                    className="flex cursor-pointer items-start gap-2 rounded-xl border border-slate-200 bg-white p-2.5 hover:border-teal-300"
                                  >
                                    <input
                                      type="checkbox"
                                      checked={draftSet.has(perm.key)}
                                      onChange={() => togglePermissionKey(perm.key)}
                                      className="mt-0.5 h-4 w-4 accent-teal-600"
                                    />
                                    <div className="min-w-0">
                                      <p className="text-xs font-semibold text-slate-900">
                                        {perm.name}
                                      </p>
                                      <p className="font-mono text-[10px] text-teal-700">
                                        {perm.code}
                                      </p>
                                      <p className="text-[11px] text-slate-500">
                                        {perm.description}
                                      </p>
                                    </div>
                                  </label>
                                ))}
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Modal
        open={confirmSaveOpen}
        onClose={() => setConfirmSaveOpen(false)}
        title={`Save Permissions — ${selectedRole?.name || ''}`}
        description={`Confirm applying ${draftKeys.length} permission(s) to this role.`}
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirmSaveOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleConfirmSave}>
              <Save className="h-4 w-4" />
              Confirm Save
            </Button>
          </>
        }
      >
        <p className="text-xs text-slate-600">
          Updated permissions take effect immediately for every user assigned to{' '}
          <span className="font-semibold text-slate-950">{selectedRole?.name}</span>.
        </p>
      </Modal>

      {copyOpen && (
        <CopyPermissionsModal
          open={copyOpen}
          roles={roles}
          targetRoleId={selectedRole?.id}
          onClose={() => setCopyOpen(false)}
          onConfirmCopy={(srcId, dstId, mode) => {
            const updated = copyRolePermissions(srcId, dstId, { mode, actorName })
            setCopyOpen(false)
            refreshAfterMutation(
              dstId,
              `Copied permissions into "${updated.name}" (${updated.permissionKeys.length} total).`,
            )
          }}
        />
      )}

      {templateOpen && (
        <ApplyTemplateModal
          open={templateOpen}
          templates={templates}
          roles={roles}
          presetRoleId={selectedRole?.id}
          onClose={() => setTemplateOpen(false)}
          onConfirmApply={(tplId, rId) => {
            const updated = applyTemplateToRole(tplId, rId, actorName)
            setTemplateOpen(false)
            refreshAfterMutation(
              rId,
              `Applied template to "${updated.name}" (${updated.permissionKeys.length} permissions).`,
            )
          }}
        />
      )}
    </div>
  )
}
