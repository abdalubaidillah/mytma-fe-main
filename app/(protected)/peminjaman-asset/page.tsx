
"use client";

import { ClipboardList } from "lucide-react";

export default function PeminjamanAssetPage() {
    return (
        <div className="flex flex-col gap-6 p-6">
            {/* Header Halaman */}
            <div>
                <h1 className="text-2xl font-bold tracking-tight">
                    Peminjaman Asset
                </h1>
                <p className="text-muted-foreground">
                    Kelola pengajuan peminjaman asset perusahaan.
                </p>
            </div>

            {/* Konten Halaman */}
            <div className="flex min-h-[300px] flex-col items-center justify-center rounded-xl border border-dashed bg-card p-8 text-center">
                <div className="mb-4 rounded-full bg-muted p-4">
                    <ClipboardList className="h-10 w-10 text-muted-foreground" />
                </div>

                <h2 className="text-lg font-semibold">
                    Halaman Peminjaman Asset
                </h2>

                <p className="mt-2 max-w-md text-sm text-muted-foreground">
                    Halaman ini sudah tersedia. Fitur peminjaman asset
                    akan dikembangkan di sini.
                </p>
            </div>
        </div>
    );
}
