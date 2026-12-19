const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const PHONE_DIGITS_REGEX = /^\+?[0-9\s()-]{8,20}$/
const CODE_REGEX = /^[A-Z0-9-]+$/
const PIN_REGEX = /^[A-Za-z0-9\s-]{4,10}$/

export function getStockStatusLabel(sellableQty, availableQty, minStock, maxStock) {
  if ((Number(availableQty) || 0) <= 0) return 'Out of Stock'
  if ((Number(sellableQty) || 0) <= (Number(minStock) || 0)) return 'Low Stock'
  if ((Number(maxStock) || 0) > 0 && (Number(sellableQty) || 0) > Number(maxStock)) {
    return 'Overstocked'
  }
  return 'In Stock'
}

export function getStockStatusTone(status) {
  if (status === 'In Stock') return 'success'
  if (status === 'Low Stock') return 'warning'
  if (status === 'Out of Stock') return 'danger'
  if (status === 'Overstocked') return 'info'
  return 'neutral'
}

export function getTransferStatusTone(status) {
  switch (status) {
    case 'Completed':
    case 'Approved':
      return 'success'
    case 'In Transit':
    case 'Partially Received':
      return 'brand'
    case 'Pending Approval':
      return 'warning'
    case 'Rejected':
    case 'Cancelled':
      return 'danger'
    case 'Draft':
    default:
      return 'neutral'
  }
}

export function getAlertSeverityTone(severity) {
  if (severity === 'Critical') return 'danger'
  if (severity === 'High' || severity === 'Warning') return 'warning'
  return 'info'
}

export function validateWarehouseForm(formData, existingWarehouses = [], editingId = null) {
  const errors = {}
  if (!formData.name || formData.name.trim().length < 2) {
    errors.name = 'Warehouse name must be at least 2 characters.'
  }

  const normalizedCode = (formData.code || '').trim().toUpperCase()
  if (!normalizedCode) {
    errors.code = 'Warehouse code is required.'
  } else if (!CODE_REGEX.test(normalizedCode)) {
    errors.code = 'Code may contain only letters, numbers, and hyphens.'
  } else if (
    existingWarehouses.some(
      (w) => w.id !== editingId && w.code.toUpperCase() === normalizedCode,
    )
  ) {
    errors.code = `Warehouse code "${normalizedCode}" already exists.`
  }

  if (!formData.managerName || formData.managerName.trim().length < 2) {
    errors.managerName = 'Manager name is required.'
  }

  if (
    !formData.contactNumber ||
    !PHONE_DIGITS_REGEX.test(formData.contactNumber.trim()) ||
    formData.contactNumber.replace(/\D/g, '').length < 10
  ) {
    errors.contactNumber = 'Enter a valid 10–15 digit contact number.'
  }

  if (!formData.email || !EMAIL_REGEX.test(formData.email.trim())) {
    errors.email = 'Enter a valid email address.'
  }

  if (!formData.city || !formData.city.trim()) {
    errors.city = 'City is required.'
  }

  if (formData.pinCode && formData.pinCode.trim() && !PIN_REGEX.test(formData.pinCode.trim())) {
    errors.pinCode = 'PIN code must be 4–10 characters.'
  }

  const capacity = Number(formData.capacity)
  if (formData.capacity === '' || !Number.isFinite(capacity) || capacity <= 0) {
    errors.capacity = 'Capacity must be greater than 0.'
  }

  return errors
}

export function validateStockAdjustmentForm(formData, currentSellable = 0, currentReserved = 0) {
  const errors = {}
  if (!formData.productId) errors.productId = 'Select a product.'
  if (!formData.warehouseId) errors.warehouseId = 'Select a warehouse.'
  if (!formData.adjustmentDate) errors.adjustmentDate = 'Adjustment date is required.'

  const qty = Number(formData.adjustmentQty)
  if (!Number.isFinite(qty) || qty <= 0 || !Number.isInteger(qty)) {
    errors.adjustmentQty = 'Enter a whole adjustment quantity greater than 0.'
  }

  if (!formData.reason || formData.reason.trim().length < 3) {
    errors.reason = 'Adjustment reason is required.'
  }

  const type = formData.adjustmentType
  const sellable = Number(currentSellable) || 0
  const reserved = Number(currentReserved) || 0
  const available = Math.max(0, sellable - reserved)

  if (['Decrease Stock', 'Damaged Stock', 'Lost Stock', 'Expired Stock'].includes(type)) {
    if (qty > available) {
      errors.adjustmentQty = `Cannot deduct ${qty}; only ${available} available (sellable minus reserved).`
    }
  }

  if (type === 'Correction' && formData.newStockQty !== undefined) {
    const target = Number(formData.newStockQty)
    if (!Number.isFinite(target) || target < reserved || !Number.isInteger(target)) {
      errors.adjustmentQty = `Corrected quantity cannot be below reserved stock (${reserved}).`
    }
  }

  return errors
}

export function validateStockTransferForm(formData, warehouses = [], balanceMap = new Map()) {
  const errors = {}
  if (!formData.sourceWarehouseId) errors.sourceWarehouseId = 'Select source warehouse.'
  if (!formData.destinationWarehouseId) {
    errors.destinationWarehouseId = 'Select destination warehouse.'
  } else if (formData.sourceWarehouseId === formData.destinationWarehouseId) {
    errors.destinationWarehouseId = 'Source and destination warehouses must be different.'
  } else {
    const dest = warehouses.find((w) => w.id === formData.destinationWarehouseId)
    if (dest && dest.status !== 'Active') {
      errors.destinationWarehouseId = 'Inactive warehouses cannot receive new stock transfers.'
    }
  }

  if (!formData.transferDate) errors.transferDate = 'Transfer date is required.'
  if (!formData.reason || formData.reason.trim().length < 3) {
    errors.reason = 'Transfer reason is required.'
  }

  const items = Array.isArray(formData.items) ? formData.items : []
  if (items.length === 0) {
    errors.items = 'Add at least one product to transfer.'
  } else {
    const lineErrors = {}
    items.forEach((item, idx) => {
      const qty = Number(item.transferQty)
      const bal = balanceMap.get(`${item.productId}__${formData.sourceWarehouseId}`)
      const available = bal
        ? Math.max(0, (Number(bal.sellableQty) || 0) - (Number(bal.reservedQty) || 0))
        : 0

      if (!item.productId) {
        lineErrors[item.lineId || idx] = 'Select a product.'
      } else if (!Number.isFinite(qty) || qty <= 0 || !Number.isInteger(qty)) {
        lineErrors[item.lineId || idx] = 'Transfer quantity must be a whole number > 0.'
      } else if (qty > available) {
        lineErrors[item.lineId || idx] = `Exceeds available source stock (${available}).`
      }
    })
    if (Object.keys(lineErrors).length > 0) errors.lineErrors = lineErrors
  }

  return errors
}

export function validateTransferReceipt(transfer, receiptLines = [], receivingDate = '') {
  const errors = {}
  if (!transfer) {
    errors.form = 'Transfer record not found.'
    return errors
  }
  if (!['In Transit', 'Partially Received'].includes(transfer.status)) {
    errors.form = `Cannot receive transfer in "${transfer.status}" status.`
    return errors
  }
  if (!receivingDate) errors.receivingDate = 'Receiving date is required.'

  let totalProcessed = 0
  const lineErrors = {}
  receiptLines.forEach((line) => {
    const trfItem = transfer.items.find((i) => i.lineId === line.lineId)
    if (!trfItem) return
    const remaining = Math.max(
      0,
      (trfItem.dispatchedQty || trfItem.transferQty) -
        ((trfItem.receivedQty || 0) + (trfItem.damagedQty || 0)),
    )
    const accepted = Number(line.acceptedQty || 0)
    const damaged = Number(line.damagedQty || 0)

    if (!Number.isFinite(accepted) || accepted < 0 || !Number.isInteger(accepted)) {
      lineErrors[line.lineId] = 'Accepted qty must be a whole number >= 0.'
    } else if (!Number.isFinite(damaged) || damaged < 0 || !Number.isInteger(damaged)) {
      lineErrors[line.lineId] = 'Damaged qty must be a whole number >= 0.'
    } else if (accepted + damaged > remaining) {
      lineErrors[line.lineId] = `Accepted + damaged (${accepted + damaged}) exceeds remaining in transit (${remaining}).`
    }
    totalProcessed += accepted + damaged
  })

  if (Object.keys(lineErrors).length > 0) errors.lineErrors = lineErrors
  if (totalProcessed <= 0 && !errors.form) {
    errors.form = 'Enter at least 1 accepted or damaged unit.'
  }

  return errors
}
