import { personSizes, type Person } from './size-sheet'

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, character => `&#${character.charCodeAt(0)};`)
/** Date-only values are formatted without a time zone shift. */
const displayDate = (value: string) => {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })
}
const sizeClass = (size: string) => size.length <= 3 ? '' : size.length <= 6 ? ' class="m"' : ' class="s"'
const nameSize = (name: string) => name.length <= 9 ? 22 : name.length <= 16 ? 17 : name.length <= 28 ? 13 : 10

export interface StickerBooking { bookingNumber: string; pickupDate: string; branchNames?: Record<string, string> }

/** One 50 × 50 mm page per person. */
export function stickerDocument(persons: Person[], booking: StickerBooking) {
  const labels = persons.map(person => {
    const branch = person.source_branch_id ? booking.branchNames?.[person.source_branch_id] : undefined
    return `<section><header style="font-size:${nameSize(person.name)}pt">${escapeHtml(person.name)}</header>${person.is_groom ? '<b class="groom">GROOM</b>' : ''}<dl>${personSizes(person).map(({ label, size }) => `<div><dt>${escapeHtml(label.split(' ')[0])}</dt><dd${sizeClass(size)}>${escapeHtml(size)}</dd></div>`).join('')}</dl><footer>${branch ? `<span>From ${escapeHtml(branch)}</span>` : ''}<span>Pickup ${escapeHtml(displayDate(booking.pickupDate))}</span><span>${escapeHtml(booking.bookingNumber)}</span></footer></section>`
  }).join('')
  return `<!doctype html><html><head><meta charset="utf-8"><title>Stickers ${escapeHtml(booking.bookingNumber)}</title><style>
@page{size:50mm 50mm;margin:0}*{box-sizing:border-box;margin:0;padding:0}body{font-family:Arial,Helvetica,sans-serif;color:#000;background:#fff}
section{width:50mm;height:49.5mm;padding:2mm 2.5mm;display:flex;flex-direction:column;overflow:hidden;break-after:page;break-inside:avoid}section:last-child{break-after:auto}
header{font-weight:800;line-height:1.05;overflow-wrap:anywhere;max-height:15mm;overflow:hidden}.groom{align-self:flex-start;font-size:7pt;border:.4mm solid #000;padding:0 1.2mm;margin-top:.6mm}
dl{display:grid;grid-template-columns:1fr 1fr;gap:.3mm 3mm;margin-top:1.2mm;border-top:.3mm solid #000;padding-top:1mm}dl div{display:flex;justify-content:space-between;align-items:baseline;min-width:0}dt{font-size:6.5pt}dd{font-size:12pt;font-weight:800;white-space:nowrap}dd.m{font-size:9pt}dd.s{font-size:6pt;white-space:normal;overflow-wrap:anywhere;text-align:right;margin-left:1mm}
footer{margin-top:auto;border-top:.3mm solid #000;padding-top:.8mm;font-size:7pt;font-weight:600;line-height:1.2}footer span{display:block;overflow-wrap:anywhere}
</style></head><body>${labels}</body></html>`
}
