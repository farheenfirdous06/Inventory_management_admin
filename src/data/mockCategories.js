export const CATEGORIES_STORAGE_KEY = 'stockflow_categories_v1'

export const INITIAL_CATEGORIES = [
  {
    id: 'CAT-EL',
    name: 'Electronics',
    code: 'EL-001',
    slug: 'electronics',
    description: 'Barcode scanners, mobile computers, thermal printers, and warehouse IoT hardware.',
    imageUrl: '',
    parentId: null,
    displayOrder: 1,
    status: 'Active',
    notes: 'Requires ESD-safe shelving and serial tracking.',
    createdAt: '2026-07-01T09:00:00Z',
    updatedAt: '2026-12-10T11:20:00Z',
  },
  {
    id: 'CAT-HW',
    name: 'Warehouse Gear',
    code: 'HW-001',
    slug: 'warehouse-gear',
    description: 'Material handling trucks, industrial steel racking, and heavy-duty Euro storage crates.',
    imageUrl: '',
    parentId: null,
    displayOrder: 2,
    status: 'Active',
    notes: 'Bulky equipment stored in Ground Bay zones.',
    createdAt: '2026-07-03T10:30:00Z',
    updatedAt: '2026-12-09T15:30:00Z',
  },
  {
    id: 'CAT-PK',
    name: 'Packaging',
    code: 'PK-001',
    slug: 'packaging',
    description: 'Corrugated cartons, LLDPE stretch wrap films, and tamper-evident courier mailers.',
    imageUrl: '',
    parentId: null,
    displayOrder: 3,
    status: 'Active',
    notes: 'High-velocity consumables; keep away from moisture.',
    createdAt: '2026-07-05T11:15:00Z',
    updatedAt: '2026-12-10T09:40:00Z',
  },
  {
    id: 'CAT-SF',
    name: 'Safety & PPE',
    code: 'SF-001',
    slug: 'safety-ppe',
    description: 'Certified steel-toe footwear, high-visibility vests, and cut-resistant operator gloves.',
    imageUrl: '',
    parentId: null,
    displayOrder: 4,
    status: 'Active',
    notes: 'Mandatory compliance inventory for all warehouse hubs.',
    createdAt: '2026-07-08T12:00:00Z',
    updatedAt: '2026-12-09T11:45:00Z',
  },
  {
    id: 'CAT-CM',
    name: 'Consumables',
    code: 'CM-001',
    slug: 'consumables',
    description: 'UHF RFID smart asset tags, direct thermal labels, and printer supplies.',
    imageUrl: '',
    parentId: null,
    displayOrder: 5,
    status: 'Active',
    notes: 'Track shelf-life for adhesive rolls.',
    createdAt: '2026-07-10T14:00:00Z',
    updatedAt: '2026-12-10T17:05:00Z',
  },
  {
    id: 'CAT-ARCHIVE',
    name: 'Seasonal Archive',
    code: 'AR-001',
    slug: 'seasonal-archive',
    description: 'Inactive holding category for discontinued promotional and seasonal packaging lines.',
    imageUrl: '',
    parentId: null,
    displayOrder: 6,
    status: 'Inactive',
    notes: 'Inactive by default; cannot be assigned to new products.',
    createdAt: '2026-08-01T09:00:00Z',
    updatedAt: '2026-11-15T10:00:00Z',
  },

  // Electronics Subcategories
  {
    id: 'CAT-EL-01',
    name: 'Barcode Scanners',
    code: 'EL-101',
    slug: 'barcode-scanners',
    description: 'Wired and wireless 1D/2D laser & imager scanners for dock and aisle operations.',
    imageUrl: '',
    parentId: 'CAT-EL',
    displayOrder: 1,
    status: 'Active',
    notes: '',
    createdAt: '2026-07-12T09:30:00Z',
    updatedAt: '2026-12-10T11:20:00Z',
  },
  {
    id: 'CAT-EL-01-A',
    name: 'Wireless 2D Scanners',
    code: 'EL-111',
    slug: 'wireless-2d-scanners',
    description: 'Long-range Bluetooth and RF 2D barcode readers.',
    imageUrl: '',
    parentId: 'CAT-EL-01',
    displayOrder: 1,
    status: 'Active',
    notes: 'Nested level-2 subcategory example.',
    createdAt: '2026-07-14T10:00:00Z',
    updatedAt: '2026-12-01T10:00:00Z',
  },
  {
    id: 'CAT-EL-02',
    name: 'Handheld Terminals',
    code: 'EL-102',
    slug: 'handheld-terminals',
    description: 'Rugged enterprise Android picking and cycle-count mobile terminals.',
    imageUrl: '',
    parentId: 'CAT-EL',
    displayOrder: 2,
    status: 'Active',
    notes: '',
    createdAt: '2026-07-12T09:40:00Z',
    updatedAt: '2026-12-11T09:40:00Z',
  },
  {
    id: 'CAT-EL-03',
    name: 'Label Printers',
    code: 'EL-103',
    slug: 'label-printers',
    description: 'Direct thermal and thermal transfer desktop & industrial printers.',
    imageUrl: '',
    parentId: 'CAT-EL',
    displayOrder: 3,
    status: 'Active',
    notes: '',
    createdAt: '2026-07-12T09:50:00Z',
    updatedAt: '2026-12-10T08:05:00Z',
  },
  {
    id: 'CAT-EL-04',
    name: 'Sensors & IoT',
    code: 'EL-104',
    slug: 'sensors-iot',
    description: 'Cold-chain temperature and humidity telemetry beacons.',
    imageUrl: '',
    parentId: 'CAT-EL',
    displayOrder: 4,
    status: 'Active',
    notes: 'Currently unassigned to any SKU.',
    createdAt: '2026-08-18T11:00:00Z',
    updatedAt: '2026-11-20T12:00:00Z',
  },

  // Warehouse Gear Subcategories
  {
    id: 'CAT-HW-01',
    name: 'Material Handling',
    code: 'HW-101',
    slug: 'material-handling',
    description: 'Hydraulic pallet jacks, platform trolleys, and stackers.',
    imageUrl: '',
    parentId: 'CAT-HW',
    displayOrder: 1,
    status: 'Active',
    notes: '',
    createdAt: '2026-07-15T10:00:00Z',
    updatedAt: '2026-12-09T14:20:00Z',
  },
  {
    id: 'CAT-HW-02',
    name: 'Racking & Shelving',
    code: 'HW-102',
    slug: 'racking-shelving',
    description: 'Modular steel shelving bays and heavy pallet racks.',
    imageUrl: '',
    parentId: 'CAT-HW',
    displayOrder: 2,
    status: 'Active',
    notes: '',
    createdAt: '2026-07-15T10:15:00Z',
    updatedAt: '2026-12-09T15:30:00Z',
  },
  {
    id: 'CAT-HW-03',
    name: 'Storage Crates',
    code: 'HW-103',
    slug: 'storage-crates',
    description: 'Stackable HDPE Euro totes and picking bins.',
    imageUrl: '',
    parentId: 'CAT-HW',
    displayOrder: 3,
    status: 'Active',
    notes: '',
    createdAt: '2026-07-15T10:30:00Z',
    updatedAt: '2026-12-08T16:40:00Z',
  },

  // Packaging Subcategories
  {
    id: 'CAT-PK-01',
    name: 'Corrugated Boxes',
    code: 'PK-101',
    slug: 'corrugated-boxes',
    description: '3-ply and 5-ply shipping cartons.',
    imageUrl: '',
    parentId: 'CAT-PK',
    displayOrder: 1,
    status: 'Active',
    notes: '',
    createdAt: '2026-07-18T11:00:00Z',
    updatedAt: '2026-12-10T09:40:00Z',
  },
  {
    id: 'CAT-PK-02',
    name: 'Stretch & Wrap',
    code: 'PK-102',
    slug: 'stretch-wrap',
    description: 'Pallet wrap rolls and protective bubble films.',
    imageUrl: '',
    parentId: 'CAT-PK',
    displayOrder: 2,
    status: 'Active',
    notes: '',
    createdAt: '2026-07-18T11:15:00Z',
    updatedAt: '2026-12-09T16:10:00Z',
  },
  {
    id: 'CAT-PK-03',
    name: 'Courier Mailers',
    code: 'PK-103',
    slug: 'courier-mailers',
    description: 'Waterproof tamper-evident shipping polybags.',
    imageUrl: '',
    parentId: 'CAT-PK',
    displayOrder: 3,
    status: 'Active',
    notes: '',
    createdAt: '2026-07-18T11:30:00Z',
    updatedAt: '2026-12-08T14:10:00Z',
  },

  // Safety & PPE Subcategories
  {
    id: 'CAT-SF-01',
    name: 'Footwear',
    code: 'SF-101',
    slug: 'footwear',
    description: 'Steel-toe and composite-toe safety boots.',
    imageUrl: '',
    parentId: 'CAT-SF',
    displayOrder: 1,
    status: 'Active',
    notes: '',
    createdAt: '2026-07-20T09:00:00Z',
    updatedAt: '2026-12-07T12:50:00Z',
  },
  {
    id: 'CAT-SF-02',
    name: 'High-Visibility Gear',
    code: 'SF-102',
    slug: 'high-visibility-gear',
    description: 'Reflective vests and operator jackets.',
    imageUrl: '',
    parentId: 'CAT-SF',
    displayOrder: 2,
    status: 'Active',
    notes: '',
    createdAt: '2026-07-20T09:15:00Z',
    updatedAt: '2026-12-09T11:45:00Z',
  },
  {
    id: 'CAT-SF-03',
    name: 'Hand Protection',
    code: 'SF-103',
    slug: 'hand-protection',
    description: 'Cut-resistant and thermal warehouse gloves.',
    imageUrl: '',
    parentId: 'CAT-SF',
    displayOrder: 3,
    status: 'Active',
    notes: '',
    createdAt: '2026-07-20T09:30:00Z',
    updatedAt: '2026-12-05T10:00:00Z',
  },

  // Consumables Subcategories
  {
    id: 'CAT-CM-01',
    name: 'RFID & Smart Tags',
    code: 'CM-101',
    slug: 'rfid-smart-tags',
    description: 'Adhesive UHF RFID tags and asset labels.',
    imageUrl: '',
    parentId: 'CAT-CM',
    displayOrder: 1,
    status: 'Active',
    notes: '',
    createdAt: '2026-07-22T10:00:00Z',
    updatedAt: '2026-12-10T17:05:00Z',
  },
  {
    id: 'CAT-CM-02',
    name: 'Thermal Labels',
    code: 'CM-102',
    slug: 'thermal-labels',
    description: 'Direct thermal shipping label rolls.',
    imageUrl: '',
    parentId: 'CAT-CM',
    displayOrder: 2,
    status: 'Active',
    notes: '',
    createdAt: '2026-07-22T10:15:00Z',
    updatedAt: '2026-12-09T10:20:00Z',
  },
]

function hasLocalStorage() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
}

export function readStoredCategories() {
  if (!hasLocalStorage()) {
    return [...INITIAL_CATEGORIES]
  }
  try {
    const raw = window.localStorage.getItem(CATEGORIES_STORAGE_KEY)
    if (!raw) {
      window.localStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(INITIAL_CATEGORIES))
      return [...INITIAL_CATEGORIES]
    }
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : [...INITIAL_CATEGORIES]
  } catch {
    return [...INITIAL_CATEGORIES]
  }
}

export function writeStoredCategories(categories) {
  if (hasLocalStorage()) {
    window.localStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(categories))
  }
  return categories
}

export function slugifyCategoryName(name = '') {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function getDescendantIds(categoryId, categories = []) {
  const descendants = []
  const visited = new Set([categoryId])
  const queue = [categoryId]

  while (queue.length > 0) {
    const currentId = queue.shift()
    const children = categories.filter((c) => c.parentId === currentId)
    for (const child of children) {
      if (!visited.has(child.id)) {
        visited.add(child.id)
        descendants.push(child.id)
        queue.push(child.id)
      }
    }
  }

  return descendants
}

export function getCategoryDepth(categoryId, categories = []) {
  const byId = new Map(categories.map((c) => [c.id, c]))
  const visited = new Set()
  let depth = 0
  let current = byId.get(categoryId)
  while (current?.parentId && !visited.has(current.parentId)) {
    visited.add(current.parentId)
    depth += 1
    current = byId.get(current.parentId)
  }
  return depth
}

export function getRootCategory(categoryId, categories = []) {
  const byId = new Map(categories.map((c) => [c.id, c]))
  const visited = new Set()
  let current = byId.get(categoryId) || null
  while (current?.parentId && !visited.has(current.parentId)) {
    visited.add(current.id)
    const parent = byId.get(current.parentId)
    if (!parent) break
    current = parent
  }
  return current
}

export function getCategoryTrail(categoryId, categories = []) {
  const byId = new Map(categories.map((c) => [c.id, c]))
  const trail = []
  const visited = new Set()
  let current = byId.get(categoryId)
  while (current && !visited.has(current.id)) {
    visited.add(current.id)
    trail.unshift(current)
    current = current.parentId ? byId.get(current.parentId) : null
  }
  return trail
}

export function buildCategoryTree(categories = []) {
  const sorted = [...categories].sort(
    (a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999) || a.name.localeCompare(b.name),
  )
  const nodeMap = new Map(sorted.map((cat) => [cat.id, { ...cat, children: [] }]))
  const roots = []

  nodeMap.forEach((node) => {
    if (node.parentId && nodeMap.has(node.parentId)) {
      nodeMap.get(node.parentId).children.push(node)
    } else {
      roots.push(node)
    }
  })

  return roots
}
