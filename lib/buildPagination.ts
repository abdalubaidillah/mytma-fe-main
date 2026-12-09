export function getPageNumbers(
   current: number,
   total: number,
   max = 5
): (number | "...")[] {
   const pages: (number | "...")[] = [];

   const start = Math.max(1, current - Math.floor(max / 2));
   const end = Math.min(total, start + max - 1);

   if (start > 1) pages.push("...");

   for (let i = start; i <= end; i++) pages.push(i);

   if (end < total) pages.push("...");

   return pages;
}
