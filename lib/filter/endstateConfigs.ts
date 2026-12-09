import { FilterConfig } from "./types"

export const REPORT_WSA_ENDSTATE_FILTER: FilterConfig = {
  fields: [
    "teritory", 
    "regional", 
    "witel",
    "date",
    "ordertype",
    "hssp",
    "reseller",
    "tbg",
  ],
  defaultValues: {
    ordertype: "CREATE"
  },
}

export const FULFILLMENT_ENDSTATE_FILTER: FilterConfig = {
  fields: [
    "teritory", 
    "area", 
    "regional", 
    "witel", 
    "branch", 
    "mode", 
    "date", 
    "transaksi", 
    "product",
    "reseller",
    "tbg",
    "homepassid",
    "hssp",
  ],
  defaultValues: {
    teritory: "TELKOM_LAMA",
    mode: "STO",
    transaksi: "CREATE",
    product: "INDIHOME"
  },
}

export const SELFI_ENDSTATE_FILTER: FilterConfig = {
  fields: [
    "teritory", 
    "regional", 
    "witel",
    "datel",
    "sto",
    "mode",
    "transaksi",
    "product",
    "reseller",
    "tbg",
    "homepassid"
  ],
}

export const PS_HARIAN_ENDSTATE_FILTER: FilterConfig = {
  fields: [
    "teritory", 
    "area", 
    "regional", 
    "witel", 
    "mode", 
    "branch", 
    "transaksi",
    "periode",
    "product",
    "reseller",
    "tbg",
    "source",
    "homepassid"
  ],
  defaultValues: {
    teritory: "TELKOM_BARU",
    mode: "STO",
    transaksi: "CREATE",
    product: "INDIHOME",
    source: "BIMA ES"
  },
}

export const PS_BULANAN_ENDSTATE_FILTER: FilterConfig = {
  fields: [
    "teritory", 
    "area", 
    "regional", 
    "witel", 
    "branch", 
    "mode",
    "transaksi",
    "product",
    "reseller",
    "tbg",
    "source",
    "homepassid"
  ],
  defaultValues: {
    teritory: "TELKOM_BARU",
    mode: "STO",
    transaksi: "CREATE",
    product: "INDIHOME",
    source: "BIMA ES"
  }
}

// funneling fallout here

export const REKON_MATAM_ENDSTATE_FILTER: FilterConfig = {
  fields: [ 
    "regional", 
    "witel", 
    "date",
    "transaksi",
    "product",
  ],
  defaultValues: {
    transaksi: "CREATE",
    product: "INDIHOME"
  }
}

export const PS_RE_ENDSTATE_FILTER: FilterConfig = {
  fields: [
    "teritory",
    // "area",
    "transaksi",
    "product",
    "date"
  ],
  defaultValues: {
    teritory: "TELKOM_BARU",
    transaksi: "CREATE",
    product: "INDIHOME"
  }
}

export const TIKET_FALLOUT_ENDSTATE_FILTER: FilterConfig = {
  fields: [
    "teritory",
    // "area",
    "regional", 
    "witel",
    "mode",
    "transaksi",
    "product",
    "date"
  ],
  defaultValues: {
    teritory: "TELKOM_LAMA",
    mode: "STO",
    transaksi: "CREATE",
    product: "INDIHOME"
  }
}

export const REKAP_ORDER_ENDSTATE_FILTER: FilterConfig = {
  fields: [
    "teritory",
    // "area",
    "regional", 
    "witel",
    "mode",
    "transaksi",
    "product",
    "year"
  ],
  defaultValues: {
    teritory: "TELKOM_BARU",
    mode: "DATEL",
    transaksi: "CREATE",
    product: "INDIHOME"
  }
}

// funneling order here

export const ODP_VALIDATION_ENDSTATE_FILTER: FilterConfig = {
  fields: [
    "teritory",
    // "area",
    "regional", 
    "witel",
    "datel", 
    "sto",
    "date"
  ],
  defaultValues: {
    teritory: "TELKOM_BARU",
  }
}

// TEKNISI MENU
export const ASTI_FILTER: FilterConfig = {
  fields: [
    "regional", 
    "witel",
    "transaksi",
    "play",
  ]
}

export const PRODUKTIFITAS_TEKNISI_FILTER: FilterConfig = {
  fields: [
    "regional",
    "transaksi",
    "periode",
  ]
}

export const MTTI_TEKNISI_FILTER: FilterConfig = {
  fields: [
    "regional",
    "witel",
    "mode",
    "transaksi",
    "play",
    "date",
  ]
}

export const VALIDASI_TEKNISI_FILTER: FilterConfig = {
  fields: [
    "regional",
    "skillteknisi",
    "tipekontrak",
    "validasi",
  ]
}

export const UTONLINE_TEKNISI_FILTER: FilterConfig = {
  fields: [
    "teritory",
    // "area",
    "regional",
    "witel",
    "date",
    "transaksi",
    "play",
    "unitqc2"
  ],
  defaultValues: {
    teritory: "TELKOM_LAMA",
    unitqc2: "PL-TSEL"
  }
}

export const DURASI_QC2_TEKNISI_FILTER: FilterConfig = {
  fields: [
    "regional",
    "witel",
    "date"
  ]
}

export const REPORT_QC2_ULTIMATE_FILTER: FilterConfig = {
  fields: [
    "regional", 
    // "date", 
    "transaksi",
    "play"
  ],
}

