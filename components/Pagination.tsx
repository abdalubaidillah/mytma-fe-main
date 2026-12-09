import { getPageNumbers } from "@/lib/buildPagination";

interface PaginationMeta {
   page: number;
   total_page: number;
   total: number;
}

export default function Pagination({ meta, onPageChange }: { meta: PaginationMeta; onPageChange: (page: number) => void }) {
   const pages = getPageNumbers(meta.page, meta.total_page);

   return (
      <div className="flex items-center justify-between pt-2 text-xs">
         <div>
         Page <b>{meta.page}</b> of <b>{meta.total_page}</b> | Total{" "}
         <b>{meta.total}</b>
         </div>

         <div className="flex gap-1">
         <button
            disabled={meta.page === 1}
            onClick={() => onPageChange(meta.page - 1)}
            className="px-3 py-1 border rounded disabled:opacity-50"
         >
            Prev
         </button>

         {pages.map((p, i) =>
            p === "..." ? (
               <span key={`ellipsis-${i}`} className="px-2">
                  ...
               </span>
            ) : (
               <button
                  key={`page-${p}-${i}`}
                  onClick={() => onPageChange(p)}
                  className={`px-3 py-1 border rounded ${
                  meta.page === p ? "bg-blue-500 text-white" : ""
                  }`}
               >
                  {p}
               </button>
            )
         )}

         <button
            disabled={meta.page === meta.total_page}
            onClick={() => onPageChange(meta.page + 1)}
            className="px-3 py-1 border rounded disabled:opacity-50"
         >
            Next
         </button>
         </div>
      </div>
   );
}
