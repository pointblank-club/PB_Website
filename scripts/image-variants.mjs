import { readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const DIR = ".next/static/media";
// Next's default deviceSizes and imageSizes: every width an <Image> srcset can ask for.
const WIDTHS = [
  32, 48, 64, 96, 128, 256, 384, 640, 750, 828, 1080, 1200, 1920, 2048, 3840,
];
const QUALITY = 75;

const sources = (await readdir(DIR)).filter(
  (name) =>
    /\.(webp|png|jpe?g|avif)$/.test(name) && !/\.w\d+\.webp$/.test(name),
);

const started = Date.now();
let written = 0;
await Promise.all(
  sources.map(async (name) => {
    const input = path.join(DIR, name);
    const base = name.replace(/\.[^.]+$/, "");
    const { width: sourceWidth } = await sharp(input).metadata();
    const encoded = new Map();
    for (const width of WIDTHS) {
      const target = Math.min(width, sourceWidth);
      if (!encoded.has(target)) {
        encoded.set(
          target,
          await sharp(input)
            .rotate()
            .resize({ width: target })
            .webp({ quality: QUALITY })
            .toBuffer(),
        );
      }
      await writeFile(
        path.join(DIR, `${base}.w${width}.webp`),
        encoded.get(target),
      );
      written++;
    }
  }),
);
console.log(
  `image-variants: ${written} files from ${sources.length} images in ${((Date.now() - started) / 1000).toFixed(1)}s`,
);
