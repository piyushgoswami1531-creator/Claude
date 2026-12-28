import { manifestIcons } from "@/lib/appIcon";
import { siteConfig } from "@/lib/siteConfig";
import { palette } from "@/theme/palette";

/** Lets the owner add the shop manager to his phone's home screen as an app. */
export function GET() {
  const manifest = {
    name: `${siteConfig.name} Manager`,
    short_name: `${siteConfig.shortName} Manager`,
    description: "Add and manage products in your shop",
    id: "/admin",
    start_url: "/admin",
    scope: "/admin",
    display: "standalone",
    orientation: "portrait",
    background_color: palette.canvas,
    theme_color: palette.canvas,
    icons: manifestIcons("/admin/icons"),
  };
  return new Response(JSON.stringify(manifest), {
    headers: { "Content-Type": "application/manifest+json", "Cache-Control": "public, max-age=3600" },
  });
}
