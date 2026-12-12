import {
  ArrowLeftRight,
  BarChart3,
  ClipboardCheck,
  ClipboardList,
  LayoutDashboard,
  Package,
  PackageCheck,
  Settings,
  Shield,
  Truck,
  Users,
  Warehouse,
} from 'lucide-react'
import { PERMISSIONS } from '@/config/permissions'
import { filterNavigationByPermissions } from '@/utils/rbac'

export const ADMIN_NAVIGATION = [
  {
    id: 'admin-overview',
    label: 'Workspace',
    items: [
      {
        id: 'admin-home',
        label: 'Admin Dashboard',
        to: '/admin',
        end: true,
        icon: LayoutDashboard,
        description: 'Global KPIs and control tower',
        requiredPermissions: [PERMISSIONS.DASHBOARD_VIEW],
      },
      {
        id: 'admin-reports',
        label: 'Reports & Analytics',
        to: '/admin/reports',
        icon: BarChart3,
        description: 'Valuation and audit exports',
        requiredPermissions: [PERMISSIONS.REPORTS_VIEW],
      },
    ],
  },
  {
    id: 'admin-operations',
    label: 'Inventory Operations',
    items: [
      {
        id: 'admin-inventory',
        label: 'Inventory & SKUs',
        to: '/admin/inventory',
        icon: Package,
        description: 'Master product catalog',
        requiredPermissions: [PERMISSIONS.INVENTORY_VIEW],
      },
      {
        id: 'admin-warehouses',
        label: 'Warehouses',
        to: '/admin/warehouses',
        icon: Warehouse,
        description: 'Multi-hub bin utilization',
        requiredPermissions: [PERMISSIONS.WAREHOUSES_VIEW],
      },
      {
        id: 'admin-suppliers',
        label: 'Suppliers',
        to: '/admin/suppliers',
        icon: Truck,
        description: 'Vendor directory & SLAs',
        requiredPermissions: [PERMISSIONS.SUPPLIERS_VIEW],
      },
      {
        id: 'admin-orders',
        label: 'Purchase Orders',
        to: '/admin/orders',
        icon: ClipboardList,
        description: 'Approvals & inbound POs',
        requiredPermissions: [PERMISSIONS.ORDERS_VIEW],
      },
      {
        id: 'admin-movements',
        label: 'Stock Movements',
        to: '/admin/movements',
        icon: ArrowLeftRight,
        description: 'Transfers, receipts & dispatches',
        requiredPermissions: [PERMISSIONS.MOVEMENTS_VIEW],
      },
    ],
  },
  {
    id: 'admin-governance',
    label: 'Governance',
    items: [
      {
        id: 'admin-users',
        label: 'User Directory',
        to: '/admin/users',
        icon: Users,
        description: 'Workspace operators (Phase 4+)',
        requiredPermissions: [PERMISSIONS.USERS_VIEW],
      },
      {
        id: 'admin-roles',
        label: 'Roles & Permissions',
        to: '/admin/roles',
        icon: Shield,
        description: 'Dynamic RBAC policies (Phase 4+)',
        requiredPermissions: [PERMISSIONS.ROLES_VIEW],
      },
      {
        id: 'admin-settings',
        label: 'System Settings',
        to: '/admin/settings',
        icon: Settings,
        description: 'Global workspace policies',
        requiredPermissions: [PERMISSIONS.SETTINGS_VIEW],
      },
    ],
  },
]

export const MANAGER_NAVIGATION = [
  {
    id: 'manager-workspace',
    label: 'Workspace',
    items: [
      {
        id: 'manager-home',
        label: 'Manager Overview',
        to: '/manager',
        end: true,
        icon: LayoutDashboard,
        description: 'Facility KPIs and stock alerts',
        requiredPermissions: [PERMISSIONS.DASHBOARD_VIEW],
      },
      {
        id: 'manager-reports',
        label: 'Operational Reports',
        to: '/manager/reports',
        icon: BarChart3,
        description: 'Stock & fulfillment metrics',
        requiredPermissions: [PERMISSIONS.REPORTS_VIEW],
      },
    ],
  },
  {
    id: 'manager-operations',
    label: 'Warehouse Operations',
    items: [
      {
        id: 'manager-inventory',
        label: 'Inventory & SKUs',
        to: '/manager/inventory',
        icon: Package,
        description: 'Catalog & reorder levels',
        requiredPermissions: [PERMISSIONS.INVENTORY_VIEW],
      },
      {
        id: 'manager-suppliers',
        label: 'Suppliers',
        to: '/manager/suppliers',
        icon: Truck,
        description: 'Vendor lead times',
        requiredPermissions: [PERMISSIONS.SUPPLIERS_VIEW],
      },
      {
        id: 'manager-orders',
        label: 'Purchase Orders',
        to: '/manager/orders',
        icon: ClipboardList,
        description: 'Create & approve POs',
        requiredPermissions: [PERMISSIONS.ORDERS_VIEW],
      },
      {
        id: 'manager-movements',
        label: 'Stock Movements',
        to: '/manager/movements',
        icon: ArrowLeftRight,
        description: 'Transfers & cycle counts',
        requiredPermissions: [PERMISSIONS.MOVEMENTS_VIEW],
      },
    ],
  },
]

export const STAFF_NAVIGATION = [
  {
    id: 'staff-workspace',
    label: 'Floor Workspace',
    items: [
      {
        id: 'staff-home',
        label: 'Staff Overview',
        to: '/staff',
        end: true,
        icon: LayoutDashboard,
        description: 'Daily receiving & dispatch queue',
        requiredPermissions: [PERMISSIONS.DASHBOARD_VIEW],
      },
      {
        id: 'staff-inventory',
        label: 'Stock Lookup',
        to: '/staff/inventory',
        icon: Package,
        description: 'Bin & SKU availability',
        requiredPermissions: [PERMISSIONS.INVENTORY_VIEW],
      },
    ],
  },
  {
    id: 'staff-tasks',
    label: 'Execution Tasks',
    items: [
      {
        id: 'staff-receiving',
        label: 'Inbound Receiving',
        to: '/staff/receiving',
        icon: PackageCheck,
        description: 'Check in incoming PO shipments',
        requiredPermissions: [PERMISSIONS.ORDERS_RECEIVE],
      },
      {
        id: 'staff-movements',
        label: 'Dispatches & Counts',
        to: '/staff/movements',
        icon: ClipboardCheck,
        description: 'Pick, pack & cycle count',
        requiredPermissions: [PERMISSIONS.MOVEMENTS_VIEW],
      },
    ],
  },
]

export const CUSTOM_ROLE_NAVIGATION = [
  {
    id: 'custom-workspace',
    label: 'Workspace',
    items: [
      {
        id: 'custom-home',
        label: 'Workspace Overview',
        to: '/workspace',
        end: true,
        icon: LayoutDashboard,
        description: 'Dynamic role overview',
        requiredPermissions: [PERMISSIONS.DASHBOARD_VIEW],
      },
      {
        id: 'custom-inventory',
        label: 'Inventory & SKUs',
        to: '/workspace/inventory',
        icon: Package,
        description: 'Catalog visibility',
        requiredPermissions: [PERMISSIONS.INVENTORY_VIEW],
      },
      {
        id: 'custom-warehouses',
        label: 'Warehouses',
        to: '/workspace/warehouses',
        icon: Warehouse,
        description: 'Facility overview',
        requiredPermissions: [PERMISSIONS.WAREHOUSES_VIEW],
      },
      {
        id: 'custom-orders',
        label: 'Purchase Orders',
        to: '/workspace/orders',
        icon: ClipboardList,
        description: 'Order tracking',
        requiredPermissions: [PERMISSIONS.ORDERS_VIEW],
      },
      {
        id: 'custom-movements',
        label: 'Stock Movements',
        to: '/workspace/movements',
        icon: ArrowLeftRight,
        description: 'Movement audit trail',
        requiredPermissions: [PERMISSIONS.MOVEMENTS_VIEW],
      },
      {
        id: 'custom-reports',
        label: 'Reports & Exports',
        to: '/workspace/reports',
        icon: BarChart3,
        description: 'Compliance & valuation reports',
        requiredPermissions: [PERMISSIONS.REPORTS_VIEW],
      },
    ],
  },
]

const PRESET_NAVIGATION_MAP = {
  admin: ADMIN_NAVIGATION,
  manager: MANAGER_NAVIGATION,
  staff: STAFF_NAVIGATION,
  custom: CUSTOM_ROLE_NAVIGATION,
}

export function getNavigationForRole(assignedRole, userOverride = null) {
  if (!assignedRole) return []
  const presetKey = assignedRole.navPreset || 'custom'
  const rawGroups = PRESET_NAVIGATION_MAP[presetKey] || CUSTOM_ROLE_NAVIGATION
  const subject = userOverride || { assignedRole }
  return filterNavigationByPermissions(rawGroups, subject)
}
