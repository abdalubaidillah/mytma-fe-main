"use client";

// import { AppSidebar } from "@/components/app-sidebar";
// import PermissionGuard from "../auth/permission-guard";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Toaster } from "@/components/ui/sonner";
import { ReactNode } from "react";

// import { Fragment, ReactNode } from "react";
// import {
// 	Breadcrumb,
// 	BreadcrumbItem,
// 	BreadcrumbLink,
// 	BreadcrumbList,
// 	BreadcrumbPage,
// 	BreadcrumbSeparator,
// } from "@/components/ui/breadcrumb"
// import { usePathname } from "next/navigation";

export default function ProtectedLayout({ children, header, sidebar }: { children: ReactNode, header: ReactNode, sidebar: ReactNode; }) {
    // const path = usePathname();
    // const segments = path.split("/").filter(Boolean);

    return (
        <SidebarProvider>
            {/* <AppSidebar /> */}
            {sidebar}
            <SidebarInset>
                <header className="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
                    <div className="flex items-center gap-2 px-4 flex-1">
                        <SidebarTrigger className="-ml-1" />
                        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />

                        {header}

                        {/* <Breadcrumb>
                            <BreadcrumbList>
                                {
                                    segments.map((segment, index) => {
                                        if (index < segments.length - 1) {
                                            return (
                                                <Fragment key={segment + "-" + index} >
                                                    <BreadcrumbItem className="hidden md:block">
                                                        <BreadcrumbLink href={"/" + segment}>
                                                            {segment.split("-").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ")}
                                                        </BreadcrumbLink>
                                                    </BreadcrumbItem>
                                                    <BreadcrumbSeparator className="hidden md:block" />
                                                </Fragment>
                                            )
                                        } else {
                                            return (
                                                <BreadcrumbItem key={segment + "-" + index}>
                                                    <BreadcrumbPage>{segment.split("-").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ")}</BreadcrumbPage>
                                                </BreadcrumbItem >
                                            )

                                        }
                                    })
                                }
                            </BreadcrumbList>
                        </Breadcrumb> */}
                    </div>
                </header>

                {/* <PermissionGuard> */}
                    <main className="p-4">{children}</main>
                {/* </PermissionGuard> */}
                <Toaster richColors closeButton />
            </SidebarInset>
        </SidebarProvider >
    );
}
