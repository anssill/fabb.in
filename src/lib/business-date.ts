const formatter = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' })

/** Calendar day (YYYY-MM-DD) in India, whatever the device or server time zone. */
export function businessDate(value: string | Date = new Date()): string {
  return formatter.format(new Date(value))
}
