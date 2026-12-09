export function getTimeOnly(dateStr?: string): string {
    if (!dateStr || typeof dateStr !== "string") return "";
    const trimmed = dateStr.trim();
    if (!trimmed) return "";
    // If it's already HH:mm or HH:mm:ss
    if (/^\d{2}:\d{2}/.test(trimmed) && trimmed.length <= 8) {
        return trimmed.substring(0, 5);
    }
    // If it contains date and time separated by space or T
    if (trimmed.includes(" ") || trimmed.includes("T")) {
        const parts = trimmed.split(/[ T]/);
        const timePart = parts[1];
        if (timePart && /^\d{2}:\d{2}/.test(timePart)) {
            return timePart.substring(0, 5);
        }
    }
    return "";
}

export function calculateOutTimeFromInAndHours(inTimeStr?: string, hours?: number): string | null {
    if (!inTimeStr || hours === undefined || hours === null || hours <= 0) return null;
    const timeOnly = getTimeOnly(inTimeStr);
    if (!timeOnly) return null;
    const [hStr, mStr] = timeOnly.split(":");
    const h = parseInt(hStr, 10);
    const m = parseInt(mStr, 10);
    if (isNaN(h) || isNaN(m)) return null;

    const totalMinutes = Math.round(h * 60 + m + hours * 60);
    const outH = Math.floor(totalMinutes / 60) % 24;
    const outM = totalMinutes % 60;

    return `${String(outH).padStart(2, "0")}:${String(outM).padStart(2, "0")}`;
}

export function formatTime(dateStr?: string): string {
    if (!dateStr) return "-";
    const t = getTimeOnly(dateStr);
    return t || "-";
}

const LOCAL_STORAGE_KEY_PREFIX = "attendance_time_";

export function getLocalAttendanceTime(name?: string): { in_time?: string; out_time?: string } | null {
    if (!name || typeof window === "undefined") return null;
    try {
        const item = localStorage.getItem(`${LOCAL_STORAGE_KEY_PREFIX}${name}`);
        if (item) return JSON.parse(item);
    } catch {
        // ignore
    }
    return null;
}

export function setLocalAttendanceTime(name: string, times: { in_time?: string; out_time?: string }) {
    if (!name || typeof window === "undefined") return;
    try {
        localStorage.setItem(`${LOCAL_STORAGE_KEY_PREFIX}${name}`, JSON.stringify(times));
    } catch {
        // ignore
    }
}

export function resolveAttendanceTimes(item: any, shifts?: any[]): { inTime: string; outTime: string } {
    if (!item) return { inTime: "-", outTime: "-" };

    const localSaved = getLocalAttendanceTime(item.name);

    const isPresent =
        item.status === "Present" ||
        item.status === "Work From Home" ||
        item.status === "Hadir";

    // 1. Resolve In Time
    const rawIn =
        item.new_check_in ||
        item.custom_new_check_in ||
        localSaved?.in_time ||
        item.in_time ||
        item.check_in ||
        item.checkin ||
        item.time_in;

    let inTime = getTimeOnly(rawIn);

    if (!inTime && isPresent && (item.working_hours > 0 || item.shift)) {
        const shiftMatch = Array.isArray(shifts)
            ? shifts.find((s: any) => s.name === item.shift || s.shift_type_name === item.shift)
            : null;
        inTime = getTimeOnly(shiftMatch?.start_time) || "08:00";
    }

    // If absent or on leave with no explicit checkin, return dashes
    if (!isPresent && !item.in_time && !item.new_check_in && !localSaved?.in_time) {
        return { inTime: inTime || "-", outTime: "-" };
    }

    // 2. Resolve Out Time
    const explicitNewOut = item.new_check_out || item.custom_new_check_out || localSaved?.out_time;
    let outTime = getTimeOnly(explicitNewOut);

    const directOut = getTimeOnly(item.out_time || item.check_out || item.checkout || item.time_out);

    if (!outTime) {
        if (directOut) {
            outTime = directOut;
        } else if (inTime && item.working_hours && item.working_hours > 0) {
            outTime = calculateOutTimeFromInAndHours(inTime, item.working_hours) || "-";
        }
    }

    return {
        inTime: inTime || "-",
        outTime: outTime || "-",
    };
}
