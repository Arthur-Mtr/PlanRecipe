// Génère les icônes PNG de la PWA (public/icons) sans dépendance : rasterisation simple
// d'une feuille blanche sur fond vert, dans un repère 32 × 32 identique à favicon.svg.
// Usage : node scripts/generate-icons.js
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const GREEN = [0x2f, 0x7d, 0x5b];
const WHITE = [0xff, 0xff, 0xff];

// Feuille : lentille entre A(10,22) et B(22,10), intersection de deux disques de rayon 10.
const R = 10;
const C1 = [19.74, 19.74];
const C2 = [12.26, 12.26];

function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/** Couleur d'un point du repère 32 × 32 (null = transparent). */
function colorAt(x, y, { rounded }) {
  if (rounded) {
    const rx = 7;
    const cx = Math.min(Math.max(x, rx), 32 - rx);
    const cy = Math.min(Math.max(y, rx), 32 - rx);
    if (Math.hypot(x - cx, y - cy) > rx) return null;
  }
  const inLeaf = Math.hypot(x - C1[0], y - C1[1]) <= R && Math.hypot(x - C2[0], y - C2[1]) <= R;
  const vein = distToSegment(x, y, 11.5, 20.5, 18.5, 13.5) <= 0.8;
  const stem = distToSegment(x, y, 7.5, 24.5, 10.5, 21.5) <= 1.1;
  if ((inLeaf && !vein) || stem) return WHITE;
  return GREEN;
}

function render(size, { rounded, glyphScale }) {
  const samples = 4;
  const pixels = Buffer.alloc(size * size * 4);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let sy = 0; sy < samples; sy++) {
        for (let sx = 0; sx < samples; sx++) {
          const x = ((px + (sx + 0.5) / samples) / size) * 32;
          const y = ((py + (sy + 0.5) / samples) / size) * 32;
          // Le fond utilise les coordonnées réelles ; la feuille est réduite vers le centre.
          const bg = colorAt(x, y, { rounded });
          if (!bg) continue;
          const gx = 16 + (x - 16) / glyphScale;
          const gy = 16 + (y - 16) / glyphScale;
          const c = colorAt(gx, gy, { rounded: false });
          r += c[0];
          g += c[1];
          b += c[2];
          a += 255;
        }
      }
      const n = samples * samples;
      const covered = a / 255;
      const i = (py * size + px) * 4;
      pixels[i] = covered ? Math.round(r / covered) : 0;
      pixels[i + 1] = covered ? Math.round(g / covered) : 0;
      pixels[i + 2] = covered ? Math.round(b / covered) : 0;
      pixels[i + 3] = Math.round(a / n);
    }
  }
  return encodePng(size, pixels);
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buffer) {
  let c = 0xffffffff;
  for (const byte of buffer) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

function encodePng(size, pixels) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // profondeur
  header[9] = 6; // RGBA
  const rows = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    rows[y * (size * 4 + 1)] = 0; // filtre « none »
    pixels.copy(rows, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(rows, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const OUTPUT = new URL('../public/icons/', import.meta.url);
mkdirSync(OUTPUT, { recursive: true });

const ICONS = [
  // Icônes « any » : coins arrondis comme le favicon.
  { file: 'icon-192.png', size: 192, rounded: true, glyphScale: 1 },
  { file: 'icon-512.png', size: 512, rounded: true, glyphScale: 1 },
  // Maskable (Android) et Apple : fond plein, la feuille reste dans la zone sûre (80 %).
  { file: 'icon-maskable-512.png', size: 512, rounded: false, glyphScale: 0.75 },
  { file: 'apple-touch-icon.png', size: 180, rounded: false, glyphScale: 0.85 },
];

for (const icon of ICONS) {
  writeFileSync(new URL(icon.file, OUTPUT), render(icon.size, icon));
  console.log(`public/icons/${icon.file}`);
}
