"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import Image from "next/image";
import { Skeleton } from "./ui/skeleton";

type Variant = "light" | "dark" | "red" | "icon";

interface ThemedImageProps
  extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  alt?: string | undefined;
  width?: number;
  height?: number;
  variant?: Variant;
}

const logo = {
  icon: "/tema-logo/tema-icon.png",
  light: "/tema-logo/tema-light.png",
  dark: "/tema-logo/tema-dark.png",
  red: "/tema-logo/tema-red.png",
}

export default function ThemedLogo({
  width = 280,
  height = 280,
  variant = "light",
  alt = "logo",
  className,
  ...props
}: ThemedImageProps) {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false); 

  const isDark = resolvedTheme === "dark";

  const src: string = React.useMemo(() => {
    if (variant === "icon") {
      return logo.icon;
    }

    if (variant === "red") {
      return logo.red;
    }

    return isDark ? logo.dark : logo.light;
  }, [variant, isDark]);
  
  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <Skeleton
        style={{
          width: width ? Number(width) : 120,
          height: height ? Number(height) : 40
        }}
        className={className}
      />
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      width={width}
      height={height}
      className={cn("object-contain bg-transparent!", className)}
      {...props}
    />
  );
}
