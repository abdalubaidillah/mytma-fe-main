export const BASE = "";
export async function fetchHolidayLists() {
    const res = await fetch(`https://mytma.api.erp.cloud/api/api/resource/Holiday List?fields=["*"]&limit_page_length=0`);
    if (!res.ok) throw new Error('Failed to fetch Holiday Lists');
    return await res.json();
}
fetchHolidayLists().then(r => console.log(JSON.stringify(r.data[0], null, 2))).catch(e => console.error(e));
