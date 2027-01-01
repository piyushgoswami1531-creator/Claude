/**
 * ─── THEME PALETTE ───────────────────────────────────────────────
 * The whole site's colours live here. Components only use the role
 * names (bg-canvas, text-ink, bg-primary…), so to re-skin the shop
 * edit the hex values. Also update public/offline.html and
 * public/admin/offline.html, which can't read this file.
 */
export const palette = {
  canvas: "#F3F6F6", // page background
  surface: {
    DEFAULT: "#E4EBEB", // cards, hero, chips
    strong: "#C9D5D5", // hover, borders, dividers
  },
  accent: {
    DEFAULT: "#6F9494", // focus rings, subtle highlights
    strong: "#3C6262", // small labels
  },
  primary: {
    DEFAULT: "#134E4F", // buttons, CTAs
    hover: "#0C3A3B", // hover / pressed
  },
  whatsapp: {
    DEFAULT: "#0E7A5F", // darker than the logo green, so white text stays readable
    hover: "#0A5F4A",
  },
  ink: {
    DEFAULT: "#1F2D2E", // body text
    deep: "#0E1A1B", // headings
  },
  shadow: "14, 40, 41", // RGB used for soft shadows
};
