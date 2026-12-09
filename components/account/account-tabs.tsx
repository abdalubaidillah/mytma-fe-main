"use client";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePathname, useRouter } from "next/navigation";

export function AccountTabs() {
  const pathname = usePathname();
  const router = useRouter();

  const value = pathname.includes("change-password")
    ? "password"
    : "profile";

  return (
    <Tabs
      value={value}
      onValueChange={(v) => {
        if (v === "profile") router.push("/account/profile");
        if (v === "password") router.push("/account/change-password");
      }}
      className="mb-6"
    >
      <TabsList>
        <TabsTrigger value="profile">Account Settings</TabsTrigger>
        <TabsTrigger value="password">Change Password</TabsTrigger>
      </TabsList>
    </Tabs>
  );
}
