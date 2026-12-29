/** Short vibrations. Android phones feel them; iPhones and iPads do not let websites vibrate, so nothing happens there. */
const PATTERNS = { tap: 8, success: [12, 60, 22], error: [35, 50, 35, 50, 35] } as const

export function haptic(kind: keyof typeof PATTERNS) {
  try { navigator.vibrate?.(PATTERNS[kind] as VibratePattern) } catch { /* not allowed here */ }
}
