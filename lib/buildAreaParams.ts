type Filters = {
   regional?: string;
   witel?: string;
   mode?: string;
};

type RowData = {
   regional?: string;
};

/**
 * Helper build area params:
 * regional, witel, datel, sto
 */
export const buildAreaParams = (
   params: URLSearchParams,
   row: RowData,
   filters: Filters
) => {
   const regionalFilter = filters?.regional ?? "ALL";
   const witelFilter = filters?.witel ?? "ALL";
   const mode = filters?.mode?.toUpperCase() ?? "ALL";

   /**
      * =====================
      * REGIONAL
      * =====================
      */
   const regionalValue =
      regionalFilter !== "ALL"
         ? regionalFilter
         : row?.regional;

   if (regionalValue) {
      params.append("regional", regionalValue);
   }

   /**
      * =====================
      * WITEL
      * =====================
      * row.regional → witel
      * HANYA jika regional dipilih
      */
   if (witelFilter !== "ALL") {
      params.append("witel", witelFilter);
   } else if (regionalFilter !== "ALL" && row?.regional) {
      params.append("witel", row.regional);
   } else {
      params.append("witel", "ALL");
   }

   /**
      * =====================
      * DATEL & STO
      * =====================
      */
   if (regionalFilter && witelFilter !== "ALL" && row?.regional) {
      params.append("datel", "ALL");
      params.append("sto", row.regional);
   
   } else if (mode === "STO" && regionalFilter !== "ALL" && row?.regional) {
      params.append("datel", "ALL");
      params.append("sto", row.regional);

   } else if (mode === "DATEL" && regionalFilter !== "ALL" && row?.regional) {
      params.append("datel", row.regional);
      params.append("sto", "ALL");

   } else {
      params.append("datel", "ALL");
      params.append("sto", "ALL");
   }
};
