import { readFile } from "node:fs/promises";
import { join } from "node:path";
import satori from "satori";
import sharp from "sharp";

// A post's picture, drawn at build time: a soft mesh of one color family, faint
// contour lines, fine film grain, the blog's eye mark large and faint and cut
// off by the left edge, and (on the larger sizes) the title in bold mono drawn
// as fine scan lines. The color family, the mesh and the contours come from
// the post's file name, so a build always draws the same picture and a
// translation, which shares the name, gets the same one.
//
// Sizes: og (link preview), banner (top of the home list), thumb (home list).
// Served by pages/art/[name].ts and posts/[...slug]/index.png.ts.

export const ART_SIZE = {
  og: { width: 1200, height: 630, title: true },
  banner: { width: 1200, height: 500, title: true },
  thumb: { width: 480, height: 304, title: false },
} as const;
export type ArtSize = keyof typeof ART_SIZE;

/** The name a post's pictures go by: its file name, without folder or extension. */
export function artName(postId: string): string {
  return postId.split("/").pop()!.replace(/\.[^.]+$/, "");
}

/** Where a post's picture is served (og is the post's own index.png). */
export function artUrl(postId: string, size: Exclude<ArtSize, "og">): string {
  const base = import.meta.env.BASE_URL.replace(/\/?$/, "/");
  return `${base}art/${artName(postId)}-${size}.webp`;
}

// Color families, picked in OKLCH so lightness stays even from hue to hue
type Theme = { H: number; C: number; dark?: boolean; lift?: number };
const THEMES: Theme[] = [
  { H: 100, C: 0.1, lift: 0.03 }, // lemon
  { H: 200, C: 0.085 }, // aqua
  { H: 275, C: 0.085 }, // periwinkle
  { H: 315, C: 0.09 }, // lilac
  { H: 70, C: 0.06, lift: 0.01 }, // sand
  { H: 330, C: 0.06, dark: true }, // plum
  { H: 135, C: 0.045, dark: true }, // moss
];

type Rgb = [number, number, number];

function oklch(L: number, C: number, H: number): Rgb {
  const h = (H * Math.PI) / 180;
  const a = C * Math.cos(h);
  const b = C * Math.sin(h);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const lin = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  const g = (x: number) => {
    x = Math.max(0, Math.min(1, x));
    return x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055;
  };
  return lin.map(x => Math.round(g(x) * 255)) as Rgb;
}
const hex = (c: Rgb) => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");

function hash(text: string): number {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return h;
}
function random(seed: string) {
  let s = hash(seed);
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = s;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
function noise2(seed: string) {
  const rnd = random(seed);
  const table = Float32Array.from({ length: 4096 }, () => rnd());
  const at = (x: number, y: number) => table[((x * 73856093) ^ (y * 19349663)) & 4095];
  const fade = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number) => {
    const X = Math.floor(x);
    const Y = Math.floor(y);
    const u = fade(x - X);
    const v = fade(y - Y);
    return (
      (at(X, Y) * (1 - u) + at(X + 1, Y) * u) * (1 - v) +
      (at(X, Y + 1) * (1 - u) + at(X + 1, Y + 1) * u) * v
    );
  };
}

function palette(name: string) {
  const t = THEMES[hash(`${name}:theme`) % THEMES.length];
  const { H, C } = t;
  if (t.dark)
    return {
      dark: true,
      base: oklch(0.26, C, H),
      blobs: [oklch(0.34, C * 1.3, H), oklch(0.31, C * 1.1, H + 20), oklch(0.21, C * 0.8, H - 15)],
      ink: oklch(0.93, 0.012, H),
      grain: 30,
      lines: 0.15,
      mark: 0.13,
    };
  const up = t.lift ?? 0;
  return {
    dark: false,
    base: oklch(0.975, C * 0.15, H),
    blobs: [
      oklch(0.84 + up, C, H),
      oklch(0.88 + up, C * 0.85, H + 25),
      oklch(0.91 + up, C * 0.7, H - 20),
      oklch(0.81 + up, C * 1.05, H + 8),
    ],
    ink: oklch(0.27, C * 0.6, H),
    grain: 16,
    lines: 0.1,
    mark: 0.1,
  };
}
type Palette = ReturnType<typeof palette>;

const MARK = (ink: string, x: number, y: number, size: number) =>
  `<g transform="translate(${x},${y}) scale(${size / 32})" fill="none" stroke="${ink}">` +
  `<path d="M5 16c3.4-5 7-7 11-7s7.6 2 11 7c-3.4 5-7 7-11 7s-7.6-2-11-7z" stroke-width="2" stroke-linejoin="round"/>` +
  `<path d="M4 9.5V5h4.5M23.5 5H28v4.5M28 22.5V27h-4.5M8.5 27H4v-4.5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>` +
  `<circle cx="16" cy="16" r="3.2" fill="${ink}" stroke="none"/></g>`;

// The background: base color, soft blobs blurred hard, the faint mark
async function background(name: string, W: number, H: number, p: Palette) {
  const rnd = random(`${name}:mesh`);
  const count = 4 + Math.floor(rnd() * 3);
  let blobs = "";
  for (let i = 0; i < count; i++) {
    const rx = W * (0.18 + rnd() * 0.28);
    const ry = rx * (0.55 + rnd() * 0.6);
    blobs += `<ellipse cx="${rnd() * W}" cy="${rnd() * H}" rx="${rx}" ry="${ry}" fill="${hex(p.blobs[i % p.blobs.length])}" opacity="${0.55 + rnd() * 0.4}"/>`;
  }
  const mesh = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="${hex(p.base)}"/>${blobs}</svg>`;
  return sharp(Buffer.from(mesh))
    .blur(Math.max(W, H) / 14)
    .removeAlpha() // plain RGB: the painting below assumes three channels
    .raw()
    .toBuffer({ resolveWithObject: true });
}

// Paint `alpha` (0-255 per pixel) of one color onto an RGB buffer
function paint(rgb: Buffer, i: number, c: Rgb, alpha: number) {
  const a = alpha / 255;
  for (let k = 0; k < 3; k++) rgb[i * 3 + k] = rgb[i * 3 + k] * (1 - a) + c[k] * a;
}

// Contour lines of a slow noise field, like a topographic map
function contours(rgb: Buffer, W: number, H: number, name: string, p: Palette) {
  const n = noise2(`${name}:topo`);
  const s = 1 / (260 * (W / 1200));
  const field = (x: number, y: number) =>
    (n(x * s, y * s) * 0.7 + n(x * s * 2.1 + 7, y * s * 2.1) * 0.3) * 14;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const v = field(x, y);
      const g = Math.hypot(field(x + 1, y) - v, field(x, y + 1) - v) || 1e-6;
      const a = Math.max(0, 1 - Math.abs(v - Math.round(v)) / g / 0.7);
      if (a > 0) paint(rgb, y * W + x, p.ink, a * p.lines * 255);
    }
}

function grain(rgb: Buffer, W: number, H: number, name: string, amount: number) {
  const rnd = random(`${name}:grain`);
  for (let i = 0; i < W * H; i++) {
    const d = (rnd() - 0.5) * amount;
    for (let k = 0; k < 3; k++) {
      const j = i * 3 + k;
      rgb[j] = Math.max(0, Math.min(255, rgb[j] + d));
    }
  }
}

let fonts: Promise<{ name: string; data: Buffer; weight: 700; style: "normal" }[]> | undefined;
function monoFont() {
  fonts ??= readFile(
    join(process.cwd(), "node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff")
  ).then(data => [{ name: "JetBrains Mono", data, weight: 700 as const, style: "normal" as const }]);
  return fonts;
}

// The title's coverage (0-255 per pixel): right-aligned, centered, clear of the mark
async function titleMask(title: string, W: number, H: number) {
  const size = title.length > 70 ? 48 : title.length > 45 ? 56 : title.length > 28 ? 64 : 72;
  const tree = {
    type: "div",
    key: null,
    props: {
      style: {
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "flex-end",
        padding: `0 80px 0 ${Math.round(W * 0.26)}px`,
        boxSizing: "border-box",
      },
      children: {
        type: "div",
        key: null,
        props: {
          style: {
            fontFamily: "JetBrains Mono",
            fontWeight: 700,
            fontSize: size,
            lineHeight: 1.18,
            letterSpacing: "-0.01em",
            textAlign: "right",
            color: "#000",
          },
          children: title,
        },
      },
    },
  };
  const svg = await satori(tree as Parameters<typeof satori>[0], {
    width: W,
    height: H,
    fonts: await monoFont(),
  });
  const { data } = await sharp(Buffer.from(svg))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const mask = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) mask[i] = data[i * 4 + 3];
  return mask;
}

async function draw(name: string, title: string, size: ArtSize) {
  const { width: W, height: H, title: withTitle } = ART_SIZE[size];
  const p = palette(name);
  const { data } = await background(name, W, H, p);
  contours(data, W, H, name, p);

  // The mark: large, faint, its left side cut off by the edge
  const ms = H * 0.83;
  const mark = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><g opacity="${p.mark}">${MARK(hex(p.ink), -0.42 * ms, (H - ms) / 2, ms)}</g></svg>`;
  const { data: markPx } = await sharp(Buffer.from(mark))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (let i = 0; i < W * H; i++) if (markPx[i * 4 + 3]) paint(data, i, p.ink, markPx[i * 4 + 3]);

  // The title as scan lines: three rows on, one row almost off
  if (withTitle) {
    const mask = await titleMask(title, W, H);
    for (let y = 0; y < H; y++) {
      const on = y % 4 < 3 ? 1 : 0.12;
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        if (mask[i]) paint(data, i, p.ink, mask[i] * on);
      }
    }
  }

  grain(data, W, H, name, p.grain);
  return sharp(data, { raw: { width: W, height: H, channels: 3 } });
}

const cache = new Map<string, Promise<Buffer>>();

/** A post's picture: WebP for the banner and thumbnail, PNG for the link preview. */
export function renderArt(postId: string, title: string, size: ArtSize): Promise<Buffer> {
  const name = artName(postId);
  const key = `${name}|${size}|${title}`; // a new headline draws a new picture
  if (!cache.has(key))
    cache.set(
      key,
      draw(name, title, size).then(img =>
        size === "og" ? img.png().toBuffer() : img.webp({ quality: 88 }).toBuffer()
      )
    );
  return cache.get(key)!;
}
