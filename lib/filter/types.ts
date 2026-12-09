export type FilterKey =
   | "teritory"
   | "area"
   | "regional"
   | "witel"
   | "datel"
   | "sto"
   | "branch"
   | "mode"
   | "date"
   | "year"
   | "periode"
   | "transaksi"
   | "play"
   | "product"
   | "reseller"
   | "tbg"
   | "homepassid"
   | "ordertype"
   | "hssp"
   | "source"
   | "skillteknisi"
   | "tipekontrak"
   | "validasi"
   | "unitqc2"

export type FilterConfig = {
   fields: FilterKey[]
   defaultValues?: Partial<Record<FilterKey, any>>
}
