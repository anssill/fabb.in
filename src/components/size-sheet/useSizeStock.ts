'use client'

import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { checkStock, type Person, type StockLine } from '@/lib/size-sheet'

export interface SizeStockScope {
  businessId?: string | null
  branchId?: string | null
  pickupDate: string
  returnDate: string
  /** Quantities this booking already holds, by variant. */
  reserved?: Record<string, number>
}
type VariantStock = Omit<StockLine, 'available'> & { variantId: string; available: number }
const PAGE = 1000

async function loadStock(businessId: string, branchId: string, from: string, to: string): Promise<VariantStock[]> {
  const db = createClient()
  const categories = new Map<string, string>()
  for (let offset = 0; ; offset += PAGE) {
    const { data, error } = await db.from('items').select('id, category').eq('business_id', businessId).eq('branch_id', branchId)
      .eq('is_active', true).is('archived_at', null).order('id').range(offset, offset + PAGE - 1)
    if (error) throw error
    for (const item of data) categories.set(item.id, item.category ?? '')
    if (data.length < PAGE) break
  }
  const stock: VariantStock[] = []
  for (let offset = 0; ; offset += PAGE) {
    const { data, error } = await db.rpc('get_rental_availability', { p_business_id: businessId, p_branch_id: branchId, p_from: from, p_to: to, p_requested_quantity: 0 })
      .order('variant_id').range(offset, offset + PAGE - 1)
    if (error) throw error
    for (const row of data) stock.push({ variantId: row.variant_id, category: categories.get(row.item_id) ?? '', size: row.size, available: row.available_quantity })
    if (data.length < PAGE) return stock
  }
}

export function useSizeStock(persons: Person[], scope: SizeStockScope, enabled: boolean) {
  const { businessId, branchId, pickupDate, returnDate, reserved } = scope
  const period = `${businessId}:${branchId}:${pickupDate}:${returnDate}`
  const active = enabled && !!businessId && !!branchId && !!pickupDate && returnDate >= pickupDate
  const [loaded, setLoaded] = useState<{ period: string; stock: VariantStock[] | null } | null>(null)

  useEffect(() => {
    if (!active) return
    let cancelled = false
    loadStock(businessId!, branchId!, pickupDate, returnDate)
      .then(stock => { if (!cancelled) setLoaded({ period, stock }) })
      .catch(() => { if (!cancelled) setLoaded({ period, stock: null }) })
    return () => { cancelled = true }
  }, [active, businessId, branchId, pickupDate, returnDate, period])

  const stock = active && loaded?.period === period ? loaded.stock : undefined
  const result = useMemo(() => stock
    ? checkStock(persons, stock.map(line => ({ ...line, available: line.available + (reserved?.[line.variantId] ?? 0) })), branchId)
    : null, [persons, stock, reserved, branchId])
  return { result, failed: stock === null, loading: active && stock === undefined }
}
