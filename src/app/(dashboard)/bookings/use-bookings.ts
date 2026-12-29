'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { fetchAllRows } from '@/lib/fetch-all'

/* eslint-disable @typescript-eslint/no-explicit-any */
/** Every booking in the branch, or the ones the database search finds. `version` reloads quietly. */
export function useBookings({ businessId, branchId, search, enabled = true, version = 0 }: { businessId?: string | null; branchId?: string; search: string; enabled?: boolean; version?: string | number }) {
  const [bookings, setBookings] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!businessId || !branchId || !enabled) return
    let cancelled = false
    async function fetchBookings() {
      setLoading(true)
      setError('')
      const supabase = createClient()
      let matchingIds: string[] | null = null
      if (search.trim()) {
        const { data, error: searchError } = await (supabase as any).rpc('search_booking_ids', { p_branch_id: branchId, p_term: search.trim().replace(/[%_]/g, '').slice(0, 100) })
        if (cancelled) return
        if (searchError) { setError('Could not search bookings. Please retry.'); setLoading(false); return }
        matchingIds = (data || []).map((row: { id: string }) => row.id)
        if (!matchingIds?.length) { setBookings([]); setLoading(false); return }
      }
      const bookingQuery = () => {
        let query = supabase
        .from('bookings')
        .select(`
          id, booking_number, physical_bill_number, status, pickup_date, return_date, total_amount, balance_due, advance_amount, created_at,
          occasion, booking_source,
          customer:customers(id, name, phone),
          booking_items(item_name, size, quantity, item:items(cover_image_url))
        `)
        .eq('business_id', businessId!)
        .eq('branch_id', branchId!)
        if (matchingIds) query = query.in('id', matchingIds)
        return query.order('created_at', { ascending: false }).order('id')
      }
      try {
        const data = await fetchAllRows(bookingQuery)
        if (!cancelled) setBookings(data)
      } catch {
        if (!cancelled) setError('Could not load bookings. Please retry.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    const timer = setTimeout(() => { void fetchBookings() }, 250)
    return () => { cancelled = true; clearTimeout(timer) }
  }, [businessId, branchId, attempt, search, enabled, version])

  return { bookings, loading, error, retry: () => setAttempt(value => value + 1) }
}
