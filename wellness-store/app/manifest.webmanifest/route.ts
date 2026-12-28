import { manifestIcons } from "@/lib/appIcon";
import { siteConfig } from "@/lib/siteConfig";
import { palette } from "@/theme/palette";

/** Lets customers install the shop. Name, icon and description stay neutral on purpose. */
export function GET() {
  const manifest = {
    name: siteConfig.name,
    short_name: siteConfig.shortName,
    description: siteConfig.description,
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: palette.canvas,
    theme_color: palette.canvas,
    icons: manifestIcons("/icons"),
  };
  return new Response(JSON.stringify(manifest), {
    headers: { "Content-Type": "application/manifest+json", "Cache-Control": "public, max-age=3600" },
  });
}
