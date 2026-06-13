import type { Metadata } from "next";
import { Geist_Mono, Sarabun } from "next/font/google";
import { AuthSessionProvider } from "@/components/session-provider";
import "./globals.css";

const sarabun = Sarabun({
  variable: "--font-sarabun",
  subsets: ["latin", "thai"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "LiveFlux",
  description: "LiveFlux — TikTok live control, overlays, and automation",
  icons: {
    icon: [{ url: "/liveflux.png", type: "image/png" }],
    apple: [{ url: "/liveflux.png", type: "image/png" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${sarabun.variable} ${geistMono.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full flex flex-col font-sans">
        <AuthSessionProvider>{children}</AuthSessionProvider>
      </body>
    </html>
  );
}
