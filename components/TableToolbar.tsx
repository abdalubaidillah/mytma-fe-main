"use client";

import { ReadonlyURLSearchParams, useRouter } from "next/navigation";
import { updateTableParam } from "@/lib/tableState";

type Props = {
   searchParams: ReadonlyURLSearchParams;
   perPage: number;
   search: string;
};

export default function TableToolbar({
   searchParams,
   perPage,
   search,
}: Props) {
   const router = useRouter();

   return (
      <div className="flex items-center justify-between mb-1">
         {/* PER PAGE */}
         <div className="flex items-center gap-2 text-xs ">
         <span>Show</span>
         <select
            value={perPage}
            onChange={(e) =>
               router.push(
               `?${updateTableParam(
                  searchParams,
                  "per_page",
                  e.target.value
               )}`
               )
            }
            className="border rounded px-2 py-1" 
         >
            {[5, 10, 20, 50].map((n) => (
               <option key={n} value={n} className="dark:text-gray-800">
               {n}
               </option>
            ))}
         </select>
         <span>data</span>
         </div>

         {/* SEARCH */}
         <input
         type="text"
         defaultValue={search}
         placeholder="Search..."
         onChange={(e) =>
            router.push(
               `?${updateTableParam(searchParams, "q", e.target.value)}`
            )
         }
         className="border rounded px-3 py-1 text-xs w-56"
         />
      </div>
   );
}
