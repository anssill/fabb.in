/** Reads every row in pages, so totals never stop silently at the API row limit. The query needs a stable order. */
export async function fetchAllRows<T = any>(query: () => any, pageSize = 500): Promise<T[]> {
  const rows: T[] = []
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await query().range(offset, offset + pageSize - 1)
    if (error) throw new Error(error.message || 'Data could not be loaded. Please retry.')
    rows.push(...(data ?? []))
    if (!data || data.length < pageSize) return rows
  }
}
