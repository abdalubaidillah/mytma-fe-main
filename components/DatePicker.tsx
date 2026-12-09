"use client";

import Flatpickr from "react-flatpickr";
import "flatpickr/dist/themes/material_blue.css";
import { Indonesian } from "flatpickr/dist/l10n/id";

interface DateRangePickerProps {
  value: [Date | null, Date | null];
  onChange: (range: [Date | null, Date | null]) => void;
  placeholder?: string;
  className?: string;
}

export default function DateRangePicker({
  value,
  onChange,
  placeholder = "Pilih rentang tanggal",
  className = "",
}: DateRangePickerProps) {
  return (
    <Flatpickr
      value={value.filter(Boolean) as Date[]}
      options={{
        mode: "range",
        locale: Indonesian,
        dateFormat: "Y-M-d",
        altInput: true,
        altFormat: "d-m-Y",
      }}
      onChange={(dates) => {
        onChange([dates[0] ?? null, dates[1] ?? null]);
      }}
      className={`w-full rounded border border-slate-300 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none ${className}`}
      placeholder={placeholder}
    />
  );
}