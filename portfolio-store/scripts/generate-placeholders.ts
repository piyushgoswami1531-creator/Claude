/**
 * Generates simple illustrations (SVG) for every dummy product,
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

const BACKGROUNDS = ["#D9DFF1", "#F6DCD2", "#FBEBC8", "#D3E5DE"];
const FILLS = ["#27408B", "#E07A5F", "#F2B84B", "#3D8C73", "#FFFFFF", "#7C8CC0"];
/** Draw a product in its own colour when it has one. */
const BY_NAME: Record<string, string> = { Navy: "#27408B", White: "#FFFFFF", Black: "#3A3F55", Grey: "#A3AABF", Blue: "#4C7BD9", Mustard: "#F2B84B", Green: "#3D8C73" };
const LINE = "#10142A";

// Each shape stands on y = 780, centred on x = 400, in an 800 × 1000 canvas.
const label = (x: number, y: number, w: number) =>
  `<g fill="${LINE}" opacity="0.28"><rect x="${x}" y="${y}" width="${w}" height="10" rx="5"/><rect x="${x}" y="${y + 26}" width="${w * 0.6}" height="10" rx="5"/></g>`;
const shapes: Record<Shape, (fill: string) => string> = {
  bottle: (f) => `<rect x="355" y="290" width="90" height="90" rx="12" fill="${LINE}" opacity="0.75"/><rect x="290" y="370" width="220" height="410" rx="46" fill="${f}"/>${label(330, 540, 140)}`,
  tube: (f) => `<path d="M285 260 H515 L485 700 H315 Z" fill="${f}"/><rect x="285" y="250" width="230" height="26" rx="6" fill="${LINE}" opacity="0.3"/><rect x="325" y="700" width="150" height="80" rx="12" fill="${LINE}" opacity="0.75"/>${label(345, 450, 110)}`,
  box: (f) => `<rect x="235" y="380" width="330" height="400" rx="10" fill="${f}"/><rect x="235" y="380" width="330" height="70" rx="10" fill="${LINE}" opacity="0.16"/>${label(280, 560, 170)}`,
  jar: (f) => `<rect x="265" y="500" width="270" height="280" rx="30" fill="${f}"/><rect x="255" y="450" width="290" height="70" rx="14" fill="${LINE}" opacity="0.75"/>${label(320, 620, 160)}`,
  pouch: (f) => `<path d="M260 460 Q400 420 540 460 L575 740 Q575 780 535 780 H265 Q225 780 225 740 Z" fill="${f}"/><path d="M255 490 Q400 455 545 490" fill="none" stroke="${LINE}" stroke-width="8" opacity="0.5"/><path d="M545 490 q50 20 34 90" fill="none" stroke="${LINE}" stroke-width="8" stroke-linecap="round" opacity="0.5"/>`,
  lamp: (f) => `<rect x="290" y="750" width="220" height="30" rx="15" fill="${LINE}" opacity="0.75"/><path d="M400 755 L330 540 L455 370" fill="none" stroke="${LINE}" stroke-width="18" stroke-linecap="round" stroke-linejoin="round" opacity="0.75"/><path d="M430 300 L575 410 L500 470 Q400 440 385 350 Z" fill="${f}"/><circle cx="535" cy="446" r="26" fill="#FFF4D0"/>`,
  book: (f) => `<rect x="265" y="370" width="280" height="410" rx="16" fill="${f}"/><rect x="265" y="370" width="46" height="410" rx="16" fill="${LINE}" opacity="0.25"/><rect x="500" y="370" width="14" height="410" fill="${LINE}" opacity="0.4"/>${label(345, 480, 120)}`,
  mug: (f) => `<path d="M505 560 q95 -10 95 70 t-105 75" fill="none" stroke="${f}" stroke-width="34"/><path d="M255 500 H525 V710 Q525 780 455 780 H325 Q255 780 255 710 Z" fill="${f}"/><ellipse cx="390" cy="502" rx="135" ry="20" fill="${LINE}" opacity="0.45"/>`,
  pot: (f) => `<path d="M400 560 Q300 470 320 330 Q410 400 400 560 Q400 390 500 340 Q510 480 400 560 Q390 420 400 270 Q450 420 400 560" fill="#3D8C73"/><path d="M270 590 H530 L500 780 H300 Z" fill="${f}"/><rect x="255" y="550" width="290" height="60" rx="12" fill="${f}"/><rect x="255" y="596" width="290" height="14" fill="${LINE}" opacity="0.18"/>`,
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
    write(`${p.slug}-${n + 1}.svg`, BACKGROUNDS[(i + n) % BACKGROUNDS.length], item(p.shape, BY_NAME[p.colours[n] ?? p.colours[0]] ?? (p.slug.startsWith("terracotta") ? "#D9774F" : FILLS[(i + n * 2) % FILLS.length]), n ? 1.3 : 1, 400, n ? 860 : 780));
  }
});

seedCategories.filter((c) => !c.parent).forEach((c, i) => {
  write(`category-${c.slug}.svg`, BACKGROUNDS[i % BACKGROUNDS.length], item(c.shape, FILLS[i % FILLS.length], 0.85, 400, 720));
});

write(
  "hero.svg",
  "#D9DFF1",
  item("lamp", "#E07A5F", 1.25, 330, 860) + item("book", "#27408B", 0.8, 620, 870) + item("mug", "#F2B84B", 0.75, 800, 920) + item("pot", "#FFFFFF", 0.8, 500, 960),
  1000,
  1100,
);

console.log(`Placeholder images written to ${outDir}`);
