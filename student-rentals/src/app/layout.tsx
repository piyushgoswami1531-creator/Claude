import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import { getSettings } from "@/lib/data";
import { siteUrl } from "@/lib/env";
import "./globals.css";

const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin", "latin-ext"], display: "swap" });

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const { site_name } = await getSettings();
  const description =
    "PGs, rooms, flats and houses for students in Kharar, Mohali, near CU, SGC and RBU. See rent, photos and distance, then ask on WhatsApp.";
  return {
    metadataBase: new URL(siteUrl),
    title: { default: `${site_name}: student PGs, rooms and flats in Kharar`, template: `%s | ${site_name}` },
    description,
    applicationName: site_name,
    appleWebApp: { capable: true, title: site_name, statusBarStyle: "default" },
    openGraph: { type: "website", siteName: site_name, locale: "en_IN", description },
    formatDetection: { telephone: false },
  };
}

export const viewport: Viewport = { themeColor: "#f9f9f5", viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={`${bricolage.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
