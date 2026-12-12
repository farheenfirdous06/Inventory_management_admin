import { Navigate, Route, Routes } from 'react-router-dom'
import { PERMISSIONS } from '@/config/permissions'
import { useAuth } from '@/hooks/useAuth'
import { AppLayout } from '@/layouts/AppLayout'
import { AccountSummaryPage } from '@/pages/AccountSummaryPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { WorkspaceModulePage } from '@/pages/WorkspaceModulePage'
import { AdminHome } from '@/pages/admin/AdminHome'
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage'
import { LoginPage } from '@/pages/auth/LoginPage'
import { PendingApprovalPage } from '@/pages/auth/PendingApprovalPage'
import { RegisterPage } from '@/pages/auth/RegisterPage'
import { UnauthorizedPage } from '@/pages/auth/UnauthorizedPage'
import { ManagerHome } from '@/pages/manager/ManagerHome'
import { StaffHome } from '@/pages/staff/StaffHome'
import { ProtectedRoute } from '@/routes/ProtectedRoute'
import { PublicOnlyRoute } from '@/routes/PublicOnlyRoute'
import { getAuthenticatedHomePath } from '@/utils/validation'

function RootRedirect() {
  const { isAuthenticated, user } = useAuth()
  if (isAuthenticated && user) {
    return <Navigate to={getAuthenticatedHomePath(user)} replace />
  }
  return <Navigate to="/login" replace />
}

const INVENTORY_ACTIONS = [
  { label: 'Create SKU', permission: PERMISSIONS.INVENTORY_CREATE },
  { label: 'Edit SKU', permission: PERMISSIONS.INVENTORY_EDIT },
  { label: 'Adjust Stock', permission: PERMISSIONS.INVENTORY_ADJUST },
  { label: 'Delete SKU', permission: PERMISSIONS.INVENTORY_DELETE },
]

const ORDER_ACTIONS = [
  { label: 'Create PO', permission: PERMISSIONS.ORDERS_CREATE },
  { label: 'Approve PO', permission: PERMISSIONS.ORDERS_APPROVE },
  { label: 'Receive Shipment', permission: PERMISSIONS.ORDERS_RECEIVE },
]

const MOVEMENT_ACTIONS = [
  { label: 'Transfer Stock', permission: PERMISSIONS.MOVEMENTS_TRANSFER },
  { label: 'Dispatch Order', permission: PERMISSIONS.MOVEMENTS_DISPATCH },
  { label: 'Submit Cycle Count', permission: PERMISSIONS.MOVEMENTS_CYCLE_COUNT },
]

const REPORT_ACTIONS = [
  { label: 'Export Report CSV', permission: PERMISSIONS.REPORTS_EXPORT },
]

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />

      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/pending-approval" element={<PendingApprovalPage />} />
      </Route>

      {/* Permission-gated Common Application Layout */}
      <Route element={<ProtectedRoute requireAssignedRole />}>
        <Route element={<AppLayout />}>
          {/* Admin workspace routes */}
          <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.DASHBOARD_VIEW]} />}>
            <Route path="/admin" element={<AdminHome />} />
            <Route path="/manager" element={<ManagerHome />} />
            <Route path="/staff" element={<StaffHome />} />
            <Route path="/workspace" element={<DashboardPage />} />
          </Route>

          <Route path="/admin/profile" element={<AccountSummaryPage />} />
          <Route path="/manager/profile" element={<AccountSummaryPage />} />
          <Route path="/staff/profile" element={<AccountSummaryPage />} />
          <Route path="/workspace/profile" element={<AccountSummaryPage />} />

          {/* Inventory module routes */}
          <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.INVENTORY_VIEW]} />}>
            {['/admin/inventory', '/manager/inventory', '/staff/inventory', '/workspace/inventory'].map(
              (path) => (
                <Route
                  key={path}
                  path={path}
                  element={
                    <WorkspaceModulePage
                      title="Inventory & SKUs"
                      description="Master catalog, stock levels, and SKU lifecycle permissions."
                      requiredPermission={PERMISSIONS.INVENTORY_VIEW}
                      actions={INVENTORY_ACTIONS}
                    />
                  }
                />
              ),
            )}
          </Route>

          {/* Warehouses module routes */}
          <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.WAREHOUSES_VIEW]} />}>
            {['/admin/warehouses', '/workspace/warehouses'].map((path) => (
              <Route
                key={path}
                path={path}
                element={
                  <WorkspaceModulePage
                    title="Warehouses"
                    description="Regional facility capacity, bin layout, and hub operations."
                    requiredPermission={PERMISSIONS.WAREHOUSES_VIEW}
                    actions={[
                      { label: 'Configure Hub', permission: PERMISSIONS.WAREHOUSES_MANAGE },
                    ]}
                  />
                }
              />
            ))}
          </Route>

          {/* Suppliers module routes */}
          <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.SUPPLIERS_VIEW]} />}>
            {['/admin/suppliers', '/manager/suppliers'].map((path) => (
              <Route
                key={path}
                path={path}
                element={
                  <WorkspaceModulePage
                    title="Suppliers"
                    description="Vendor profiles, procurement lead times, and contracts."
                    requiredPermission={PERMISSIONS.SUPPLIERS_VIEW}
                    actions={[
                      { label: 'Manage Vendors', permission: PERMISSIONS.SUPPLIERS_MANAGE },
                    ]}
                  />
                }
              />
            ))}
          </Route>

          {/* Purchase Orders module routes */}
          <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.ORDERS_VIEW]} />}>
            {['/admin/orders', '/manager/orders', '/workspace/orders'].map((path) => (
              <Route
                key={path}
                path={path}
                element={
                  <WorkspaceModulePage
                    title="Purchase Orders"
                    description="Procurement requests, manager/admin approvals, and inbound receiving."
                    requiredPermission={PERMISSIONS.ORDERS_VIEW}
                    actions={ORDER_ACTIONS}
                  />
                }
              />
            ))}
          </Route>

          {/* Staff Receiving route */}
          <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.ORDERS_RECEIVE]} />}>
            <Route
              path="/staff/receiving"
              element={
                <WorkspaceModulePage
                  title="Inbound Receiving"
                  description="Check in incoming purchase order shipments into warehouse bins."
                  requiredPermission={PERMISSIONS.ORDERS_RECEIVE}
                  actions={[
                    { label: 'Receive Shipment', permission: PERMISSIONS.ORDERS_RECEIVE },
                  ]}
                />
              }
            />
          </Route>

          {/* Stock Movements module routes */}
          <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.MOVEMENTS_VIEW]} />}>
            {['/admin/movements', '/manager/movements', '/staff/movements', '/workspace/movements'].map(
              (path) => (
                <Route
                  key={path}
                  path={path}
                  element={
                    <WorkspaceModulePage
                      title="Stock Movements"
                      description="Auditable transfers, customer dispatches, and cycle counts."
                      requiredPermission={PERMISSIONS.MOVEMENTS_VIEW}
                      actions={MOVEMENT_ACTIONS}
                    />
                  }
                />
              ),
            )}
          </Route>

          {/* Reports module routes */}
          <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.REPORTS_VIEW]} />}>
            {['/admin/reports', '/manager/reports', '/workspace/reports'].map((path) => (
              <Route
                key={path}
                path={path}
                element={
                  <WorkspaceModulePage
                    title="Reports & Analytics"
                    description="Inventory valuation summaries, movement trends, and audit exports."
                    requiredPermission={PERMISSIONS.REPORTS_VIEW}
                    actions={REPORT_ACTIONS}
                  />
                }
              />
            ))}
          </Route>

          {/* Future Governance Module Routes (Phase 3 boundary only) */}
          <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.USERS_VIEW]} />}>
            <Route
              path="/admin/users"
              element={
                <WorkspaceModulePage
                  title="User Directory"
                  description="Operator provisioning and dynamic role assignment."
                  requiredPermission={PERMISSIONS.USERS_VIEW}
                  actions={[{ label: 'Manage Users', permission: PERMISSIONS.USERS_MANAGE }]}
                  phaseNote="User Management UI is intentionally reserved for a future Admin phase. Only the RBAC route guard and layout integration are active in Phase 3."
                />
              }
            />
          </Route>

          <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.ROLES_VIEW]} />}>
            <Route
              path="/admin/roles"
              element={
                <WorkspaceModulePage
                  title="Roles & Permissions"
                  description="Dynamic role definitions and module permission policies."
                  requiredPermission={PERMISSIONS.ROLES_VIEW}
                  actions={[{ label: 'Manage Roles', permission: PERMISSIONS.ROLES_MANAGE }]}
                  phaseNote="Complete Role & Permission Management UI is intentionally reserved for a future Admin phase. The underlying dynamic RBAC engine is active in Phase 3."
                />
              }
            />
          </Route>

          <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.SETTINGS_VIEW]} />}>
            <Route
              path="/admin/settings"
              element={
                <WorkspaceModulePage
                  title="System Settings"
                  description="Global warehouse rules, threshold defaults, and security policies."
                  requiredPermission={PERMISSIONS.SETTINGS_VIEW}
                  actions={[{ label: 'Edit Settings', permission: PERMISSIONS.SETTINGS_MANAGE }]}
                />
              }
            />
          </Route>
        </Route>
      </Route>

      <Route path="/unauthorized" element={<UnauthorizedPage />} />
      <Route path="*" element={<RootRedirect />} />
    </Routes>
  )
}
