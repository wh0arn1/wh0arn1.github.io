// IOC constellation: a small SVG drawn from a report's indicators, used as
// the home-list thumbnail when a post has no image. Runs at build time.
// - IPs are the bright nodes; domains on the same table row (or a row that
//   names that IP) orbit their IP; lone domains are small nodes.
// - File hashes are faint background stars, placed by their own bytes.
// - Nodes sit on a sunflower spiral (busiest IP in the middle) and are joined
//   by their shortest links, like a star chart.
// Colors come from CSS classes (global.css), so it follows the theme.

const IP = /\b(?:\d{1,3}\.){3}\d{1,3}\b/g;
const DOMAIN =
  /\b(?:[a-z0-9-]+\.)+(?:com|net|org|io|site|online|store|space|fit|top|xyz|info|biz|club|shop|live|app|dev|cloud|kr|jp|cn|ru|me|co)\b/gi;
const SHA = /\b(?:[a-f0-9]{64}|[a-f0-9]{40}|[a-f0-9]{32})\b/gi;

type Group = { hub: string; leaves: string[]; lone?: boolean };
export type Iocs = { groups: Group[]; hashes: string[] };

export function parseIocs(markdown: string): Iocs {
  // fenced code is commands and scripts, not indicators
  const text = markdown.replace(/```[\s\S]*?```/g, "");
  const groups: Group[] = [];
  const byIp = new Map<string, Group>();
  const seen = new Set<string>();
  const hashes = new Set<string>();

  for (const line of text.split("\n")) {
    (line.match(SHA) ?? []).forEach(h => hashes.add(h.toLowerCase()));
    const ips = [...new Set(line.match(IP) ?? [])];
    const domains = [
      ...new Set((line.match(DOMAIN) ?? []).map(d => d.toLowerCase())),
    ].filter(d => !seen.has(d));
    domains.forEach(d => seen.add(d));
    if (ips.length === 0 && domains.length === 0) continue;

    // on a table row, the domains belong to the row's IP
    const onRow = line.trimStart().startsWith("|");
    const known = ips.map(a => byIp.get(a)).find(Boolean);
    if (known) {
      if (onRow) known.leaves.push(...domains);
      else domains.forEach(d => groups.push({ hub: d, leaves: [], lone: true }));
      ips.filter(a => !byIp.has(a)).forEach(a => addIp(a, []));
      continue;
    }
    ips.forEach((a, i) => addIp(a, onRow && i === 0 ? domains : []));
    if (!onRow || ips.length === 0)
      domains.forEach(d => groups.push({ hub: d, leaves: [], lone: true }));
  }
  return { groups, hashes: [...hashes] };

  function addIp(ip: string, leaves: string[]) {
    const g = { hub: ip, leaves };
    byIp.set(ip, g);
    groups.push(g);
  }
}

// mulberry32, seeded by a string: the same report always draws the same sky
function rng(seed: string) {
  let h = 1779033703;
  for (const c of seed) {
    h = Math.imul(h ^ c.charCodeAt(0), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f = (n: number) => n.toFixed(1);

export function constellationSvg({ groups, hashes }: Iocs): string {
  const w = 260;
  const h = 168;
  const r = rng(groups.map(g => g.hub).join() + hashes.length);
  const out: string[] = [];

  for (const s of hashes) {
    const x = (parseInt(s.slice(0, 6), 16) / 0xffffff) * w;
    const y = (parseInt(s.slice(6, 12), 16) / 0xffffff) * h;
    const size = 0.8 + (parseInt(s[12], 16) / 15) * 0.9;
    out.push(`<circle class="star" cx="${f(x)}" cy="${f(y)}" r="${f(size)}"/>`);
  }

  const order = [...groups].sort((a, b) => b.leaves.length - a.leaves.length);
  const golden = Math.PI * (3 - Math.sqrt(5));
  const nodes = order.map((g, i) => {
    const t = Math.sqrt((i + 0.6) / order.length);
    const a = i * golden + r() * 0.5;
    return {
      ...g,
      x: w / 2 + Math.cos(a) * t * (w / 2 - 22) + (r() - 0.5) * 14,
      y: h / 2 + Math.sin(a) * t * (h / 2 - 16) + (r() - 0.5) * 10,
    };
  });

  // shortest links first (Prim's spanning tree)
  const tree = nodes.slice(0, 1);
  const rest = nodes.slice(1);
  while (rest.length) {
    let best = { p: tree[0], q: rest[0], d: Infinity };
    for (const p of tree)
      for (const q of rest) {
        const d = (p.x - q.x) ** 2 + (p.y - q.y) ** 2;
        if (d < best.d) best = { p, q, d };
      }
    out.push(
      `<line class="link" x1="${f(best.p.x)}" y1="${f(best.p.y)}" x2="${f(best.q.x)}" y2="${f(best.q.y)}"/>`
    );
    tree.push(best.q);
    rest.splice(rest.indexOf(best.q), 1);
  }

  for (const g of nodes) {
    const n = g.leaves.length;
    const rad = 13 + n * 2.2;
    const start = r() * Math.PI * 2;
    g.leaves.forEach((_, i) => {
      const t = start + (i / n) * Math.PI * 2;
      const lx = g.x + Math.cos(t) * rad;
      const ly = g.y + Math.sin(t) * rad * 0.85;
      out.push(
        `<line class="orbit" x1="${f(g.x)}" y1="${f(g.y)}" x2="${f(lx)}" y2="${f(ly)}"/>`,
        `<circle class="leaf" cx="${f(lx)}" cy="${f(ly)}" r="2.6"/>`
      );
    });
  }
  for (const g of nodes) {
    if (g.lone) {
      out.push(`<circle class="leaf" cx="${f(g.x)}" cy="${f(g.y)}" r="2.6"/>`);
      continue;
    }
    const size = 3.6 + Math.min(g.leaves.length, 5) * 0.9;
    out.push(
      `<circle class="halo" cx="${f(g.x)}" cy="${f(g.y)}" r="${f(size * 2.6)}"/>`,
      `<circle class="hub" cx="${f(g.x)}" cy="${f(g.y)}" r="${f(size)}"/>`
    );
  }

  return `<svg class="cst" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${out.join("")}</svg>`;
}

// Enough indicators to be worth drawing
export function constellationFor(markdown: string | undefined) {
  if (!markdown) return undefined;
  const iocs = parseIocs(markdown);
  const count = iocs.groups.length + iocs.hashes.length;
  return count >= 3 && iocs.groups.length >= 1
    ? constellationSvg(iocs)
    : undefined;
}
