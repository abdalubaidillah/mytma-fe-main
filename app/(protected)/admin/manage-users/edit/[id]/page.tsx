import EditPageManageUsers from "@/components/admin/manage-users/edit-page";
export default async function Page({
    params
}: {
    params: Promise<{ id: string }>
}) {
    const { id } = await params;

    return (
        <EditPageManageUsers user_id={id} />
    )
}