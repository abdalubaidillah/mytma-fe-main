"use client";

import * as React from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";

export const MONTHS = [
  { value: "1", label: "Januari" },
  { value: "2", label: "Februari" },
  { value: "3", label: "Maret" },
  { value: "4", label: "April" },
  { value: "5", label: "Mei" },
  { value: "6", label: "Juni" },
  { value: "7", label: "Juli" },
  { value: "8", label: "Agustus" },
  { value: "9", label: "September" },
  { value: "10", label: "Oktober" },
  { value: "11", label: "November" },
  { value: "12", label: "Desember" },
];

const currentYear = new Date().getFullYear();
export const YEARS = Array.from({ length: 11 }, (_, i) => {
  const year = currentYear - 5 + i;
  return { value: String(year), label: String(year) };
});

export interface PeriodFilterProps {
  defaultMonth?: string;
  defaultYear?: string;
  onFilterChange?: (month: string, year: string) => void;
  className?: string;
  hideLabel?: boolean;
}

export function PeriodFilter({
  defaultMonth,
  defaultYear,
  onFilterChange,
  className,
  hideLabel,
}: PeriodFilterProps) {
  const today = new Date();
  const initialMonth = defaultMonth || String(today.getMonth() + 1);
  const initialYear = defaultYear || String(today.getFullYear());

  const [month, setMonth] = React.useState(initialMonth);
  const [year, setYear] = React.useState(initialYear);

  React.useEffect(() => {
    if (defaultMonth) setMonth(defaultMonth);
  }, [defaultMonth]);

  React.useEffect(() => {
    if (defaultYear) setYear(defaultYear);
  }, [defaultYear]);

  const handleMonthChange = (newMonth: string) => {
    setMonth(newMonth);
    onFilterChange?.(newMonth, year);
  };

  const handleYearChange = (newYear: string) => {
    setYear(newYear);
    onFilterChange?.(month, newYear);
  };

  return (
    <div className={`flex flex-wrap items-center gap-4 ${className || ""}`}>
      <div className="flex items-center gap-2">
        {!hideLabel && (
          <Label className="text-sm font-medium text-muted-foreground whitespace-nowrap">
            Periode:
          </Label>
        )}
        <Select value={month} onValueChange={handleMonthChange}>
          <SelectTrigger className="w-[140px] h-9">
            <SelectValue placeholder="Pilih Bulan" />
          </SelectTrigger>
          <SelectContent>
            {MONTHS.map((m) => (
              <SelectItem key={m.value} value={m.value}>
                {m.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center gap-2">
        <Select value={year} onValueChange={handleYearChange}>
          <SelectTrigger className="w-[100px] h-9">
            <SelectValue placeholder="Pilih Tahun" />
          </SelectTrigger>
          <SelectContent>
            {YEARS.map((y) => (
              <SelectItem key={y.value} value={y.value}>
                {y.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
