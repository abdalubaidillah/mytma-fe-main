import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export function uniqueObjects<Type extends Record<string, string | number>>(
    array_of_objects: Type[],
    key: string
): Type[] {
    return array_of_objects.filter(
        (obj1, i, arr) => obj1[key] !== null && arr.findIndex((obj2) => obj2[key] === obj1[key]) === i
    );
}

export function formatBytes(bytes: number, decimals = 2) {
    if (!+bytes) return "0 Bytes";

    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ["Bytes", "KiB", "MiB", "GiB", "TiB", "PiB", "EiB", "ZiB", "YiB"];

    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

export const passwordChecks = (password: string) => ({
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    symbol: /[^A-Za-z0-9]/.test(password),
});

export const strongPassword = (val: string) => {
    const checks = passwordChecks(val);
    return Object.values(checks).every(Boolean);
};

export function extractTime(date: Date) {
    const diff = isNaN(Math.max(0, date.getTime() - Date.now())) ? 0 : Math.max(0, date.getTime() - Date.now());

    const totalSeconds = Math.floor(diff / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return { hours, minutes, seconds };
}

export function normalizeStringType(g: string | null | undefined) {
    return g ?? undefined;
}