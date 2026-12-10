import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Inter, Space_Grotesk, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-grotesk", weight: ["500", "600", "700"], display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", weight: ["400", "500", "600"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "MQuest Service Support", template: "%s · MQuest Service Support" },
  description: "Report a fault, book an installation or track a service request for your MQuest access, safety and IoT systems.",
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = { themeColor: "#07111F", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Reading headers makes every page render per request, so the CSP nonce
  // set in proxy.ts is applied to Next.js' own scripts.
  await headers();
  return (
    <html lang="en-SG" data-scroll-behavior="smooth" className={`${inter.variable} ${grotesk.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
