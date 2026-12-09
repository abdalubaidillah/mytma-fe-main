import * as React from "react"

import { cn } from "@/lib/utils"
import { Button } from "./button";
import { EyeIcon, EyeOffIcon } from "lucide-react";

function InputPassword({ className, ...props }: React.ComponentProps<"input">) {
  const [isVisible, setIsVisible] = React.useState<boolean>(false);

  return (
    <div className="relative">
      <input
        type={isVisible ? "text" : "password"}
        data-slot="input"
        className={cn(
          "file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground dark:bg-input/30 border-input h-9 w-full min-w-0 rounded-md border bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
          "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]",
          "aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
          className
        )}
        {...props}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => setIsVisible(prevState => !prevState)}
        className="text-muted-foreground focus-visible:ring-ring/50 absolute inset-y-0 right-0 rounded-l-none hover:bg-transparent"
      >
        {isVisible ? <EyeOffIcon /> : <EyeIcon />}
        <span className="sr-only">{isVisible ? "Hide password" : "Show password"}</span>
      </Button>
    </div>

  )
}

export { InputPassword }
