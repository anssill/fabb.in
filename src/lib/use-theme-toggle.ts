'use client'

import { useTheme } from 'next-themes'

/** Switches light and dark, and remembers the choice where Settings → Display keeps it. */
export function useThemeToggle() {
  const { setTheme } = useTheme()
  return () => {
    const theme = document.documentElement.classList.contains('dark') ? 'light' : 'dark'
    try {
      const saved = JSON.parse(localStorage.getItem('fabb_display_prefs') || '{}')
      localStorage.setItem('fabb_display_prefs', JSON.stringify({ ...saved, theme }))
    } catch { /* private mode: the theme still changes for this visit */ }
    if (document.startViewTransition) document.startViewTransition(() => setTheme(theme))
    else setTheme(theme)
  }
}
