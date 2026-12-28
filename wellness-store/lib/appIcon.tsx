import { ImageResponse } from "next/og";
import { siteConfig } from "@/lib/siteConfig";
import { palette } from "@/theme/palette";

/** App icons drawn from the shop's first letter, so they stay discreet and update with the name. */
const SIZES: Record<string, { size: number; padding: number }> = {
  "icon-192.png": { size: 192, padding: 0 },
  "icon-512.png": { size: 512, padding: 0 },
  "maskable-512.png": { size: 512, padding: 0.12 }, // keeps the letter inside Android's safe zone
  "apple-touch-icon.png": { size: 180, padding: 0 },
};

export const iconParams = () => Object.keys(SIZES).map((name) => ({ name }));

/** `inverted` gives the admin app a light icon, so the owner can tell the two apart. */
export function appIcon(name: string, inverted = false) {
  const spec = SIZES[name];
  if (!spec) return new Response("Not found", { status: 404 });
  const { size, padding } = spec;
  const letter = siteConfig.name.replace(/[^A-Za-z0-9]/g, "").charAt(0).toUpperCase() || "S";
  const [background, color] = inverted ? [palette.canvas, palette.primary.DEFAULT] : [palette.primary.DEFAULT, palette.canvas];

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background, color, fontSize: size * (1 - padding * 2) * 0.6, fontWeight: 700 }}>
        {letter}
      </div>
    ),
    { width: size, height: size },
  );
}

export const manifestIcons = (base: string) => [
  { src: `${base}/icon-192.png`, sizes: "192x192", type: "image/png", purpose: "any" },
  { src: `${base}/icon-512.png`, sizes: "512x512", type: "image/png", purpose: "any" },
  { src: `${base}/maskable-512.png`, sizes: "512x512", type: "image/png", purpose: "maskable" },
];
