export const formatNumber = (value?: number | string) => {
   if (value === null || value === undefined || value === "") return "-"

   const num = Number(value)
   if (isNaN(num)) return "-"

   return num.toLocaleString("id-ID")
}
