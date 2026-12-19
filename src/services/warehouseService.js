import {
  readStoredBalances,
  readStoredMovements,
  readStoredTransfers,
} from '../data/mockInventory.js'
import {
  readStoredWarehouses,
  writeStoredWarehouses,
} from '../data/mockWarehouses.js'
import { roundCurrency } from '../utils/purchaseValidation.js'
import { validateWarehouseForm } from '../utils/inventoryValidation.js'

let whCounter = 0
function nextWhId(prefix) {
  whCounter += 1
  return `${prefix}-${Date.now()}-${whCounter}`
}

function enrichWarehouse(wh, balances, movements, transfers) {
  const whBalances = balances.filter((b) => b.warehouseId === wh.id)
  const sellableUnits = whBalances.reduce((s, b) => s + (Number(b.sellableQty) || 0), 0)
  const reservedUnits = whBalances.reduce((s, b) => s + (Number(b.reservedQty) || 0), 0)
  const damagedUnits = whBalances.reduce((s, b) => s + (Number(b.damagedQty) || 0), 0)
  const inTransitUnits = whBalances.reduce((s, b) => s + (Number(b.inTransitQty) || 0), 0)
  const totalPhysicalUnits = sellableUnits + damagedUnits
  const stockValue = roundCurrency(
    whBalances.reduce(
      (s, b) => s + (Number(b.sellableQty) || 0) * (Number(b.averageCost) || 0),
      0,
    ),
  )
  const utilizationPercent =
    wh.capacity > 0
      ? Math.min(100, Math.round((totalPhysicalUnits / wh.capacity) * 100))
      : 0

  const hasMovements = movements.some((m) => m.warehouseId === wh.id)
  const hasTransfers = transfers.some(
    (t) => t.sourceWarehouseId === wh.id || t.destinationWarehouseId === wh.id,
  )

  return {
    ...wh,
    skuCount: whBalances.filter((b) => (b.sellableQty || 0) + (b.damagedQty || 0) > 0).length,
    sellableUnits,
    reservedUnits,
    availableUnits: Math.max(0, sellableUnits - reservedUnits),
    damagedUnits,
    inTransitUnits,
    totalPhysicalUnits,
    stockValue,
    utilizationPercent,
    hasHistory: hasMovements || hasTransfers || totalPhysicalUnits > 0,
  }
}

export function listWarehouses() {
  const raw = readStoredWarehouses()
  const balances = readStoredBalances()
  const movements = readStoredMovements()
  const transfers = readStoredTransfers()
  return raw.map((w) => enrichWarehouse(w, balances, movements, transfers))
}

export function listActiveWarehouses() {
  return listWarehouses().filter((w) => w.status === 'Active')
}

export function getWarehouseById(warehouseId) {
  return listWarehouses().find((w) => w.id === warehouseId) || null
}

export function createWarehouse(payload, actorName = 'Aarav Mehta') {
  const existing = readStoredWarehouses()
  const errors = validateWarehouseForm(payload, existing, null)
  if (Object.keys(errors).length > 0) {
    throw new Error(Object.values(errors)[0])
  }

  const now = new Date().toISOString()
  const normalizedCode = payload.code.trim().toUpperCase()
  const newWh = {
    id: nextWhId('WH'),
    name: payload.name.trim(),
    code: normalizedCode,
    type: payload.type || 'Branch Warehouse',
    managerName: payload.managerName.trim(),
    contactNumber: payload.contactNumber.trim(),
    email: payload.email.trim(),
    address: (payload.address || '').trim(),
    city: payload.city.trim(),
    state: (payload.state || '').trim(),
    pinCode: (payload.pinCode || '').trim(),
    capacity: Number(payload.capacity) || 1000,
    status: payload.status || 'Active',
    createdAt: now,
    updatedAt: now,
    activities: [
      {
        id: nextWhId('WHA'),
        action: 'Warehouse Created',
        detail: `Added ${payload.name.trim()} (${normalizedCode}).`,
        actor: actorName,
        timestamp: now,
      },
    ],
  }

  writeStoredWarehouses([...existing, newWh])
  return getWarehouseById(newWh.id)
}

export function updateWarehouse(warehouseId, payload, actorName = 'Aarav Mehta') {
  const existing = readStoredWarehouses()
  const idx = existing.findIndex((w) => w.id === warehouseId)
  if (idx === -1) throw new Error('Warehouse not found.')

  const errors = validateWarehouseForm(payload, existing, warehouseId)
  if (Object.keys(errors).length > 0) {
    throw new Error(Object.values(errors)[0])
  }

  const target = existing[idx]
  const now = new Date().toISOString()
  const updated = {
    ...target,
    name: payload.name.trim(),
    code: payload.code.trim().toUpperCase(),
    type: payload.type || target.type,
    managerName: payload.managerName.trim(),
    contactNumber: payload.contactNumber.trim(),
    email: payload.email.trim(),
    address: (payload.address || '').trim(),
    city: payload.city.trim(),
    state: (payload.state || '').trim(),
    pinCode: (payload.pinCode || '').trim(),
    capacity: Number(payload.capacity) || target.capacity,
    status: payload.status || target.status,
    updatedAt: now,
    activities: [
      {
        id: nextWhId('WHA'),
        action: 'Warehouse Updated',
        detail: `Updated warehouse configuration for ${payload.name.trim()}.`,
        actor: actorName,
        timestamp: now,
      },
      ...(target.activities || []),
    ].slice(0, 20),
  }

  const next = [...existing]
  next[idx] = updated
  writeStoredWarehouses(next)
  return getWarehouseById(warehouseId)
}

export function toggleWarehouseStatus(warehouseId, actorName = 'Aarav Mehta') {
  const existing = readStoredWarehouses()
  const idx = existing.findIndex((w) => w.id === warehouseId)
  if (idx === -1) throw new Error('Warehouse not found.')

  const target = existing[idx]
  const nextStatus = target.status === 'Active' ? 'Inactive' : 'Active'
  const now = new Date().toISOString()

  const next = [...existing]
  next[idx] = {
    ...target,
    status: nextStatus,
    updatedAt: now,
    activities: [
      {
        id: nextWhId('WHA'),
        action: 'Status Changed',
        detail: `Warehouse marked ${nextStatus}.`,
        actor: actorName,
        timestamp: now,
      },
      ...(target.activities || []),
    ].slice(0, 20),
  }

  writeStoredWarehouses(next)
  return getWarehouseById(warehouseId)
}

export function deleteWarehouse(warehouseId) {
  const target = getWarehouseById(warehouseId)
  if (!target) throw new Error('Warehouse not found.')

  if (target.hasHistory || target.totalPhysicalUnits > 0) {
    throw new Error(
      `Cannot delete "${target.name}" because it holds stock or historical movement/transfer records. Deactivate it instead.`,
    )
  }

  const existing = readStoredWarehouses()
  writeStoredWarehouses(existing.filter((w) => w.id !== warehouseId))
  return { deletedName: target.name }
}
