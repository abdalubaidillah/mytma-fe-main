"use client";

import { ChevronsUpDown, LockOpenIcon, LogOut, User } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";


import { useRouter } from "next/navigation";
import { ToggleDarkMode } from "./toggle-dark-mode";
import useProfile from "@/hooks/zustand/use-profile";
import useRoles from "@/hooks/zustand/use-roles";
import { useQueryClient } from "@tanstack/react-query";

export function NavUser({
  adminPanel = false,
}: {
  adminPanel?: boolean;
}) {
  const { isMobile } = useSidebar();
  const router = useRouter();
  const { profile, isLoading, hasHydrated } = useProfile();
  const loading = isLoading || !hasHydrated;
  const { roles } = useRoles();
  const queryclient = useQueryClient();

  const logOut = async () => {
    await fetch((process.env.NEXT_PUBLIC_BASE_PATH ? `/${process.env.NEXT_PUBLIC_BASE_PATH}` : "") + "/api/auth/logout", {
      method: "POST",
    });

    useProfile.persist.clearStorage();
    useRoles.persist.clearStorage();
    queryclient.clear();
    router.replace("/auth/login");
  };
  // console.log(profile, roles);
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              <Avatar className="h-8 w-8 rounded-lg">
                {loading ? (
                  <Skeleton className="h-8 w-8 rounded-lg" />
                ) : (
                  <>
                    <AvatarImage
                      src={"/tema-logo/tema-icon.png"}
                      alt={profile?.employee?.employee_name}
                    />
                    <AvatarFallback className="rounded-lg">
                      {profile?.employee?.employee_name?.slice(0, 1)}
                    </AvatarFallback>
                  </>
                )}
              </Avatar>

              <div className="grid flex-1 text-left text-sm leading-tight gap-1">
                {loading ? (
                  <>
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-3 w-32" />
                  </>
                ) : (
                  <>
                    <span className="truncate font-medium">
                      {profile?.employee?.employee_name}
                    </span>
                    <span className="truncate text-xs">
                      {profile?.user}
                    </span>
                  </>
                )}
              </div>


              <ChevronsUpDown className="ml-auto size-4" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuLabel className="p-0 font-normal">
              <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                <Avatar className="h-8 w-8 rounded-lg">
                  {loading ? (
                    <Skeleton className="h-8 w-8 rounded-lg" />
                  ) : (
                    <>
                      <AvatarImage src={"/logo-kpro.png"} />
                      <AvatarFallback>
                        {profile?.employee?.employee_name?.slice(0, 1)}
                      </AvatarFallback>
                    </>
                  )}
                </Avatar>

                <div className="grid flex-1 gap-1">
                  {loading ? (
                    <>
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-3 w-32" />
                    </>
                  ) : (
                    <>
                      <span className="truncate font-medium">
                        {profile?.employee?.employee_name}
                      </span>
                      <span className="truncate text-xs">
                        {profile?.user}
                      </span>
                    </>
                  )}
                </div>

              </div>
            </DropdownMenuLabel>

            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => router.push("/account/profile")}
            >
              <User className="mr-2 h-4 w-4" />
              Account
            </DropdownMenuItem>

            {roles.find(role => role.name === "admin") && (
              adminPanel ? (
                <DropdownMenuItem
                  onClick={() =>
                    router.push("/")
                  }
                >
                  <LockOpenIcon className="mr-2 h-4 w-4" />
                  Exit Admin Panel
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem
                  onClick={() =>
                    router.push("/admin")
                  }
                >
                  <LockOpenIcon className="mr-2 h-4 w-4" />
                  Admin Panel
                </DropdownMenuItem>
              )
            )}

            <DropdownMenuSeparator />
            <DropdownMenuItem>
              <ToggleDarkMode />
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={logOut}>
              <LogOut />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
