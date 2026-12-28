/**
 * ─── THEME PALETTE ───────────────────────────────────────────────
 * The whole site's colours live here. Components only use the role
 * names (bg-canvas, text-ink, bg-primary…), so to re-skin the shop
 * edit the hex values. Also update public/offline.html and
 * public/admin/offline.html, which can't read this file.
 */
export const palette = {
  canvas: "#F6F7FB", // page background
  surface: {
    DEFAULT: "#E9ECF5", // cards, hero, chips
    strong: "#CDD3E6", // hover, borders, dividers
  },
  accent: {
    DEFAULT: "#7C8CC0", // focus rings, subtle highlights
    strong: "#3F4F8A", // small labels
  },
  primary: {
    DEFAULT: "#27408B", // buttons, CTAs
    hover: "#1C2F69", // hover / pressed
  },
  ink: {
    DEFAULT: "#262B3D", // body text
    deep: "#10142A", // headings
  },
  shadow: "20, 30, 70", // RGB used for soft shadows
};
