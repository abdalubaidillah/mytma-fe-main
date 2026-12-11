"use client";

import { useState } from "react";
import { Search, Filter, FileText } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import {
  Avatar,
  AvatarFallback,
} from "@/components/ui/avatar";

export default function AssetApprovalPage() {
  const [statusTab, setStatusTab] = useState("pending");

  const data = [
    {
      id: 1,
      employee_name: "Alvan",
      asset_name: "Laptop Dell",
      submitted_on: "11-12-2026",
      status: "Pending",
    },
    {
      id: 2,
      employee_name: "Wildan",
      asset_name: "Proyektor Epson",
      submitted_on: "10-12-2026",
      status: "Approved",
    },
    {
      id: 3,
      employee_name: "Abdal",
      asset_name: "Printer Canon",
      submitted_on: "09-12-2026",
      status: "Rejected",
    },
  ];

  const filteredData = data.filter((item) => {
    if (statusTab === "all") return true;
    if (statusTab === "pending") return item.status === "Pending";
    if (statusTab === "approved") return item.status === "Approved";
    if (statusTab === "rejected") return item.status === "Rejected";
    return true;
  });

  const getAvatarColor = (name: string) => {
    const colors = [
      "bg-blue-500",
      "bg-green-500",
      "bg-purple-500",
      "bg-yellow-500",
      "bg-pink-500",
    ];

    return colors[name.charCodeAt(0) % colors.length];
  };

  return (
    <div className="space-y-6 pb-12">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Pusat Persetujuan Asset
        </h1>

        <p className="text-muted-foreground text-sm mt-1">
          Satu kotak masuk terpadu untuk semua persetujuan peminjaman asset.
        </p>
      </div>

      <Tabs
        defaultValue="pending"
        value={statusTab}
        onValueChange={setStatusTab}
        className="w-full"
      >
        <TabsList className="mb-4">
          <TabsTrigger value="pending">Menunggu</TabsTrigger>
          <TabsTrigger value="approved">Disetujui</TabsTrigger>
          <TabsTrigger value="rejected">Ditolak</TabsTrigger>
          <TabsTrigger value="all">Semua</TabsTrigger>
        </TabsList>

        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="flex items-center p-4 border-b gap-2">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />

              <Input
                placeholder="Cari Peminjam..."
                className="pl-9"
              />
            </div>

            <Button
              variant="outline"
              size="icon"
            >
              <Filter className="h-4 w-4" />
            </Button>
          </div>

          <Table>
            <TableHeader className="bg-slate-50">
              <TableRow>
                <TableHead>Peminjam</TableHead>
                <TableHead>Tanggal Pengajuan</TableHead>
                <TableHead>Asset</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-center">
                  Aksi
                </TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {filteredData.map((item) => (
                <TableRow
                  key={item.id}
                  className="hover:bg-slate-50"
                >
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar
                        className={`h-9 w-9 text-white ${getAvatarColor(
                          item.employee_name
                        )}`}
                      >
                        <AvatarFallback className="bg-transparent">
                          {item.employee_name.charAt(0)}
                        </AvatarFallback>
                      </Avatar>

                      <span className="font-medium">
                        {item.employee_name}
                      </span>
                    </div>
                  </TableCell>

                  <TableCell>
                    {item.submitted_on}
                  </TableCell>

                  <TableCell>
                    {item.asset_name}
                  </TableCell>

                  <TableCell>
                    <span
                      className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ${
                        item.status === "Approved"
                          ? "bg-green-100 text-green-700"
                          : item.status === "Rejected"
                          ? "bg-red-100 text-red-700"
                          : "bg-yellow-100 text-yellow-700"
                      }`}
                    >
                      {item.status === "Approved"
                        ? "Disetujui"
                        : item.status === "Rejected"
                        ? "Ditolak"
                        : "Menunggu"}
                    </span>
                  </TableCell>

                  <TableCell className="text-center">
                    <Button
                      variant="ghost"
                      size="icon"
                    >
                      <FileText className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Tabs>
    </div>
  );
}