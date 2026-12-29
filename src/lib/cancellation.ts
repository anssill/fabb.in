export const CANCELLATION_REASONS = [
  { value: 'walk_in_cancelled', label: 'Walk-In Cancelled' },
  { value: 'customer_no_show', label: 'Customer No Show' },
  { value: 'payment_not_received', label: 'Payment Not Received' },
  { value: 'inventory_issue', label: 'Inventory Issue' },
  { value: 'other', label: 'Other' },
]

/** Readable text stored on the booking, for example "Other: changed the date". */
export function cancellationReason(value: unknown, notes?: unknown): string {
  const reason = CANCELLATION_REASONS.find(entry => entry.value === value)
  if (!reason) throw new Error('Select a cancellation reason')
  const detail = typeof notes === 'string' ? notes.trim().slice(0, 500) : ''
  return detail ? `${reason.label}: ${detail}` : reason.label
}
