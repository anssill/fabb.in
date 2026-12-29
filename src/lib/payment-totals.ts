import { businessDate } from './business-date'

export interface PaymentRow { type: string; method: string; amount: number | string; created_at: string; is_voided: boolean | null }

const isDeposit = (type: string) => type === 'deposit' || type === 'deposit_refund'
/** Amounts are stored as positive numbers; the type decides the direction. */
const signedAmount = (row: Pick<PaymentRow, 'type' | 'amount'>) => (row.type === 'refund' || row.type === 'deposit_refund' ? -1 : 1) * Number(row.amount)
const sum = (rows: Pick<PaymentRow, 'type' | 'amount'>[]) => Math.round(rows.reduce((total, row) => total + signedAmount(row), 0) * 100) / 100

/** Rental money received less refunds. Refundable deposits are not income. */
export const netRentalIncome = (rows: Pick<PaymentRow, 'type' | 'amount'>[]) => sum(rows.filter(row => !isDeposit(row.type)))

export function paymentTotals(payments: PaymentRow[], today = businessDate()) {
  const valid = payments.filter(row => !row.is_voided)
  // Refundable deposits are not income, matching the dashboard and analytics.
  const rental = valid.filter(row => !isDeposit(row.type))
  return {
    today: sum(rental.filter(row => businessDate(row.created_at) === today)),
    month: sum(rental.filter(row => businessDate(row.created_at).slice(0, 7) === today.slice(0, 7))),
    collected: sum(rental),
    depositsHeld: sum(valid.filter(row => isDeposit(row.type))),
  }
}

/** Net cash movement for a day. Deposits count because they are physically in the drawer. */
export function cashExpected(payments: PaymentRow[], date: string) {
  return sum(payments.filter(row => !row.is_voided && row.method === 'cash' && businessDate(row.created_at) === date))
}
