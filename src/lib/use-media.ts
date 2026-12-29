'use client'

import { useSyncExternalStore } from 'react'

/** The same devices as the "glass" and "split" variants in globals.css. */
export const GLASS_QUERY = 'screen and (width < 64rem), screen and (pointer: coarse) and (width <= 90rem)'
export const SPLIT_QUERY = 'screen and (pointer: coarse) and (66rem <= width <= 90rem) and (height >= 31rem)'

export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    onChange => {
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}
