import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { TanstackQueryProviders } from "./tanstack-query-providers";
import { ThemeProvider } from "./theme-providers";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  // DISABLED BECAUSE SET DYNAMICALLY BY PERMISSION GUARD
  // title: {
  //   default: process.env.NEXT_PUBLIC_APPLICATION_NAME!,
  //   template: `%s | ${process.env.NEXT_PUBLIC_APPLICATION_NAME}`,
  // },
  description: `${process.env.NEXT_PUBLIC_APPLICATION_NAME} - Tech Mayantara Asia`,
};


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <TanstackQueryProviders>
            {children}
          </TanstackQueryProviders>
        </ThemeProvider>
      </body>
    </html>
  );
}
