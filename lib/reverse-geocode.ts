/**
 * Reverse-geocode utility with in-memory cache and Nominatim rate-limiting (1 req/sec).
 * Cache key = coordinates rounded to 4 decimal places (~11m precision).
 */

const cache = new Map<string, string>();
const pendingRequests = new Map<string, Promise<string>>();
let lastRequestTime = 0;

function getCacheKey(lat: number, lng: number): string {
    return `${lat.toFixed(4)},${lng.toFixed(4)}`;
}

/** Returns true if both coords are essentially zero (no real GPS data). */
export function isZeroCoord(lat: number, lng: number): boolean {
    return Math.abs(lat) < 0.0001 && Math.abs(lng) < 0.0001;
}

/**
 * Reverse-geocode a lat/lng to a district/kecamatan name.
 * Cached per rounded coordinate. Rate-limited to 1 req/sec for Nominatim.
 * Returns "-" for zero coordinates.
 */
export async function reverseGeocode(lat: number, lng: number): Promise<string> {
    if (isZeroCoord(lat, lng)) return "-";

    const key = getCacheKey(lat, lng);

    if (cache.has(key)) return cache.get(key)!;

    // Deduplicate in-flight requests for the same cache key
    if (pendingRequests.has(key)) return pendingRequests.get(key)!;

    const promise = (async () => {
        // Rate limit: wait at least 1100ms between requests
        const now = Date.now();
        const wait = 1100 - (now - lastRequestTime);
        if (wait > 0) {
            await new Promise(r => setTimeout(r, wait));
        }
        lastRequestTime = Date.now();

        try {
            const res = await fetch(
                `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`,
                { headers: { "Accept-Language": "id-ID,id;q=0.9" } }
            );
            const data = await res.json();
            const addr = data?.address || {};
            
            const parts: string[] = [];
            
            // 1. Desa / Kelurahan
            if (addr.village) parts.push(`Desa ${addr.village}`);
            else if (addr.suburb) parts.push(`Kel. ${addr.suburb}`);
            else if (addr.hamlet) parts.push(`Dusun ${addr.hamlet}`);
            
            // 2. Kecamatan
            if (addr.city_district) parts.push(`Kec. ${addr.city_district}`);
            else if (addr.district) parts.push(`Kec. ${addr.district}`);
            
            // 3. Kota / Kabupaten
            if (addr.city) parts.push(addr.city);
            else if (addr.town) parts.push(addr.town);
            else if (addr.county) parts.push(addr.county);
            
            const locationStr = parts.length > 0 ? parts.join(", ") : "Area Tidak Dikenal";
            
            cache.set(key, locationStr);
            return locationStr;
        } catch {
            return "Gagal membaca area";
        } finally {
            pendingRequests.delete(key);
        }
    })();

    pendingRequests.set(key, promise);
    return promise;
}
