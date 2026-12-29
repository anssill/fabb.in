'use client'

import { useState } from 'react'
import { Printer, Tags } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { personSizes, type Person } from '@/lib/size-sheet'
import { stickerDocument, type StickerBooking } from '@/lib/size-stickers'

/** A separate document keeps the 50 mm page size apart from the receipt print styles. */
function printStickers(html: string) {
  document.getElementById('size-sticker-print')?.remove()
  const frame = document.createElement('iframe')
  frame.id = 'size-sticker-print'
  frame.title = 'Sticker print'
  frame.setAttribute('aria-hidden', 'true')
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'
  frame.onload = () => {
    if (!frame.contentWindow) { toast.error('Could not open the print window'); return }
    frame.contentWindow.focus()
    frame.contentWindow.print()
  }
  frame.srcdoc = html
  document.body.appendChild(frame)
}

export function PrintStickersButton({ persons, booking, className }: { persons: Person[]; booking: StickerBooking; className?: string }) {
  const [open, setOpen] = useState(false)
  if (!persons.length) return null
  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger asChild><Button type="button" variant="outline" className={className}><Tags className="mr-2 h-4 w-4" />Bag stickers</Button></DialogTrigger>
    <DialogContent className="flex max-h-[90dvh] flex-col sm:max-w-lg">
      <DialogHeader><DialogTitle>Bag stickers</DialogTitle><DialogDescription>50 × 50 mm label, one per person. Set the printer paper to 50 × 50 mm with no margins.</DialogDescription></DialogHeader>
      <Button type="button" className="h-11" onClick={() => printStickers(stickerDocument(persons, booking))}><Printer className="mr-2 h-4 w-4" />Print All Stickers ({persons.length})</Button>
      <ol className="min-h-0 divide-y overflow-y-auto rounded-xl border">{persons.map((person, index) => <li key={person.id} className="flex items-center justify-between gap-3 p-3 text-sm">
        <div className="min-w-0"><p className="truncate font-medium">{index + 1}. {person.name}{person.is_groom ? ' (Groom)' : ''}</p><p className="truncate text-xs text-muted-foreground">{personSizes(person).map(({ label, size }) => `${label.split(' ')[0]} ${size}`).join(' · ')}</p></div>
        <Button type="button" variant="outline" size="sm" className="h-10 shrink-0" aria-label={`Print sticker for ${person.name}`} onClick={() => printStickers(stickerDocument([person], booking))}>Print</Button>
      </li>)}</ol>
    </DialogContent>
  </Dialog>
}
