'use client'

import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { SizeSheetChecks, SizeSheetTable } from '@/components/size-sheet/SizeSheetSummary'
import type { SizeStockScope } from '@/components/size-sheet/useSizeStock'
import type { Person } from '@/lib/size-sheet'

export function SizeReviewDialog({ open, saving, persons, itemsTotal, stock, branchNames, onEdit, onClose, onConfirm }: {
  open: boolean; saving: boolean; persons: Person[]; itemsTotal: number; stock: SizeStockScope; branchNames: Record<string, string>
  onEdit: (id: string | null) => void; onClose: () => void; onConfirm: () => void
}) {
  return <Dialog open={open} onOpenChange={value => { if (!value && !saving) onClose() }}>
    <DialogContent className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
      <DialogHeader className="px-4 pb-3 pt-6 sm:px-6"><DialogTitle>Review size details</DialogTitle><DialogDescription>Check every person before creating the booking.</DialogDescription></DialogHeader>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 pb-4 sm:px-6">
        <SizeSheetChecks persons={persons} itemsTotal={itemsTotal} stock={stock} />
        <SizeSheetTable persons={persons} branchNames={branchNames} onEdit={saving ? undefined : onEdit} />
      </div>
      <div className="flex shrink-0 justify-end gap-2 border-t bg-background px-4 py-3 sm:px-6">
        <Button type="button" variant="outline" disabled={saving} onClick={() => onEdit(null)}>Edit sizes</Button>
        <Button type="button" disabled={saving} onClick={onConfirm}>{saving ? 'Creating…' : 'Confirm & Create →'}</Button>
      </div>
    </DialogContent>
  </Dialog>
}
