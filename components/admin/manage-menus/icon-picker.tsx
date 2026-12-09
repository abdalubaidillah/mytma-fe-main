"use client";

import * as LucideIcons from "lucide-react";
import { useState, useMemo } from "react";
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from "@/components/ui/combobox-base-ui";
import { Item, ItemContent, ItemMedia, ItemTitle } from "@/components/ui/item";
import { InputGroupAddon } from "@/components/ui/input-group";

// Get all icon names from LucideIcons
const iconList = Object.keys(LucideIcons).filter((key) => isNaN(Number(key)) && key !== "createLucideIcon" && key !== "default" && !key.endsWith("Icon"));

interface IconPickerProps {
    value?: string;
    onChange: (value: string) => void;
}

export function IconPicker({ value, onChange }: IconPickerProps) {
    const [search, setSearch] = useState("");

    console.log(search);

    const SelectedIcon = value && LucideIcons[value as keyof typeof LucideIcons] as LucideIcons.LucideIcon ? LucideIcons[value as keyof typeof LucideIcons] as LucideIcons.LucideIcon : null;

    // Filter icons for performance
    const filteredIcons = useMemo(() => {
        let results = iconList;
        if (search) {
            results = iconList.filter((icon) => icon.toLowerCase().includes(search.toLowerCase()));
        }
        results = results.slice(0, 50);

        // Ensure selected value is present in items to prevent state reset
        if (value && !results.includes(value)) {
            return [...results, value];
        }

        return results;
    }, [search, value]);

    return (
        <Combobox
            items={filteredIcons}
            value={value || null}
            onValueChange={(currentValue) => {
                onChange(currentValue === value || !currentValue ? "" : currentValue);
                // setSearch("");
            }}
            onInputValueChange={(val) => {
                setSearch(val ?? "");
            }}
            inputValue={search}
        >
            <ComboboxInput
                placeholder="Pilih Icon..."
            >
                <InputGroupAddon>
                    {SelectedIcon && <SelectedIcon className="h-4 w-4" />}
                </InputGroupAddon>
            </ComboboxInput>
            <ComboboxContent>
                <ComboboxEmpty>Icon tidak ditemukan</ComboboxEmpty>
                <ComboboxList>
                    {(item) => {
                        const Icon = LucideIcons[item as keyof typeof LucideIcons] as LucideIcons.LucideIcon;

                        return (
                            <ComboboxItem key={item} value={item}>
                                <Item size="sm" className="p-0">
                                    <ItemMedia>
                                        <Icon className="mr-2 h-4 w-4" />
                                    </ItemMedia>
                                    <ItemContent>
                                        <ItemTitle>
                                            {item}
                                        </ItemTitle>
                                    </ItemContent>
                                </Item>
                            </ComboboxItem>
                        );
                    }}
                </ComboboxList>
            </ComboboxContent>
        </Combobox>
    );
}
