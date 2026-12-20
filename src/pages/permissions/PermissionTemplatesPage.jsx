import { useMemo, useState } from 'react'
import { Check, Edit3, GitCompare, Layers, Minus, Plus } from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import { ApplyTemplateModal } from '@/components/permissions/PermissionModals'
import { PermissionSubNav } from '@/components/permissions/PermissionSubNav'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FormField,
  Modal,
  PageHeader,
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
  applyTemplateToRole,
  compareRolesPermissions,
  listPermissionTemplates,
  listPermissions,
  savePermissionTemplate,
} from '@/services/permissionService'
import { listRoles } from '@/services/roleService'

export function PermissionTemplatesPage() {
  const { user } = useAuth()
  const basePath = user?.assignedRole?.homePath || '/admin'
  const actorName = user?.fullName || 'Aarav Mehta'

  const [templates, setTemplates] = useState(() => listPermissionTemplates())
  const [roles, setRoles] = useState(() => listRoles())
  const allPermissions = useMemo(() => listPermissions(), [])

  const [applyTargetTemplate, setApplyTargetTemplate] = useState(null)
  const [editingTemplate, setEditingTemplate] = useState(null)
  const [tplName, setTplName] = useState('')
  const [tplDesc, setTplDesc] = useState('')
  const [tplKeys, setTplKeys] = useState([])
  const [tplError, setTplError] = useState('')

  const [roleAId, setRoleAId] = useState(() => roles[0]?.id || '')
  const [roleBId, setRoleBId] = useState(() => roles[1]?.id || roles[0]?.id || '')
  const [diffFilter, setDiffFilter] = useState('all')
  const [toast, setToast] = useState(null)

  const comparison = compareRolesPermissions(roleAId, roleBId)

  const openEditor = (tpl = null) => {
    setEditingTemplate(tpl || { id: '', isSystem: false })
    setTplName(tpl?.name || '')
    setTplDesc(tpl?.description || '')
    setTplKeys([...(tpl?.permissionKeys || [])])
    setTplError('')
  }

  const handleSaveTemplate = () => {
    try {
      const saved = savePermissionTemplate(
        {
          id: editingTemplate?.id || undefined,
          name: tplName,
          description: tplDesc,
          permissionKeys: tplKeys,
        },
        actorName,
      )
      setTemplates(listPermissionTemplates())
      setEditingTemplate(null)
      setToast({
        tone: 'success',
        message: `Saved template "${saved.name}" (${saved.permissionKeys.length} permissions).`,
      })
    } catch (err) {
      setTplError(err.message || 'Unable to save template.')
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Templates & Role Comparison"
        description="Apply reusable permission templates and compare roles side-by-side."
        actions={
          <PermissionGate anyOf={[PERMISSIONS.PERMISSIONS_CREATE, PERMISSIONS.PERMISSIONS_MANAGE]}>
            <Button size="sm" onClick={() => openEditor(null)}>
              <Plus className="h-3.5 w-3.5" />
              Create Template
            </Button>
          </PermissionGate>
        }
      />

      <PermissionSubNav basePath={basePath} />

      {toast && (
        <AlertBanner tone={toast.tone} message={toast.message} onDismiss={() => setToast(null)} />
      )}

      {/* Templates Grid */}
      <Card>
        <CardHeader className="border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-teal-600" />
            <CardTitle>Reusable Permission Templates</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="grid gap-3.5 p-4 sm:grid-cols-2 lg:grid-cols-3">
          {templates.map((tpl) => (
            <div
              key={tpl.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-3.5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-950">{tpl.name}</h3>
                  <Badge tone={tpl.isSystem ? 'brand' : 'info'}>
                    {(tpl.permissionKeys || []).length} perms
                  </Badge>
                </div>
                <p className="mt-1.5 text-xs text-slate-600">{tpl.description}</p>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-200/70 pt-3">
                <PermissionGate anyOf={[PERMISSIONS.PERMISSIONS_EDIT, PERMISSIONS.PERMISSIONS_MANAGE]}>
                  <Button
                    size="xs"
                    variant="outline"
                    onClick={() => openEditor(tpl)}
                  >
                    <Edit3 className="h-3 w-3" />
                    Customize
                  </Button>
                  <Button
                    size="xs"
                    onClick={() => setApplyTargetTemplate(tpl)}
                  >
                    Apply to Role
                  </Button>
                </PermissionGate>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Role Comparison */}
      <Card>
        <CardHeader className="border-b border-slate-100">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-2">
              <GitCompare className="h-4 w-4 text-teal-600" />
              <div>
                <CardTitle>Compare Two Roles</CardTitle>
                <CardDescription>Side-by-side module and permission differences</CardDescription>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={roleAId}
                onChange={(e) => setRoleAId(e.target.value)}
                className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800"
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    Role A: {r.name}
                  </option>
                ))}
              </select>
              <span className="text-xs font-semibold text-slate-400">vs</span>
              <select
                value={roleBId}
                onChange={(e) => setRoleBId(e.target.value)}
                className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800"
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    Role B: {r.name}
                  </option>
                ))}
              </select>
              <select
                value={diffFilter}
                onChange={(e) => setDiffFilter(e.target.value)}
                className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
              >
                <option value="all">Show All Permissions</option>
                <option value="diff">Differences Only</option>
                <option value="shared">Shared Only</option>
              </select>
            </div>
          </div>
        </CardHeader>

        {comparison && (
          <CardContent className="space-y-4 p-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs">
                <p className="font-semibold text-emerald-700">Shared Permissions</p>
                <p className="mt-1 text-xl font-bold text-emerald-900">
                  {comparison.shared.length}
                </p>
              </div>
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 text-xs">
                <p className="font-semibold text-indigo-700">
                  Only in {comparison.roleA.name}
                </p>
                <p className="mt-1 text-xl font-bold text-indigo-900">
                  {comparison.onlyA.length}
                </p>
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs">
                <p className="font-semibold text-amber-700">
                  Only in {comparison.roleB.name}
                </p>
                <p className="mt-1 text-xl font-bold text-amber-900">
                  {comparison.onlyB.length}
                </p>
              </div>
            </div>

            <div className="max-h-[460px] overflow-y-auto rounded-xl border border-slate-100">
              <Table>
                <TableHead>
                  <TableHeaderCell>Permission Code</TableHeaderCell>
                  <TableHeaderCell>Module</TableHeaderCell>
                  <TableHeaderCell>Action</TableHeaderCell>
                  <TableHeaderCell className="text-center">
                    {comparison.roleA.name}
                  </TableHeaderCell>
                  <TableHeaderCell className="text-center">
                    {comparison.roleB.name}
                  </TableHeaderCell>
                </TableHead>
                <TableBody>
                  {comparison.byGroup
                    .flatMap((g) => g.items)
                    .filter((item) => {
                      if (diffFilter === 'diff') return item.inA !== item.inB
                      if (diffFilter === 'shared') return item.inA && item.inB
                      return true
                    })
                    .map((item) => (
                      <TableRow key={item.code}>
                        <TableCell className="font-mono text-xs font-semibold text-slate-900">
                          {item.code}
                        </TableCell>
                        <TableCell className="text-xs text-slate-600">{item.moduleLabel}</TableCell>
                        <TableCell>
                          <Badge tone="neutral">{item.action}</Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          {item.inA ? (
                            <Check className="mx-auto h-4 w-4 text-emerald-600" />
                          ) : (
                            <Minus className="mx-auto h-4 w-4 text-slate-300" />
                          )}
                        </TableCell>
                        <TableCell className="text-center">
                          {item.inB ? (
                            <Check className="mx-auto h-4 w-4 text-emerald-600" />
                          ) : (
                            <Minus className="mx-auto h-4 w-4 text-slate-300" />
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        )}
      </Card>

      {applyTargetTemplate && (
        <ApplyTemplateModal
          open={Boolean(applyTargetTemplate)}
          templates={templates}
          roles={roles}
          presetTemplateId={applyTargetTemplate.id}
          onClose={() => setApplyTargetTemplate(null)}
          onConfirmApply={(tplId, rId) => {
            const updated = applyTemplateToRole(tplId, rId, actorName)
            setRoles(listRoles())
            setApplyTargetTemplate(null)
            setToast({
              tone: 'success',
              message: `Applied template to "${updated.name}" (${updated.permissionKeys.length} permissions).`,
            })
          }}
        />
      )}

      <Modal
        open={Boolean(editingTemplate)}
        onClose={() => setEditingTemplate(null)}
        title={editingTemplate?.id ? `Customize Template — ${tplName}` : 'Create Custom Template'}
        description="Select reusable permissions for this template."
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditingTemplate(null)}>
              Cancel
            </Button>
            <Button onClick={handleSaveTemplate}>Save Template ({tplKeys.length})</Button>
          </>
        }
      >
        <div className="space-y-4">
          {tplError && <AlertBanner tone="error" message={tplError} />}
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="tpl-edit-name"
              label="Template Name"
              required
              disabled={Boolean(editingTemplate?.isSystem)}
              value={tplName}
              onChange={(e) => setTplName(e.target.value)}
            />
            <FormField
              id="tpl-edit-desc"
              label="Description"
              value={tplDesc}
              onChange={(e) => setTplDesc(e.target.value)}
            />
          </div>

          <div className="max-h-64 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
            {allPermissions.map((p) => {
              const checked = tplKeys.includes(p.key)
              return (
                <label
                  key={p.code}
                  className="flex cursor-pointer items-center justify-between gap-2 px-3.5 py-2 text-xs hover:bg-slate-50"
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setTplKeys((prev) =>
                          prev.includes(p.key)
                            ? prev.filter((k) => k !== p.key)
                            : [...prev, p.key],
                        )
                      }
                      className="h-4 w-4 accent-teal-600"
                    />
                    <span className="font-mono font-semibold text-slate-800">{p.code}</span>
                    <span className="text-slate-600">— {p.name}</span>
                  </div>
                  <Badge tone="neutral">{p.moduleLabel}</Badge>
                </label>
              )
            })}
          </div>
        </div>
      </Modal>
    </div>
  )
}
