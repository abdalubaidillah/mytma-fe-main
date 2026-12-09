"use client";

import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

export function AccountBackButton() {
  const router = useRouter();

  return (
    <Button
      variant="default"
      className="mb-4"
      onClick={() => router.push("/")}
    >
      Back
    </Button>
  );
}
