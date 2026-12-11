import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import { Analytics } from "@vercel/analytics/react";
import { SupportChatWidget } from "@/components/SupportChatWidget";
import "./globals.css";

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-dm-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Editheraphy — Real Estate Photo Editing · 24-Hour Delivery",
    template: "%s · Editheraphy",
  },
  description:
    "Professional real estate photo and video editing for US photographers. HDR blending, sky replacement, virtual staging. MLS-ready results in 24 hours. Starting $0.99/image.",
  keywords: [
    "real estate photo editing service",
    "real estate photo editor",
    "MLS photo editing",
    "HDR blending",
    "virtual staging",
    "sky replacement",
    "overnight photo editing",
  ],
  openGraph: {
    title: "Editheraphy — Real Estate Photo Editing · 24-Hour Delivery",
    description:
      "24-hour real estate photo editing. MLS-ready. Starting $0.99/image.",
    siteName: "Editheraphy",
    type: "website",
    url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://editheraphy.com",
  },
  twitter: {
    card: "summary_large_image",
    title: "Editheraphy",
    description: "Professional real estate photo editing. 24-hour turnaround.",
  },
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://editheraphy.com",
  ),
  /* These have shipped in public/ since the logo package was built but were
     never referenced, so only /favicon.ico and /apple-touch-icon.png were ever
     picked up — by browser convention, not by us. Declaring them explicitly
     also gets the SVG used where supported, which stays crisp on high-DPI tabs
     where the 32px raster does not. All generated output from logo/editheraphy/
     via scripts/sync-brand-assets.mjs. */
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: ["/favicon.ico"],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  manifest: "/manifest.json",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={dmSans.variable}>
      <body>
        {children}
        <SupportChatWidget />
        <Analytics />
      </body>
    </html>
  );
}
