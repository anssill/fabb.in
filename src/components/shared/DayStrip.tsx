'use client'

import { useEffect, useRef } from 'react'
import { addDays } from '@/lib/business-date'

/** Swipeable day tiles for phones and iPads; the ordinary date field stays available for later dates. */
export function DayStrip({ label, value, min, max, days = 30, onChange }: { label: string; value: string; min: string; max?: string; days?: number; onChange: (day: string) => void }) {
  const selected = useRef<HTMLButtonElement>(null)
  const strip = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const row = strip.current, tile = selected.current
    if (row && tile) row.scrollTo({ left: tile.offsetLeft - row.clientWidth / 2 + tile.clientWidth / 2, behavior: 'smooth' })
  }, [value, min, max])
  const list = Array.from({ length: days }, (_, index) => addDays(min, index)).filter(day => !max || day <= max)
  if (value && !list.includes(value) && value >= min) list.push(value)
  return <div ref={strip} role="group" aria-label={`${label} days`} className="glass-scroll relative -mx-4 hidden gap-2 overflow-x-auto px-4 py-1 glass:flex">
    {list.map(day => {
      const date = new Date(`${day}T00:00:00Z`), on = day === value
      const text = (options: Intl.DateTimeFormatOptions) => date.toLocaleDateString('en-IN', { ...options, timeZone: 'UTC' })
      return <button key={day} ref={on ? selected : undefined} type="button" aria-pressed={on} aria-label={`${label} ${text({ weekday: 'long', day: 'numeric', month: 'long' })}`} onClick={() => onChange(day)}
        className={`day-tile glass-press flex h-21 w-[4.25rem] shrink-0 flex-col items-center justify-center rounded-[1.25rem] ${on ? 'glass-on' : ''}`}>
        <span className="text-xs opacity-80">{text({ weekday: 'short' })}</span><span className="text-2xl font-semibold leading-tight">{date.getUTCDate()}</span><span className="text-xs opacity-80">{text({ month: 'short' })}</span>
      </button>
    })}
  </div>
}
