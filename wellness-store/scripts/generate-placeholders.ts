/**
 * Generates plain packaging illustrations (SVG) for every dummy product,
 * category card and the hero.
 *
 *   npm run placeholders
 *
 * Output: public/placeholders/*.svg  (safe to delete once real photos exist)
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { IMAGES_PER_PRODUCT, seedCategories, seedProducts, type Shape } from "../lib/data/seedData";

const outDir = join(process.cwd(), "public", "placeholders");
mkdirSync(outDir, { recursive: true });

const BACKGROUNDS = ["#D5E1E1", "#C6D6D7", "#DEE5E4", "#BFD0D2"];
const FILLS = ["#134E4F", "#F3F6F6", "#7FA3A4", "#E0B7A4", "#2F6B73", "#F0DCD1"];
const LINE = "#0E1A1B";

// Each shape stands on y = 780, centred on x = 400, in an 800 × 1000 canvas.
const label = (x: number, y: number, w: number) =>
  `<g fill="${LINE}" opacity="0.28"><rect x="${x}" y="${y}" width="${w}" height="10" rx="5"/><rect x="${x}" y="${y + 26}" width="${w * 0.6}" height="10" rx="5"/></g>`;
const shapes: Record<Shape, (fill: string) => string> = {
  bottle: (f) => `<rect x="355" y="290" width="90" height="90" rx="12" fill="${LINE}" opacity="0.75"/><rect x="290" y="370" width="220" height="410" rx="46" fill="${f}"/>${label(330, 540, 140)}`,
  tube: (f) => `<path d="M285 260 H515 L485 700 H315 Z" fill="${f}"/><rect x="285" y="250" width="230" height="26" rx="6" fill="${LINE}" opacity="0.3"/><rect x="325" y="700" width="150" height="80" rx="12" fill="${LINE}" opacity="0.75"/>${label(345, 450, 110)}`,
  box: (f) => `<rect x="235" y="380" width="330" height="400" rx="10" fill="${f}"/><rect x="235" y="380" width="330" height="70" rx="10" fill="${LINE}" opacity="0.16"/>${label(280, 560, 170)}`,
  jar: (f) => `<rect x="265" y="500" width="270" height="280" rx="30" fill="${f}"/><rect x="255" y="450" width="290" height="70" rx="14" fill="${LINE}" opacity="0.75"/>${label(320, 620, 160)}`,
  pouch: (f) => `<path d="M260 460 Q400 420 540 460 L575 740 Q575 780 535 780 H265 Q225 780 225 740 Z" fill="${f}"/><path d="M255 490 Q400 455 545 490" fill="none" stroke="${LINE}" stroke-width="8" opacity="0.5"/><path d="M545 490 q50 20 34 90" fill="none" stroke="${LINE}" stroke-width="8" stroke-linecap="round" opacity="0.5"/>`,
  // A closed gift-style case, so the placeholder stays discreet.
  device: (f) => `<rect x="225" y="560" width="350" height="220" rx="60" fill="${f}"/><path d="M225 668 H575" stroke="${LINE}" stroke-width="6" opacity="0.35"/><circle cx="400" cy="668" r="15" fill="${LINE}" opacity="0.6"/>`,
};

const item = (shape: Shape, fill: string, scale = 1, x = 400, floor = 780) =>
  `<g transform="translate(${x} ${floor}) scale(${scale}) translate(-400 -780)"><ellipse cx="400" cy="782" rx="200" ry="16" fill="${LINE}" opacity="0.14"/>${shapes[shape](fill)}</g>`;

const write = (name: string, bg: string, body: string, w = 800, h = 1000) =>
  writeFileSync(
    join(outDir, name),
    `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="${bg}"/><rect y="${h * 0.7}" width="${w}" height="${h * 0.3}" fill="${LINE}" opacity="0.05"/>${body}</svg>\n`,
  );

seedProducts.forEach((p, i) => {
  for (let n = 0; n < IMAGES_PER_PRODUCT; n++) {
    write(`${p.slug}-${n + 1}.svg`, BACKGROUNDS[(i + n) % BACKGROUNDS.length], item(p.shape, FILLS[(i + n * 2) % FILLS.length], n ? 1.3 : 1, 400, n ? 860 : 780));
  }
});

seedCategories.filter((c) => !c.parent).forEach((c, i) => {
  write(`category-${c.slug}.svg`, BACKGROUNDS[i % BACKGROUNDS.length], item(c.shape, FILLS[i % FILLS.length], 0.85, 400, 720));
});

write(
  "hero.svg",
  "#BFD0D2",
  item("box", "#F3F6F6", 1.05, 330, 850) + item("bottle", "#134E4F", 1, 620, 870) + item("jar", "#E0B7A4", 0.8, 810, 890) + item("pouch", "#7FA3A4", 0.75, 480, 930),
  1000,
  1100,
);

console.log(`Placeholder images written to ${outDir}`);
