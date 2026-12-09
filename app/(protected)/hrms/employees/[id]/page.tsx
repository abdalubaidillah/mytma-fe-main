import Employee360 from "@/components/hrms/employees/employee-360";

export default async function EmployeeDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const decodedId = decodeURIComponent(id);
    
    return (
        <Employee360 employeeId={decodedId} />
    );
}
