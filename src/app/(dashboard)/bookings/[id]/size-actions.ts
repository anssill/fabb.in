'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { sheetError, toPersonRows, type SizeSheet } from '@/lib/size-sheet'

export async function saveSizeDetails(bookingId: string, sheet: SizeSheet, updatedAt: string) {
  const invalid = sheetError(sheet)
  if (invalid) return { error: invalid }
  const supabase = await createClient()
  const { error } = await supabase.rpc('save_booking_persons', {
    p_booking_id: bookingId, p_persons: JSON.parse(JSON.stringify(toPersonRows(sheet))), p_expected_updated_at: updatedAt,
  })
  if (error) return { error: error.message }
  revalidatePath(`/bookings/${bookingId}`)
  return { success: true }
}
