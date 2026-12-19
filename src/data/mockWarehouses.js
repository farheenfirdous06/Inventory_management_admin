export const WAREHOUSES_STORAGE_KEY = 'stockflow_warehouses_v1'

export const WAREHOUSE_TYPES = [
  'Main Warehouse',
  'Branch Warehouse',
  'Retail Store',
  'Distribution Center',
]

export const WAREHOUSE_STATUSES = ['Active', 'Inactive']

export const INITIAL_WAREHOUSES = [
  {
    id: 'WH-MUM',
    name: 'Central Hub - Mumbai',
    code: 'WH-MUM-01',
    type: 'Main Warehouse',
    managerName: 'Karan Kulkarni',
    contactNumber: '+91 98201 44100',
    email: 'mumbai.hub@stockflow.example.in',
    address: 'Plot 42, MIDC Central Road, Andheri East',
    city: 'Mumbai',
    state: 'Maharashtra',
    pinCode: '400093',
    capacity: 5000,
    status: 'Active',
    createdAt: '2026-06-01T09:00:00Z',
    updatedAt: '2026-12-12T10:00:00Z',
    activities: [
      {
        id: 'WHA-101',
        action: 'Warehouse Initialized',
        detail: 'Central Hub - Mumbai configured as primary Main Warehouse.',
        actor: 'Aarav Mehta',
        timestamp: '2026-06-01T09:00:00Z',
      },
    ],
  },
  {
    id: 'WH-DEL',
    name: 'North Depot - Delhi',
    code: 'WH-DEL-02',
    type: 'Branch Warehouse',
    managerName: 'Raghavendra Singh',
    contactNumber: '+91 98110 77230',
    email: 'delhi.depot@stockflow.example.in',
    address: 'B-18, Okhla Industrial Area Phase II',
    city: 'New Delhi',
    state: 'Delhi',
    pinCode: '110020',
    capacity: 3000,
    status: 'Active',
    createdAt: '2026-06-15T10:00:00Z',
    updatedAt: '2026-12-10T11:30:00Z',
    activities: [
      {
        id: 'WHA-201',
        action: 'Warehouse Initialized',
        detail: 'North Depot - Delhi activated for northern dispatches.',
        actor: 'Aarav Mehta',
        timestamp: '2026-06-15T10:00:00Z',
      },
    ],
  },
  {
    id: 'WH-BLR',
    name: 'South Fulfillment - Bengaluru',
    code: 'WH-BLR-03',
    type: 'Distribution Center',
    managerName: 'Divya Krishnan',
    contactNumber: '+91 98450 66211',
    email: 'bengaluru.dc@stockflow.example.in',
    address: 'No. 24, Peenya Industrial Estate, Stage II',
    city: 'Bengaluru',
    state: 'Karnataka',
    pinCode: '560058',
    capacity: 3500,
    status: 'Active',
    createdAt: '2026-07-01T09:30:00Z',
    updatedAt: '2026-12-11T09:00:00Z',
    activities: [
      {
        id: 'WHA-301',
        action: 'Warehouse Initialized',
        detail: 'South Fulfillment - Bengaluru activated.',
        actor: 'Aarav Mehta',
        timestamp: '2026-07-01T09:30:00Z',
      },
    ],
  },
  {
    id: 'WH-PUN',
    name: 'West Coast Hub - Pune',
    code: 'WH-PUN-04',
    type: 'Distribution Center',
    managerName: 'Snehal Patil',
    contactNumber: '+91 98220 33190',
    email: 'pune.hub@stockflow.example.in',
    address: 'Sector 7, Bhosari MIDC Logistics Park',
    city: 'Pune',
    state: 'Maharashtra',
    pinCode: '411026',
    capacity: 4000,
    status: 'Active',
    createdAt: '2026-07-10T11:00:00Z',
    updatedAt: '2026-12-09T14:20:00Z',
    activities: [
      {
        id: 'WHA-401',
        action: 'Warehouse Initialized',
        detail: 'West Coast Hub - Pune activated.',
        actor: 'Aarav Mehta',
        timestamp: '2026-07-10T11:00:00Z',
      },
    ],
  },
  {
    id: 'WH-RET',
    name: 'Lower Parel Retail Outlet',
    code: 'WH-RET-05',
    type: 'Retail Store',
    managerName: 'Neha Deshpande',
    contactNumber: '+91 98204 88122',
    email: 'retail.parel@stockflow.example.in',
    address: 'Unit 9, Kamala Mills Compound, Lower Parel',
    city: 'Mumbai',
    state: 'Maharashtra',
    pinCode: '400013',
    capacity: 600,
    status: 'Inactive',
    createdAt: '2026-08-20T12:00:00Z',
    updatedAt: '2026-11-25T16:00:00Z',
    activities: [
      {
        id: 'WHA-501',
        action: 'Status Changed',
        detail: 'Marked Inactive during retail store renovation.',
        actor: 'Aarav Mehta',
        timestamp: '2026-11-25T16:00:00Z',
      },
    ],
  },
]

export function readStoredWarehouses() {
  try {
    const raw = localStorage.getItem(WAREHOUSES_STORAGE_KEY)
    if (!raw) {
      localStorage.setItem(WAREHOUSES_STORAGE_KEY, JSON.stringify(INITIAL_WAREHOUSES))
      return [...INITIAL_WAREHOUSES]
    }
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.setItem(WAREHOUSES_STORAGE_KEY, JSON.stringify(INITIAL_WAREHOUSES))
      return [...INITIAL_WAREHOUSES]
    }
    return parsed
  } catch {
    return [...INITIAL_WAREHOUSES]
  }
}

export function writeStoredWarehouses(warehouses) {
  localStorage.setItem(WAREHOUSES_STORAGE_KEY, JSON.stringify(warehouses))
}
