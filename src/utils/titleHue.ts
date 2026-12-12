// A stable hue (0-359) per title. The home list thumbnail and the link
// preview image of a post use the same one, so they match.
export function titleHue(title: string): number {
  return [...title].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
}

// hsl() → #rrggbb, for satori, which is safest with hex colors
export function hsl(h: number, s: number, l: number, a = 1): string {
  s /= 100;
  l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const f = (n: number) =>
    l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  const hex = (x: number) =>
    Math.round(x * 255)
      .toString(16)
      .padStart(2, "0");
  const alpha = a < 1 ? hex(a) : "";
  return `#${hex(f(0))}${hex(f(8))}${hex(f(4))}${alpha}`;
}
