"use client";

import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isToday, isSameDay, addMonths, subMonths, isWithinInterval, startOfWeek, endOfWeek } from "date-fns";
import { id } from "date-fns/locale";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Users } from "lucide-react";

import { fetchLeaveApplications, fetchHolidayLists, fetchHolidayListDetail } from "@/lib/api-hrms";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

const NATIONAL_HOLIDAY_KEYWORDS = [
    // Bahasa Indonesia
    "tahun baru",
    "imlek",
    "isra",
    "miraj",
    "mi'raj",
    "nyepi",
    "waisak",
    "paskah",
    "kenaikan",
    "idul fitri",
    "lebaran",
    "idul adha",
    "kemerdekaan",
    "17 agustus",
    "maulid",
    "natal",
    "pancasila",
    "buruh",
    "cuti bersama",
    "libur nasional",
    "proklamasi",
    "hari raya",
    "wafat isa",
    "wafat yesus",
    // English (common in ERPNext default Indonesia holiday list)
    "new year",
    "chinese new year",
    "ascension",
    "good friday",
    "easter",
    "christmas",
    "labour",
    "labor",
    "vesak",
    "independence",
    "prophet"
];

function isNationalHolidayText(desc: string): boolean {
    const lower = (desc || "").toLowerCase();
    return NATIONAL_HOLIDAY_KEYWORDS.some(kw => lower.includes(kw));
}

export default function LeaveCalendarPage() {
    const [currentDate, setCurrentDate] = useState(new Date());

    const { data: responseData, isLoading } = useQuery({
        queryKey: ["leave-applications-list"],
        queryFn: () => fetchLeaveApplications({ pageIndex: 0, pageSize: 999 }),
    });

    const { data: holidaysData } = useQuery({
        queryKey: ["holidays-all"],
        queryFn: async () => {
            try {
                const lists = await fetchHolidayLists();
                const holidays = [];
                for (const list of lists) {
                    const detail = await fetchHolidayListDetail(list.name);
                    if (detail && detail.holidays) {
                        holidays.push(...detail.holidays);
                    }
                }
                return holidays;
            } catch (error) {
                console.error(error);
                return [];
            }
        },
        staleTime: 1000 * 60 * 60,
    });

    const allLeaves = responseData?.data || [];
    
    // Hanya ambil cuti yang di-approve
    const approvedLeaves = useMemo(() => {
        return allLeaves.filter(leave => leave.status === "Approved" || leave.status === "Disetujui" || leave.status === "approve");
    }, [allLeaves]);

    const leavesOnSelectedDate = useMemo(() => {
        return approvedLeaves.filter(leave => {
            if (!leave.from_date || !leave.to_date) return false;
            const from = new Date(leave.from_date);
            const to = new Date(leave.to_date);
            from.setHours(0,0,0,0);
            to.setHours(23,59,59,999);
            return isWithinInterval(currentDate, { start: from, end: to });
        });
    }, [approvedLeaves, currentDate]);

    const daysInMonth = useMemo(() => {
        const monthStart = startOfMonth(currentDate);
        const monthEnd = endOfMonth(currentDate);
        const startDate = startOfWeek(monthStart, { weekStartsOn: 1 });
        const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 });
        return eachDayOfInterval({ start: startDate, end: endDate });
    }, [currentDate]);

    const nextMonth = () => setCurrentDate(addMonths(currentDate, 1));
    const prevMonth = () => setCurrentDate(subMonths(currentDate, 1));
    const today = () => setCurrentDate(new Date());

    if (isLoading) {
        return (
            <div className="w-full space-y-6">
                <Skeleton className="h-10 w-1/3" />
                <Skeleton className="h-[600px] w-full rounded-lg" />
            </div>
        );
    }

    return (
        <div className="w-full space-y-6 pb-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex flex-col gap-1">
                    <h1 className="text-2xl font-bold tracking-tight uppercase">KALENDER CUTI</h1>
                    <p className="text-muted-foreground text-sm">
                        Pantau jadwal cuti karyawan dalam format kalender bulanan.
                    </p>
                </div>
                

                    <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" onClick={prevMonth} className="h-9 w-9 p-0">
                            <ChevronLeft className="h-4 w-4" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={today} className="font-medium min-w-[120px] h-9">
                            {format(currentDate, "MMMM yyyy", { locale: id })}
                        </Button>
                        <Button variant="outline" size="sm" onClick={nextMonth} className="h-9 w-9 p-0">
                            <ChevronRight className="h-4 w-4" />
                        </Button>
                    </div>
            </div>

            <div className="flex flex-col lg:flex-row gap-6 items-start">
                {/* Main Content (Kalender) */}
                <div className="flex-1 min-w-0 w-full">
                    <div className="bg-white dark:bg-zinc-950 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden">
                        <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/50 flex justify-between items-center">
                            <h2 className="text-lg font-semibold uppercase tracking-wider text-slate-800 dark:text-zinc-200">
                                {format(currentDate, "MMMM yyyy", { locale: id })}
                            </h2>
                        </div>
                        
                        <div className="grid grid-cols-7 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
                            {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((day) => {
                                const isWeekendStr = day === "Sab" || day === "Min";
                                return (
                                    <div key={day} className={`py-3 text-center text-sm font-semibold tracking-wide ${isWeekendStr ? 'text-red-500' : 'text-slate-500 dark:text-zinc-400'}`}>
                                        {day}
                                    </div>
                                );
                            })}
                        </div>

                        <div className="grid grid-cols-7 auto-rows-[minmax(120px,auto)] bg-slate-100 dark:bg-zinc-800 gap-[1px]">
                            {daysInMonth.map((day, i) => {
                                // Find leaves for this day
                                const dayLeaves = approvedLeaves.filter(leave => {
                                    if (!leave.from_date || !leave.to_date) return false;
                                    const from = new Date(leave.from_date);
                                    const to = new Date(leave.to_date);
                                    // Reset time to compare correctly
                                    from.setHours(0,0,0,0);
                                    to.setHours(23,59,59,999);
                                    return isWithinInterval(day, { start: from, end: to });
                                });

                                const isCurrentDay = isToday(day);
                                const isCurrentMonth = isSameMonth(day, currentDate);
                                const isWeekend = day.getDay() === 0 || day.getDay() === 6;
                                
                                const dayHolidays = holidaysData?.filter((h: any) => isSameDay(day, new Date(h.holiday_date))) || [];
                                const specificHoliday = dayHolidays.find((h: any) => {
                                    const desc = (h.description || "").replace(/<[^>]*>?/gm, '').trim().toLowerCase();
                                    return !h.weekly_off && desc !== "saturday" && desc !== "sunday" && desc !== "sabtu" && desc !== "minggu";
                                });
                                const holidayItem = specificHoliday || dayHolidays.find((h: any) => !h.weekly_off) || dayHolidays[0];
                                let holidayDesc = holidayItem?.description || "";
                                holidayDesc = holidayDesc.replace(/<[^>]*>?/gm, '').trim();
                                const isWeekendHoliday = Boolean(
                                    holidayItem?.weekly_off ||
                                    holidayDesc.toLowerCase() === "saturday" ||
                                    holidayDesc.toLowerCase() === "sunday" ||
                                    holidayDesc.toLowerCase() === "sabtu" ||
                                    holidayDesc.toLowerCase() === "minggu"
                                );

                                const hasHolidayOrEvent = Boolean(holidayItem && !isWeekendHoliday && holidayDesc);
                                const isNationalHoliday = hasHolidayOrEvent && isNationalHolidayText(holidayDesc);
                                const isOfficeEvent = hasHolidayOrEvent && !isNationalHolidayText(holidayDesc);
                                const hasEvent = isOfficeEvent;
                                const isRedDate = isWeekend || isNationalHoliday;

                                const isSelected = isSameDay(day, currentDate);

                                return (
                                    <div 
                                        key={day.toISOString()} 
                                        onClick={() => setCurrentDate(day)}
                                        className={`p-2 flex flex-col gap-1 transition-all duration-150 overflow-hidden cursor-pointer relative bg-white dark:bg-zinc-950 ${
                                            isSelected
                                                ? "ring-2 ring-inset ring-blue-500 dark:ring-blue-400 z-10 rounded-lg shadow-xs bg-slate-50/50 dark:bg-zinc-900/50"
                                                : "hover:bg-slate-50 dark:hover:bg-zinc-900"
                                        }`}
                                    >
                                        <div className="flex justify-start mb-1">
                                            {hasHolidayOrEvent ? (
                                                <TooltipProvider delayDuration={200}>
                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <div className="flex flex-col items-center w-7 cursor-pointer group/holiday">
                                                                <div className={`flex items-center justify-center w-7 h-7 text-sm rounded-full transition-all ${
                                                                    isCurrentDay
                                                                        ? isSelected
                                                                            ? "bg-blue-600 dark:bg-blue-500 text-white font-bold shadow-sm"
                                                                            : "bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 font-bold"
                                                                        : isSelected
                                                                            ? isRedDate
                                                                                ? "border-2 border-blue-600 dark:border-blue-400 text-red-500 font-bold"
                                                                                : "border-2 border-blue-600 dark:border-blue-400 text-blue-600 dark:text-blue-400 font-bold"
                                                                            : !isCurrentMonth
                                                                                ? "text-slate-300 dark:text-zinc-700 font-normal"
                                                                                : isRedDate
                                                                                    ? "text-red-500 font-bold"
                                                                                    : "text-slate-700 dark:text-zinc-200 font-bold"
                                                                }`}>
                                                                    {format(day, "d")}
                                                                </div>
                                                                <div 
                                                                    className={`w-4 h-[3px] rounded-full mt-1 transition-all group-hover/holiday:w-5 ${
                                                                        isOfficeEvent 
                                                                            ? "bg-blue-500 shadow-xs shadow-blue-500/50" 
                                                                            : "bg-red-500 shadow-xs shadow-red-500/50"
                                                                    }`} 
                                                                />
                                                            </div>
                                                        </TooltipTrigger>
                                                        <TooltipContent side="top" className="text-xs">
                                                            <p className="font-semibold">{holidayDesc}</p>
                                                        </TooltipContent>
                                                    </Tooltip>
                                                </TooltipProvider>
                                            ) : (
                                                <div className="flex flex-col items-center w-7">
                                                    <div className={`flex items-center justify-center w-7 h-7 text-sm rounded-full transition-all ${
                                                        isCurrentDay
                                                            ? isSelected
                                                                ? "bg-blue-600 dark:bg-blue-500 text-white font-bold shadow-sm"
                                                                : "bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 font-bold"
                                                            : isSelected
                                                                ? isRedDate
                                                                    ? "border-2 border-blue-600 dark:border-blue-400 text-red-500 font-bold"
                                                                    : "border-2 border-blue-600 dark:border-blue-400 text-blue-600 dark:text-blue-400 font-bold"
                                                                : !isCurrentMonth
                                                                    ? "text-slate-300 dark:text-zinc-700 font-normal"
                                                                    : isRedDate
                                                                        ? "text-red-500 font-bold"
                                                                        : "text-slate-700 dark:text-zinc-200 font-bold"
                                                    }`}>
                                                        {format(day, "d")}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex-1 overflow-y-auto space-y-1 no-scrollbar pb-1">
                                            {isNationalHoliday && (
                                                <div 
                                                    className="text-[10px] px-2 py-0.5 flex items-center gap-1.5 rounded-full truncate border bg-red-50 dark:bg-red-500/15 text-red-700 dark:text-red-300 border-red-200 dark:border-red-500/30 font-medium"
                                                    title={holidayDesc}
                                                >
                                                    <div className="w-1.5 h-1.5 rounded-full shrink-0 bg-red-500"></div>
                                                    <span className="truncate">{holidayDesc}</span>
                                                </div>
                                            )}
                                            {isOfficeEvent && (
                                                <div 
                                                    className="text-[10px] px-2 py-0.5 flex items-center gap-1.5 rounded-full truncate border bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-500/30 font-medium"
                                                    title={holidayDesc}
                                                >
                                                    <div className="w-1.5 h-1.5 rounded-full shrink-0 bg-blue-500"></div>
                                                    <span className="truncate">{holidayDesc}</span>
                                                </div>
                                            )}
                                            {dayLeaves.slice(0, hasHolidayOrEvent ? 1 : 2).map((leave, i) => (
                                                <div 
                                                    key={`${leave.name}-${i}`}
                                                    className="text-[10px] px-2 py-0.5 flex items-center gap-1.5 rounded-full truncate cursor-pointer border bg-purple-50 dark:bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-500/30 font-medium"
                                                    title={`${leave.employee_name}`}
                                                >
                                                    <div className="w-1.5 h-1.5 rounded-full shrink-0 bg-purple-500"></div>
                                                    <span className="truncate">{leave.employee_name}</span>
                                                </div>
                                            ))}
                                            {dayLeaves.length > (hasHolidayOrEvent ? 1 : 2) && (
                                                <div className="text-[10px] px-2 py-0.5 text-slate-500 dark:text-zinc-400 font-medium">
                                                    +{dayLeaves.length - (hasHolidayOrEvent ? 1 : 2)} lainnya
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Right Sidebar (Detail Tanggal) */}
                <div className="w-full lg:w-[320px] shrink-0 space-y-6">
                    <div className="flex flex-col text-sm bg-white dark:bg-zinc-950 rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden shadow-sm">
                        <div className="p-5 border-b border-zinc-200 dark:border-zinc-800">
                            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Detail Tanggal</h2>
                            <p className="text-slate-500 dark:text-zinc-400 mt-1">{format(currentDate, "EEEE, d MMMM yyyy", { locale: id })}</p>
                        </div>
                        <div className="p-5 space-y-6">
                            
                            {(() => {
                                const dayHolidays = holidaysData?.filter((h: any) => isSameDay(currentDate, new Date(h.holiday_date))) || [];
                                const specificHoliday = dayHolidays.find((h: any) => {
                                    const d = (h.description || "").replace(/<[^>]*>?/gm, '').trim().toLowerCase();
                                    return !h.weekly_off && d !== "saturday" && d !== "sunday" && d !== "sabtu" && d !== "minggu";
                                });
                                const selectedHoliday = specificHoliday || dayHolidays.find((h: any) => !h.weekly_off) || dayHolidays[0];
                                let desc = selectedHoliday?.description || "";
                                desc = desc.replace(/<[^>]*>?/gm, '').trim();
                                
                                const isWeekendHolidayDesc = Boolean(
                                    selectedHoliday?.weekly_off ||
                                    desc.toLowerCase() === "saturday" ||
                                    desc.toLowerCase() === "sunday" ||
                                    desc.toLowerCase() === "sabtu" ||
                                    desc.toLowerCase() === "minggu"
                                );
                                const hasHoliday = Boolean(selectedHoliday && !isWeekendHolidayDesc && desc);
                                const isNational = hasHoliday && isNationalHolidayText(desc);
                                const isOffice = hasHoliday && !isNationalHolidayText(desc);

                                return (
                                    <>
                                        {/* HARI LIBUR / EVENT KANTOR */}
                                        {hasHoliday && (
                                            <div className="mb-4">
                                                <div className={`flex items-start gap-2.5 p-3 rounded-lg border ${
                                                    isNational 
                                                        ? "bg-red-50/70 dark:bg-red-950/30 border-red-200/60 dark:border-red-900/40" 
                                                        : "bg-blue-50/70 dark:bg-blue-950/30 border-blue-200/60 dark:border-blue-900/40"
                                                }`}>
                                                    <div className={`w-2 h-2 rounded-full mt-1 shrink-0 ${isNational ? "bg-red-500" : "bg-blue-500"}`}></div>
                                                    <p className="font-medium text-slate-800 dark:text-zinc-200 text-sm leading-tight">
                                                        {desc}
                                                    </p>
                                                </div>
                                            </div>
                                        )}

                                        {/* CUTI KARYAWAN */}
                                        <div className="space-y-3">
                                            <div className="flex items-center gap-2 text-[11px] font-bold text-purple-600 dark:text-purple-400 tracking-wider">
                                                <div className="w-2.5 h-2.5 rounded-full bg-purple-500"></div>
                                                CUTI KARYAWAN ({leavesOnSelectedDate.length})
                                            </div>
                                            {leavesOnSelectedDate.length > 0 ? (
                                                <div className="space-y-0.5 mt-1">
                                                    {leavesOnSelectedDate.map((leave, i) => (
                                                        <div key={i} className="flex items-center gap-2.5 py-1.5">
                                                            <div className="w-1.5 h-1.5 rounded-full bg-purple-500 shrink-0"></div>
                                                            <p className="font-medium text-slate-700 dark:text-zinc-200 text-sm">{leave.employee_name}</p>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <div className="flex items-center gap-3 bg-slate-50 dark:bg-zinc-900/50 border border-slate-100 dark:border-zinc-800/50 rounded-lg p-4 text-slate-500 dark:text-zinc-500">
                                                    <Users className="w-5 h-5 shrink-0" />
                                                    <p className="text-xs leading-relaxed">Tidak ada karyawan yang cuti pada tanggal ini.</p>
                                                </div>
                                            )}
                                        </div>
                                    </>
                                );
                            })()}
                        </div>
                    </div>
                </div>
            </div>
        </div>
        
    );
}
