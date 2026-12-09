"use client"

import { getCurrentMonthYear, getMTD, YEAR_OPTIONS } from "@/lib/buildDateParams"
import { FilterConfig } from "@/lib/filter/types"
import { useEffect, useRef, useState } from "react"
import { usePathname } from "next/navigation"

type Teritory = "TELKOM_LAMA" | "TELKOM_BARU" | "TIF" 
type Area = "ALL"
type Mode = "ALL" | "STO" | "DATEL"
type Transaksi = "CREATE"
type Product = "INDIHOME"
type Ordertype = "CREATE"
type source = "BIMA ES"

const REGION_BY_TERITORY = {
  TELKOM_LAMA: [ "REGIONAL 1", "REGIONAL 2", "REGIONAL 3", "REGIONAL 4", "REGIONAL 5", "REGIONAL 6", "REGIONAL 7",
  ],
  TELKOM_BARU: [ "REGIONAL 1", "REGIONAL 2", "REGIONAL 3", "REGIONAL 4", "REGIONAL 5",
  ],
  TIF: [ "TIF"
  ]
} as const

const TERITORY_OPTIONS: Record<Teritory, string> = {
  TELKOM_LAMA: "TELKOM LAMA",
  TELKOM_BARU: "TELKOM BARU",
  TIF: "TIF"
}

const MENU_TERITORY: Record<string, Teritory[]> = {
  reportWsaEndstate: ["TELKOM_LAMA", "TELKOM_BARU"],
  fulfillmentEndstate: ["TELKOM_LAMA", "TELKOM_BARU", "TIF"],
  selfiEndstate: ["TELKOM_LAMA", "TELKOM_BARU"],
  psHarianEndstate: ["TELKOM_BARU", "TIF"],
  psBulananEndstate: ["TELKOM_BARU", "TIF"],
  psRe: ["TELKOM_LAMA", "TELKOM_BARU", "TIF"],
  tiketFallout: ["TELKOM_LAMA", "TELKOM_BARU"],
  rekapOrder: ["TELKOM_LAMA", "TELKOM_BARU"],
  funnelingOrder: ["TELKOM_LAMA", "TELKOM_BARU"],
  odpValidation: ["TELKOM_LAMA", "TELKOM_BARU"],
  utonlineQc2: ["TELKOM_LAMA", "TELKOM_BARU", "TIF"],
}

const AREA_OPTIONS = [
  { value: "AREA 1", label: "AREA 1" },
  { value: "AREA 2", label: "AREA 2" },
  { value: "AREA 3", label: "AREA 3" },
  { value: "AREA 4", label: "AREA 4" },
]

const MODE_OPTIONS_BY_TERITORY: Record<Teritory, { value: Mode; label: string }[]> = {
  TIF: [
    { value: "ALL", label: "ALL" },
    { value: "STO", label: "STO" },
  ],
  TELKOM_LAMA: [
    { value: "STO", label: "STO" },
    { value: "DATEL", label: "DATEL" },
  ],
  TELKOM_BARU: [
    { value: "STO", label: "STO" },
    { value: "DATEL", label: "DATEL" },
  ],
}

const TRANSAKSI_OPTIONS = [
  { value: "CREATE", label: "CREATE" },
  { value: "UNCATEGORIZE", label: "UNCATEGORIZE" },
  { value: "MODIFY", label: "MODIFY" },
  { value: "DISCONNECT", label: "DISCONNECT" },
  { value: "MIGRATE", label: "MIGRATE" },
  { value: "MODO", label: "MODO" },
  { value: "PDA", label: "PDA" },
]

const PRODUCT_OPTIONS = [
  { value: "INDIHOME", label: "INDIHOME" },
  { value: "ORBIT", label: "ORBIT" },
]

const RESELLER_OPTIONS = [
  { value: "RESELLER", label: "RESELLER" },
  { value: "NON_RESELLER", label: "NON RESELLER" },
]

const TBG_OPTIONS = [
  { value: "TBG", label: "TBG" },
  { value: "NON_TBG", label: "NON TBG" },
]

const HOMEPASSID_OPTIONS = [
  { value: "ALL", label: "ALL" },
  { value: "HOMEPASSID", label: "HOMEPASSID" },
]

const ORDERTYPE_OPTIONS = [
  { value: "ALL", label: "ALL"},
  { value: "CREATE", label: "CREATE"},
  { value: "DELETE", label: "DELETE"},
  { value: "MIGRATE", label: "MIGRATE"},
  { value: "MODIFY", label: "MODIFY"}
]

const HSSP_OPTIONS = [
  { value: "ALL", label: "ALL"},
  { value: "HSSP", label: "HSSP"}
]

const SOURCE_OPTIONS = [
  { value: "ALL", label: "ALL"},
  { value: "BIMA ES", label: "BIMA ES"},
  { value: "STARCLICK", label: "STARCLICK"}
]

const PLAY_OPTIONS = [
  { value: "LAYANAN 1", label: "LAYANAN 1" },
  { value: "LAYANAN 2", label: "LAYANAN 2" }
]

const SKILL_TEKNISI_OPTIONS = [
  { value: "FULFILLMENT ", label: "FULFILLMENT "},
  { value: "ASSURANCE", label: "ASSURANCE"},
  { value: "MULTIJOB", label: "MULTIJOB"}
]

const TIPE_KONTRAK_OPTIONS = [
  { value: "FULFILLMENT ", label: "FULFILLMENT "},
  { value: "ASSURANCE", label: "ASSURANCE"},
  { value: "NULL", label: "NULL"}
]

const VALIDASI_OPTIONS = [
  { value: "NON ANOMALI", label: "NON ANOMALI"},
  { value: "ANOMALI", label: "ANOMALI"}
]

const UNIT_QC2_OPTIONS = [
  { value: "DCS", label: "DCS"},
  { value: "PL-TSEL", label: "PL-TSEL"}
]

export type EndstateFilters = {
  teritory?: Teritory
  area?: Area
  regional?: string
  witel?: string
  datel?: string
  sto?: string
  branch?: string
  mode?: Mode
  startDate?: string
  endDate?: string
  // daterange?: string
  year?: string
  periode?: string
  transaksi?: Transaksi
  play?: string
  product?: Product
  reseller?: string
  tbg?: string
  source?: source
  homepassid?: string
  ordertype?: Ordertype
  hssp?: string
  skillteknisi?: string
  tipekontrak?: string
  validasi?: string
  unitqc2?: string
}

type Props = {
  config: FilterConfig
  onSubmit: (filters: EndstateFilters) => void
}

const { startDate: mtdStart, endDate: mtdEnd } = getMTD()

export default function EndstateFilter({ config, onSubmit }: Props) {

  const pathname = usePathname()
  const segments = pathname.split("/").filter(Boolean)
  const normalizeMenu = (menu: string) => menu.replace(/-([a-z])/g, (_, c) => c.toUpperCase())
  const currentMenu = normalizeMenu(segments[1] || "")
  const availableTeritory = MENU_TERITORY[currentMenu] || []

  const { fields, defaultValues } = config

  const [teritory, setTeritory] = useState<Teritory>(defaultValues?.teritory ?? "TELKOM_BARU")
  const [area, setArea] = useState<Area>(defaultValues?.area ?? "ALL")
  const [regional, setRegional] = useState("")
  const [regionalList, setRegionalList] = useState<{ value: string; display: string }[]>([])
  const [witel, setWitel] = useState("")
  const [witelList, setWitelList] = useState<{ value: string; display: string }[]>([])
  const [branch, setBranch] = useState("")
  const [branchList, setBranchList] = useState<{ value: string; display: string }[]>([])
  const [datel, setDatel] = useState("")
  const [datelList, setDatelList] = useState<{ value: string; display: string }[]>([])
  const [sto, setSto] = useState("")
  const [stoList, setStoList] = useState<{ value: string; display: string }[]>([])
  const modeOptions = MODE_OPTIONS_BY_TERITORY[teritory]
  const [mode, setMode] = useState<Mode>(
    defaultValues?.mode ?? MODE_OPTIONS_BY_TERITORY[teritory][0].value
  )
  const [startDate, setStartDate] = useState(mtdStart)
  const [endDate, setEndDate] = useState(mtdEnd)
  const [year, setYear] = useState<string>("")
  const [periode, setPeriode] = useState(getCurrentMonthYear())
  const [transaksi, setTransaksi] = useState<Transaksi>(defaultValues?.transaksi ?? "ALL")
  const [play, setPlay] = useState("ALL")
  const [product, setProduct] = useState<Product>(defaultValues?.product ?? "ALL")
  const [reseller, setReseller] = useState("ALL")
  const [tbg, setTbg] = useState("ALL")
  const [source, setSource ] = useState<source>(defaultValues?.source ?? "BIMA ES")
  const [homepassid, setHomepassid] = useState("ALL")
  const [ordertype, setOrdertype] = useState<Ordertype>(defaultValues?.ordertype ?? "ALL")
  const [hssp, setHssp] = useState("ALL")
  const [skillteknisi, setSkillteknisi] = useState("ALL")
  const [tipekontrak, setTipekontrak] = useState("ALL")
  const [validasi, setValidasi] = useState("ALL")
  const [unitqc2, setUnitqc2] = useState("PL-TSEL")

  const initialized = useRef(false)

  // auto submit sekali saat load
  useEffect(() => {
    if (initialized.current) return

    const payload: EndstateFilters = {}

    if (fields.includes("teritory")) payload.teritory = teritory
    if (fields.includes("mode")) payload.mode = mode
    if (fields.includes("date")) {
      payload.startDate = startDate
      payload.endDate = endDate
    }
    if (fields.includes("skillteknisi")) payload.skillteknisi = skillteknisi
    if (fields.includes("tipekontrak")) payload.tipekontrak = tipekontrak
    if (fields.includes("validasi")) payload.validasi = validasi
    if (fields.includes("unitqc2")) payload.unitqc2 = unitqc2
    
    onSubmit(payload)
    initialized.current = true
  }, [fields, teritory, mode, onSubmit])

  // fetch witel
  useEffect(() => {
    if (!fields.includes("witel") || !regional) {
      setWitel("")
      setWitelList([])
      return
    }

    const fetchWitel = async () => {
      try {
        const res = await fetch((process.env.NEXT_PUBLIC_BASE_PATH ? `/${process.env.NEXT_PUBLIC_BASE_PATH}` : "") + `/api/v1/area/${regional}`)
        const data = await res.json()

        const list =
          data.data?.map((item: any) => ({
            value: item.value ?? item,
            display: item.display ?? item,
          })) || []

        setWitelList(list)
      } catch {
        setWitelList([])
        setWitel("")
      }
    }

    fetchWitel()
  }, [regional, fields])

  useEffect(() => {
  if (!fields.includes("regional")) return

  // hanya berlaku untuk TIF
  if (teritory !== "TIF") return

  // reset saat area berubah
  setRegional("")
  setRegionalList([])

  // ⛔ jangan fetch kalau belum pilih area valid
  if (!area || area === "ALL") return

  const fetchRegionalTif = async () => {
    try {
      const res = await fetch(`/api/v1/area/by-area/${teritory}/${area}`)
      const data = await res.json()

      const list =
        data.data?.map((item: any) => ({
          value: item.value ?? item,
          display: item.display ?? item,
        })) || []

      setRegionalList(list)
    } catch {
      setRegionalList([])
    }
  }

  fetchRegionalTif()
}, [teritory, area, fields])

  // fetch branch
  useEffect(() => {
    if (!fields.includes("branch") || !regional || !area || teritory !== "TIF") {
      setBranch("")
      setBranchList([])
      return
    }

    const fetchBranch = async () => {
      try {
        const res = await fetch(
          `/api/v1/area/by-regionaltif/${teritory}/${area}/${regional}`
        )
        const data = await res.json()

        const list =
          data.data?.map((item: any) => ({
            value: item.value ?? item,
            display: item.display ?? item,
          })) || []

        setBranchList(list)
      } catch {
        setBranchList([])
        setBranch("")
      }
    }

    fetchBranch()
  }, [teritory, area, regional, fields])

  const isTifSelected = teritory === "TIF" 
  useEffect(() => {
    if (isTifSelected) {
      setRegional("")
      setWitel("")
      setDatel("")
      setSto("")
    } else {
      setArea("ALL")
      setRegional("ALL")
    }
  }, [isTifSelected])

  const regionOptions =
  teritory === "TIF"
    ? regionalList
    : REGION_BY_TERITORY[teritory as keyof typeof REGION_BY_TERITORY].map((r) => ({
        value: r,
        display: r,
      }))

  useEffect(() => {
    const firstMode = MODE_OPTIONS_BY_TERITORY[teritory][0].value
    setMode(firstMode)
  }, [teritory])

  useEffect(() => {
    setPeriode(getCurrentMonthYear())
  },[])

  const handleChangeMonth = (val: string) => {
    const current = getCurrentMonthYear()
    if (val > current) return // ignore
    setPeriode(val)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    const payload: EndstateFilters = {}

    if (fields.includes("teritory")) payload.teritory = teritory
    if (fields.includes("area")) payload.area = area
    if (fields.includes("regional")) payload.regional = regional || undefined
    if (fields.includes("witel")) payload.witel = witel || undefined
    if (fields.includes("datel")) payload.datel = datel || undefined
    if (fields.includes("sto")) payload.sto = sto || undefined
    if (fields.includes("branch")) payload.branch = branch || undefined
    if (fields.includes("mode")) payload.mode = mode
    if (fields.includes("date")) {
      payload.startDate = startDate
      payload.endDate = endDate
    }
    if (fields.includes("year")) payload.year = year || undefined
    if (fields.includes("periode")) {
      payload.periode = periode || undefined
    }
    if (fields.includes("transaksi")) payload.transaksi = transaksi
    if (fields.includes("play")) payload.play = play
    if (fields.includes("product")) payload.product = product
    if (fields.includes("reseller")) payload.reseller = reseller
    if (fields.includes("tbg")) payload.tbg = tbg
    if (fields.includes("source")) payload.source = source
    if (fields.includes("homepassid")) payload.homepassid = homepassid
    if (fields.includes("ordertype")) payload.ordertype = ordertype
    if (fields.includes("hssp")) payload.hssp = hssp
    if (fields.includes("skillteknisi")) payload.skillteknisi = skillteknisi
    if (fields.includes("tipekontrak")) payload.tipekontrak = tipekontrak
    if (fields.includes("validasi")) payload.validasi = validasi
    if (fields.includes("unitqc2")) payload.unitqc2 = unitqc2

    onSubmit(payload)
  }

  return (
    <form onSubmit={handleSubmit} className="mb-4 bg-white dark:bg-accent rounded shadow p-2">
      <div className="grid grid-cols-1 sm:grid-cols-6 gap-2 items-end">

        {fields.includes("teritory") && (
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">
              Teritory
            </label>
            <select
              value={teritory}
              onChange={(e) => setTeritory(e.target.value as Teritory)}
              className="border rounded px-3 py-2 text-xs dark:bg-accent dark:text-gray-100"
            >
              {availableTeritory.map((item) => (
                <option key={item} value={item}>
                  {TERITORY_OPTIONS[item]}
                </option>
              ))}
            </select>
          </div>
        )}

        {fields.includes("area") && isTifSelected && (
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">
              Area
            </label>
            <select value={area} onChange={(e) => setArea(e.target.value as Area)} className="border rounded px-3 py-2 text-xs dark:bg-accent dark:text-gray-100">
              <option value="ALL">ALL</option>
              {AREA_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}
        
        {fields.includes("regional") && (
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">
              Regional
            </label>
            <select
              value={regional}
              onChange={(e) => setRegional(e.target.value)}
              className="border rounded px-3 py-2 text-xs dark:bg-accent dark:text-gray-100"
            >
              <option value="">ALL</option>
              {regionOptions.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.display}
                </option>
              ))}
            </select>
          </div>
        )}

        {fields.includes("witel") && !isTifSelected && (
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">
              Witel
            </label>
            <select value={witel} onChange={(e) => setWitel(e.target.value)} className="border rounded px-3 py-2 text-xs dark:bg-accent dark:text-gray-100" disabled={!regional} >
              <option value="">ALL</option>
              {witelList.map((w) => (
                <option key={w.value} value={w.value}>{w.display}</option>
              ))}
            </select>
          </div>
        )}
        
        {fields.includes("datel") && (
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">
              Datel
            </label>
            <select value={datel} onChange={(e) => setDatel(e.target.value)} className="border rounded px-3 py-2 text-xs dark:bg-accent dark:text-gray-100" disabled={!regional} >
              <option value="">ALL</option>
              {datelList.map((w) => (
                <option key={w.value} value={w.value}>{w.display}</option>
              ))}
            </select>
          </div>
        )}
        
        {fields.includes("sto") && (
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">
              STO
            </label>
            <select value={sto} onChange={(e) => setSto(e.target.value)} className="border rounded px-3 py-2 text-xs dark:bg-accent dark:text-gray-100" disabled={!regional} >
              <option value="">ALL</option>
              {stoList.map((w) => (
                <option key={w.value} value={w.value}>{w.display}</option>
              ))}
            </select>
          </div>
        )}

        {fields.includes("branch") && isTifSelected && (
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">
              Branch
            </label>
            <select value={branch} onChange={(e) => setBranch(e.target.value)} className="border rounded px-3 py-2 text-xs dark:bg-accent dark:text-gray-100" disabled={!area} >
              <option value="">ALL</option>
              {branchList.map((w) => (
                <option key={w.value} value={w.value}>{w.display}</option>
              ))}
            </select>
          </div>
        )}

        {fields.includes("mode") && (
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">
              Mode
            </label>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as Mode)}
              className="border rounded px-3 py-2 text-xs dark:bg-accent dark:text-gray-100"
            >
              {modeOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}
        
        {fields.includes("ordertype") && (
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">
              Ordertype
            </label>
            <select value={ordertype} onChange={(e) => setOrdertype(e.target.value as Ordertype)} className="border rounded px-3 py-2 text-xs dark:bg-accent dark:text-gray-100">
              {ORDERTYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {fields.includes("transaksi") && (
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">
              Transaksi
            </label>
            <select value={transaksi} onChange={(e) => setTransaksi(e.target.value as Transaksi)} className="border rounded px-3 py-2 text-xs dark:bg-accent dark:text-gray-100">
              <option value="ALL">ALL</option>
              {TRANSAKSI_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}
        
        {fields.includes("play") && (
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">
              Play
            </label>
            <select value={play} onChange={(e) => setPlay(e.target.value)} className="border rounded px-3 py-2 text-xs dark:bg-accent dark:text-gray-100">
              <option value="ALL">ALL</option>
              {PLAY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}
        
        {fields.includes("hssp") && (
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">
              HSSP
            </label>
            <select value={hssp} onChange={(e) => setHssp(e.target.value)} className="border rounded px-3 py-2 text-xs dark:bg-accent dark:text-gray-100">
              {HSSP_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {fields.includes("year") && (
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">
              Tahun
            </label>
            <select
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="border rounded px-3 py-2 text-xs dark:bg-accent dark:text-gray-100"
            >
              {YEAR_OPTIONS.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
        )}
        
        {fields.includes("product") && (
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">
              Product
            </label>
            <select value={product} onChange={(e) => setProduct(e.target.value as Product)} className="border rounded px-3 py-2 text-xs dark:bg-accent dark:text-gray-100">
              <option value="ALL">ALL</option>
              {PRODUCT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}
        
        {fields.includes("reseller") && (
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">
              Reseller
            </label>
            <select value={reseller} onChange={(e) => setReseller(e.target.value)} className="border rounded px-3 py-2 text-xs dark:bg-accent dark:text-gray-100">
              <option value="ALL">ALL</option>
              {RESELLER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}
        
        {fields.includes("tbg") && (
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">
              TBG
            </label>
            <select value={tbg} onChange={(e) => setTbg(e.target.value)} className="border rounded px-3 py-2 text-xs dark:bg-accent dark:text-gray-100">
              <option value="ALL">ALL</option>
              {TBG_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}
        
        {fields.includes("source") && (
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">
              SOURCE
            </label>
            <select value={source} onChange={(e) => setSource(e.target.value as source)} className="border rounded px-3 py-2 text-xs dark:bg-accent dark:text-gray-100">
              {SOURCE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}
        
        {fields.includes("homepassid") && (
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">
              HOMEPASSID
            </label>
            <select value={homepassid} onChange={(e) => setHomepassid(e.target.value)} className="border rounded px-3 py-2 text-xs dark:bg-accent dark:text-gray-100">
              <option value="ALL">ALL</option>
              {HOMEPASSID_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {fields.includes("skillteknisi") && (
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">
              Skill Teknisi
            </label>
            <select value={skillteknisi} onChange={(e) => setSkillteknisi(e.target.value)} className="border rounded px-3 py-2 text-xs dark:bg-accent dark:text-gray-100">
              <option value="ALL">ALL</option>
              {SKILL_TEKNISI_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {fields.includes("tipekontrak") && (
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">
              Tipe Kontrak
            </label>
            <select value={tipekontrak} onChange={(e) => setTipekontrak(e.target.value)} className="border rounded px-3 py-2 text-xs dark:bg-accent dark:text-gray-100">
              <option value="ALL">ALL</option>
              {TIPE_KONTRAK_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {fields.includes("validasi") && (
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">
              Validasi
            </label>
            <select value={validasi} onChange={(e) => setValidasi(e.target.value)} className="border rounded px-3 py-2 text-xs dark:bg-accent dark:text-gray-100">
              <option value="ALL">ALL</option>
              {VALIDASI_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {fields.includes("unitqc2") && (
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">
              Unit  
            </label>
            <select value={unitqc2} onChange={(e) => setUnitqc2(e.target.value)} className="border rounded px-3 py-2 text-xs dark:bg-accent dark:text-gray-100">
              <option value="ALL">ALL</option>
              {UNIT_QC2_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {fields.includes("date") && (
          <>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">Start Date</label>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="border rounded px-3 py-2 text-xs dark:bg-accent dark:text-gray-100" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">End Date</label>
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="border rounded px-3 py-2 text-xs dark:bg-accent dark:text-gray-100" />
            </div>
          </>
        )}
        
        {fields.includes("periode") && (
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">
              Periode
            </label>
            <input
              type="month"
              value={periode}
              max={getCurrentMonthYear()}
              onChange={(e) => setPeriode(e.target.value)}
              className="border rounded px-3 py-2 text-xs dark:bg-accent dark:text-gray-100"
            />
          </div>
        )}

        <button type="submit" className="w-1/3 bg-blue-600 text-white rounded px-4 py-2 text-xs">
          Submit
        </button>
      </div>
    </form>
  )
}
