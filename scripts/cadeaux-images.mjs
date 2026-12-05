// Images du catalogue de cadeaux : design/cadeaux/src/<code>.png → public/cadeaux/<code>-640.webp + <code>-192.webp
// Détourage du fond blanc par flood-fill depuis les bords (ne touche pas aux reflets internes), lissage de la frange,
// recadrage carré sur le sujet, export WebP. Usage : node scripts/cadeaux-images.mjs [code ...]
import { readdirSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(racine, 'design/cadeaux/src');
const DEST = join(racine, 'public/cadeaux');
const TAILLES = [640, 192];
const SEUIL_FOND = 225; // r, g, b tous > SEUIL_FOND → candidat fond (blanc cassé compris)
const BANDE = 2; // largeur (px) de la frange où l'alpha est adoucie

function detourer({ data, info }) {
  const { width: w, height: h } = info;
  const fond = new Uint8Array(w * h);
  const file = new Int32Array(w * h);
  let tete = 0, queue = 0;
  const blanc = (i) => data[i * 4] > SEUIL_FOND && data[i * 4 + 1] > SEUIL_FOND && data[i * 4 + 2] > SEUIL_FOND;
  const pousser = (i) => { if (!fond[i] && blanc(i)) { fond[i] = 1; file[queue++] = i; } };
  for (let x = 0; x < w; x++) { pousser(x); pousser((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { pousser(y * w); pousser(y * w + w - 1); }
  while (tete < queue) {
    const i = file[tete++];
    const x = i % w, y = (i - x) / w;
    if (x > 0) pousser(i - 1);
    if (x < w - 1) pousser(i + 1);
    if (y > 0) pousser(i - w);
    if (y < h - 1) pousser(i + w);
  }
  // Alpha : 0 sur le fond ; adouci sur la bande d'à-côté selon la distance au blanc ; 1 ailleurs.
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (fond[i]) { data[i * 4 + 3] = 0; continue; }
      let presFond = false;
      for (let dy = -BANDE; dy <= BANDE && !presFond; dy++) {
        for (let dx = -BANDE; dx <= BANDE; dx++) {
          const xx = x + dx, yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
          if (fond[yy * w + xx]) { presFond = true; break; }
        }
      }
      if (presFond) {
        const m = Math.min(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
        const a = Math.max(0, Math.min(1, (255 - m - 20) / 120));
        data[i * 4 + 3] = Math.round(a * 255);
        if (a <= 0.04) continue;
      }
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
  }
  return { w, h, x0, y0, x1, y1 };
}

async function traiter(code) {
  const src = join(SRC, `${code}.png`);
  if (!existsSync(src)) return;
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { w, h, x0, y0, x1, y1 } = detourer({ data, info });
  const cote = Math.max(x1 - x0 + 1, y1 - y0 + 1);
  const marge = Math.round(cote * 0.06);
  const cx = Math.round((x0 + x1) / 2), cy = Math.round((y0 + y1) / 2);
  const demi = Math.round(cote / 2) + marge;
  const g = Math.max(0, cx - demi), h_ = Math.max(0, cy - demi), d = Math.min(w, cx + demi), b = Math.min(h, cy + demi);
  const base = sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .extract({ left: g, top: h_, width: d - g, height: b - h_ })
    .extend({ top: Math.max(0, demi - cy), bottom: Math.max(0, cy + demi - h), left: Math.max(0, demi - cx), right: Math.max(0, cx + demi - w), background: { r: 0, g: 0, b: 0, alpha: 0 } });
  for (const t of TAILLES) {
    const sortie = join(DEST, `${code}-${t}.webp`);
    await base.clone().resize(t, t, { kernel: 'lanczos3' }).webp({ quality: 86, alphaQuality: 92 }).toFile(sortie);
    const ko = Math.round((await import('node:fs')).statSync(sortie).size / 1024);
    console.log(`${code}-${t}.webp  ${ko} Ko`);
  }
}

mkdirSync(DEST, { recursive: true });
const codes = process.argv.slice(2).length ? process.argv.slice(2) : readdirSync(SRC).filter((f) => f.endsWith('.png')).map((f) => f.replace(/\.png$/, ''));
for (const c of codes) await traiter(c);
