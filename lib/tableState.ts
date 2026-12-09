// lib/tableState.ts
import { ReadonlyURLSearchParams } from "next/navigation";

export function getTableState(params: ReadonlyURLSearchParams) {
   return {
      page: Number(params.get("page") ?? 1),
      perPage: Number(params.get("per_page") ?? 10),
      search: params.get("q") ?? "",
   };
}

export function updateTableParam(
   params: ReadonlyURLSearchParams,
   key: string,
   value?: string
) {
   const newParams = new URLSearchParams(params.toString());

   if (!value) newParams.delete(key);
   else newParams.set(key, value);

   // reset page saat filter berubah
   if (key !== "page") {
      newParams.set("page", "1");
   }

   return newParams.toString();
}
