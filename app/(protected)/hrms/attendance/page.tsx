import { redirect } from "next/navigation";

export default function AttendanceDashboardPage() {
    redirect("/dashboard?tab=attendance");
}
