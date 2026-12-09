// lib/date.ts
export const formatLocalDate = (d: Date): string => {
   const y = d.getFullYear();
   const m = String(d.getMonth() + 1).padStart(2, "0");
   const day = String(d.getDate()).padStart(2, "0");
   return `${y}-${m}-${day}`;
};

export const getMTD = () => {
   const today = new Date();
   const startOfMonth = new Date(
      today.getFullYear(),
      today.getMonth(),
      1
   );

   return {
      startDate: formatLocalDate(startOfMonth),
      endDate: formatLocalDate(today),
   };
};

export function getDatesOfCurrentMonth() {
   const now = new Date()
   const year = now.getFullYear()
   const month = now.getMonth() // 0-based

   const lastDay = new Date(year, month + 1, 0).getDate()

   return Array.from({ length: lastDay }, (_, i) => {
      const day = i + 1
      return {
         day,
         date: new Date(year, month, day),
         label: day.toString().padStart(2, "0"),
         value: `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
      }
   })
}

export function formatYYYYMMDD(date: string) {
   if (date.length !== 8) return date
   return `${date.slice(6, 8)}-${date.slice(4, 6)}-${date.slice(0, 4)}`
}

export function isWeekend(yyyymmdd: string) {
   if (yyyymmdd.length !== 8) return false

   const year = Number(yyyymmdd.slice(0, 4))
   const month = Number(yyyymmdd.slice(4, 6)) - 1
   const day = Number(yyyymmdd.slice(6, 8))

   const date = new Date(year, month, day)
   const dayOfWeek = date.getDay() // 0=minggu, 6=sabtu

   return dayOfWeek === 0 || dayOfWeek === 6
}

export function getMonth(format: "long" | "short" | "numeric" = "long") {
   return new Date().toLocaleString("id-ID", {
      month: format,
   })
}

export const YEAR_OPTIONS = (() => {
   const currentYear = new Date().getFullYear()
   const startYear = 2017

   return Array.from(
      { length: currentYear - startYear + 1 },
      (_, i) => currentYear - i
   )
})()

export const getCurrentMonthYear = () => {
   const now = new Date()
   return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
}

export const formatMonthYearLabel = (periode?: string) => {
   if (!periode || !periode.includes("-")) return "-"
   const [year, month] = periode.split("-").map(Number)
   if (!year || !month) return "-"
   const date = new Date(year, month - 1)
   const monthName = date.toLocaleString("id-ID", { month: "long" })
   return `${monthName}, ${year}`
}