'use client'

import { useState } from 'react'
import { ChevronDown, Ellipsis } from 'lucide-react'

/** On phones and iPads the less-used booking actions open from one row. Desktop shows them as before. */
export function MoreActions({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  return <div className="glass-more">
    <button type="button" aria-expanded={open} onClick={() => setOpen(value => !value)} className="glass-press hidden min-h-12 w-full items-center gap-2.5 px-3 text-left text-base font-medium glass:flex">
      <Ellipsis className="size-5" />More actions<ChevronDown className={`ml-auto size-5 text-muted-foreground transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
    </button>
    <div className={`booking-actions flex flex-wrap gap-2 ${open ? 'glass:p-2' : 'glass:hidden!'}`}>{children}</div>
  </div>
}
