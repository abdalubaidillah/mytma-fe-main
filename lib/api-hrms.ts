const BASE = process.env.NEXT_PUBLIC_BASE_PATH ? `/${process.env.NEXT_PUBLIC_BASE_PATH}` : "";

// ─── Employee Types & API ────────────────────────────────────────────

export interface Employee {
    name: string;
    employee_name: string;
    designation?: string;
    department?: string;
    status: string;
    gender?: string;
    date_of_joining?: string;
    date_of_birth?: string;
    company?: string;
    [key: string]: any;
}

export interface CreateEmployeePayload {
    first_name: string;
    gender: string;
    date_of_joining: string;
    date_of_birth: string;
    salutation?: string;
    middle_name?: string;
    last_name?: string;
    blood_group?: string;
    marital_status?: string;
    cell_number?: string;
    personal_email?: string;
    current_address?: string;
    permanent_address?: string;
    company_email?: string;
    status?: string;
    employment_type?: string;
    grade?: string;
    company?: string;
    branch?: string;
    department?: string;
    designation?: string;
    reports_to?: string;
    leave_approver?: string;
    user_id?: string;
    person_to_be_contacted?: string;
    emergency_phone_number?: string;
    relation?: string;
    bank_name?: string;
    bank_ac_no?: string;
    ktp_number?: string;
    npwp_number?: string;
    [key: string]: any;
}

export async function fetchMaritalStatuses(): Promise<string[]> {
    try {
        const res = await fetch(`${BASE}/api/api/method/frappe.meta.get_field_property`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({
                doctype: "Employee",
                fieldname: "marital_status",
                property: "options"
            })
        });
        if (!res.ok) return [];
        const json = await res.json();
        const optionsString = json.message || "";
        if (typeof optionsString === "string") {
            return optionsString.split("\n").map((s: string) => s.trim()).filter(Boolean);
        }
        return [];
    } catch (e) {
        console.error("fetchMaritalStatuses error:", e);
        return [];
    }
}

export async function fetchEmploymentTypes(): Promise<string[]> {
    try {
        const res = await fetch(`${BASE}/api/api/method/frappe.meta.get_field_property`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({
                doctype: "Employee",
                fieldname: "employment_type",
                property: "options"
            })
        });
        if (!res.ok) return [];
        const json = await res.json();
        const optionsString = json.message || "";
        if (typeof optionsString === "string") {
            return optionsString.split("\n").map((s: string) => s.trim()).filter(Boolean);
        }
        return [];
    } catch (e) {
        console.error("fetchEmploymentTypes error:", e);
        return [];
    }
}

export async function fetchSalutations(): Promise<string[]> {
    let salutations: string[] = [];

    // 1. Fetch from Frappe DocType Salutation via resource API
    try {
        const res = await fetch(`${BASE}/api/api/resource/Salutation?fields=["name","salutation"]&limit_page_length=1000`, {
            cache: 'no-store'
        });
        if (res.ok) {
            const json = await res.json();
            const list = json.data || json.message || [];
            if (Array.isArray(list) && list.length > 0) {
                salutations = list
                    .map((item: any) => typeof item === "string" ? item : (item.salutation || item.name))
                    .filter(Boolean);
            }
        }
    } catch (e) {
        console.error("fetchSalutations resource error:", e);
    }

    // 2. Fallback to frappe.client.get_list
    if (salutations.length === 0) {
        try {
            const res = await fetch(`${BASE}/api/api/method/frappe.client.get_list?doctype=Salutation&fields=["name","salutation"]&limit_page_length=1000`, {
                cache: 'no-store'
            });
            if (res.ok) {
                const json = await res.json();
                const list = json.message || json.data || [];
                if (Array.isArray(list) && list.length > 0) {
                    salutations = list
                        .map((item: any) => typeof item === "string" ? item : (item.salutation || item.name))
                        .filter(Boolean);
                }
            }
        } catch (e) {
            console.error("fetchSalutations get_list error:", e);
        }
    }

    // 3. Fallback to search_link
    if (salutations.length === 0) {
        try {
            const res = await fetch(`${BASE}/api/api/method/frappe.desk.search.search_link?doctype=Salutation`, {
                cache: 'no-store'
            });
            if (res.ok) {
                const json = await res.json();
                const list = json.results || json.message || [];
                if (Array.isArray(list) && list.length > 0) {
                    salutations = list
                        .map((item: any) => typeof item === "string" ? item : (item.value || item.description || item.name))
                        .filter(Boolean);
                }
            }
        } catch (e) {
            console.error("fetchSalutations search_link error:", e);
        }
    }

    const unique = Array.from(new Set(salutations.map(s => s.trim()))).filter(Boolean);
    return unique.length > 0 ? unique : ["Mr", "Ms", "Mrs", "Dr", "Prof"];
}

export async function fetchEmployees(): Promise<Employee[]> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_employee.list`, { cache: 'no-store' });

    if (!res.ok) {
        throw new Error("Failed to fetch employees");
    }

    const json = await res.json();
    const data = json.message?.data || json.data || json.message || [];
    return Array.isArray(data) ? data : [];
}

export async function createEmployee(payload: CreateEmployeePayload): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_employee.create`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
        },
        body: JSON.stringify(payload),
    });

    if (!res.ok) {
        const err = await res.json().catch(() => ({ message: "Gagal membuat data karyawan" }));
        const errorMsg = err.message?.message || err.message || "Gagal membuat data karyawan";
        throw new Error(typeof errorMsg === "string" ? errorMsg : JSON.stringify(errorMsg));
    }

    const json = await res.json();
    if (json.message?.status === "error" || json.status === "error" || json.exc) {
        let errorMsg = json.message?.message;
        if (typeof errorMsg !== "string" || !errorMsg) {
            if (json._server_messages) {
                try {
                    const messages = JSON.parse(json._server_messages);
                    errorMsg = messages.map((m: string) => {
                        const parsed = JSON.parse(m);
                        return parsed.message;
                    }).join(", ");
                } catch (e) {
                    errorMsg = json._server_messages;
                }
            } else if (typeof json.message === "string") {
                errorMsg = json.message;
            } else {
                errorMsg = "Gagal membuat data karyawan";
            }
        }
        throw new Error(errorMsg);
    }
    const newId = json.data?.id || json.message?.data?.id || json.message?.id || json.id;
    if (newId) {
        try {
            await updateEmployeeDetails(newId, payload);
        } catch (e) {
            console.warn("Follow-up updateEmployeeDetails in createEmployee failed:", e);
        }
        if (payload.status && payload.status !== "Active") {
            try {
                await updateEmployee(newId, payload.status);
            } catch (e) {
                console.warn("Follow-up update status in createEmployee failed:", e);
            }
        }
    }

    return json.message || json;
}

export async function updateEmployee(
    employee_id: string,
    statusOrPayload?: string | any,
    department?: string
): Promise<any> {
    let payload: any = { employee_id };
    if (typeof statusOrPayload === "string") {
        payload.status = statusOrPayload;
        if (department !== undefined) payload.department = department;
    } else if (typeof statusOrPayload === "object" && statusOrPayload !== null) {
        payload = { ...payload, ...statusOrPayload };
    }

    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_employee.update`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
        },
        body: JSON.stringify(payload),
    });

    if (!res.ok) {
        const err = await res.json().catch(() => ({ message: "Gagal mengupdate data karyawan" }));
        const errorMsg = err.message?.message || err.message || "Gagal mengupdate data karyawan";
        throw new Error(typeof errorMsg === "string" ? errorMsg : JSON.stringify(errorMsg));
    }

    const json = await res.json();
    if (json.message?.status === "error" || json.status === "error") {
        const errorMsg = json.message?.message || json.message || "Gagal mengupdate data karyawan";
        throw new Error(typeof errorMsg === "string" ? errorMsg : JSON.stringify(errorMsg));
    }
    return json.message || json;
}

export async function updateEmployeeDetails(employee_id: string, payload: any): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_employee.update_detail`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
        },
        body: JSON.stringify({ employee_id, ...payload }),
    });

    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        let errorMsg = err.exc || err._server_messages || err.message || "Gagal menyimpan perubahan";

        // Parse server messages if available
        if (typeof errorMsg === 'string' && errorMsg.startsWith('[')) {
            try {
                const parsed = JSON.parse(errorMsg);
                if (parsed.length > 0) {
                    const inner = JSON.parse(parsed[0]);
                    errorMsg = inner.message || errorMsg;
                }
            } catch (e) { }
        }
        throw new Error(typeof errorMsg === "string" ? errorMsg : JSON.stringify(errorMsg));
    }

    const json = await res.json();
    if (json.message?.status === "error" || json.status === "error" || json.exc || json._server_messages) {
        let errorMsg = json.message?.message || json.message;
        if (json._server_messages) {
            try {
                const messages = JSON.parse(json._server_messages);
                if (messages.length > 0) {
                    const parsed = JSON.parse(messages[0]);
                    errorMsg = parsed.message || errorMsg;
                }
            } catch (e) {
                errorMsg = json._server_messages;
            }
        }
        if (!errorMsg && json.exc) {
            errorMsg = "Gagal mengupdate data karyawan (Server Exception)";
        }
        throw new Error(typeof errorMsg === "string" ? errorMsg : JSON.stringify(errorMsg || "Gagal mengupdate data karyawan"));
    }

    // Synchronize placement fields (department, designation, branch) via updateEmployee (web_employee.update)
    if (payload.department !== undefined || payload.designation !== undefined || payload.branch !== undefined) {
        try {
            await updateEmployee(employee_id, {
                ...(payload.department !== undefined && { department: payload.department }),
                ...(payload.designation !== undefined && { designation: payload.designation }),
                ...(payload.branch !== undefined && { branch: payload.branch }),
            });
        } catch (e) {
            console.warn("Failed to synchronize placement in updateEmployeeDetails:", e);
        }
    }

    // Synchronize fields directly to Frappe standard DocType Employee (for fields omitted or unsupported in web_employee.update_detail)
    const frappeSyncPayload: Record<string, any> = {};
    if (payload.date_of_joining !== undefined) frappeSyncPayload.date_of_joining = payload.date_of_joining;
    if (payload.company_email !== undefined) frappeSyncPayload.company_email = payload.company_email;
    if (payload.grade !== undefined) frappeSyncPayload.grade = payload.grade;
    if (payload.salutation !== undefined) frappeSyncPayload.salutation = payload.salutation;
    if (payload.middle_name !== undefined) frappeSyncPayload.middle_name = payload.middle_name;
    if (payload.blood_group !== undefined) frappeSyncPayload.blood_group = payload.blood_group;
    if (payload.leave_approver !== undefined) frappeSyncPayload.leave_approver = payload.leave_approver;
    if (payload.bank_name !== undefined) frappeSyncPayload.bank_name = payload.bank_name;
    if (payload.bank_ac_no !== undefined) frappeSyncPayload.bank_ac_no = payload.bank_ac_no;
    if (payload.user_id !== undefined) frappeSyncPayload.user_id = payload.user_id;

    if (Object.keys(frappeSyncPayload).length > 0) {
        try {
            await fetch(`${BASE}/api/api/resource/Employee/${encodeURIComponent(employee_id)}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json", Accept: "application/json" },
                body: JSON.stringify(frappeSyncPayload),
            });
        } catch (e) {
            console.warn("Failed to synchronize fields to Frappe Employee DocType:", e);
        }
    }

    return json.message || json;
}

/** @deprecated Employee hanya boleh dinonaktifkan (prinsip Data Integrity).
 * Gunakan updateEmployee(employee_id, "Left") untuk menonaktifkan. */
export async function deleteEmployee(employee_id: string): Promise<any> {
    return updateEmployee(employee_id, "Left");
}

// ─── Employee 360° Detail API ────────────────────────────────────────

export interface LeaveBalanceEntry {
    leave_type: string;
    allocated?: number;
    used?: number;
    balance?: number;
    [key: string]: any;
}

export interface EmployeeDetail {
    employee: Employee & {
        first_name?: string;
        middle_name?: string;
        last_name?: string;
        salutation?: string;
        marital_status?: string;
        blood_group?: string;
        employment_type?: string;
        reports_to?: string;
        branch?: string;
        grade?: string;
        cell_number?: string;
        personal_email?: string;
        company_email?: string;
        current_address?: string;
        permanent_address?: string;
        person_to_be_contacted?: string;
        emergency_phone_number?: string;
        relation?: string;
        leave_approver?: string;
        bank_name?: string;
        bank_ac_no?: string;
        work_location?: string;
        [key: string]: any;
    };
    leave_balance: LeaveBalanceEntry[];
    attendance_summary: {
        period: string;
        present: number;
        absent: number;
        half_day: number;
        on_leave: number;
        work_from_home: number;
        total_recorded: number;
    };
    recent_activity: Array<{
        name: string;
        date: string;
        status: string;
        creation: string;
        type: "attendance" | "leave";
        [key: string]: any;
    }>;
}

export async function fetchEmployeeDetail(employeeId: string, date?: string): Promise<EmployeeDetail | null> {
    const params = new URLSearchParams({ employee_id: employeeId });
    if (date) params.append("date", date);

    try {
        const res = await fetch(`${BASE}/api/api/method/mytma.api.web_employee.get_detail?${params}`);
        if (!res.ok) return null;

        const json = await res.json();
        const payload = json.message || json;
        if (payload.status === "error") return null;
        const result: EmployeeDetail = payload.data || payload || null;

        // Enrich Employee data (date_of_joining, company_email, grade, salutation, etc.) from Frappe Desk DocType
        if (result && result.employee) {
            try {
                const docRes = await fetch(`${BASE}/api/api/resource/Employee/${encodeURIComponent(employeeId)}`);
                if (docRes.ok) {
                    const docJson = await docRes.json();
                    const doc = docJson.data || docJson;
                    if (doc) {
                        if (!result.employee.date_of_joining && doc.date_of_joining) result.employee.date_of_joining = doc.date_of_joining;
                        if (!result.employee.company_email && (doc.company_email || doc.prefered_email)) result.employee.company_email = doc.company_email || doc.prefered_email;
                        if (!result.employee.prefered_email && doc.prefered_email) result.employee.prefered_email = doc.prefered_email;
                        if (!result.employee.grade && doc.grade) result.employee.grade = doc.grade;
                        if (!result.employee.salutation && doc.salutation) result.employee.salutation = doc.salutation;
                        if (!result.employee.middle_name && doc.middle_name) result.employee.middle_name = doc.middle_name;
                        if (!result.employee.blood_group && doc.blood_group) result.employee.blood_group = doc.blood_group;
                        if (!result.employee.leave_approver && doc.leave_approver) result.employee.leave_approver = doc.leave_approver;
                        if (!result.employee.bank_name && doc.bank_name) result.employee.bank_name = doc.bank_name;
                        if (!result.employee.bank_ac_no && doc.bank_ac_no) result.employee.bank_ac_no = doc.bank_ac_no;
                        if (!result.employee.user_id && doc.user_id) result.employee.user_id = doc.user_id;
                    }
                } else {
                    // Fallback using frappe.client.get_value
                    const valRes = await fetch(`${BASE}/api/api/method/frappe.client.get_value?doctype=Employee&filters={"name":"${encodeURIComponent(employeeId)}"}&fieldname=["company_email","prefered_email","grade","date_of_joining","salutation","middle_name","blood_group","leave_approver","bank_name","bank_ac_no","user_id"]`);
                    if (valRes.ok) {
                        const valJson = await valRes.json();
                        const val = valJson.message || {};
                        if (!result.employee.date_of_joining && val.date_of_joining) result.employee.date_of_joining = val.date_of_joining;
                        if (!result.employee.company_email && (val.company_email || val.prefered_email)) result.employee.company_email = val.company_email || val.prefered_email;
                        if (!result.employee.prefered_email && val.prefered_email) result.employee.prefered_email = val.prefered_email;
                        if (!result.employee.grade && val.grade) result.employee.grade = val.grade;
                        if (!result.employee.salutation && val.salutation) result.employee.salutation = val.salutation;
                        if (!result.employee.middle_name && val.middle_name) result.employee.middle_name = val.middle_name;
                        if (!result.employee.blood_group && val.blood_group) result.employee.blood_group = val.blood_group;
                        if (!result.employee.leave_approver && val.leave_approver) result.employee.leave_approver = val.leave_approver;
                        if (!result.employee.bank_name && val.bank_name) result.employee.bank_name = val.bank_name;
                        if (!result.employee.bank_ac_no && val.bank_ac_no) result.employee.bank_ac_no = val.bank_ac_no;
                        if (!result.employee.user_id && val.user_id) result.employee.user_id = val.user_id;
                    }
                }
            } catch {
                // silent fallback if resource fetch fails
            }
        }

        return result;
    } catch (e) {
        console.error("fetchEmployeeDetail error:", e);
        return null;
    }
}

// ─── Attendance Types & API ──────────────────────────────────────────

export interface AttendanceRecord {
    name: string;
    employee: string;
    employee_name?: string;
    attendance_date: string;
    status: string;
    docstatus?: number; // 0 = Draft, 1 = Submitted, 2 = Cancelled
    submitted_by?: string | null;
    submitted_by_name?: string | null;
    submitted_at?: string | null;
    custom_correction_status?: "Pending" | "Approved" | "Rejected" | "Expired" | string | null;
    shift?: string;
    working_hours?: number;
    leave_type?: string;
    latitude?: number;
    longitude?: number;
    [key: string]: any;
}

export interface CreateAttendancePayload {
    employee: string;
    attendance_date?: string;
    status?: string;
    shift?: string;
    working_hours?: number;
    latitude?: number;
    longitude?: number;
    log_type?: "IN" | "OUT" | string;
    work_arrangement?: "WFO" | "WFA" | string;
    [key: string]: any;
}

export async function fetchAttendance(params?: {
    from_date?: string;
    to_date?: string;
    employee_id?: string;
    status?: string;
    docstatus?: number;
    limit?: number;
    offset?: number;
}): Promise<AttendanceRecord[]> {
    const qs = new URLSearchParams();
    if (params?.from_date) qs.append("from_date", params.from_date);
    if (params?.to_date) qs.append("to_date", params.to_date);
    if (params?.employee_id) qs.append("employee_id", params.employee_id);
    if (params?.status) qs.append("status", params.status);
    if (params?.docstatus !== undefined && params?.docstatus !== null) {
        qs.append("docstatus", String(params.docstatus));
    }
    qs.append("limit", String(params?.limit ?? 100));
    if (params?.offset) qs.append("offset", String(params.offset));

    const url = `${BASE}/api/api/method/mytma.api.web_attendance.list?${qs.toString()}`;
    const res = await fetch(url, { cache: 'no-store' });

    if (!res.ok) {
        throw new Error("Failed to fetch attendance");
    }

    const json = await res.json();
    const payload = json.message || json;
    const data = payload.data?.records || payload.records || payload.data || [];
    return Array.isArray(data) ? data : [];
}




export async function createAttendance(payload: CreateAttendancePayload): Promise<any> {
    const body = {
        employee_id: payload.employee || payload.employee_id || "",
        log_type: payload.log_type || (payload.status === "Absent" ? "OUT" : "IN"),
        lat: payload.latitude ?? payload.lat ?? null,
        lng: payload.longitude ?? payload.lng ?? null,
        work_arrangement: payload.work_arrangement || (payload.status === "Work From Home" || payload.status === "WFH" || payload.status === "WFA" ? "WFA" : "WFO"),
    };

    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_attendance.clock_in_out`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
        },
        body: JSON.stringify(body),
    });

    if (!res.ok) {
        const err = await res.json().catch(() => ({ message: "Gagal mencatat kehadiran" }));
        throw new Error(err.message?.message || err.message || "Gagal mencatat kehadiran");
    }

    const json = await res.json();
    if (json.message?.status === "error" || json.status === "error") {
        throw new Error(json.message?.message || json.message || "Gagal mencatat kehadiran");
    }
    return json.message || json;
}

export async function clockInOut(
    employee_id: string,
    log_type: "IN" | "OUT" = "IN",
    lat?: number | null,
    lng?: number | null,
    work_arrangement: "WFO" | "WFA" = "WFO"
): Promise<any> {
    return createAttendance({ employee: employee_id, log_type, latitude: lat || undefined, longitude: lng || undefined, work_arrangement });
}

export interface AttendanceSummary {
    date?: string;
    total_employee?: number;
    hadir?: number;
    terlambat?: number;
    cuti?: number;
    alpha?: number;
    [key: string]: any;
}

export async function fetchAttendanceSummary(date?: string): Promise<AttendanceSummary> {
    const url = `${BASE}/api/api/method/mytma.api.web_attendance.get_attendance_summary` + (date ? `?date=${encodeURIComponent(date)}` : "");
    const res = await fetch(url);
    if (!res.ok) {
        throw new Error("Failed to fetch attendance summary");
    }
    const json = await res.json();
    return json.message?.data || json.data || json.message || {};
}

// ─── Leave Types & API ───────────────────────────────────────────────

export interface LeaveType {
    name: string;
    leave_type_name?: string;
    disabled?: number | boolean;
    is_disabled?: number | boolean;
    approval_hierarchy?: "HR Only" | "Direct Manager > HR" | "Manager > Department Head > HR" | string;
    max_leaves_allowed?: number;
    applicable_after?: number;
    max_continuous_days_allowed?: number;
    is_carry_forward?: number | boolean;
    maximum_carry_forwarded_leaves?: number;
    expire_carry_forwarded_leaves_after_days?: number;
    expire_carry_forwarded_leaves?: number; // legacy alias
    is_lwp?: number | boolean;
    is_ppl?: number | boolean;
    fraction_of_daily_salary_per_leave?: number;
    is_optional_leave?: number | boolean;
    allow_negative?: number | boolean;
    allow_over_allocation?: number | boolean;
    include_holiday?: number | boolean;
    is_compensatory?: number | boolean;
    allow_encashment?: number | boolean;
    max_encashable_leaves?: number;
    non_encashable_leaves?: number;
    earning_component?: string | null;
    is_earned_leave?: number | boolean;
    earned_leave_frequency?: string;
    allocate_on_day?: string;
    rounding?: string;
    [key: string]: any;
}

export interface LeaveApplication {
    name: string;
    employee: string;
    employee_name?: string;
    leave_type: string;
    from_date: string;
    to_date: string;
    total_leave_days: number;
    status: string;
    docstatus?: number; // 0 = Open, 1 = Approved, 2 = Rejected/Cancelled
    record_docstatus?: number; // Docstatus asli dari database
    description?: string;
    posting_date?: string;
    [key: string]: any;
}

export interface CreateLeavePayload {
    employee: string;
    leave_type: string;
    from_date: string;
    to_date: string;
    description?: string;
    status?: string;
    [key: string]: any;
}

export async function fetchLeaveTypes(params?: { include_disabled?: number }): Promise<LeaveType[]> {
    const qs = params?.include_disabled !== undefined ? `?include_disabled=${params.include_disabled}` : "";
    const res = await fetch(
        `${BASE}/api/api/method/mytma.api.web_leave.types${qs}`
    );

    if (!res.ok) {
        throw new Error("Failed to fetch leave types");
    }

    const json = await res.json();
    const payload = json.message || json;
    return payload.data || payload || [];
}



export interface EmployeeLeaveBalance {
    employee: string;
    date: string;
    balances: LeaveBalanceEntry[];
}

export async function fetchLeaveBalance(employeeId: string, date?: string): Promise<EmployeeLeaveBalance | null> {
    const params = new URLSearchParams({ employee_id: employeeId });
    if (date) params.append("date", date);

    try {
        const res = await fetch(`${BASE}/api/api/method/mytma.api.web_leave.balance?${params}`);
        if (!res.ok) return null;

        const json = await res.json();
        const payload = json.message || json;
        return payload.data || payload || null;
    } catch (e) {
        console.error("fetchLeaveBalance error:", e);
        return null;
    }
}

export async function fetchAllLeaveBalances(employees: Employee[]): Promise<{ employee: Employee; balances: LeaveBalanceEntry[] }[]> {
    const results: { employee: Employee; balances: LeaveBalanceEntry[] }[] = [];

    // Fetch balances in parallel batches
    const promises = employees.map(async (emp) => {
        const data = await fetchLeaveBalance(emp.name);
        return { employee: emp, balances: data?.balances || [] };
    });

    const settled = await Promise.allSettled(promises);
    for (const result of settled) {
        if (result.status === "fulfilled" && result.value.balances.length > 0) {
            results.push(result.value);
        }
    }

    return results;
}

export async function fetchLeaveApplications(params?: {
    pageIndex?: number;
    pageSize?: number;
    status?: string;
    search?: string;
    employee?: string;
    employee_id?: string;
}): Promise<{ data: LeaveApplication[]; total: number }> {
    const { pageIndex = 0, pageSize = 10, status, search, employee, employee_id } = params || {};

    let queryParams = new URLSearchParams({
        limit: pageSize.toString(),
        offset: (pageIndex * pageSize).toString(),
    });

    const emp = employee_id || employee;
    if (emp) {
        queryParams.append("employee_id", emp);
        queryParams.append("employee", emp);
    }

    if (status === "pending") {
        queryParams.append("status", "Open");
    } else if (status && status !== "all") {
        const statusMap: Record<string, string> = {
            approved: "Approved",
            rejected: "Rejected",
        };
        if (statusMap[status]) {
            queryParams.append("status", statusMap[status]);
        }
    }

    const url = `${BASE}/api/api/method/mytma.api.web_leave.list?${queryParams.toString()}`;

    try {
        const res = await fetch(url);
        if (!res.ok) {
            console.error("fetchLeaveApplications returned not ok:", res.status, res.statusText);
            return { data: [], total: 0 };
        }

        const json = await res.json();
        const payload = json.message || json;
        const data = payload.data?.records || payload.records || [];
        const total = payload.data?.total ?? payload.total ?? data.length;

        return { data, total };
    } catch (e) {
        console.error("fetchLeaveApplications error:", e);
        return { data: [], total: 0 };
    }
}


export async function createLeaveApplication(payload: CreateLeavePayload): Promise<any> {
    const apiPayload = {
        employee_id: payload.employee,
        ...payload
    };
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_leave.create`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
        },
        body: JSON.stringify(apiPayload),
    });

    if (!res.ok) {
        const err = await res.json().catch(() => ({ message: "Gagal mengajukan cuti" }));
        throw new Error(err.message || "Gagal mengajukan cuti");
    }

    const json = await res.json();

    // Frappe custom API might return 200 OK but with status: "error"
    const payloadData = json.message || json;
    if (payloadData.status === "error") {
        throw new Error(payloadData.message || "Gagal mengajukan cuti (Backend Error)");
    }

    return payloadData;
}

export async function fetchPendingLeaves(): Promise<LeaveApplication[]> {
    try {
        const res = await fetch(`${BASE}/api/api/method/mytma.api.web_leave.list_pending`);
        if (!res.ok) return [];
        const json = await res.json();
        const payload = json.message || json;
        return payload.data || payload || [];
    } catch (e) {
        return [];
    }
}

export async function updateLeaveStatus(
    leaveName: string,
    action: "Approved" | "Rejected" | "approve" | "reject",
    remarks?: string
): Promise<any> {
    const actionVal = action === "Approved" ? "approve" : action === "Rejected" ? "reject" : action;
    const res = await fetch(
        `${BASE}/api/api/method/mytma.api.web_leave.process`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Accept: "application/json",
            },
            body: JSON.stringify({
                leave_id: leaveName,
                action: actionVal,
                remarks: remarks || undefined,
            }),
        }
    );

    if (!res.ok) {
        const err = await res.json().catch(() => ({ message: "Gagal memproses cuti" }));
        throw new Error(err.message?.message || err.message || "Gagal memproses cuti");
    }

    const json = await res.json();
    if (json.message?.status === "error" || json.status === "error") {
        throw new Error(json.message?.message || json.message || "Gagal memproses cuti");
    }

    return json.message || json;
}

// ─── Count/Stats APIs ────────────────────────────────────────────────

export async function fetchLeaveStats(): Promise<{
    total: number;
    approved: number;
    open: number;
    rejected: number;
}> {
    try {
        const res = await fetch(`${BASE}/api/api/method/mytma.api.web_leave.summary`);
        let data: any = null;
        if (res.ok) {
            const json = await res.json();
            const payload = json.message || json;
            data = payload.data || payload;
        }
        
        // If the summary endpoint actually works and returns data
        if (data && typeof data === "object") {
            const approved = Number(data.approved) || 0;
            const open = Number(data.pending) || 0;
            const rejected = Number(data.rejected) || 0;
            const sum = approved + open + rejected;

            return {
                total: sum > 0 ? sum : (Number(data.total) || 0),
                approved,
                open,
                rejected,
            };
        }

        // Fallback: Calculate manually from all leave applications
        const allLeaves = await fetchLeaveApplications({ pageIndex: 0, pageSize: 9999 });
        const apps = allLeaves.data || [];
        const approved = apps.filter((a: any) => a.status === "Approved").length;
        const open = apps.filter((a: any) => a.status === "Open" || a.status === "Menunggu").length;
        const rejected = apps.filter((a: any) => a.status === "Rejected").length;
        return {
            total: approved + open + rejected,
            approved,
            open,
            rejected,
        };
    } catch (e) {
        return { total: 0, approved: 0, open: 0, rejected: 0 };
    }
}

export async function fetchEmployeeCount(): Promise<{
    total: number;
    active: number;
    inactive: number;
}> {
    try {
        const employees = await fetchEmployees();
        const active = employees.filter(e => e.status === "Active" || e.status === "Aktif").length;

        return {
            total: employees.length,
            active: active,
            inactive: employees.length - active,
        };
    } catch (error) {
        console.error("Failed to fetch employee count:", error);
        return {
            total: 0,
            active: 0,
            inactive: 0,
        };
    }
}

// ─── Extended Attendance APIs (Shifts, Assignments, Corrections) ─────

export async function fetchEmployeeCheckins(params?: { employee?: string; employee_id?: string; date?: string; from_date?: string; to_date?: string }): Promise<any[]> {
    const qs = new URLSearchParams();
    const empId = params?.employee_id || params?.employee;
    if (empId) qs.append("employee_id", empId);
    if (params?.from_date) qs.append("from_date", params.from_date);
    else if (params?.date) qs.append("from_date", params.date);
    if (params?.to_date) qs.append("to_date", params.to_date);
    else if (params?.date) qs.append("to_date", params.date);
    qs.append("limit", "1000");

    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_shift.fetch_checkins?${qs.toString()}`);
    if (!res.ok) return [];
    const json = await res.json();
    const payload = json.message || json;
    const data = payload.data?.records || payload.records || payload.data || [];
    return Array.isArray(data) ? data : [];
}

/** @deprecated Gunakan clockInOut() sebagai gantinya */
export async function createEmployeeCheckin(payload: any): Promise<any> {
    return clockInOut(
        payload.employee || payload.employee_id,
        payload.log_type || "IN",
        payload.latitude ?? payload.lat ?? null,
        payload.longitude ?? payload.lng ?? null,
        payload.work_arrangement || "WFO"
    );
}

export async function fetchShifts(): Promise<any[]> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_shift.types`);
    if (!res.ok) return [];
    const json = await res.json();
    const payload = json.message || json;
    return payload.data || payload || [];
}

/** @deprecated Gunakan createShiftType() */
export async function createShift(payload: any): Promise<any> {
    return createShiftType(payload);
}

/** @deprecated Gunakan updateShiftType() */
export async function updateShift(name: string, payload: any): Promise<any> {
    return updateShiftType({ name, ...payload });
}

/** @deprecated Gunakan deleteShiftType() */
export async function deleteShift(name: string): Promise<any> {
    return deleteShiftType(name);
}

export async function fetchShiftAssignments(params?: {
    employee_id?: string;
    from_date?: string;
    to_date?: string;
}): Promise<any[]> {
    const urlParams = new URLSearchParams();
    if (params?.employee_id) urlParams.append("employee_id", params.employee_id);
    if (params?.from_date) urlParams.append("from_date", params.from_date);
    if (params?.to_date) urlParams.append("to_date", params.to_date);

    const qs = urlParams.toString();
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_shift.schedule${qs ? `?${qs}` : ""}`);
    if (!res.ok) return [];
    const json = await res.json();
    const payload = json.message || json;
    return payload.data || payload || [];
}

export async function createShiftAssignment(payload: {
    employee_id: string;
    shift_type: string;
    start_date: string;
    end_date?: string;
}): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_shift.assign`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Gagal membuat penugasan shift");
    }
    const json = await res.json();
    const result = json.message || json;
    if (result.status === "error") throw new Error(result.message || "Gagal membuat penugasan shift");
    return result;
}

export async function deleteShiftAssignment(name: string): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_shift.delete_assignment`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ name })
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || err.exc || err._server_messages || "Gagal membatalkan penugasan shift");
    }
    const json = await res.json();
    const result = json.message || json;
    if (result.status === "error") throw new Error(result.message || "Gagal membatalkan penugasan shift");
    return result;
}

export async function fetchDashboardSummary(): Promise<any> {
    try {
        const todayStr = new Date().toISOString().split("T")[0];
        const [empCount, attSummaryRaw, inbox, todayAttendance] = await Promise.all([
            fetchEmployeeCount().catch(() => ({ total: 0, active: 0, inactive: 0 })),
            fetchAttendanceSummary().catch(() => ({ hadir: 0, terlambat: 0, alpha: 0, cuti: 0 })),
            fetchApprovalInbox().catch(() => ({ items: [], total: 0 })),
            fetchAttendance({ from_date: todayStr, to_date: todayStr, limit: 1000 }).catch(() => ([]))
        ]);

        const items = inbox.items || [];
        const pending_approval = items.length;
        const pending_leave = items.filter((i: any) => i.category === "leave").length;
        const pending_correction = items.filter((i: any) => i.category === "attendance_request").length;

        // Tally from actual list because summary API might not count web submissions
        let hadir = 0;
        let terlambat = 0; // Keeping 0 for now as 'Late' status might not be explicitly 'Present'
        let alpha = 0;
        let cuti = 0;

        if (todayAttendance && todayAttendance.length > 0) {
            todayAttendance.forEach((a: any) => {
                const status = a.status || "";
                if (status === "Present" || status === "Work From Home" || status === "WFA" || status === "WFH" || status === "Half Day") {
                    hadir++;
                } else if (status === "Absent") {
                    alpha++;
                } else if (status === "On Leave") {
                    cuti++;
                }
            });
        }

        // Merge raw summary and manual count (take the max)
        const attSummary = {
            hadir: Math.max(attSummaryRaw.hadir || 0, hadir),
            terlambat: Math.max(attSummaryRaw.terlambat || 0, terlambat),
            alpha: Math.max(attSummaryRaw.alpha || 0, alpha),
            cuti: Math.max(attSummaryRaw.cuti || 0, cuti)
        };

        return {
            employees: empCount.active,
            present_today: attSummary.hadir + attSummary.terlambat,
            on_leave_today: attSummary.cuti,
            pending_approval: pending_approval,
            pending_approval_breakdown: {
                leave: pending_leave,
                attendance_correction: pending_correction
            },
            attendance_summary: attSummary
        };
    } catch (e) {
        console.error("Dashboard summary aggregation error", e);
        throw e;
    }
}

function extractApiErrorMessage(json: any, fallback: string): string {
    if (!json) return fallback;
    const result = json.message || json;
    if (typeof result === "string" && result.trim()) return result;
    if (typeof result?.message === "string" && result.message.trim()) return result.message;
    if (typeof result?.message?.message === "string" && result.message.message.trim()) return result.message.message;
    if (typeof result?.error === "string" && result.error.trim()) return result.error;
    if (typeof json?.message === "string" && json.message.trim()) return json.message;
    if (json?._server_messages) {
        try {
            const msgs = JSON.parse(json._server_messages);
            if (Array.isArray(msgs) && msgs.length > 0) {
                const first = JSON.parse(msgs[0]);
                if (first?.message) return first.message;
            }
        } catch {}
    }
    return fallback;
}

export async function fetchAttendanceRequests(params?: {
    status?: "pending" | "approved" | "rejected" | "all" | string;
    from_date?: string;
    to_date?: string;
    limit?: number;
    offset?: number;
}): Promise<{
    records: any[];
    total: number;
    limit?: number;
    offset?: number;
    correction_deadline?: string;
    window_open?: boolean;
}> {
    const qs = new URLSearchParams();
    if (params?.status) qs.append("status", params.status);
    if (params?.from_date) qs.append("from_date", params.from_date);
    if (params?.to_date) qs.append("to_date", params.to_date);
    if (params?.limit) qs.append("limit", String(params.limit));
    if (params?.offset) qs.append("offset", String(params.offset));

    const url = `${BASE}/api/api/method/mytma.api.web_attendance_request.list_requests?${qs.toString()}`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) {
        return { records: [], total: 0 };
    }
    const json = await res.json().catch(() => ({}));
    const payload = json.message || json;
    const data = payload?.data || payload || {};
    const records = Array.isArray(data.records) ? data.records : (Array.isArray(data) ? data : []);
    const total = typeof data.total === "number" ? data.total : records.length;

    return {
        records,
        total,
        limit: data.limit,
        offset: data.offset,
        correction_deadline: payload?.correction_deadline || data.correction_deadline,
        window_open: payload?.window_open ?? data.window_open,
    };
}

export async function fetchAttendanceCorrections(params?: {
    status?: "pending" | "approved" | "rejected" | "all" | string;
    from_date?: string;
    to_date?: string;
}): Promise<any[]> {
    // If status filter or date filter is specified, use list_requests
    if (params?.status || params?.from_date || params?.to_date) {
        const res = await fetchAttendanceRequests({
            status: params?.status || "pending",
            from_date: params?.from_date,
            to_date: params?.to_date,
            limit: 200,
        });
        const list = [...res.records];
        if (res.correction_deadline !== undefined) (list as any).correction_deadline = res.correction_deadline;
        if (res.window_open !== undefined) (list as any).window_open = res.window_open;
        return list;
    }

    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_attendance_request.list_pending`);
    if (!res.ok) return [];
    const json = await res.json().catch(() => ({}));
    const payload = json.message || json;
    const rawList = payload?.data?.records || payload?.records || payload?.data || (Array.isArray(payload) ? payload : []);
    const list = Array.isArray(rawList) ? [...rawList] : [];

    // Attach metadata from response if present
    const deadline = payload?.correction_deadline || payload?.data?.correction_deadline;
    const windowOpen = payload?.window_open ?? payload?.data?.window_open;
    if (deadline !== undefined) (list as any).correction_deadline = deadline;
    if (windowOpen !== undefined) (list as any).window_open = windowOpen;

    return list;
}

export async function createAttendanceCorrection(payload: any): Promise<any> {
    const startDate = new Date(payload.from_date || payload.attendance_date);
    const endDate = payload.to_date ? new Date(payload.to_date) : startDate;
    const results = [];

    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
        const dateStr = d.toISOString().split("T")[0];
        const body: Record<string, any> = {
            employee: payload.employee,
            attendance_date: dateStr,
            status: payload.status || "Present",
            custom_attendance_type: payload.custom_attendance_type || "WFO",
            custom_reason: payload.reason || payload.custom_reason,
        };

        if (payload.new_check_in) {
            body.new_check_in = payload.new_check_in;
            body.in_time = payload.new_check_in.length === 5 ? `${dateStr} ${payload.new_check_in}:00` : payload.new_check_in;
        }
        if (payload.new_check_out) {
            body.new_check_out = payload.new_check_out;
            body.out_time = payload.new_check_out.length === 5 ? `${dateStr} ${payload.new_check_out}:00` : payload.new_check_out;
        }
        if (payload.work_location || payload.location) {
            body.work_location = payload.work_location || payload.location;
        }

        const res = await fetch(`${BASE}/api/api/method/mytma.api.web_attendance_request.create`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify(body),
        });

        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
            throw new Error(extractApiErrorMessage(json, `Gagal membuat request kehadiran untuk ${dateStr}`));
        }

        const responseData = json.message || json;
        if (responseData.status === "error" || responseData.success === false) {
            throw new Error(extractApiErrorMessage(json, `Gagal membuat request kehadiran untuk ${dateStr}`));
        }
        results.push(responseData);
    }
    return results.length === 1 ? results[0] : results;
}

export async function bulkSubmitAttendance(payload: {
    from_date: string;
    to_date: string;
    employee_ids?: string[];
    dry_run?: number | boolean;
    force?: number | boolean;
}): Promise<{
    success: boolean;
    submitted_count: number;
    message?: string;
    data?: {
        from_date?: string;
        to_date?: string;
        submitted_until?: string;
        dry_run?: boolean;
        total_draft?: number;
        submitted?: number;
        correction_deadline?: string;
        forced?: boolean;
        window_open?: boolean;
        skipped_pending?: any[];
        failed?: any[];
        [key: string]: any;
    };
}> {
    const body: Record<string, any> = {
        from_date: payload.from_date,
        to_date: payload.to_date,
    };
    if (payload.employee_ids && payload.employee_ids.length > 0) {
        body.employee_ids = payload.employee_ids;
    }
    if (payload.dry_run !== undefined) {
        body.dry_run = payload.dry_run ? 1 : 0;
    }
    if (payload.force !== undefined) {
        body.force = payload.force ? 1 : 0;
    }

    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_attendance.bulk_submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(body),
    });

    const json = await res.json().catch(() => ({}));
    console.log("[bulk_submit] payload:", JSON.stringify(body));
    console.log("[bulk_submit] raw response:", JSON.stringify(json, null, 2));

    if (!res.ok) {
        throw new Error(extractApiErrorMessage(json, "Gagal men-submit kehadiran periode"));
    }

    // Frappe wraps return value in { message: <return_value> }.
    // But BE docs say bulk_submit also puts success/submitted_count at top level,
    // meaning they could be at json level OR json.message level.
    const inner = json.message;
    const innerObj = (typeof inner === "object" && inner !== null) ? inner : {};

    // Check for error
    if (innerObj.status === "error" || innerObj.success === false || json.status === "error") {
        throw new Error(extractApiErrorMessage(json, "Gagal men-submit kehadiran periode"));
    }

    // Extract submitted_count: check json.message level first, then json level
    const submitted_count =
        typeof innerObj.submitted_count === "number" ? innerObj.submitted_count
        : typeof json.submitted_count === "number" ? json.submitted_count
        : Number(innerObj.submitted_count ?? json.submitted_count) || 0;

    // Extract data: check json.message.data first, then json.data
    const data = innerObj.data || json.data || {};

    // Extract success flag
    const success = innerObj.success ?? json.success ?? true;

    // Extract human-readable message
    const msg = typeof innerObj.message === "string" ? innerObj.message
        : typeof inner === "string" ? inner
        : typeof json.message === "string" ? json.message
        : undefined;

    console.log("[bulk_submit] parsed:", { submitted_count, success, data, msg });

    return { success, submitted_count, message: msg, data };
}

export async function processAttendanceCorrection(
    name: string,
    action: "Approve" | "Reject" | "approve" | "reject",
    remarks?: string
): Promise<any> {
    const actionVal = action.toLowerCase() === "approve" ? "approve" : "reject";
    const body: Record<string, any> = { name, action: actionVal };
    if (remarks) body.remarks = remarks;

    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_attendance_request.process`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
        throw new Error(extractApiErrorMessage(json, "Gagal memproses request kehadiran"));
    }
    const result = json.message || json;
    if (result.status === "error" || result.success === false) {
        throw new Error(extractApiErrorMessage(json, "Gagal memproses request kehadiran"));
    }
    return result.data || result;
}

export async function deleteAttendanceCorrection(name: string): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_attendance.delete`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ name }),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Gagal menghapus/membatalkan record kehadiran");
    }
    const json = await res.json();
    const result = json.message || json;
    if (result.status === "error") throw new Error(result.message || "Gagal menghapus/membatalkan record kehadiran");
    return result;
}

// ─── Leave Allocation APIs ───────────────────────────────────────────

export async function fetchLeaveAllocations(params?: {
    employee_id?: string;
    leave_type?: string;
    from_date?: string;
    to_date?: string;
    limit?: number;
    offset?: number;
}): Promise<{ data: any[]; total: number; limit?: number; offset?: number }> {
    const urlParams = new URLSearchParams();
    if (params) {
        if (params.employee_id) {
            urlParams.append("employee_id", params.employee_id);
            urlParams.append("employee", params.employee_id);
        }
        if (params.leave_type) urlParams.append("leave_type", params.leave_type);
        if (params.from_date) urlParams.append("from_date", params.from_date);
        if (params.to_date) urlParams.append("to_date", params.to_date);
        if (params.limit !== undefined) urlParams.append("limit", params.limit.toString());
        if (params.offset !== undefined) urlParams.append("offset", params.offset.toString());
    }

    const qs = urlParams.toString();
    const url = `${BASE}/api/api/method/mytma.api.web_leave.allocations${qs ? `?${qs}` : ''}`;

    try {
        const res = await fetch(url);
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            let errMsg = "Gagal mengambil daftar alokasi cuti";
            if (err.message && typeof err.message === "string") errMsg = err.message;
            else if (err.message?.message) errMsg = err.message.message;
            console.error("fetchLeaveAllocations error:", errMsg);
            return { data: [], total: 0 };
        }

        const json = await res.json();
        const payload = json.message || json;
        if (payload?.status === "error") {
            console.error("fetchLeaveAllocations error:", payload.message);
            return { data: [], total: 0 };
        }
        const responseData = payload.data || payload;

        let data: any[] = [];
        let total = 0;

        if (responseData && Array.isArray(responseData.records)) {
            data = responseData.records;
            total = responseData.total ?? data.length;
        } else if (Array.isArray(responseData)) {
            data = responseData;
            total = data.length;
        }

        return { 
            data, 
            total,
            limit: responseData?.limit,
            offset: responseData?.offset
        };
    } catch (e) {
        console.error("fetchLeaveAllocations error:", e);
        return { data: [], total: 0 };
    }
}

export async function createLeaveAllocation(payload: {
    employee_id: string;
    leave_type: string;
    from_date: string;
    to_date: string;
    new_leaves_allocated: number;
    carry_forward?: number | boolean;
    // Parameter di bawah tidak dipakai oleh backend sesuai revisi Okt 2026, tapi dipertahankan untuk backward compatibility
    carry_forwarded_leaves_count?: number;
    carry_forward_expiry_date?: string;
}): Promise<{
    name?: string;
    employee?: string;
    leave_type?: string;
    from_date?: string;
    to_date?: string;
    new_leaves_allocated?: number;
    total_leaves_allocated?: number;
    carry_forward?: number;
    unused_leaves?: number;
    [key: string]: any;
}> {
    const body: Record<string, any> = {
        employee_id: payload.employee_id,
        leave_type: payload.leave_type,
        from_date: payload.from_date,
        to_date: payload.to_date,
        new_leaves_allocated: payload.new_leaves_allocated,
        carry_forward: payload.carry_forward ? 1 : 0,
    };

    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_leave.create_allocation`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => ({}));
    const result = json.message || json;

    if (!res.ok) {
        throw new Error(extractApiErrorMessage(json, "Gagal membuat alokasi cuti"));
    }

    if (result.status === "error" || result.success === false) {
        throw new Error(extractApiErrorMessage(json, "Gagal membuat alokasi cuti"));
    }
    return result.data || result;
}

export interface UpdateLeaveAllocationPayload {
    name: string;
    new_leaves_allocated?: number;
    from_date?: string;
    to_date?: string;
    carry_forward?: number;
    remarks?: string;
}

export async function updateLeaveAllocation(payload: UpdateLeaveAllocationPayload): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_leave.update_allocation`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    const result = json.message || json;

    if (!res.ok) {
        let errMsg = "Gagal memperbarui alokasi cuti";
        if (result?.message && typeof result.message === "string") {
            errMsg = result.message;
        } else if (result?.message?.message && typeof result.message.message === "string") {
            errMsg = result.message.message;
        } else if (json._server_messages) {
            try {
                const msgs = JSON.parse(json._server_messages);
                const first = JSON.parse(msgs[0]);
                errMsg = first.message || errMsg;
            } catch (e) { /* fallback */ }
        }
        throw new Error(errMsg);
    }

    if (result.status === "error") throw new Error(result.message || "Gagal memperbarui alokasi cuti");
    return result;
}

export async function deleteLeaveAllocation(name: string): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_leave.delete_allocation`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ name }),
    });
    const json = await res.json().catch(() => ({}));
    const result = json.message || json;

    if (!res.ok) {
        let errMsg = "Gagal menghapus alokasi cuti";
        if (result?.message && typeof result.message === "string") {
            errMsg = result.message;
        } else if (result?.message?.message && typeof result.message.message === "string") {
            errMsg = result.message.message;
        } else if (json._server_messages) {
            try {
                const msgs = JSON.parse(json._server_messages);
                const first = JSON.parse(msgs[0]);
                errMsg = first.message || errMsg;
            } catch (e) { /* fallback */ }
        }
        throw new Error(errMsg);
    }

    if (result.status === "error") throw new Error(result.message || "Gagal menghapus alokasi cuti");
    return result;
}

// ─── Shift Location / Work Location APIs (Custom Endpoints) ─────────

export interface ShiftLocation {
    name?: string;
    location_name: string;
    latitude?: number | string;
    longitude?: number | string;
    checkin_radius?: number | string;
    custom_disabled?: number | boolean;
    [key: string]: any;
}

export async function fetchShiftLocations(includeDisabled?: boolean): Promise<ShiftLocation[]> {
    const params = includeDisabled ? "?include_disabled=1" : "";
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_shift.locations${params}`);
    if (!res.ok) return [];
    const json = await res.json();
    const payload = json.message || json;
    const list = payload.data || (Array.isArray(payload) ? payload : []);
    return Array.isArray(list) ? list : (Array.isArray(list?.records) ? list.records : []);
}

export async function createShiftLocation(payload: {
    location_name: string;
    latitude: number;
    longitude: number;
    checkin_radius?: number;
}): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_shift.create_location`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        const errorMsg = typeof err.message === "object" ? (err.message?.message || JSON.stringify(err.message)) : (err.message || "Gagal membuat lokasi kerja");
        throw new Error(errorMsg);
    }
    const json = await res.json();
    const result = json.message || json;
    if (result.status === "error") {
        const errorMsg = typeof result.message === "object" ? (result.message?.message || JSON.stringify(result.message)) : (result.message || "Gagal membuat lokasi kerja");
        throw new Error(errorMsg);
    }
    return result;
}

export async function updateShiftLocation(payload: {
    name: string;
    location_name?: string;
    latitude?: number;
    longitude?: number;
    checkin_radius?: number;
}): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_shift.update_location`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        const errorMsg = typeof err.message === "object" ? (err.message?.message || JSON.stringify(err.message)) : (err.message || "Gagal mengupdate lokasi kerja");
        throw new Error(errorMsg);
    }
    const json = await res.json();
    const result = json.message || json;
    if (result.status === "error") {
        const errorMsg = typeof result.message === "object" ? (result.message?.message || JSON.stringify(result.message)) : (result.message || "Gagal mengupdate lokasi kerja");
        throw new Error(errorMsg);
    }
    return result;
}

export async function deleteShiftLocation(name: string): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_shift.delete_location`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ name }),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        const errorMsg = typeof err.message === "object" ? (err.message?.message || JSON.stringify(err.message)) : (err.message || "Gagal menonaktifkan lokasi kerja");
        throw new Error(errorMsg);
    }
    const json = await res.json();
    const result = json.message || json;
    if (result.status === "error") {
        const errorMsg = typeof result.message === "object" ? (result.message?.message || JSON.stringify(result.message)) : (result.message || "Gagal menonaktifkan lokasi kerja");
        throw new Error(errorMsg);
    }
    return result;
}

// ─── Shift Schedule APIs ──────────────────────────────────────────────

export async function fetchShiftSchedules(): Promise<any[]> {
    // If 'Shift Schedule' Doctype doesn't exist natively, this will simulate it or fetch if it exists.
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_shift.schedule`);
    if (!res.ok) return []; // Fallback empty if Doctype doesn't exist
    const json = await res.json();
    return json.data || [];
}

// Catatan: Shift Schedule tidak memiliki doctype sendiri. 
// Untuk membuat jadwal, gunakan createShiftAssignment().
// Untuk membatalkan jadwal, gunakan deleteShiftAssignment().

// ─── Leave Settings APIs ─────────────────────────────────────────────

export async function fetchLeaveSettings(): Promise<any> {
    // Simulasi pengambilan pengaturan kebijakan cuti (karena Frappe HR Settings lebih kompleks)
    // Di aplikasi produksi, ini bisa mengambil dari Single Doctype "HR Settings" atau "Leave Policy"
    try {
        const res = await fetch(`${BASE}/api/api/resource/HR Settings`);
        if (res.ok) {
            const json = await res.json();
            return json.data;
        }
    } catch {
        // Fallback ke default jika tidak ada
    }

    // Default fallback values
    return {
        annual_leave_activation_months: 12,
        annual_leave_default_days: 12,
        pro_rata_first_year: true,
        sick_leave_requires_attachment: true,
        sick_leave_max_days_without_attachment: 1
    };
}

export async function updateLeaveSettings(payload: any): Promise<any> {
    const res = await fetch(`${BASE}/api/api/resource/HR Settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err._server_messages || err.message || "Gagal menyimpan pengaturan. Pastikan Anda memiliki akses HR.");
    }
    return res.json();
}


// ─── Leave Type CRUD (Real API) ─────────────────────────────────────

export async function createLeaveType(payload: any): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_leave.create_type`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Gagal membuat Leave Type");
    }
    const json = await res.json();
    const result = json.message || json;
    if (result.status === "error") throw new Error(result.message || "Gagal membuat Leave Type");
    return result;
}

export async function updateLeaveType(name: string, payload: any): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_leave.update_type`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ name, ...payload }),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Gagal mengupdate Leave Type");
    }
    const json = await res.json();
    const result = json.message || json;
    if (result.status === "error") throw new Error(result.message || "Gagal mengupdate Leave Type");
    return result;
}

export async function deleteLeaveType(name: string): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_leave.delete_type`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ name }),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Gagal menonaktifkan Leave Type");
    }
    const json = await res.json();
    const result = json.message || json;
    if (result.status === "error") throw new Error(result.message || "Gagal menonaktifkan Leave Type");
    return result;
}

// ─── Shift Type (Attendance Policy) ────────────────────────────────────────────

export interface ShiftType {
    name: string;
    start_time?: string;
    end_time?: string;
    disabled?: number | boolean;
    holiday_list?: string;
    color?: string;
    enable_auto_attendance?: number;
    late_entry_grace_period?: number;
    early_exit_grace_period?: number;
    has_break?: number;
    break_start_time?: string;
    break_end_time?: string;
    custom_has_break?: number;
    custom_break_start_time?: string;
    custom_break_end_time?: string;
    [key: string]: any;
}

export async function fetchShiftTypes(includeDisabled?: boolean): Promise<ShiftType[]> {
    const params = includeDisabled ? "?include_disabled=1" : "";
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_shift.types${params}`);
    if (!res.ok) return [];
    const json = await res.json();
    const payload = json.message || json;
    const list = payload.data || (Array.isArray(payload) ? payload : []);
    return Array.isArray(list) ? list : (Array.isArray(list?.records) ? list.records : []);
}

export async function getShiftTypeDetail(name: string): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_shift.type_detail?name=${encodeURIComponent(name)}`);
    if (!res.ok) throw new Error("Failed to fetch shift type detail");
    const json = await res.json();
    return json.data || json.message?.data || null;
}

export async function createShiftType(payload: any): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_shift.create_type`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        const errorMsg = typeof err.message === "object" ? (err.message?.message || JSON.stringify(err.message)) : (err.message || "Gagal membuat Shift Type");
        throw new Error(errorMsg);
    }
    const json = await res.json();
    const result = json.message || json;
    if (result.status === "error") {
        const errorMsg = typeof result.message === "object" ? (result.message?.message || JSON.stringify(result.message)) : (result.message || "Gagal membuat Shift Type");
        throw new Error(errorMsg);
    }
    return result;
}

export async function updateShiftType(payload: any): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_shift.update_type`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        const errorMsg = typeof err.message === "object" ? (err.message?.message || JSON.stringify(err.message)) : (err.message || "Gagal mengupdate Shift Type");
        throw new Error(errorMsg);
    }
    const json = await res.json();
    const result = json.message || json;
    if (result.status === "error") {
        const errorMsg = typeof result.message === "object" ? (result.message?.message || JSON.stringify(result.message)) : (result.message || "Gagal mengupdate Shift Type");
        throw new Error(errorMsg);
    }
    return result;
}

export async function deleteShiftType(name: string): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_shift.delete_type`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ name }),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        const errorMsg = typeof err.message === "object" ? (err.message?.message || JSON.stringify(err.message)) : (err.message || "Gagal menghapus Shift Type");
        throw new Error(errorMsg);
    }
    const json = await res.json();
    const result = json.message || json;
    if (result.status === "error") {
        const errorMsg = typeof result.message === "object" ? (result.message?.message || JSON.stringify(result.message)) : (result.message || "Gagal menghapus Shift Type");
        throw new Error(errorMsg);
    }
    return result;
}

// ─── Leave Policy Assignment ────────────────────────────────────────────

export async function fetchLeavePolicyAssignments(params: { employee_id?: string; leave_policy?: string; limit?: number; offset?: number } = {}): Promise<any[]> {
    const urlParams = new URLSearchParams();
    if (params.employee_id) urlParams.append("employee_id", params.employee_id);
    if (params.leave_policy) urlParams.append("leave_policy", params.leave_policy);
    if (params.limit) urlParams.append("limit", params.limit.toString());
    if (params.offset) urlParams.append("offset", params.offset.toString());

    const qs = urlParams.toString();
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_leave.policy_assignments${qs ? `?${qs}` : ''}`);
    if (!res.ok) throw new Error("Failed to fetch leave policy assignments");
    const json = await res.json();
    const payload = json.message || json;
    return Array.isArray(payload) ? payload : (payload?.data || []);
}

export async function assignLeavePolicy(payload: { employee_ids: string; leave_policy: string; effective_from: string; effective_to: string; carry_forward?: number; assignment_based_on?: string; leave_period?: string }): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_leave.assign_policy`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Gagal meng-assign Leave Policy");
    }
    return res.json();
}

export async function unassignLeavePolicy(name: string): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_leave.unassign_policy`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ name }),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Gagal melakukan unassign Leave Policy");
    }
    return res.json();
}

export async function fetchLeaveCalendar(params: { month?: string; from_date?: string; to_date?: string; department?: string; employee_id?: string } = {}): Promise<any> {
    const urlParams = new URLSearchParams();
    if (params.month) urlParams.append("month", params.month);
    if (params.from_date) urlParams.append("from_date", params.from_date);
    if (params.to_date) urlParams.append("to_date", params.to_date);
    if (params.department) urlParams.append("department", params.department);
    if (params.employee_id) urlParams.append("employee_id", params.employee_id);

    const qs = urlParams.toString();
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_leave.calendar${qs ? `?${qs}` : ''}`);
    if (!res.ok) throw new Error("Failed to fetch leave calendar");
    const json = await res.json();
    return json.data || json.message?.data || [];
}

// ─── Leave Policy CRUD (Real API) ──────────────────────────────────

export async function fetchLeavePolicies(params?: { include_disabled?: number }): Promise<any[]> {
    const urlParams = new URLSearchParams();
    if (params?.include_disabled) urlParams.append("include_disabled", "1");
    const qs = urlParams.toString();
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_leave.policies${qs ? `?${qs}` : ""}`);
    if (!res.ok) return [];
    const json = await res.json();
    const payload = json.message || json;
    return payload.data || payload || [];
}

export async function fetchLeavePolicyDetail(name: string): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_leave.policy_detail?name=${encodeURIComponent(name)}`);
    if (!res.ok) throw new Error("Gagal mengambil detail Leave Policy");
    const json = await res.json();
    const payload = json.message || json;
    return payload.data || payload || null;
}

export async function createLeavePolicy(payload: {
    title: string;
    leave_policy_details: string; // JSON string array
}): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_leave.create_policy`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Gagal membuat Leave Policy");
    }
    const json = await res.json();
    const result = json.message || json;
    if (result.status === "error") throw new Error(result.message || "Gagal membuat Leave Policy");
    return result;
}

export async function updateLeavePolicy(name: string, payload: any): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_leave.update_policy`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ name, ...payload }),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Gagal mengupdate Leave Policy");
    }
    const json = await res.json();
    const result = json.message || json;
    if (result.status === "error") throw new Error(result.message || "Gagal mengupdate Leave Policy");
    return result;
}

export async function deleteLeavePolicy(name: string): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_leave.delete_policy`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ name }),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Gagal menonaktifkan Leave Policy");
    }
    const json = await res.json();
    const result = json.message || json;
    if (result.status === "error") throw new Error(result.message || "Gagal menonaktifkan Leave Policy");
    return result;
}

// ─── Attendance Policy CRUD (= Shift Type di BE) ────────────────────
// Attendance Policy di PRD = Shift Type di Frappe HRMS.
// Semua CRUD diredirect ke web_shift.* endpoints.

export async function fetchAttendancePolicies(params?: { include_disabled?: number }): Promise<any[]> {
    const urlParams = new URLSearchParams();
    if (params?.include_disabled) urlParams.append("include_disabled", "1");
    const qs = urlParams.toString();
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_shift.types${qs ? `?${qs}` : ""}`);
    if (!res.ok) return [];
    const json = await res.json();
    const payload = json.message || json;
    return payload.data || payload || [];
}

export async function createAttendancePolicy(payload: any): Promise<any> {
    return createShiftType(payload);
}

export async function updateAttendancePolicy(name: string, payload: any): Promise<any> {
    return updateShiftType({ name, ...payload });
}

export async function deleteAttendancePolicy(name: string): Promise<any> {
    return deleteShiftType(name);
}

// ─── Analytics ──────────────────────────────────────────────────────────────

export async function fetchMonthlyAttendanceTrend(months: number = 6): Promise<any[]> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_analytics.monthly_attendance_trend?months=${months}`);
    if (!res.ok) throw new Error("Failed to fetch monthly attendance trend");
    const json = await res.json();
    const payload = json.message || json;
    return payload.data || payload || [];
}

export async function fetchLeaveTypeBreakdown(months: number = 6): Promise<any[]> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_analytics.leave_type_breakdown?months=${months}`);
    if (!res.ok) throw new Error("Failed to fetch leave type breakdown");
    const json = await res.json();
    const payload = json.message || json;
    return payload.data || payload || [];
}

export async function fetchWeeklyWorkHours(employeeId?: string, weeks: number = 4): Promise<any[]> {
    const params = new URLSearchParams({ weeks: weeks.toString() });
    if (employeeId) params.append("employee_id", employeeId);

    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_analytics.weekly_work_hours?${params}`);
    if (!res.ok) throw new Error("Failed to fetch weekly work hours");
    const json = await res.json();
    const payload = json.message || json;
    return payload.data || payload || [];
}

// ─── Notification Center (`web_notification.py`) ────────────────────────────

export interface NotificationRecord {
    name: string;
    subject: string;
    email_content?: string;
    type?: string;
    document_type?: string;
    document_name?: string;
    read: number;
    from_user?: string;
    link?: string;
    creation: string;
}

export async function fetchNotifications(params?: {
    only_unread?: number;
    limit?: number;
    offset?: number;
}): Promise<{ records: NotificationRecord[]; total: number }> {
    const urlParams = new URLSearchParams();
    if (params?.only_unread) urlParams.append("only_unread", "1");
    if (params?.limit) urlParams.append("limit", params.limit.toString());
    if (params?.offset) urlParams.append("offset", params.offset.toString());

    const qs = urlParams.toString();
    const url = `${BASE}/api/api/method/mytma.api.web_notification.list_notifications${qs ? `?${qs}` : ""}`;

    try {
        const res = await fetch(url);
        if (!res.ok) return { records: [], total: 0 };

        const json = await res.json();
        const payload = json.message || json;
        const responseData = payload.data || payload;

        if (responseData && Array.isArray(responseData.records)) {
            return { records: responseData.records, total: responseData.total ?? responseData.records.length };
        }
        if (Array.isArray(responseData)) {
            return { records: responseData, total: responseData.length };
        }
        return { records: [], total: 0 };
    } catch (e) {
        console.error("fetchNotifications error:", e);
        return { records: [], total: 0 };
    }
}

export async function fetchUnreadCount(): Promise<number> {
    try {
        const res = await fetch(`${BASE}/api/api/method/mytma.api.web_notification.unread_count`);
        if (!res.ok) return 0;
        const json = await res.json();
        const payload = json.message || json;
        return payload.data?.count ?? payload.count ?? 0;
    } catch (e) {
        console.error("fetchUnreadCount error:", e);
        return 0;
    }
}

export async function markNotificationRead(name: string): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_notification.mark_read`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ name }),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Gagal menandai notifikasi dibaca");
    }
    const json = await res.json();
    return json.message || json;
}

export async function markAllNotificationsRead(): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_notification.mark_all_read`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Gagal menandai semua notifikasi dibaca");
    }
    const json = await res.json();
    return json.message || json;
}

// ─── Global Search (`web_search.py`) ────────────────────────────────────────

export interface GlobalSearchResults {
    query: string;
    results: {
        employee: any[];
        department: any[];
        attendance: any[];
        leave_application: any[];
        shift_type: any[];
        leave_type: any[];
    };
    total: number;
}

export async function globalSearch(query: string, limit: number = 5): Promise<GlobalSearchResults> {
    const emptyResults: GlobalSearchResults = {
        query,
        results: { employee: [], department: [], attendance: [], leave_application: [], shift_type: [], leave_type: [] },
        total: 0,
    };

    if (!query || query.length < 2) return emptyResults;

    try {
        const params = new URLSearchParams({ query, limit: limit.toString() });
        const res = await fetch(`${BASE}/api/api/method/mytma.api.web_search.global_search?${params}`);
        if (!res.ok) return emptyResults;

        const json = await res.json();
        const payload = json.message || json;
        const data = payload.data || payload;

        return {
            query: data.query || query,
            results: {
                employee: data.results?.employee || [],
                department: data.results?.department || [],
                attendance: data.results?.attendance || [],
                leave_application: data.results?.leave_application || [],
                shift_type: data.results?.shift_type || [],
                leave_type: data.results?.leave_type || [],
            },
            total: data.total ?? 0,
        };
    } catch (e) {
        console.error("globalSearch error:", e);
        return emptyResults;
    }
}

// ─── Attendance CRUD (HR) ──────────────────────────────────────────────────

export async function recordAttendanceManual(payload: {
    employee_id: string;
    date: string;
    status: string;
    location?: string;
    shift_type?: string;
    working_hours?: number;
    in_time?: string;
    out_time?: string;
    custom_attendance_type?: string;
    attendance_type?: string;
    work_arrangement?: string;
    [key: string]: any;
}): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_attendance.record_attendance_manual`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Gagal mencatat kehadiran manual");
    }
    const json = await res.json();
    const result = json.message || json;
    if (result.status === "error") throw new Error(result.message || "Gagal mencatat kehadiran manual");
    return result;
}


export async function updateAttendance(payload: {
    name: string;
    status?: string;
    attendance_date?: string;
    shift_type?: string;
    working_hours?: number;
    location?: string;
    in_time?: string;
    out_time?: string;
    custom_attendance_type?: string;
    attendance_type?: string;
    work_arrangement?: string;
    [key: string]: any;
}): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_attendance.update`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Gagal mengupdate kehadiran");
    }
    const json = await res.json();
    const result = json.message || json;
    if (result.status === "error") throw new Error(result.message || "Gagal mengupdate kehadiran");

    // Also attempt to set in_time and out_time on Attendance doctype if provided
    if (payload.in_time || payload.out_time) {
        try {
            const fieldValues: Record<string, any> = {};
            if (payload.in_time) fieldValues.in_time = payload.in_time;
            if (payload.out_time) fieldValues.out_time = payload.out_time;
            await fetch(`${BASE}/api/api/method/frappe.client.set_value`, {
                method: "POST",
                headers: { "Content-Type": "application/json", Accept: "application/json" },
                body: JSON.stringify({
                    doctype: "Attendance",
                    name: payload.name,
                    fieldname: fieldValues,
                }),
            }).catch(() => {});
        } catch {
            // ignore
        }
    }

    return result;
}

export async function deleteAttendance(name: string): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_attendance.delete`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ name }),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        // Parse Frappe _server_messages for detailed error
        let errorMsg = "Gagal menghapus/membatalkan kehadiran";
        if (err._server_messages) {
            try {
                const msgs = JSON.parse(err._server_messages);
                const parsed = JSON.parse(msgs[0]);
                errorMsg = parsed.message || errorMsg;
            } catch { /* ignore parse error */ }
        } else if (err.exc_type === "PermissionError") {
            errorMsg = "Anda tidak memiliki izin untuk membatalkan kehadiran ini. Hubungi Administrator.";
        } else if (err.message) {
            errorMsg = typeof err.message === "string" ? err.message : errorMsg;
        }
        throw new Error(errorMsg);
    }
    const json = await res.json();
    const result = json.message || json;
    if (result.status === "error") throw new Error(result.message || "Gagal menghapus/membatalkan kehadiran");
    return result;
}

// ─── Leave Admin & Extended ────────────────────────────────────────────────

export async function createLeaveAdmin(payload: {
    employee_id: string;
    leave_type: string;
    from_date: string;
    to_date: string;
    description?: string;
    attachment_base64?: string;
    attachment_filename?: string;
}): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_leave.create_admin`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Gagal membuat cuti (admin)");
    }
    const json = await res.json();
    const result = json.message || json;
    if (result.status === "error") throw new Error(result.message || "Gagal membuat cuti (admin)");
    return result;
}

export async function fetchPendingLeavesForMe(): Promise<any[]> {
    try {
        const res = await fetch(`${BASE}/api/api/method/mytma.api.web_leave.list_pending_for_me`);
        if (!res.ok) return [];
        const json = await res.json();
        const payload = json.message || json;
        return payload.data || payload || [];
    } catch (e) {
        console.error("fetchPendingLeavesForMe error:", e);
        return [];
    }
}

export async function adjustLeaveAllocation(payload: {
    name: string;
    delta: number;
    category: "Manual Adjustment" | "Additional Allocation" | "Deduction" | "Carry Forward";
    remarks?: string;
}): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_leave.adjust_allocation`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Gagal menyesuaikan alokasi cuti");
    }
    const json = await res.json();
    const result = json.message || json;
    if (result.status === "error") throw new Error(result.message || "Gagal menyesuaikan alokasi cuti");
    return result;
}

export async function fetchAllocationHistory(name: string): Promise<any> {
    try {
        const res = await fetch(`${BASE}/api/api/method/mytma.api.web_leave.allocation_history?name=${encodeURIComponent(name)}`);
        if (!res.ok) throw new Error("Gagal mengambil riwayat alokasi");
        const json = await res.json();
        const payload = json.message || json;
        return payload.data || payload || null;
    } catch (e) {
        console.error("fetchAllocationHistory error:", e);
        return null;
    }
}

// ─── Activate Endpoints ────────────────────────────────────────────────────

export async function activateLeaveType(name: string): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_leave.activate_type`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ name }),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Gagal mengaktifkan Leave Type");
    }
    const json = await res.json();
    const result = json.message || json;
    if (result.status === "error") throw new Error(result.message || "Gagal mengaktifkan Leave Type");
    return result;
}

export async function activateLeavePolicy(name: string): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_leave.activate_policy`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ name }),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Gagal mengaktifkan Leave Policy");
    }
    const json = await res.json();
    const result = json.message || json;
    if (result.status === "error") throw new Error(result.message || "Gagal mengaktifkan Leave Policy");
    return result;
}

export async function activateShiftType(name: string): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_shift.activate_type`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ name }),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Gagal mengaktifkan Shift Type");
    }
    const json = await res.json();
    const result = json.message || json;
    if (result.status === "error") throw new Error(result.message || "Gagal mengaktifkan Shift Type");
    return result;
}

// ─── Approval Center (`web_approval.py`) ────────────────────────────────────

export interface ApprovalInbox {
    items: Array<{
        category: "leave" | "attendance_request" | "employee" | "expense" | "travel" | "payroll" | string;
        name: string;
        employee: string;
        employee_name: string;
        summary: string;
        reason: string;
        submitted_on: string;
        [key: string]: any;
    }>;
    total: number;
    by_category: Record<string, number>;
}

export async function fetchApprovalInbox(params?: { status?: string; from_date?: string; to_date?: string; limit?: number; offset?: number }): Promise<ApprovalInbox> {
    const empty: ApprovalInbox = { items: [], total: 0, by_category: {} };
    try {
        const queryParams = new URLSearchParams();
        if (params?.status) queryParams.append("status", params.status);
        if (params?.from_date) queryParams.append("from_date", params.from_date);
        if (params?.to_date) queryParams.append("to_date", params.to_date);
        if (params?.limit !== undefined) queryParams.append("limit", params.limit.toString());
        if (params?.offset !== undefined) queryParams.append("offset", params.offset.toString());

        const queryString = queryParams.toString() ? `?${queryParams.toString()}` : "";
        const res = await fetch(`${BASE}/api/api/method/mytma.api.web_approval.inbox${queryString}`);
        if (!res.ok) return empty;
        const json = await res.json();
        const payload = json.message || json;
        const data = payload.data || payload;
        return {
            items: data.items || [],
            total: data.total ?? 0,
            by_category: data.by_category || {},
        };
    } catch (e) {
        console.error("fetchApprovalInbox error:", e);
        return empty;
    }
}

export async function processApproval(payload: {
    category: "leave" | "attendance_request" | "employee" | "expense" | "travel" | "payroll" | string;
    name: string;
    action: "approve" | "reject";
    remarks?: string;
}): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_approval.process`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(extractApiErrorMessage(err, "Gagal memproses approval"));
    }
    const json = await res.json();
    const result = json.message || json;
    if (result.status === "error" || result.success === false) {
        throw new Error(extractApiErrorMessage(result, "Gagal memproses approval"));
    }
    return result.data || result;
}

// ─── Policy Assignment (`web_policy_assignment.py`) ─────────────────────────

export async function createPolicyAssignmentRule(payload: {
    assignment_type: "Leave Policy" | "Attendance Policy";
    level: "Company" | "Department" | "Employee Group" | "Employee";
    level_value: string;
    policy: string;
    effective_from: string;
    effective_to?: string;
}): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_policy_assignment.create_rule`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Gagal membuat rule policy assignment");
    }
    const json = await res.json();
    const result = json.message || json;
    if (result.status === "error") throw new Error(result.message || "Gagal membuat rule policy assignment");
    return result;
}

export async function fetchPolicyAssignmentRules(params?: {
    assignment_type?: "Leave Policy" | "Attendance Policy";
    level?: string;
    include_disabled?: number;
}): Promise<any[]> {
    const urlParams = new URLSearchParams();
    if (params?.assignment_type) urlParams.append("assignment_type", params.assignment_type);
    if (params?.level) urlParams.append("level", params.level);
    if (params?.include_disabled) urlParams.append("include_disabled", params.include_disabled.toString());

    const qs = urlParams.toString();
    try {
        const res = await fetch(`${BASE}/api/api/method/mytma.api.web_policy_assignment.list_rules${qs ? `?${qs}` : ""}`);
        if (!res.ok) return [];
        const json = await res.json();
        const payload = json.message || json;
        return payload.data || payload || [];
    } catch (e) {
        console.error("fetchPolicyAssignmentRules error:", e);
        return [];
    }
}

export async function deletePolicyAssignmentRule(name: string): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_policy_assignment.delete_rule`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ name }),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Gagal menonaktifkan rule policy assignment");
    }
    const json = await res.json();
    const result = json.message || json;
    if (result.status === "error") throw new Error(result.message || "Gagal menonaktifkan rule policy assignment");
    return result;
}

export async function resolvePolicy(
    employee_id: string,
    assignment_type: "Leave Policy" | "Attendance Policy"
): Promise<{ employee: string; assignment_type: string; policy: string | null; matched_rule: string | null }> {
    const params = new URLSearchParams({ employee_id, assignment_type });
    try {
        const res = await fetch(`${BASE}/api/api/method/mytma.api.web_policy_assignment.resolve_policy?${params}`);
        if (!res.ok) return { employee: employee_id, assignment_type, policy: null, matched_rule: null };
        const json = await res.json();
        const payload = json.message || json;
        const data = payload.data || payload;
        return {
            employee: data.employee || employee_id,
            assignment_type: data.assignment_type || assignment_type,
            policy: data.policy ?? null,
            matched_rule: data.matched_rule ?? null,
        };
    } catch (e) {
        console.error("resolvePolicy error:", e);
        return { employee: employee_id, assignment_type, policy: null, matched_rule: null };
    }
}

// ─── Organization Master Data (`web_organization.py`) ────────────────────────

// --- Department ---

export interface Department {
    name?: string;
    department_name?: string;
    company?: string;
    parent_department?: string;
    custom_department_head?: string;
    department_head?: string;
    is_group?: number | boolean;
    disabled?: number | boolean;
    custom_disabled?: number | boolean;
    [key: string]: any;
}

// --- Designation ---

export interface Designation {
    name?: string;
    designation_name?: string;
    description?: string;
    custom_disabled?: number | boolean;
    [key: string]: any;
}

// --- Branch ---

export interface Branch {
    name?: string;
    branch?: string;
    custom_disabled?: number | boolean;
    [key: string]: any;
}

// --- Employee Group ---

export interface EmployeeGroup {
    name?: string;
    employee_group_name?: string;
    employee_ids?: string[];
    custom_disabled?: number | boolean;
    [key: string]: any;
}

export async function fetchERPUsers(): Promise<{ name: string; full_name?: string; email?: string }[]> {
    const fallbackUsers = [
        { name: "Administrator", full_name: "Administrator", email: "admin@example.com" },
        { name: "ahmad@tma.web.id", full_name: "Nur Ahmad Hidayat", email: "ahmad@tma.web.id" },
        { name: "anggi.kurenai@gmail.com", full_name: "Anggi Fitriandana Wien", email: "anggi.kurenai@gmail.com" },
        { name: "anpbayu@gmail.com", full_name: "Bayu Eka Putranto", email: "anpbayu@gmail.com" },
        { name: "asepzaniar@gmail.com", full_name: "Asep Zaniar Zatnika", email: "asepzaniar@gmail.com" },
        { name: "azisbasyari3010@gmail.com", full_name: "Azis Basyari", email: "azisbasyari3010@gmail.com" },
    ];

    try {
        const fields = JSON.stringify(["name", "full_name", "email"]);
        const filters = JSON.stringify([["enabled", "=", 1]]);
        const res = await fetch(`${BASE}/api/api/resource/User?fields=${encodeURIComponent(fields)}&filters=${encodeURIComponent(filters)}&limit_page_length=200`, {
            cache: 'no-store'
        });
        if (res.ok) {
            const json = await res.json();
            const list = json.data || json.message || [];
            if (Array.isArray(list) && list.length > 0) {
                return list.sort((a: any, b: any) => (a.name === "Administrator" ? -1 : b.name === "Administrator" ? 1 : 0));
            }
        }
    } catch (e) {
        console.error("fetchERPUsers resource error:", e);
    }

    try {
        const res = await fetch(`${BASE}/api/api/method/frappe.client.get_list?doctype=User&fields=["name","full_name","email"]&filters=[["enabled","=",1]]&limit_page_length=200`, {
            cache: 'no-store'
        });
        if (res.ok) {
            const json = await res.json();
            const list = json.message || json.data || [];
            if (Array.isArray(list) && list.length > 0) {
                return list.sort((a: any, b: any) => (a.name === "Administrator" ? -1 : b.name === "Administrator" ? 1 : 0));
            }
        }
    } catch (e) {
        console.error("fetchERPUsers frappe.client fallback error:", e);
    }

    return fallbackUsers;
}

export async function fetchDepartments(params?: { include_disabled?: number; company?: string }): Promise<any[]> {
    const urlParams = new URLSearchParams();
    if (params?.include_disabled) urlParams.append("include_disabled", "1");
    if (params?.company) urlParams.append("company", params.company);
    const qs = urlParams.toString();

    let departments: any[] = [];
    try {
        const res = await fetch(`${BASE}/api/api/method/mytma.api.web_organization.list_departments${qs ? `?${qs}` : ""}`, {
            cache: 'no-store'
        });
        if (res.ok) {
            const json = await res.json();
            const payload = json.message || json;
            const data = payload.data || payload;
            if (Array.isArray(data)) {
                departments = [...data];
            }
        }
    } catch (e) {
        console.error("fetchDepartments error:", e);
    }

    // Also fetch directly from Frappe standard DocType Department (/api/resource/Department)
    // to retrieve is_group, custom_department_head, department_head, and any departments created in ERP
    try {
        const fields = JSON.stringify([
            "name",
            "department_name",
            "company",
            "parent_department",
            "custom_department_head",
            "department_head",
            "is_group",
            "disabled"
        ]);
        const resResource = await fetch(`${BASE}/api/api/resource/Department?fields=${encodeURIComponent(fields)}&limit_page_length=1000`, {
            cache: 'no-store'
        });
        if (resResource.ok) {
            const jsonResource = await resResource.json();
            const rawList = jsonResource.data || jsonResource.message || [];
            if (Array.isArray(rawList)) {
                const mapByName = new Map<string, any>();
                for (const d of departments) {
                    mapByName.set((d.name || d.department_name || "").toLowerCase(), d);
                }
                for (const item of rawList) {
                    const key = (item.name || item.department_name || "").toLowerCase();
                    if (mapByName.has(key)) {
                        const existing = mapByName.get(key);
                        if (item.is_group !== undefined) existing.is_group = item.is_group;
                        if (item.custom_department_head) existing.custom_department_head = item.custom_department_head;
                        if (item.department_head) existing.department_head = item.department_head;
                        if (item.parent_department) existing.parent_department = item.parent_department;
                    } else {
                        departments.push({
                            name: item.name,
                            department_name: item.department_name || item.name,
                            company: item.company || "",
                            parent_department: item.parent_department || "",
                            custom_department_head: item.custom_department_head || item.department_head || "",
                            department_head: item.department_head || item.custom_department_head || "",
                            is_group: item.is_group ?? 0,
                            disabled: item.disabled ?? 0,
                        });
                        mapByName.set(key, departments[departments.length - 1]);
                    }
                }
            }
        }
    } catch (e) {
        console.error("fetchDepartments resource error:", e);
    }

    return departments;
}

export async function createDepartment(payload: { 
    department_name: string; 
    company: string; 
    parent_department?: string;
    custom_department_head?: string;
    department_head?: string;
    [key: string]: any;
}): Promise<any> {
    const head = payload.custom_department_head || payload.department_head;
    const bodyPayload: any = {
        department_name: payload.department_name,
        company: payload.company,
        parent_department: payload.parent_department && payload.parent_department !== "none" ? payload.parent_department : undefined,
        custom_department_head: head && head !== "none" ? head : undefined,
        department_head: head && head !== "none" ? head : undefined,
    };
    Object.keys(bodyPayload).forEach(k => {
        if (bodyPayload[k] === undefined || bodyPayload[k] === "") delete bodyPayload[k];
    });

    try {
        const res = await fetch(`${BASE}/api/api/method/mytma.api.web_organization.create_department`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify(bodyPayload),
        });
        if (res.ok) {
            const json = await res.json();
            const result = json.message || json;
            if (result.status !== "error") return result;
        }
    } catch (e) {
        console.error("createDepartment web_organization error:", e);
    }

    // Fallback directly to Frappe standard DocType Department (/api/resource/Department)
    const resourcePayload: any = {
        doctype: "Department",
        ...bodyPayload,
    };

    const resResource = await fetch(`${BASE}/api/api/resource/Department`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(resourcePayload),
    });
    if (!resResource.ok) {
        const err = await resResource.json().catch(() => ({}));
        throw new Error(err.message || err.exception || "Gagal membuat departemen");
    }
    const jsonResource = await resResource.json();
    return jsonResource.data || jsonResource.message || jsonResource;
}

export async function updateDepartment(payload: { 
    name: string; 
    department_name?: string; 
    company?: string;
    parent_department?: string; 
    custom_department_head?: string;
    department_head?: string;
    [key: string]: any;
}): Promise<any> {
    const head = payload.custom_department_head || payload.department_head;
    const bodyPayload: any = {
        name: payload.name,
        department_name: payload.department_name,
        company: payload.company,
        parent_department: payload.parent_department && payload.parent_department !== "none" ? payload.parent_department : undefined,
        custom_department_head: head && head !== "none" ? head : undefined,
        department_head: head && head !== "none" ? head : undefined,
    };
    Object.keys(bodyPayload).forEach(k => {
        if (bodyPayload[k] === undefined) delete bodyPayload[k];
    });

    try {
        const res = await fetch(`${BASE}/api/api/method/mytma.api.web_organization.update_department`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify(bodyPayload),
        });
        if (res.ok) {
            const json = await res.json();
            const result = json.message || json;
            if (result.status !== "error") return result;
        }
    } catch (e) {
        console.error("updateDepartment web_organization error:", e);
    }

    // Fallback to Frappe standard resource /api/resource/Department/<name>
    const resourcePayload: any = { ...bodyPayload };
    delete resourcePayload.name;

    const resResource = await fetch(`${BASE}/api/api/resource/Department/${encodeURIComponent(payload.name)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(resourcePayload),
    });
    if (!resResource.ok) {
        const err = await resResource.json().catch(() => ({}));
        throw new Error(err.message || err.exception || "Gagal mengupdate departemen");
    }
    const jsonResource = await resResource.json();
    return jsonResource.data || jsonResource.message || jsonResource;
}

export async function deleteDepartment(name: string): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_organization.delete_department`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ name }),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Gagal menonaktifkan departemen");
    }
    const json = await res.json();
    const result = json.message || json;
    if (result.status === "error") throw new Error(result.message || "Gagal menonaktifkan departemen");
    return result;
}

// --- Designation ---

export async function fetchDesignations(params?: { include_disabled?: number }): Promise<any[]> {
    const urlParams = new URLSearchParams();
    if (params?.include_disabled) urlParams.append("include_disabled", "1");
    const qs = urlParams.toString();
    try {
        const res = await fetch(`${BASE}/api/api/method/mytma.api.web_organization.list_designations${qs ? `?${qs}` : ""}`, {
            cache: 'no-store'
        });
        if (!res.ok) return [];
        const json = await res.json();
        const payload = json.message || json;
        return payload.data || payload || [];
    } catch (e) {
        console.error("fetchDesignations error:", e);
        return [];
    }
}

export async function createDesignation(payload: { designation_name: string; description?: string }): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_organization.create_designation`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Gagal membuat jabatan");
    }
    const json = await res.json();
    const result = json.message || json;
    if (result.status === "error") throw new Error(result.message || "Gagal membuat jabatan");
    return result;
}

export async function updateDesignation(payload: { name: string; description?: string }): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_organization.update_designation`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Gagal mengupdate jabatan");
    }
    const json = await res.json();
    const result = json.message || json;
    if (result.status === "error") throw new Error(result.message || "Gagal mengupdate jabatan");
    return result;
}

export async function deleteDesignation(name: string): Promise<any> {
    const res = await fetch(`${BASE}/api/api/method/mytma.api.web_organization.delete_designation`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ name }),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Gagal menonaktifkan jabatan");
    }
    const json = await res.json();
    const result = json.message || json;
    if (result.status === "error") throw new Error(result.message || "Gagal menonaktifkan jabatan");
    return result;
}

// --- Branch ---

export async function fetchBranches(params?: { include_disabled?: number }): Promise<any[]> {
    const urlParams = new URLSearchParams();
    if (params?.include_disabled !== 0) urlParams.append("include_disabled", "1");
    const qs = urlParams.toString();

    let branches: any[] = [];

    // 1. Fetch from web_organization.list_branches
    try {
        const res = await fetch(`${BASE}/api/api/method/mytma.api.web_organization.list_branches${qs ? `?${qs}` : ""}`, {
            cache: 'no-store'
        });
        if (res.ok) {
            const json = await res.json();
            const payload = json.message || json;
            const data = payload.data || payload;
            if (Array.isArray(data)) {
                branches = [...data];
            }
        }
    } catch (e) {
        console.error("fetchBranches web_organization error:", e);
    }

    // 2. Also fetch directly from Frappe standard DocType Branch (/api/resource/Branch)
    // to guarantee that branches created in Frappe Desk (like 'Kantor Cabang Jakarta') are included
    try {
        const resResource = await fetch(`${BASE}/api/api/resource/Branch?fields=["name","branch","custom_disabled"]&limit_page_length=1000`, {
            cache: 'no-store'
        });
        if (resResource.ok) {
            const jsonResource = await resResource.json();
            const rawList = jsonResource.data || jsonResource.message || [];
            if (Array.isArray(rawList)) {
                const existingNames = new Set(branches.map((b: any) => (b.name || b.branch || "").trim().toLowerCase()));
                for (const item of rawList) {
                    const itemName = (item.name || item.branch || "").trim();
                    if (itemName && !existingNames.has(itemName.toLowerCase())) {
                        branches.push({
                            name: item.name,
                            branch: item.branch || item.name,
                            custom_disabled: item.custom_disabled || 0,
                        });
                        existingNames.add(itemName.toLowerCase());
                    }
                }
            }
        }
    } catch {
        // silent fallback
    }

    // 3. Fallback to frappe.client.get_list if still empty
    if (branches.length === 0) {
        try {
            const resClient = await fetch(`${BASE}/api/api/method/frappe.client.get_list?doctype=Branch&fields=["name","branch","custom_disabled"]&limit_page_length=1000`, {
                cache: 'no-store'
            });
            if (resClient.ok) {
                const jsonClient = await resClient.json();
                const list = jsonClient.message || jsonClient.data || [];
                if (Array.isArray(list)) {
                    branches = list.map((b: any) => ({
                        name: b.name,
                        branch: b.branch || b.name,
                        custom_disabled: b.custom_disabled || 0,
                    }));
                }
            }
        } catch {
            // silent fallback
        }
    }

    if (params?.include_disabled === 0) {
        return branches.filter((b) => !b.custom_disabled);
    }

    return branches;
}

export async function createBranch(payload: { branch: string }): Promise<any> {
    try {
        const res = await fetch(`${BASE}/api/api/method/mytma.api.web_organization.create_branch`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify(payload),
        });
        if (res.ok) {
            const json = await res.json();
            const result = json.message || json;
            if (result.status !== "error") return result;
        }
    } catch {
        // fallback
    }

    const res = await fetch(`${BASE}/api/api/resource/Branch`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ branch: payload.branch }),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Gagal membuat cabang");
    }
    const json = await res.json();
    return json.data || json;
}

export async function updateBranch(payload: { name: string; branch: string }): Promise<any> {
    try {
        const res = await fetch(`${BASE}/api/api/method/mytma.api.web_organization.update_branch`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify(payload),
        });
        if (res.ok) {
            const json = await res.json();
            const result = json.message || json;
            if (result.status !== "error") return result;
        }
    } catch {
        // fallback
    }

    const res = await fetch(`${BASE}/api/api/method/frappe.client.rename_doc`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
            doctype: "Branch",
            old_name: payload.name,
            new_name: payload.branch,
            merge: 0,
        }),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Gagal mengupdate cabang");
    }
    const json = await res.json();
    return json.message || json;
}

export async function deleteBranch(name: string): Promise<any> {
    try {
        const res = await fetch(`${BASE}/api/api/method/mytma.api.web_organization.delete_branch`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ name }),
        });
        if (res.ok) {
            const json = await res.json();
            const result = json.message || json;
            if (result.status !== "error") return result;
        }
    } catch {
        // fallback
    }

    try {
        const res = await fetch(`${BASE}/api/api/method/frappe.client.set_value`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({
                doctype: "Branch",
                name,
                fieldname: { custom_disabled: 1 },
            }),
        });
        if (res.ok) return await res.json();
    } catch {
        // fallback
    }

    const res = await fetch(`${BASE}/api/api/resource/Branch/${encodeURIComponent(name)}`, {
        method: "DELETE",
        headers: { Accept: "application/json" },
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Gagal menonaktifkan cabang");
    }
    return { status: "success" };
}

// --- Employee Group ---

export async function fetchEmployeeGroups(params?: { include_disabled?: number }): Promise<any[]> {
    const urlParams = new URLSearchParams();
    if (params?.include_disabled) urlParams.append("include_disabled", "1");
    const qs = urlParams.toString();

    let groups: any[] = [];

    // 1. Fetch from custom method
    try {
        const res = await fetch(`${BASE}/api/api/method/mytma.api.web_organization.list_employee_groups${qs ? `?${qs}` : ""}`, {
            cache: 'no-store'
        });
        if (res.ok) {
            const json = await res.json();
            const payload = json.message || json;
            const data = payload.data || payload;
            if (Array.isArray(data)) {
                groups = [...data];
            }
        }
    } catch (e) {
        console.error("fetchEmployeeGroups custom method error:", e);
    }

    // 2. Fetch directly from standard Frappe DocType Employee Group (/api/resource/Employee Group)
    try {
        const fields = JSON.stringify(["name", "employee_group_name"]);
        const resResource = await fetch(`${BASE}/api/api/resource/Employee%20Group?fields=${encodeURIComponent(fields)}&limit_page_length=1000`, {
            cache: 'no-store'
        });
        if (resResource.ok) {
            const jsonResource = await resResource.json();
            const rawList = jsonResource.data || jsonResource.message || [];
            if (Array.isArray(rawList)) {
                const mapByName = new Map<string, any>();
                for (const g of groups) {
                    mapByName.set((g.name || g.employee_group_name || "").toLowerCase(), g);
                }
                for (const item of rawList) {
                    const key = (item.name || item.employee_group_name || "").toLowerCase();
                    if (!mapByName.has(key)) {
                        groups.push({
                            name: item.name,
                            employee_group_name: item.employee_group_name || item.name,
                            custom_disabled: item.custom_disabled ?? 0,
                            employee_list: [],
                            member_count: 0,
                        });
                        mapByName.set(key, groups[groups.length - 1]);
                    }
                }
            }
        }
    } catch (e) {
        console.error("fetchEmployeeGroups resource error:", e);
    }

    // 3. Fallback to frappe.client.get_list if still empty
    if (groups.length === 0) {
        try {
            const resClient = await fetch(`${BASE}/api/api/method/frappe.client.get_list?doctype=Employee Group&fields=["name","employee_group_name"]&limit_page_length=1000`, {
                cache: 'no-store'
            });
            if (resClient.ok) {
                const jsonClient = await resClient.json();
                const list = jsonClient.message || jsonClient.data || [];
                if (Array.isArray(list)) {
                    groups = list.map((g: any) => ({
                        name: g.name,
                        employee_group_name: g.employee_group_name || g.name,
                        custom_disabled: 0,
                        employee_list: [],
                        member_count: 0,
                    }));
                }
            }
        } catch (e) {
            console.error("fetchEmployeeGroups frappe.client.get_list error:", e);
        }
    }

    // 4. Batch populate members from child table 'Employee Group Table' via frappe.client.get_list
    if (groups.length > 0) {
        try {
            const resTable = await fetch(`${BASE}/api/api/method/frappe.client.get_list?doctype=Employee%20Group%20Table&fields=["parent","employee","employee_name"]&limit_page_length=5000`, {
                cache: 'no-store'
            });
            if (resTable.ok) {
                const jsonTable = await resTable.json();
                const list = jsonTable.message || jsonTable.data || [];
                if (Array.isArray(list) && list.length > 0) {
                    const membersByGroup = new Map<string, any[]>();
                    for (const row of list) {
                        const parentKey = (row.parent || "").toLowerCase();
                        if (!membersByGroup.has(parentKey)) membersByGroup.set(parentKey, []);
                        membersByGroup.get(parentKey)!.push({
                            employee: row.employee,
                            employee_name: row.employee_name || row.employee,
                        });
                    }
                    for (const g of groups) {
                        const key = (g.name || g.employee_group_name || "").toLowerCase();
                        if (membersByGroup.has(key)) {
                            g.employee_list = membersByGroup.get(key)!;
                            g.member_count = g.employee_list.length;
                        }
                    }
                }
            }
        } catch {
            // silent fallback
        }
    }

    // 5. If any group still has 0 members, fetch group detail via Frappe Desk getdoc
    if (groups.length > 0) {
        await Promise.all(
            groups.map(async (g) => {
                if (Array.isArray(g.employee_list) && g.employee_list.length > 0) return;
                try {
                    const doc = await fetchEmployeeGroupDetail(g.name);
                    if (doc) {
                        let members = doc.employee_list || doc.employees || doc.employee_group_table || doc.members || [];
                        if (!Array.isArray(members)) {
                            for (const key of Object.keys(doc)) {
                                if (Array.isArray(doc[key]) && key !== "_comments" && key !== "_liked_by") {
                                    members = doc[key];
                                    break;
                                }
                            }
                        }
                        if (Array.isArray(members) && members.length > 0) {
                            g.employee_list = members;
                            g.member_count = members.length;
                        }
                    }
                } catch (err) {
                    console.error("Failed to load details for group", g.name, err);
                }
            })
        );
    }

    return groups;
}

export async function fetchEmployeeGroupDetail(name: string): Promise<any> {
    // 1. Frappe Desk form load (how ERP Desk itself loads Bandung Group!)
    try {
        const resDesk = await fetch(`${BASE}/api/api/method/frappe.desk.form.load.getdoc`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ doctype: "Employee Group", name }),
        });
        if (resDesk.ok) {
            const json = await resDesk.json();
            const docs = json.docs || json.message?.docs;
            if (Array.isArray(docs) && docs[0]) {
                return docs[0];
            }
            if (json.message && typeof json.message === "object") return json.message;
        }
    } catch (e) {
        console.error("fetchEmployeeGroupDetail getdoc error:", e);
    }

    // 2. frappe.client.get via POST
    try {
        const resPost = await fetch(`${BASE}/api/api/method/frappe.client.get`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ doctype: "Employee Group", name }),
        });
        if (resPost.ok) {
            const json = await resPost.json();
            const doc = json.message || json.data;
            if (doc) return doc;
        }
    } catch (e) {
        console.error("fetchEmployeeGroupDetail client.get POST error:", e);
    }

    // 3. REST resource with encoded path
    try {
        const res = await fetch(`${BASE}/api/api/resource/Employee%20Group/${encodeURIComponent(name)}`, {
            cache: 'no-store'
        });
        if (res.ok) {
            const json = await res.json();
            const doc = json.data || json.message;
            if (doc) return doc;
        }
    } catch (e) {
        console.error("fetchEmployeeGroupDetail resource error:", e);
    }

    // 4. Fallback to frappe.client.get via GET
    try {
        const resClient = await fetch(`${BASE}/api/api/method/frappe.client.get?doctype=Employee%20Group&name=${encodeURIComponent(name)}`, {
            cache: 'no-store'
        });
        if (resClient.ok) {
            const json = await resClient.json();
            const doc = json.message || json.data;
            if (doc) return doc;
        }
    } catch (e) {
        console.error("fetchEmployeeGroupDetail client error:", e);
    }

    return null;
}

export async function createEmployeeGroup(payload: { employee_group_name: string; employee_ids?: string[] }): Promise<any> {
    let createdName = "";

    // 1. Try custom method first
    try {
        const res = await fetch(`${BASE}/api/api/method/mytma.api.web_organization.create_employee_group`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ employee_group_name: payload.employee_group_name }),
        });
        if (res.ok) {
            const json = await res.json();
            const result = json.message || json;
            if (result.status !== "error") {
                createdName = result.name || result.data?.name || payload.employee_group_name;
            }
        }
    } catch (e) {
        console.error("createEmployeeGroup custom error:", e);
    }

    // 2. Fallback to Frappe standard resource
    if (!createdName) {
        try {
            const body: any = {
                employee_group_name: payload.employee_group_name,
                employee_list: (payload.employee_ids || []).map((id) => ({ employee: id })),
            };
            const resResource = await fetch(`${BASE}/api/api/resource/Employee%20Group`, {
                method: "POST",
                headers: { "Content-Type": "application/json", Accept: "application/json" },
                body: JSON.stringify(body),
            });
            if (resResource.ok) {
                const json = await resResource.json();
                return json.data || json.message || { status: "success" };
            } else {
                const err = await resResource.json().catch(() => ({}));
                throw new Error(err.message || "Gagal membuat grup karyawan");
            }
        } catch (e: any) {
            throw new Error(e.message || "Gagal membuat grup karyawan");
        }
    }

    // 3. If created via custom method and employee_ids provided, update members
    if (createdName && payload.employee_ids && payload.employee_ids.length > 0) {
        try {
            await updateEmployeeGroup({ name: createdName, employee_ids: payload.employee_ids });
        } catch (err) {
            console.error("Failed to assign employees to new group:", err);
        }
    }

    return { status: "success", name: createdName };
}

export async function updateEmployeeGroup(payload: { name: string; employee_ids: string[]; employee_group_name?: string }): Promise<any> {
    let success = false;

    // 1. Try custom method first
    try {
        const res = await fetch(`${BASE}/api/api/method/mytma.api.web_organization.update_employee_group`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ name: payload.name, employee_ids: payload.employee_ids }),
        });
        if (res.ok) {
            const json = await res.json();
            const result = json.message || json;
            if (result.status !== "error") {
                success = true;
            }
        }
    } catch (e) {
        console.error("updateEmployeeGroup custom error:", e);
    }

    // 2. Also sync to Frappe standard resource
    try {
        const updateBody: any = {
            employee_list: (payload.employee_ids || []).map((id) => ({ employee: id }))
        };
        if (payload.employee_group_name) {
            updateBody.employee_group_name = payload.employee_group_name;
        }
        const resResource = await fetch(`${BASE}/api/api/resource/Employee%20Group/${encodeURIComponent(payload.name)}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify(updateBody),
        });
        if (resResource.ok) {
            success = true;
        }
    } catch (e) {
        console.error("updateEmployeeGroup resource fallback error:", e);
    }

    if (!success) {
        throw new Error("Gagal mengupdate grup karyawan");
    }

    return { status: "success" };
}

export async function deleteEmployeeGroup(name: string): Promise<any> {
    // 1. Try custom method
    try {
        const res = await fetch(`${BASE}/api/api/method/mytma.api.web_organization.delete_employee_group`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ name }),
        });
        if (res.ok) {
            const json = await res.json();
            const result = json.message || json;
            if (result.status !== "error") return result;
        }
    } catch (e) {
        console.error("deleteEmployeeGroup custom error:", e);
    }

    // 2. Fallback to soft-disable or DELETE on standard resource
    try {
        const resPatch = await fetch(`${BASE}/api/api/resource/Employee%20Group/${encodeURIComponent(name)}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ custom_disabled: 1 }),
        });
        if (resPatch.ok) {
            return { status: "success" };
        }
    } catch {
        // continue
    }

    try {
        const resDel = await fetch(`${BASE}/api/api/resource/Employee%20Group/${encodeURIComponent(name)}`, {
            method: "DELETE",
        });
        if (resDel.ok) {
            return { status: "success" };
        }
    } catch (e: any) {
        console.error("deleteEmployeeGroup fallback error:", e);
    }

    throw new Error("Gagal menonaktifkan grup karyawan");
}

// --- Company (read-only) ---

export async function fetchCompanies(): Promise<any[]> {
    try {
        const res = await fetch(`${BASE}/api/api/method/mytma.api.web_organization.list_companies`, {
            cache: 'no-store'
        });
        if (!res.ok) return [];
        const json = await res.json();
        const payload = json.message || json;
        return payload.data || payload || [];
    } catch (e) {
        console.error("fetchCompanies error:", e);
        return [];
    }
}

// ─── Audit Trail (`web_audit.py`) ────────────────────────────────────────────

export interface AuditTrailEntry {
    content?: string;
    comment_by?: string;
    comment_by_name?: string;
    owner?: string;
    actor_name?: string;
    creation: string;
    document_type?: string;
    document_name?: string;
    title?: string;
    detail?: string | null;
    action?: "approve" | "reject" | "adjust" | "edit" | "delete" | "backfill" | "cleanup" | "data_test" | "auto_absent" | "pending" | "expired" | "note" | string;
    employee_id?: string | null;
    employee_name?: string | null;
    grouped?: boolean;
    count?: number;
    employee_count?: number;
}

export async function fetchAuditTrail(params?: {
    document_type?: string;
    document_name?: string;
    employee_id?: string;
    user?: string;
    from_date?: string;
    to_date?: string;
    limit?: number;
    offset?: number;
}): Promise<AuditTrailEntry[]> {
    const urlParams = new URLSearchParams();
    if (params?.document_type) urlParams.append("document_type", params.document_type);
    if (params?.document_name) urlParams.append("document_name", params.document_name);
    if (params?.employee_id) urlParams.append("employee_id", params.employee_id);
    if (params?.user) urlParams.append("user", params.user);
    if (params?.from_date) urlParams.append("from_date", params.from_date);
    if (params?.to_date) urlParams.append("to_date", params.to_date);
    if (params?.limit) urlParams.append("limit", params.limit.toString());
    if (params?.offset) urlParams.append("offset", params.offset.toString());

    const qs = urlParams.toString();
    try {
        const res = await fetch(`${BASE}/api/api/method/mytma.api.web_audit.get_trail${qs ? `?${qs}` : ""}`);
        if (!res.ok) return [];
        const json = await res.json();
        const payload = json.message || json;
        return payload.data || payload || [];
    } catch (e) {
        console.error("fetchAuditTrail error:", e);
        return [];
    }
}

// --- HOLIDAY LIST API ---
export async function fetchHolidayLists(): Promise<any[]> {
    const res = await fetch(`${BASE}/api/api/resource/Holiday List?fields=["*"]&limit_page_length=0`);
    if (!res.ok) throw new Error('Failed to fetch Holiday Lists');
    const data = await res.json();
    return data.data || [];
}

export async function fetchHolidayListDetail(name: string): Promise<any> {
    const res = await fetch(`${BASE}/api/api/resource/Holiday List/` + encodeURIComponent(name));
    if (!res.ok) throw new Error('Failed to fetch Holiday List detail');
    const data = await res.json();
    return data.data;
}

export async function fetchAttendanceDetail(name: string): Promise<any> {
    if (!name) return null;
    try {
        const res = await fetch(`${BASE}/api/api/resource/Attendance/${encodeURIComponent(name)}`);
        if (res.ok) {
            const json = await res.json();
            if (json.data) return json.data;
        }
    } catch {
        // silent fallback
    }

    try {
        const res = await fetch(`${BASE}/api/api/method/frappe.client.get?doctype=Attendance&name=${encodeURIComponent(name)}`);
        if (res.ok) {
            const json = await res.json();
            return json.message || json.data || null;
        }
    } catch {
        // silent fallback
    }

    return null;
}

export async function fetchLeaveApplicationDetail(name: string): Promise<any> {
    if (!name) return null;
    try {
        const res = await fetch(`${BASE}/api/api/resource/Leave Application/${encodeURIComponent(name)}`);
        if (res.ok) {
            const json = await res.json();
            return json.data || null;
        }
    } catch {
        // silent fallback
    }

    try {
        const res = await fetch(`${BASE}/api/api/method/frappe.client.get?doctype=Leave+Application&name=${encodeURIComponent(name)}`);
        if (res.ok) {
            const json = await res.json();
            return json.message || json.data || null;
        }
    } catch {
        // silent fallback
    }

    return null;
}

