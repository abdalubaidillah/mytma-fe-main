"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
    createEmployee, 
    fetchSalutations,
    fetchEmploymentTypes, 
    fetchMaritalStatuses,
    fetchDepartments,
    fetchDesignations,
    fetchBranches, 
    type CreateEmployeePayload 
} from "@/lib/api-hrms";
import { cn } from "@/lib/utils";

const SECTIONS = [
    { id: "personal", title: "Informasi Pribadi" },
    { id: "employment", title: "Informasi Kepegawaian" },
    { id: "organization", title: "Organisasi" },
    { id: "additional", title: "Kontak & Dokumen" },
];

export default function CreateEmployeePage() {
    const queryClient = useQueryClient();
    const router = useRouter(); 
    
    const [activeSection, setActiveSection] = useState("personal");

    const { data: salutations = [] } = useQuery<string[]>({
        queryKey: ["salutations"],
        queryFn: fetchSalutations,
    });

    const { data: employmentTypes = [] } = useQuery<string[]>({
        queryKey: ["employment-types"],
        queryFn: fetchEmploymentTypes,
    });

    const { data: maritalStatuses = [] } = useQuery<string[]>({
        queryKey: ["marital-statuses"],
        queryFn: fetchMaritalStatuses,
    });

    const { data: departments = [] } = useQuery({
        queryKey: ["departments"],
        queryFn: () => fetchDepartments(),
    });

    const { data: designations = [] } = useQuery({
        queryKey: ["designations"],
        queryFn: () => fetchDesignations(),
    });

    const { data: branches = [] } = useQuery({
        queryKey: ["branches"],
        queryFn: () => fetchBranches(),
    });

    const employmentTypeOptions = employmentTypes.length > 0
        ? employmentTypes
        : ["Full-time", "Contract", "Intern", "Part-time", "Probation"];

    const maritalStatusOptions = maritalStatuses.length > 0
        ? maritalStatuses
        : ["Single", "Married", "Divorced", "Widowed"];

    const departmentOptions = useMemo(() => {
        return departments.map((d: any) => d.name || d.department_name).filter(Boolean);
    }, [departments]);

    const designationOptions = useMemo(() => {
        return designations.map((d: any) => d.name || d.designation_name).filter(Boolean);
    }, [designations]);

    const branchOptions = useMemo(() => {
        return branches.map((b: any) => b.branch || b.name || b.branch_name).filter(Boolean);
    }, [branches]);

    const [form, setForm] = useState<CreateEmployeePayload>({
        salutation: "",
        first_name: "",
        middle_name: "",
        last_name: "",
        gender: "Male",
        date_of_birth: "",
        blood_group: "",
        marital_status: "",
        cell_number: "",
        personal_email: "",
        current_address: "",
        permanent_address: "",
        company_email: "",
        date_of_joining: new Date().toISOString().split("T")[0],
        status: "Active",
        employment_type: "",
        grade: "",
        company: "Tech Mayantara Asia (Demo)",
        branch: "",
        department: "",
        designation: "",
        reports_to: "",
        leave_approver: "",
        person_to_be_contacted: "",
        emergency_phone_number: "",
        relation: "",
        bank_name: "",
        bank_ac_no: "",
        ktp_number: "",
        npwp_number: "",
        user_id: "",
    });

    const salutationOptions = useMemo(() => {
        const base = salutations.length > 0 ? [...salutations] : ["Mr", "Ms", "Mrs", "Dr", "Prof"];
        if (form.salutation && !base.includes(form.salutation)) {
            base.unshift(form.salutation);
        }
        return base;
    }, [salutations, form.salutation]);

    const mutation = useMutation({
        mutationFn: createEmployee,
        onSuccess: () => {
            toast.success("Karyawan berhasil ditambahkan!");
            queryClient.invalidateQueries({ queryKey: ["employees-list"] });
            router.push("/hrms/employees"); 
        },
        onError: (error: Error) => {
            toast.error(`Gagal menyimpan: ${error.message}`);
        },
    });

    const handleInputChange = (field: keyof CreateEmployeePayload, value: string) => {
        setForm(prev => ({ ...prev, [field]: value }));
    };

    const handleSubmit = (isDraft: boolean = false) => {
        if (!form.first_name || !form.date_of_birth || !form.date_of_joining) {
            toast.error("Nama Depan, Tanggal Lahir, dan Tanggal Gabung wajib diisi!");
            return;
        }

        const payload: any = { ...form };
        if (isDraft) payload.status = "Inactive"; 
        
        Object.keys(payload).forEach(key => {
            if (payload[key] === "" || payload[key] === undefined || payload[key] === null) {
                delete payload[key];
            }
        });
        
        mutation.mutate(payload);
    };

    const scrollToSection = (id: string) => {
        const element = document.getElementById(id);
        if (element) {
            const y = element.getBoundingClientRect().top + window.scrollY - 100;
            window.scrollTo({ top: y, behavior: "smooth" });
            setActiveSection(id);
        }
    };

    useEffect(() => {
        const handleScroll = () => {
            const sectionElements = SECTIONS.map(s => document.getElementById(s.id));
            
            for (let i = sectionElements.length - 1; i >= 0; i--) {
                const el = sectionElements[i];
                if (el) {
                    const rect = el.getBoundingClientRect();
                    if (rect.top <= 150) {
                        setActiveSection(SECTIONS[i].id);
                        break;
                    }
                }
            }
        };

        window.addEventListener("scroll", handleScroll);
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    return (
        <div className="w-full mx-auto space-y-6 pb-20 animate-in fade-in duration-500">
            {/* Sticky Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 sticky top-0 z-40 bg-white dark:bg-zinc-950/80 backdrop-blur-xl py-4 border-b border-zinc-200 dark:border-zinc-800 px-2">
                <div className="flex items-center gap-4">
                    <Button type="button" variant="outline" size="icon" onClick={() => router.back()} className="rounded-full shadow-sm hover:bg-zinc-100 dark:hover:bg-zinc-900" aria-label="Kembali">
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                            Tambah Karyawan Baru
                        </h1>
                        <p className="text-muted-foreground text-sm">
                            Isi detail data secara lengkap sesuai kategori.
                        </p>
                    </div>
                </div>
                
                <div className="flex items-center gap-3">
                    <Button type="button" variant="ghost" onClick={() => router.back()} className="text-zinc-600 dark:text-zinc-300">
                        Batal
                    </Button>
                    <Button 
                        type="button" 
                        variant="outline" 
                        onClick={() => handleSubmit(true)}
                        disabled={mutation.isPending}
                        className="bg-white dark:bg-zinc-950 hover:bg-zinc-50 dark:bg-zinc-900/50 text-zinc-700 dark:text-zinc-200 border-zinc-200 dark:border-zinc-800 shadow-sm"
                    >
                        Simpan Draft
                    </Button>
                    <Button 
                        type="button"
                        onClick={() => handleSubmit(false)}
                        disabled={mutation.isPending} 
                        className="bg-[#CD4849] hover:bg-[#B13540] text-white shadow-md"
                    >
                        {mutation.isPending ? "Menyimpan..." : "Simpan & Aktifkan"}
                    </Button>
                </div>
            </div>

            <div className="flex flex-col lg:flex-row gap-8 items-start pt-4 px-2">
                
                {/* Sticky Sidebar TOC */}
                <div className="hidden lg:flex flex-col sticky top-[100px] w-64 shrink-0 gap-1">
                    {SECTIONS.map((section) => {
                        const isActive = activeSection === section.id;
                        return (
                            <button
                                key={section.id}
                                onClick={() => scrollToSection(section.id)}
                                className={cn(
                                    "flex items-center px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 text-left",
                                    isActive 
                                        ? "bg-red-50 text-[#CD4849] shadow-sm ring-1 ring-red-100/50 dark:bg-red-950/20 dark:text-red-400" 
                                        : "text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-900/50 hover:text-zinc-900 dark:hover:text-zinc-50"
                                )}
                            >
                                {section.title}
                            </button>
                        );
                    })}
                </div>

                {/* Form Content Container */}
                <div className="flex-1 w-full space-y-8">
                    
                    {/* SECTION 1: Informasi Pribadi */}
                    <div id="personal" className="bg-white dark:bg-zinc-950 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm scroll-mt-32 overflow-hidden">
                        <div className="border-b border-zinc-100 dark:border-zinc-800 px-6 py-4">
                            <h3 className="text-lg font-semibold text-zinc-800 dark:text-zinc-100">
                                Informasi Pribadi
                            </h3>
                            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Informasi personal dan identitas utama karyawan.</p>
                        </div>
                        <div className="px-6 py-5 space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label className="font-semibold text-zinc-700 dark:text-zinc-200">Sapaan</Label>
                                    <Select value={form.salutation || ""} onValueChange={(val) => handleInputChange("salutation", val)}>
                                        <SelectTrigger className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 border-zinc-200 dark:border-zinc-800 placeholder:text-zinc-500">
                                            <SelectValue placeholder="Pilih Sapaan" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {salutationOptions.map((salutation) => (
                                                <SelectItem key={salutation} value={salutation}>{salutation}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label className="font-semibold text-zinc-700 dark:text-zinc-200">Nama Depan <span className="text-red-500">*</span></Label>
                                    <Input 
                                        value={form.first_name} 
                                        onChange={(e) => handleInputChange("first_name", e.target.value)} 
                                        placeholder="Nama depan" 
                                        className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 border-zinc-200 dark:border-zinc-800 placeholder:text-zinc-500" 
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label className="font-semibold text-zinc-700 dark:text-zinc-200">Nama Tengah</Label>
                                    <Input 
                                        value={form.middle_name || ""} 
                                        onChange={(e) => handleInputChange("middle_name", e.target.value)} 
                                        placeholder="Nama tengah (opsional)" 
                                        className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 border-zinc-200 dark:border-zinc-800 placeholder:text-zinc-500" 
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label className="font-semibold text-zinc-700 dark:text-zinc-200">Nama Belakang</Label>
                                    <Input 
                                        value={form.last_name || ""} 
                                        onChange={(e) => handleInputChange("last_name", e.target.value)} 
                                        placeholder="Nama belakang (opsional)" 
                                        className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 border-zinc-200 dark:border-zinc-800 placeholder:text-zinc-500" 
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label className="font-semibold text-zinc-700 dark:text-zinc-200">Jenis Kelamin</Label>
                                    <Select value={form.gender} onValueChange={(val) => handleInputChange("gender", val)}>
                                        <SelectTrigger className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 border-zinc-200 dark:border-zinc-800 placeholder:text-zinc-500">
                                            <SelectValue placeholder="Pilih Jenis Kelamin" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="Male">Laki-laki</SelectItem>
                                            <SelectItem value="Female">Perempuan</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label className="font-semibold text-zinc-700 dark:text-zinc-200">Tanggal Lahir <span className="text-red-500">*</span></Label>
                                    <Input 
                                        type="date" 
                                        value={form.date_of_birth} 
                                        onChange={(e) => handleInputChange("date_of_birth", e.target.value)} 
                                        className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 border-zinc-200 dark:border-zinc-800 placeholder:text-zinc-500" 
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label className="font-semibold text-zinc-700 dark:text-zinc-200">Golongan Darah</Label>
                                    <Select value={form.blood_group || ""} onValueChange={(val) => handleInputChange("blood_group", val)}>
                                        <SelectTrigger className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 border-zinc-200 dark:border-zinc-800 placeholder:text-zinc-500">
                                            <SelectValue placeholder="Pilih Golongan Darah" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="A+">A+</SelectItem>
                                            <SelectItem value="A-">A-</SelectItem>
                                            <SelectItem value="B+">B+</SelectItem>
                                            <SelectItem value="B-">B-</SelectItem>
                                            <SelectItem value="AB+">AB+</SelectItem>
                                            <SelectItem value="AB-">AB-</SelectItem>
                                            <SelectItem value="O+">O+</SelectItem>
                                            <SelectItem value="O-">O-</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label className="font-semibold text-zinc-700 dark:text-zinc-200">Status Pernikahan</Label>
                                    <Select value={form.marital_status || ""} onValueChange={(val) => handleInputChange("marital_status", val)}>
                                        <SelectTrigger className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 border-zinc-200 dark:border-zinc-800 placeholder:text-zinc-500">
                                            <SelectValue placeholder="Pilih Status Pernikahan" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {maritalStatusOptions.map((status) => (
                                                <SelectItem key={status} value={status}>
                                                    {status === "Single" ? "Single" : status === "Married" ? "Married" : status === "Divorced" ? "Divorced" : status === "Widowed" ? "Widowed" : status}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label className="font-semibold text-zinc-700 dark:text-zinc-200">Nomor HP</Label>
                                    <Input 
                                        value={form.cell_number} 
                                        onChange={(e) => handleInputChange("cell_number", e.target.value)} 
                                        placeholder="Cth: 081234567890" 
                                        className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 border-zinc-200 dark:border-zinc-800 placeholder:text-zinc-500" 
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label className="font-semibold text-zinc-700 dark:text-zinc-200">Email Pribadi</Label>
                                    <Input 
                                        type="email" 
                                        value={form.personal_email || ""} 
                                        onChange={(e) => handleInputChange("personal_email", e.target.value)} 
                                        placeholder="budi@example.com" 
                                        className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 border-zinc-200 dark:border-zinc-800 placeholder:text-zinc-500" 
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label className="font-semibold text-zinc-700 dark:text-zinc-200">Alamat Saat Ini</Label>
                                    <Textarea 
                                        value={form.current_address || ""} 
                                        onChange={(e) => handleInputChange("current_address", e.target.value)} 
                                        placeholder="Alamat domisili saat ini..."
                                        className="resize-none bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 border-zinc-200 dark:border-zinc-800 placeholder:text-zinc-500"
                                        rows={3}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label className="font-semibold text-zinc-700 dark:text-zinc-200">Alamat Tetap</Label>
                                    <Textarea 
                                        value={form.permanent_address || ""} 
                                        onChange={(e) => handleInputChange("permanent_address", e.target.value)} 
                                        placeholder="Alamat tetap sesuai KTP..."
                                        className="resize-none bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 border-zinc-200 dark:border-zinc-800 placeholder:text-zinc-500"
                                        rows={3}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* SECTION 2: Informasi Kepegawaian */}
                    <div id="employment" className="bg-white dark:bg-zinc-950 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm scroll-mt-32 overflow-hidden">
                        <div className="border-b border-zinc-100 dark:border-zinc-800 px-6 py-4">
                            <h3 className="text-lg font-semibold text-zinc-800 dark:text-zinc-100">
                                Informasi Kepegawaian
                            </h3>
                            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Informasi mengenai posisi dan kontrak kerja.</p>
                        </div>
                        <div className="px-6 py-5 space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label className="font-semibold text-zinc-700 dark:text-zinc-200">Email Kantor</Label>
                                    <Input 
                                        type="email" 
                                        value={form.company_email || ""} 
                                        onChange={(e) => handleInputChange("company_email", e.target.value)} 
                                        placeholder="nama@perusahaan.com" 
                                        className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 border-zinc-200 dark:border-zinc-800 placeholder:text-zinc-500" 
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label className="font-semibold text-zinc-700 dark:text-zinc-200">Email Akun Sistem (User ID)</Label>
                                    <Input 
                                        type="email" 
                                        value={form.user_id || ""} 
                                        onChange={(e) => handleInputChange("user_id", e.target.value)} 
                                        className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 border-zinc-200 dark:border-zinc-800 placeholder:text-zinc-500" 
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label className="font-semibold text-zinc-700 dark:text-zinc-200">Tanggal Gabung <span className="text-red-500">*</span></Label>
                                    <Input 
                                        type="date" 
                                        value={form.date_of_joining} 
                                        onChange={(e) => handleInputChange("date_of_joining", e.target.value)} 
                                        className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 border-zinc-200 dark:border-zinc-800 placeholder:text-zinc-500" 
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label className="font-semibold text-zinc-700 dark:text-zinc-200">Status Karyawan</Label>
                                    <Select value={form.status} onValueChange={(val) => handleInputChange("status", val)}>
                                        <SelectTrigger className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 border-zinc-200 dark:border-zinc-800 placeholder:text-zinc-500">
                                            <SelectValue placeholder="Pilih Status" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="Active">Active (Aktif bekerja)</SelectItem>
                                            <SelectItem value="Inactive">Inactive (Draft/Keluar)</SelectItem>
                                            <SelectItem value="Suspended">Suspended</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label className="font-semibold text-zinc-700 dark:text-zinc-200">Tipe Karyawan</Label>
                                    <Select value={form.employment_type} onValueChange={(val) => handleInputChange("employment_type", val)}>
                                        <SelectTrigger className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 border-zinc-200 dark:border-zinc-800 placeholder:text-zinc-500">
                                            <SelectValue placeholder="Pilih Tipe" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {employmentTypeOptions.map((type) => (
                                                <SelectItem key={type} value={type}>{type}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label className="font-semibold text-zinc-700 dark:text-zinc-200">Golongan</Label>
                                    <Input 
                                        value={form.grade || ""} 
                                        onChange={(e) => handleInputChange("grade", e.target.value)} 
                                        placeholder="Cth: G7" 
                                        className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 border-zinc-200 dark:border-zinc-800 placeholder:text-zinc-500" 
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* SECTION 3: Organisasi */}
                    <div id="organization" className="bg-white dark:bg-zinc-950 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm scroll-mt-32 overflow-hidden">
                        <div className="border-b border-zinc-100 dark:border-zinc-800 px-6 py-4">
                            <h3 className="text-lg font-semibold text-zinc-800 dark:text-zinc-100">
                                Organisasi
                            </h3>
                            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Penempatan karyawan dalam struktur perusahaan.</p>
                        </div>
                        <div className="px-6 py-5 space-y-6">
                            {/* Organisasi */}
                            <div className="space-y-4">
                                <h4 className="text-sm font-semibold text-zinc-800 dark:text-zinc-100 border-b border-zinc-200 dark:border-zinc-800/50 pb-2">Organisasi</h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <Label className="font-semibold text-zinc-700 dark:text-zinc-200">Perusahaan</Label>
                                        <Input value={form.company} onChange={(e) => handleInputChange("company", e.target.value)} className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 border-zinc-200 dark:border-zinc-800 placeholder:text-zinc-500" />
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="font-semibold text-zinc-700 dark:text-zinc-200">Cabang</Label>
                                        <Select value={form.branch} onValueChange={(val) => handleInputChange("branch", val)}>
                                            <SelectTrigger className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 border-zinc-200 dark:border-zinc-800 placeholder:text-zinc-500"><SelectValue placeholder="Pilih Cabang" /></SelectTrigger>
                                            <SelectContent>
                                                {branchOptions.map((branch) => (
                                                    <SelectItem key={branch} value={branch}>{branch}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <Label className="font-semibold text-zinc-700 dark:text-zinc-200">Departemen</Label>
                                        <Select value={form.department} onValueChange={(val) => handleInputChange("department", val)}>
                                            <SelectTrigger className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 border-zinc-200 dark:border-zinc-800 placeholder:text-zinc-500"><SelectValue placeholder="Pilih Departemen" /></SelectTrigger>
                                            <SelectContent>
                                                {departmentOptions.map((dep) => (
                                                    <SelectItem key={dep} value={dep}>{dep}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="font-semibold text-zinc-700 dark:text-zinc-200">Jabatan</Label>
                                        <Select value={form.designation} onValueChange={(val) => handleInputChange("designation", val)}>
                                            <SelectTrigger className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 border-zinc-200 dark:border-zinc-800 placeholder:text-zinc-500"><SelectValue placeholder="Pilih Jabatan" /></SelectTrigger>
                                            <SelectContent>
                                                {designationOptions.map((des) => (
                                                    <SelectItem key={des} value={des}>{des}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                            </div>

                            {/* Atasan */}
                            <div className="space-y-4 pt-2">
                                <h4 className="text-sm font-semibold text-zinc-800 dark:text-zinc-100 border-b border-zinc-200 dark:border-zinc-800/50 pb-2">Atasan</h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <Label className="font-semibold text-zinc-700 dark:text-zinc-200">Atasan Langsung</Label>
                                        <Input value={form.reports_to} onChange={(e) => handleInputChange("reports_to", e.target.value)} placeholder="ID Karyawan Atasan" className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 border-zinc-200 dark:border-zinc-800 placeholder:text-zinc-500" />
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="font-semibold text-zinc-700 dark:text-zinc-200">Penyetuju Cuti</Label>
                                        <Input value={form.leave_approver || ""} onChange={(e) => handleInputChange("leave_approver", e.target.value)} placeholder="ID / Email Penyetuju Cuti" className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 border-zinc-200 dark:border-zinc-800 placeholder:text-zinc-500" />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* SECTION 4: Kontak Tambahan & Dokumen */}
                    <div id="additional" className="bg-white dark:bg-zinc-950 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm scroll-mt-32 overflow-hidden">
                        <div className="border-b border-zinc-100 dark:border-zinc-800 px-6 py-4">
                            <h3 className="text-lg font-semibold text-zinc-800 dark:text-zinc-100">
                                Kontak & Dokumen
                            </h3>
                            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Data identitas dokumen, rekening bank, dan kontak darurat karyawan.</p>
                        </div>
                        <div className="px-6 py-5 space-y-6">
                            
                            {/* Kontak Darurat */}
                            <div className="space-y-4">
                                <h4 className="text-sm font-semibold text-zinc-800 dark:text-zinc-100 border-b border-zinc-200 dark:border-zinc-800/50 pb-2">Kontak Darurat</h4>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    <div className="space-y-2">
                                        <Label className="font-semibold text-zinc-700 dark:text-zinc-200">Nama Kontak Darurat</Label>
                                        <Input value={form.person_to_be_contacted || ""} onChange={(e) => handleInputChange("person_to_be_contacted", e.target.value)} placeholder="Nama kerabat" className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 border-zinc-200 dark:border-zinc-800 placeholder:text-zinc-500" />
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="font-semibold text-zinc-700 dark:text-zinc-200">No. Telepon Darurat</Label>
                                        <Input value={form.emergency_phone_number || ""} onChange={(e) => handleInputChange("emergency_phone_number", e.target.value)} placeholder="08..." className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 border-zinc-200 dark:border-zinc-800 placeholder:text-zinc-500" />
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="font-semibold text-zinc-700 dark:text-zinc-200">Hubungan</Label>
                                        <Input value={form.relation || ""} onChange={(e) => handleInputChange("relation", e.target.value)} placeholder="Orang Tua, Pasangan, dll." className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 border-zinc-200 dark:border-zinc-800 placeholder:text-zinc-500" />
                                    </div>
                                </div>
                            </div>

                            {/* Akun Bank */}
                            <div className="space-y-4 pt-2">
                                <h4 className="text-sm font-semibold text-zinc-800 dark:text-zinc-100 border-b border-zinc-200 dark:border-zinc-800/50 pb-2">Informasi Bank</h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <Label className="font-semibold text-zinc-700 dark:text-zinc-200">Nama Bank</Label>
                                        <Input value={form.bank_name || ""} onChange={(e) => handleInputChange("bank_name", e.target.value)} placeholder="Cth: BCA, Mandiri" className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 border-zinc-200 dark:border-zinc-800 placeholder:text-zinc-500" />
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="font-semibold text-zinc-700 dark:text-zinc-200">No. Rekening</Label>
                                        <Input value={form.bank_ac_no || ""} onChange={(e) => handleInputChange("bank_ac_no", e.target.value)} placeholder="Nomor rekening" className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 border-zinc-200 dark:border-zinc-800 placeholder:text-zinc-500" />
                                    </div>
                                </div>
                            </div>

                            {/* Dokumen Identitas */}
                            <div className="space-y-4 pt-2">
                                <h4 className="text-sm font-semibold text-zinc-800 dark:text-zinc-100 border-b border-zinc-200 dark:border-zinc-800/50 pb-2">Dokumen Identitas</h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <Label className="font-semibold text-zinc-700 dark:text-zinc-200">No. KTP</Label>
                                        <Input value={form.ktp_number || ""} onChange={(e) => handleInputChange("ktp_number", e.target.value)} placeholder="317..." className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 border-zinc-200 dark:border-zinc-800 placeholder:text-zinc-500" />
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="font-semibold text-zinc-700 dark:text-zinc-200">No. NPWP</Label>
                                        <Input value={form.npwp_number || ""} onChange={(e) => handleInputChange("npwp_number", e.target.value)} placeholder="01.234..." className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 border-zinc-200 dark:border-zinc-800 placeholder:text-zinc-500" />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Bottom Padding for scroll space */}
                    <div className="h-[20vh]"></div>
                </div>
            </div>
        </div>
    );
}