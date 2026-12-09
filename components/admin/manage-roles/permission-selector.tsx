"use client";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Command, CommandInput } from "@/components/ui/command";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2 } from "lucide-react";
import { useMemo, useState } from "react";

interface Option {
    value: string;
    label: string;
    path: string;
}

interface PermissionSelectorProps {
    value: string[];
    onChange: (value: string[]) => void;
    options: Option[];
    loading?: boolean;
}

export function PermissionSelector({ value, onChange, options, loading }: PermissionSelectorProps) {
    const [searchQuery, setSearchQuery] = useState("");

    const filteredOptions = useMemo(() => {
        if (!searchQuery) return options;
        return options.filter((option) =>
            option.label.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }, [options, searchQuery]);

    const isAllSelected = useMemo(() => {
        if (filteredOptions.length === 0) return false;
        return filteredOptions.every((option) => value.includes(option.value));
    }, [filteredOptions, value]);

    const handleSelectAll = () => {
        if (isAllSelected) {
            const newValues = value.filter(
                (v) => !filteredOptions.some((opt) => opt.value === v)
            );
            onChange(newValues);
        } else {
            const newValues = [...value];
            filteredOptions.forEach((option) => {
                if (!newValues.includes(option.value)) {
                    newValues.push(option.value);
                }
            });
            onChange(newValues);
        }
    };

    const toggleOption = (optionValue: string) => {
        if (value.includes(optionValue)) {
            onChange(value.filter((v) => v !== optionValue));
        } else {
            onChange([...value, optionValue]);
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center h-40 border rounded-md">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-3 border rounded-md p-4 overflow-hidden">
            <div className="flex items-center gap-2">
                <Command className="border rounded-md">
                    <CommandInput
                        placeholder="Cari permissions..."
                        value={searchQuery}
                        onValueChange={setSearchQuery}
                    />
                </Command>
            </div>

            <div className="flex items-center justify-between pb-2 border-b">
                <div className="text-sm text-muted-foreground">
                    {value.length} terpilih
                </div>

                <div className="flex items-center gap-2">
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={handleSelectAll}
                        disabled={loading || filteredOptions.length === 0}
                        className="h-8"
                    >
                        {isAllSelected ? "Hapus Semua" : "Pilih Semua"}
                    </Button>
                </div>
            </div>


            <ScrollArea className="h-[300px] pr-4">
                <div className="flex flex-col gap-2">
                    {filteredOptions.length === 0 ? (
                        <p className="text-sm text-center text-muted-foreground py-8">
                            Tidak ada permission ditemukan.
                        </p>
                    ) : (
                        filteredOptions.map((option) => (
                            <div
                                key={option.value}
                                className="flex items-center space-x-2 border p-2 rounded-md hover:bg-muted/50"
                            >
                                <Checkbox
                                    id={option.value}
                                    checked={value.includes(option.value)}
                                    onCheckedChange={() => toggleOption(option.value)}
                                />
                                <Label
                                    htmlFor={option.value}
                                    className="flex-1 cursor-pointer font-normal"
                                >
                                    {option.label}
                                </Label>
                                <span className="text-xs text-muted-foreground">{option.path}</span>
                            </div>
                        ))
                    )}
                </div>
            </ScrollArea >
        </div >
    );
}
