'use client'

import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { disableDevicePush } from '@/lib/push/client'

export function useSignOut() {
  const router = useRouter()
  return async () => {
    const supabase = createClient()
    try { await disableDevicePush() } catch (error) { toast.error(error instanceof Error ? error.message : 'Could not disable device notifications'); return }
    await fetch('/api/staff/presence', { method: 'DELETE' }).catch(() => {})
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }
}
