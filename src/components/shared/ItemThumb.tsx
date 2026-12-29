'use client'

import { useState } from 'react'
import { Shirt } from 'lucide-react'
import { cn } from '@/lib/utils'

/** Item photo in a rounded tile, with an icon when there is no photo or it cannot load. */
export function ItemThumb({ src, className }: { src?: string | null; className?: string }) {
  const [failed, setFailed] = useState<string | null>(null)
  return <span className={cn('grid shrink-0 place-items-center overflow-hidden rounded-[1.1rem] bg-slate-200 text-slate-500', className)}>
    {src && failed !== src
      // eslint-disable-next-line @next/next/no-img-element
      ? <img src={src} alt="" loading="lazy" decoding="async" className="size-full object-cover" onError={() => setFailed(src)} />
      : <Shirt aria-hidden className="size-2/5" strokeWidth={1.6} />}
  </span>
}
