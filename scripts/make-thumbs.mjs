// WebP copies of the recipe photos for the site: `node scripts/make-thumbs.mjs`.
//   public/images/<name>.webp        800 px, the recipe page photo
//   public/images/thumb/<name>.webp  480 px, the library cards
//   public/images/thumb/<name>-360.webp  360 px, the library cards on phones
// The original public/images/<name>.jpg stays: share cards (og:image) and the Recipe
// structured data point at it. Run this after adding or replacing a recipe photo.
import sharp from 'sharp';
import { readdirSync, mkdirSync, existsSync, statSync } from 'node:fs';
const SRC = 'public/images', THUMB = 'public/images/thumb';
mkdirSync(THUMB, { recursive: true });
const fresh = (out, src) => existsSync(out) && statSync(out).mtimeMs > statSync(src).mtimeMs;
let n = 0;
for (const f of readdirSync(SRC).filter((f) => f.endsWith('.jpg'))) {
  const src = `${SRC}/${f}`, name = f.replace(/\.jpg$/, '.webp');
  if (!fresh(`${SRC}/${name}`, src)) {
    await sharp(src).resize(800, 800, { fit: 'cover', withoutEnlargement: true }).webp({ quality: 74, effort: 6 }).toFile(`${SRC}/${name}`);
    n++;
  }
  if (!fresh(`${THUMB}/${name}`, src)) {
    await sharp(src).resize(480, 480, { fit: 'cover' }).webp({ quality: 70, effort: 6 }).toFile(`${THUMB}/${name}`);
    n++;
  }
  const small = `${THUMB}/${name.replace(/\.webp$/, '-360.webp')}`;
  if (!fresh(small, src)) {
    await sharp(src).resize(360, 360, { fit: 'cover' }).webp({ quality: 70, effort: 6 }).toFile(small);
    n++;
  }
}
console.log(`${n} WebP files written`);
