import { ALL_PERMISSION_KEYS, PERMISSIONS } from '@/config/permissions'

export const PENDING_ACCOUNT_STATUS = 'pending_role_assignment'
export const ACTIVE_ACCOUNT_STATUS = 'active'

const ROLES_STORAGE_KEY = 'stockflow_dynamic_roles_v3'

export const INITIAL_DYNAMIC_ROLES = [
  {
    id: 'role_admin',
    name: 'Admin',
    description: 'Full global governance across inventory, facilities, procurement, and access control.',
    navPreset: 'admin',
    homePath: '/admin',
    badgeTone: 'brand',
    isSystem: true,
    permissionKeys: [...ALL_PERMISSION_KEYS],
  },
  {
    id: 'role_manager',
    name: 'Manager',
    description: 'Oversees warehouse stock, suppliers, purchase order approvals, and team throughput.',
    navPreset: 'manager',
    homePath: '/manager',
    badgeTone: 'info',
    isSystem: true,
    permissionKeys: [
      PERMISSIONS.DASHBOARD_VIEW,
      PERMISSIONS.DASHBOARD_ANALYTICS,
      PERMISSIONS.INVENTORY_VIEW,
      PERMISSIONS.INVENTORY_CREATE,
      PERMISSIONS.INVENTORY_EDIT,
      PERMISSIONS.INVENTORY_ADJUST,
      PERMISSIONS.WAREHOUSES_VIEW,
      PERMISSIONS.SUPPLIERS_VIEW,
      PERMISSIONS.SUPPLIERS_MANAGE,
      PERMISSIONS.ORDERS_VIEW,
      PERMISSIONS.ORDERS_CREATE,
      PERMISSIONS.ORDERS_APPROVE,
      PERMISSIONS.ORDERS_RECEIVE,
      PERMISSIONS.MOVEMENTS_VIEW,
      PERMISSIONS.MOVEMENTS_TRANSFER,
      PERMISSIONS.MOVEMENTS_CYCLE_COUNT,
      PERMISSIONS.REPORTS_VIEW,
      PERMISSIONS.REPORTS_EXPORT,
    ],
  },
  {
    id: 'role_staff',
    name: 'Staff',
    description: 'Executes floor operations including receiving, outbound dispatch, and cycle counts.',
    navPreset: 'staff',
    homePath: '/staff',
    badgeTone: 'success',
    isSystem: true,
    permissionKeys: [
      PERMISSIONS.DASHBOARD_VIEW,
      PERMISSIONS.INVENTORY_VIEW,
      PERMISSIONS.ORDERS_VIEW,
      PERMISSIONS.ORDERS_RECEIVE,
      PERMISSIONS.MOVEMENTS_VIEW,
      PERMISSIONS.MOVEMENTS_DISPATCH,
      PERMISSIONS.MOVEMENTS_CYCLE_COUNT,
    ],
  },
  {
    id: 'role_auditor',
    name: 'Inventory Auditor',
    description: 'Custom read-and-verify role for stock audits, movement logs, and compliance reporting.',
    navPreset: 'custom',
    homePath: '/workspace',
    badgeTone: 'neutral',
    isSystem: false,
    permissionKeys: [
      PERMISSIONS.DASHBOARD_VIEW,
      PERMISSIONS.INVENTORY_VIEW,
      PERMISSIONS.WAREHOUSES_VIEW,
      PERMISSIONS.MOVEMENTS_VIEW,
      PERMISSIONS.MOVEMENTS_CYCLE_COUNT,
      PERMISSIONS.REPORTS_VIEW,
      PERMISSIONS.REPORTS_EXPORT,
    ],
  },
]

export function getDynamicRoles() {
  try {
    const raw = localStorage.getItem(ROLES_STORAGE_KEY)
    if (!raw) {
      localStorage.setItem(ROLES_STORAGE_KEY, JSON.stringify(INITIAL_DYNAMIC_ROLES))
      return [...INITIAL_DYNAMIC_ROLES]
    }
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [...INITIAL_DYNAMIC_ROLES]
  } catch {
    return [...INITIAL_DYNAMIC_ROLES]
  }
}

export function findDynamicRoleById(roleId) {
  if (!roleId) return null
  return getDynamicRoles().find((role) => role.id === roleId) || null
}
