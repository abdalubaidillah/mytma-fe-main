"use client";

import Layout from "@/components/layout/protected-layout";
import useProfile from "@/hooks/zustand/use-profile";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import ThemedLogo from "@/components/themed-logo";

import { Sun, Moon } from "lucide-react";
import { AppSidebar } from "@/components/app-sidebar";

function getGreeting() {
  const hour = new Date().getHours();

  if (hour < 5) return { text: "Still awake", icon: Moon };
  if (hour < 12) return { text: "Good morning", icon: Sun };
  if (hour < 17) return { text: "Good afternoon", icon: Sun };
  if (hour < 21) return { text: "Good evening", icon: Moon };
  return { text: "Working late", icon: Moon };
}

export default function Home({ header }: { header: React.ReactNode; }) {
  const { profile } = useProfile();
  
  // PERBAIKAN: Menambahkan tanda tanya (?.) setelah employee agar aman saat data masih kosong
  const name = profile?.employee?.employee_name ?? profile?.user ?? "User";
  
  const greeting = getGreeting();

  return (
    <Layout header={header} sidebar={<AppSidebar />}>
      <div className="flex flex-col min-h-[calc(100vh-8rem)]">
        <div className="grid grid-cols-1 md:grid-cols-2 items-center gap-8 flex-1">
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-3">
              <greeting.icon className="h-8 w-8 opacity-80" />
              <h1 className="text-4xl font-bold flex items-center gap-2">
                <span>
                  {greeting.text}, {name}
                </span>
              </h1>
              <p className="text-lg text-muted-foreground">
                Here's what's happening in your workspace today.
              </p>
              <p className="text-sm text-muted-foreground">
                Jump straight into your dashboard or explore the project on GitHub.
              </p>
            </div>
            <div className="flex gap-3">
              <Button asChild>
                <Link href="/dashboard">Dashboard</Link>
              </Button>
              <Button variant="outline" asChild>
                <a
                  href="https://gitlab.techmayantara.co.id/tema-platform/nextjs-apiato"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  GitHub
                </a>
              </Button>
            </div>
          </div>
          <div className="flex justify-center items-center">
            <div className="shrink-0">
              <ThemedLogo
                variant="icon"
                width={280}
                height={280}
                className="opacity-90"
                loading="eager"
              />
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}