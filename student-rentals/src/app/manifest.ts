import type { MetadataRoute } from "next";
import { getSettings } from "@/lib/data";

export const revalidate = 300;

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const { site_name } = await getSettings();
  return {
    id: "/",
    name: site_name,
    short_name: site_name,
    description: "Student PGs, rooms, flats and houses in Kharar, Mohali.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f9f9f5",
    theme_color: "#f9f9f5",
    lang: "en-IN",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Find a place", url: "/listings" },
      { name: "Saved places", url: "/saved" },
    ],
  };
}
