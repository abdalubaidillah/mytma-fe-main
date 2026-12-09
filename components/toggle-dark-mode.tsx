"use client"

import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"

import { Button } from "@/components/ui/button"

export function ToggleDarkMode() {
    const { theme, setTheme } = useTheme();

    return (
        <Button className="w-full" onClick={() => setTheme(prev => prev === "light" ? "dark" : "light")}>
            <div className="relative">
                <Moon className="h-[1.2rem] w-[1.2rem] scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90" />
                <Sun className="absolute inset-0 h-[1.2rem] w-[1.2rem] scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0" />
            </div>
            {theme === "light" ? "Dark Mode" : "Light Mode"}
        </Button>

    )
}
