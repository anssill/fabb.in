'use client'

import { useEffect, useRef } from 'react'
import { useSonner } from 'sonner'
import { haptic } from '@/lib/haptics'
import { GLASS_QUERY, useMedia } from '@/lib/use-media'

const PRESSABLE = 'a[href], button, summary, select, [role="button"], [role="tab"], [role="checkbox"], [role="switch"], [role="menuitem"], [role="option"], input[type="checkbox"], input[type="radio"]'
const SHEET = '[data-slot="dialog-content"], [data-slot="alert-dialog-content"], [data-slot="sheet-content"]'

/** Phones and iPads only: no pinch zoom, vibration, swipe down to close a popup, and popups that stay above the keyboard. */
export function TouchFeel() {
  return useMedia(GLASS_QUERY) ? <Feel /> : null
}

function Feel() {
  const { toasts } = useSonner()
  const felt = useRef(new Set<string>())
  useEffect(() => {
    for (const toast of toasts) {
      // A toast can go from "loading" to "success", so remember the outcome, not only the toast.
      const key = `${toast.id}:${toast.type}`
      if (felt.current.has(key)) continue
      felt.current.add(key)
      if (toast.type === 'success') haptic('success')
      if (toast.type === 'error') haptic('error')
    }
  }, [toasts])

  useEffect(() => {
    const tap = (event: MouseEvent) => {
      if (event.isTrusted && (event.target as Element | null)?.closest?.(PRESSABLE)) haptic('tap')
    }
    document.addEventListener('click', tap, true)
    return () => document.removeEventListener('click', tap, true)
  }, [])

  useEffect(() => {
    // Safari's own pinch event; no other browser sends it.
    const stop = (event: Event) => event.preventDefault()
    document.addEventListener('gesturestart', stop, { passive: false })
    return () => document.removeEventListener('gesturestart', stop)
  }, [])

  useEffect(() => {
    const view = window.visualViewport
    if (!view) return
    const root = document.documentElement
    const fit = () => {
      // Pinch zoom also shrinks the visible area; only a keyboard counts.
      const hidden = view.scale > 1.05 ? 0 : Math.max(0, window.innerHeight - view.height - view.offsetTop)
      root.style.setProperty('--keyboard', `${hidden > 80 ? Math.round(hidden) : 0}px`)
    }
    fit()
    view.addEventListener('resize', fit)
    view.addEventListener('scroll', fit)
    return () => { view.removeEventListener('resize', fit); view.removeEventListener('scroll', fit); root.style.removeProperty('--keyboard') }
  }, [])

  useEffect(() => {
    const phone = window.matchMedia('(width < 48rem)')
    let sheet: HTMLElement | null = null
    let from = 0, moved = 0, began = 0
    const start = (event: TouchEvent) => {
      const target = event.target as Element
      const found = target.closest<HTMLElement>(SHEET)
      if (!phone.matches || event.touches.length !== 1 || !found || found.getAttribute('role') === 'alertdialog' || target.closest('button, a, input, select, textarea')) return
      const y = event.touches[0].clientY
      // Only the top strip is a handle, so scrolling the popup never closes it.
      if (y - found.getBoundingClientRect().top > 64 || found.scrollTop > 0) return
      sheet = found; from = y; moved = 0; began = event.timeStamp
    }
    const move = (event: TouchEvent) => {
      if (!sheet) return
      moved = Math.max(0, event.touches[0].clientY - from)
      if (moved > 4 && event.cancelable) event.preventDefault()
      sheet.style.transition = 'none'
      sheet.style.transform = `translateY(${moved}px)`
    }
    const end = (event: TouchEvent) => {
      if (!sheet) return
      const dragged = sheet
      sheet = null
      const quick = moved > 40 && moved / Math.max(1, event.timeStamp - began) > 0.6
      dragged.style.transition = ''
      if (event.type === 'touchend' && (moved > 110 || quick)) {
        dragged.style.setProperty('--sheet-from', `${moved}px`)
        // Escape goes through the popup's own rules, so one that is busy saving stays open.
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
      }
      requestAnimationFrame(() => { dragged.style.transform = '' })
    }
    document.addEventListener('touchstart', start, { passive: true })
    document.addEventListener('touchmove', move, { passive: false })
    document.addEventListener('touchend', end)
    document.addEventListener('touchcancel', end)
    return () => {
      document.removeEventListener('touchstart', start); document.removeEventListener('touchmove', move)
      document.removeEventListener('touchend', end); document.removeEventListener('touchcancel', end)
    }
  }, [])
  return null
}
