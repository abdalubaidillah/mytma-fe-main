export function buildTotalOnly<T extends Record<string, any>>(
   rows: T[]
): Partial<T> {
   const totalRow: Partial<T> = {}

   rows.forEach((row) => {
      Object.keys(row).forEach((key) => {
         const value = Number(row[key])
         if (!isNaN(value)) {
         (totalRow as Record<string, number>)[key] = ((totalRow[key] as number) || 0) + value
         }
      })
   })

   return totalRow
}