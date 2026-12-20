import { ALL_PERMISSION_KEYS, PERMISSIONS } from '@/config/permissions'

export const PENDING_ACCOUNT_STATUS = 'pending_role_assignment'
export const ACTIVE_ACCOUNT_STATUS = 'active'

export const ROLE_TYPES = ['System', 'Custom']
export const ROLE_STATUSES = ['Active', 'Inactive']
export const CRITICAL_SYSTEM_ROLE_IDS = ['role_admin']

const ROLES_STORAGE_KEY = 'stockflow_dynamic_roles_v4'
const RETIRED_PERMISSION_KEYS = new Set([
  'inventory.import',
  'inventory.print',
  'customers.export',
  'permissions.delete',
  'permissions.approve',
  'orders.reject',
  'orders.print',
  'sales.print',
  'movements.print',
  'finance.print',
  'reports.print',
])

const DEFAULT_ROLE_METADATA = {
  role_admin: {
    roleCode: 'SYS-ADMIN',
    roleType: 'System',
    status: 'Active',
    createdAt: '2026-01-10T09:00:00Z',
    updatedAt: '2026-12-10T10:00:00Z',
    notes: 'Primary governance role with protected full access across all modules.',
  },
  role_manager: {
    roleCode: 'SYS-MGR',
    roleType: 'System',
    status: 'Active',
    createdAt: '2026-01-10T09:00:00Z',
    updatedAt: '2026-12-08T11:30:00Z',
    notes: 'Operational oversight role for hubs, procurement, and warehouse teams.',
  },
  role_staff: {
    roleCode: 'SYS-STAFF',
    roleType: 'System',
    status: 'Active',
    createdAt: '2026-01-10T09:00:00Z',
    updatedAt: '2026-12-05T14:20:00Z',
    notes: 'Standard warehouse floor execution role.',
  },
  role_auditor: {
    roleCode: 'CUST-AUD',
    roleType: 'Custom',
    status: 'Active',
    createdAt: '2026-02-20T10:00:00Z',
    updatedAt: '2026-12-02T15:00:00Z',
    notes: 'Compliance verification role for inventory counts and ledger audits.',
  },
}

export const INITIAL_DYNAMIC_ROLES = [
  {
    id: 'role_admin',
    roleCode: 'SYS-ADMIN',
    name: 'Admin',
    description: 'Full global governance across inventory, facilities, procurement, and access control.',
    roleType: 'System',
    status: 'Active',
    navPreset: 'admin',
    homePath: '/admin',
    badgeTone: 'brand',
    isSystem: true,
    notes: DEFAULT_ROLE_METADATA.role_admin.notes,
    createdAt: DEFAULT_ROLE_METADATA.role_admin.createdAt,
    updatedAt: DEFAULT_ROLE_METADATA.role_admin.updatedAt,
    permissionKeys: [...ALL_PERMISSION_KEYS],
  },
  {
    id: 'role_manager',
    roleCode: 'SYS-MGR',
    name: 'Manager',
    description: 'Oversees warehouse stock, suppliers, purchase order approvals, and team throughput.',
    roleType: 'System',
    status: 'Active',
    navPreset: 'manager',
    homePath: '/manager',
    badgeTone: 'info',
    isSystem: true,
    notes: DEFAULT_ROLE_METADATA.role_manager.notes,
    createdAt: DEFAULT_ROLE_METADATA.role_manager.createdAt,
    updatedAt: DEFAULT_ROLE_METADATA.role_manager.updatedAt,
    permissionKeys: [
      PERMISSIONS.DASHBOARD_VIEW,
      PERMISSIONS.DASHBOARD_ANALYTICS,
      PERMISSIONS.INVENTORY_VIEW,
      PERMISSIONS.INVENTORY_CREATE,
      PERMISSIONS.INVENTORY_EDIT,
      PERMISSIONS.INVENTORY_ADJUST,
      PERMISSIONS.INVENTORY_EXPORT,
      PERMISSIONS.CATEGORIES_VIEW,
      PERMISSIONS.CATEGORIES_CREATE,
      PERMISSIONS.CATEGORIES_EDIT,
      PERMISSIONS.CATEGORIES_DELETE,
      PERMISSIONS.WAREHOUSES_VIEW,
      PERMISSIONS.SUPPLIERS_VIEW,
      PERMISSIONS.SUPPLIERS_CREATE,
      PERMISSIONS.SUPPLIERS_EDIT,
      PERMISSIONS.SUPPLIERS_MANAGE,
      PERMISSIONS.ORDERS_VIEW,
      PERMISSIONS.ORDERS_CREATE,
      PERMISSIONS.ORDERS_EDIT,
      PERMISSIONS.ORDERS_APPROVE,
      PERMISSIONS.ORDERS_EXPORT,
      PERMISSIONS.ORDERS_RECEIVE,
      PERMISSIONS.SALES_VIEW,
      PERMISSIONS.SALES_CREATE,
      PERMISSIONS.SALES_EDIT,
      PERMISSIONS.SALES_APPROVE,
      PERMISSIONS.SALES_EXPORT,
      PERMISSIONS.CUSTOMERS_VIEW,
      PERMISSIONS.CUSTOMERS_CREATE,
      PERMISSIONS.CUSTOMERS_EDIT,
      PERMISSIONS.MOVEMENTS_VIEW,
      PERMISSIONS.MOVEMENTS_CREATE,
      PERMISSIONS.MOVEMENTS_EDIT,
      PERMISSIONS.MOVEMENTS_APPROVE,
      PERMISSIONS.MOVEMENTS_TRANSFER,
      PERMISSIONS.MOVEMENTS_CYCLE_COUNT,
      PERMISSIONS.MOVEMENTS_EXPORT,
      PERMISSIONS.FINANCE_VIEW,
      PERMISSIONS.FINANCE_CREATE,
      PERMISSIONS.REPORTS_VIEW,
      PERMISSIONS.REPORTS_EXPORT,
      PERMISSIONS.NOTIFICATIONS_VIEW,
    ],
  },
  {
    id: 'role_staff',
    roleCode: 'SYS-STAFF',
    name: 'Staff',
    description: 'Executes floor operations including receiving, outbound dispatch, and cycle counts.',
    roleType: 'System',
    status: 'Active',
    navPreset: 'staff',
    homePath: '/staff',
    badgeTone: 'success',
    isSystem: true,
    notes: DEFAULT_ROLE_METADATA.role_staff.notes,
    createdAt: DEFAULT_ROLE_METADATA.role_staff.createdAt,
    updatedAt: DEFAULT_ROLE_METADATA.role_staff.updatedAt,
    permissionKeys: [
      PERMISSIONS.DASHBOARD_VIEW,
      PERMISSIONS.INVENTORY_VIEW,
      PERMISSIONS.CATEGORIES_VIEW,
      PERMISSIONS.ORDERS_VIEW,
      PERMISSIONS.ORDERS_RECEIVE,
      PERMISSIONS.SALES_VIEW,
      PERMISSIONS.SALES_CREATE,
      PERMISSIONS.CUSTOMERS_VIEW,
      PERMISSIONS.MOVEMENTS_VIEW,
      PERMISSIONS.MOVEMENTS_DISPATCH,
      PERMISSIONS.MOVEMENTS_CYCLE_COUNT,
      PERMISSIONS.NOTIFICATIONS_VIEW,
    ],
  },
  {
    id: 'role_auditor',
    roleCode: 'CUST-AUD',
    name: 'Inventory Auditor',
    description: 'Custom read-and-verify role for stock audits, movement logs, and compliance reporting.',
    roleType: 'Custom',
    status: 'Active',
    navPreset: 'custom',
    homePath: '/workspace',
    badgeTone: 'neutral',
    isSystem: false,
    notes: DEFAULT_ROLE_METADATA.role_auditor.notes,
    createdAt: DEFAULT_ROLE_METADATA.role_auditor.createdAt,
    updatedAt: DEFAULT_ROLE_METADATA.role_auditor.updatedAt,
    permissionKeys: [
      PERMISSIONS.DASHBOARD_VIEW,
      PERMISSIONS.INVENTORY_VIEW,
      PERMISSIONS.CATEGORIES_VIEW,
      PERMISSIONS.WAREHOUSES_VIEW,
      PERMISSIONS.MOVEMENTS_VIEW,
      PERMISSIONS.MOVEMENTS_CYCLE_COUNT,
      PERMISSIONS.REPORTS_VIEW,
      PERMISSIONS.REPORTS_EXPORT,
    ],
  },
  {
    id: 'role_procurement',
    roleCode: 'CUST-PROC',
    name: 'Procurement Specialist',
    description: 'Custom role focused on vendor onboarding, purchase order drafting, and supplier SLAs.',
    roleType: 'Custom',
    status: 'Active',
    navPreset: 'custom',
    homePath: '/workspace',
    badgeTone: 'info',
    isSystem: false,
    notes: 'Used by central purchasing analysts.',
    createdAt: '2026-04-08T10:00:00Z',
    updatedAt: '2026-11-28T13:15:00Z',
    permissionKeys: [
      PERMISSIONS.DASHBOARD_VIEW,
      PERMISSIONS.INVENTORY_VIEW,
      PERMISSIONS.SUPPLIERS_VIEW,
      PERMISSIONS.SUPPLIERS_MANAGE,
      PERMISSIONS.ORDERS_VIEW,
      PERMISSIONS.ORDERS_CREATE,
    ],
  },
  {
    id: 'role_seasonal',
    roleCode: 'CUST-TEMP',
    name: 'Seasonal Operations',
    description: 'Temporary peak-season intake role currently deactivated outside Q4.',
    roleType: 'Custom',
    status: 'Inactive',
    navPreset: 'custom',
    homePath: '/workspace',
    badgeTone: 'warning',
    isSystem: false,
    notes: 'Reactivated only during festive warehouse peak campaigns.',
    createdAt: '2026-09-01T08:30:00Z',
    updatedAt: '2026-12-01T09:00:00Z',
    permissionKeys: [
      PERMISSIONS.DASHBOARD_VIEW,
      PERMISSIONS.INVENTORY_VIEW,
    ],
  },
]

function hydrateRoleRecord(role, index = 0) {
  const defaults = DEFAULT_ROLE_METADATA[role.id]
  const isSystem = Boolean(role.isSystem)
  const fallbackCode =
    defaults?.roleCode ||
    `${isSystem ? 'SYS' : 'CUST'}-${String(role.name || `ROLE${index + 1}`)
      .replace(/[^a-zA-Z0-9]+/g, '')
      .slice(0, 6)
      .toUpperCase() || `R${index + 1}`}`

  return {
    ...role,
    roleCode: (role.roleCode || fallbackCode).toUpperCase(),
    roleType: role.roleType || (isSystem ? 'System' : 'Custom'),
    status: role.status || 'Active',
    navPreset: role.navPreset || 'custom',
    homePath: role.homePath || '/workspace',
    badgeTone: role.badgeTone || (isSystem ? 'brand' : 'info'),
    notes: role.notes ?? defaults?.notes ?? '',
    createdAt: role.createdAt || defaults?.createdAt || '2026-06-01T09:00:00Z',
    updatedAt: role.updatedAt || defaults?.updatedAt || '2026-12-01T09:00:00Z',
    permissionKeys: Array.isArray(role.permissionKeys) ? role.permissionKeys : [],
  }
}

export function getDynamicRoles() {
  try {
    const raw = localStorage.getItem(ROLES_STORAGE_KEY)
    if (!raw) {
      localStorage.setItem(ROLES_STORAGE_KEY, JSON.stringify(INITIAL_DYNAMIC_ROLES))
      return INITIAL_DYNAMIC_ROLES.map(hydrateRoleRecord)
    }
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return INITIAL_DYNAMIC_ROLES.map(hydrateRoleRecord)
    }
    const migrated = parsed.map((role) => {
      const h = hydrateRoleRecord(role)
      const cleanedKeys = h.permissionKeys.filter((k) => !RETIRED_PERMISSION_KEYS.has(k))
      if (h.id === 'role_admin') {
        return { ...h, permissionKeys: Array.from(new Set([...cleanedKeys, ...ALL_PERMISSION_KEYS])) }
      }
      return cleanedKeys.length !== h.permissionKeys.length
        ? { ...h, permissionKeys: cleanedKeys }
        : h
    })
    return migrated
  } catch {
    return INITIAL_DYNAMIC_ROLES.map(hydrateRoleRecord)
  }
}

export function writeDynamicRoles(roles) {
  const normalized = (roles || []).map(hydrateRoleRecord)
  localStorage.setItem(ROLES_STORAGE_KEY, JSON.stringify(normalized))
  if (
    typeof window !== 'undefined' &&
    typeof window.dispatchEvent === 'function' &&
    typeof Event === 'function'
  ) {
    window.dispatchEvent(new Event('stockflow:roles-updated'))
  }
  return normalized
}

export function findDynamicRoleById(roleId) {
  if (!roleId) return null
  return getDynamicRoles().find((role) => role.id === roleId) || null
}
