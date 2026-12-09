"use client";

import * as React from "react";
import { Check, ChevronDown, Loader2, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";

export type ComboboxOption = {
    label: string;
    value: string;
};

interface ComboboxProps {
    options: ComboboxOption[];
    value?: string | string[];
    onChange?: (value: unknown) => void;
    placeholder?: string;
    searchPlaceholder?: string;
    emptyMessage?: string;
    multiple?: boolean;
    className?: string;
    disabled?: boolean;
    loading?: boolean;
    modal?: boolean;
    side?: "top" | "bottom" | "left" | "right";
    avoidCollisions?: boolean;
}

export function Combobox({
    options = [],
    value,
    onChange,
    placeholder = "Select option...",
    searchPlaceholder,
    emptyMessage = "No option found.",
    multiple = false,
    className,
    disabled = false,
    loading = false,
    modal = true,
    side = "bottom",
    avoidCollisions = false,
}: ComboboxProps) {
    const [open, setOpen] = React.useState(false);

    const selectedValues = React.useMemo(() => {
        if (!value) return [];
        return Array.isArray(value) ? value : [value];
    }, [value]);

    const handleSelect = (currentValue: string) => {
        if (multiple) {
            const newValue = selectedValues.includes(currentValue)
                ? selectedValues.filter((v) => v !== currentValue)
                : [...selectedValues, currentValue];
            onChange?.(newValue);
        } else {
            onChange?.(currentValue === value ? "" : currentValue);
            setOpen(false);
        }
    };

    const handleRemove = (v: string) => {
        if (multiple && Array.isArray(value)) {
            onChange?.(value.filter((item) => item !== v));
        }
    };

    return (
        <Popover open={open} onOpenChange={setOpen} modal={modal}>
            <PopoverTrigger asChild>
                <div
                    role="combobox"
                    aria-expanded={open}
                    className={cn(
                        buttonVariants({ variant: "outline" }),
                        "w-full justify-between h-auto min-h-10 text-left font-normal hover:bg-background cursor-pointer",
                        (disabled || loading) && "pointer-events-none opacity-50",
                        className
                    )}
                    tabIndex={disabled || loading ? -1 : 0}
                    onClick={() => !disabled && !loading && setOpen(!open)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            if (!disabled && !loading) setOpen(!open);
                        }
                    }}
                >
                    <div className="flex flex-wrap gap-1 items-center">
                        {loading ? (
                            <div className="flex items-center gap-2">
                                <Loader2 className="h-4 w-4 animate-spin" />
                                <span className="text-muted-foreground">Loading...</span>
                            </div>
                        ) : selectedValues.length > 0 ? (
                            multiple ? (
                                selectedValues.map((v) => {
                                    const option = options.find((o) => o.value === v);
                                    return (
                                        <Badge
                                            key={v}
                                            variant="secondary"
                                            className="mr-1"
                                        >
                                            {option?.label || v}
                                            <span
                                                role="button"
                                                aria-label={`Remove ${option?.label || v}`}
                                                className="ml-1 ring-offset-background rounded-full outline-hidden focus:ring-2 focus:ring-ring focus:ring-offset-2 cursor-pointer"
                                                onKeyDown={(e) => {
                                                    if (e.key === "Enter") {
                                                        e.stopPropagation();
                                                        handleRemove(v);
                                                    }
                                                }}
                                                onMouseDown={(e) => {
                                                    e.preventDefault();
                                                    e.stopPropagation();
                                                }}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleRemove(v);
                                                }}
                                            >
                                                <X className="h-3 w-3 text-muted-foreground hover:text-foreground" />
                                            </span>
                                        </Badge>
                                    );
                                })
                            ) : (
                                options.find((option) => option.value === value)?.label || value
                            )
                        ) : (
                            <span className="text-muted-foreground">{placeholder}</span>
                        )}
                    </div>
                    <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </div>
            </PopoverTrigger>
            <PopoverContent
                side={side}
                avoidCollisions={avoidCollisions}
                className="w-[--radix-popover-trigger-width] p-0"
                align="start"
            >
                <Command>
                    <CommandInput placeholder={searchPlaceholder || `Cari ${placeholder.replace(/^Pilih\s*/i, "").toLowerCase()}...`} />
                    <CommandList>
                        <CommandEmpty>{emptyMessage}</CommandEmpty>
                        <CommandGroup>
                            {options.map((option) => (
                                <CommandItem
                                    key={option.value}
                                    value={option.label}
                                    onSelect={() => handleSelect(option.value)}
                                >
                                    <Check
                                        className={cn(
                                            "mr-2 h-4 w-4",
                                            selectedValues.includes(option.value) ? "opacity-100" : "opacity-0"
                                        )}
                                    />
                                    {option.label}
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}
