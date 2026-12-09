"use client";

import Link from "next/link";
import { Home, LogOut, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardFooter,
    CardHeader,
} from "@/components/ui/card";
import { useRouter } from "next/navigation";
import useProfile from "@/hooks/zustand/use-profile";
import useRoles from "@/hooks/zustand/use-roles";
import { useQueryClient } from "@tanstack/react-query";

export default function NotFound() {
    const router = useRouter();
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

    return (
        <div className="min-h-screen flex items-center justify-center bg-muted/30 px-4">
            <Card className="w-full max-w-md shadow-lg border-muted">
                <CardHeader className="flex flex-col items-center text-center space-y-4">
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
                        <AlertTriangle className="h-8 w-8 text-destructive" />
                    </div>
                </CardHeader>

                <CardContent className="flex flex-col items-center text-center gap-2">
                    <h1 className="text-5xl font-bold tracking-tight text-destructive">
                        404
                    </h1>
                    <p className="mt-2 text-xl font-semibold">Page Not Found</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                        The page you are looking for does not exist or may have been moved.
                    </p>
                </CardContent>

                <CardFooter className="flex flex-col gap-3">
                    <Button asChild className="w-full">
                        <Link href="/">
                            <Home className="mr-2 h-4 w-4" />
                            Back to Home
                        </Link>
                    </Button>

                    <Button onClick={logOut} variant="outline" className="w-full">
                        <LogOut className="mr-2 h-4 w-4" />
                        Logout
                    </Button>
                </CardFooter>
            </Card>
        </div>
    );
}