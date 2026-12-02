#!/usr/bin/env node
// Image maintenance for the user guides. Run with `npm run images` after adding
// or changing screenshots in docs/images/ (or `npm run images -- --dry-run`).
//
// For every PNG in docs/images/:
//   1. Screenshots wider than MAX_WIDTH are scaled down to MAX_WIDTH. That is
//      still twice the width the guides show them at, so they stay sharp on
//      high-resolution screens.
//   2. The PNG (resized if needed) is recompressed losslessly and its metadata
//      stripped; it is only replaced when the result is smaller. PNG URLs keep working for anything
//      that links to them directly.
//   3. A lossless WebP copy (same pixels, much smaller) is written next to it.
//      The guide pages load the .webp files.
//
// Options:
//   --dry-run   report what would change, write nothing

import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const IMAGES = path.join(ROOT, "docs/images");
const MAX_WIDTH = 1600;
// Kept as PNG only: referenced as the browser tab icon.
const PNG_ONLY = new Set(["fav_icon.png"]);
const DRY = process.argv.includes("--dry-run");

const kb = (n) => `${(n / 1024).toFixed(0)} KB`.padStart(7);
let before = 0, after = 0;

for (const name of (await readdir(IMAGES)).filter((f) => f.endsWith(".png")).sort()) {
  const file = path.join(IMAGES, name);
  const original = await readFile(file);
  const { width } = await sharp(original).metadata();
  const pipeline = () => {
    const img = sharp(original);
    return width > MAX_WIDTH ? img.resize({ width: MAX_WIDTH }) : img;
  };

  // The PNG is a fallback for direct links, so it is only replaced when smaller.
  let png = await pipeline().png({ compressionLevel: 9, effort: 10, adaptiveFiltering: true, palette: false }).toBuffer();
  const writePng = png.length < original.length;
  if (!writePng) png = original;

  const webp = PNG_ONLY.has(name) ? null : await pipeline().webp({ lossless: true, effort: 6 }).toBuffer();

  before += original.length;
  after += webp ? webp.length : png.length;
  const notes = [width > MAX_WIDTH ? `resized ${width}px -> ${MAX_WIDTH}px` : null, writePng ? `png ${kb(png.length).trim()}` : null]
    .filter(Boolean).join(", ");
  console.log(`${name.padEnd(36)} ${kb(original.length)} -> ${webp ? `webp ${kb(webp.length)}` : "      (png only)"}  ${notes}`);

  if (!DRY) {
    if (writePng) await writeFile(file, png);
    if (webp) await writeFile(file.replace(/\.png$/, ".webp"), webp);
  }
}

console.log(`\nPage weight: ${kb(before).trim()} of PNG -> ${kb(after).trim()} as served (${(((before - after) / before) * 100).toFixed(0)}% smaller)${DRY ? " [dry run]" : ""}`);
