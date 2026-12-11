import { redirect } from "next/navigation";

export default function LeaveDashboardPage() {
    redirect("/dashboard?tab=leave");
}
