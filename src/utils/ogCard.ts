import satori from "satori";
import sharp from "sharp";
import { loadOgFonts } from "./ogFonts";
import { hsl, titleHue } from "./titleHue";

// Link preview card (1200×630): warm paper, two soft glows tinted by the
// title's hue, the title large, the description and date quiet below.
// No author or site name on purpose.
type Card = {
  title: string;
  description?: string;
  date?: string;
};

const INK = "#1c1917";
const MUTED = "#78716c";
const PAPER = "#fafaf9";

const el = (type: string, style: object, children?: unknown) => ({
  type,
  key: null,
  props: { style, children },
});

const mark = (pupil: string) =>
  "data:image/svg+xml;base64," +
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" stroke="${INK}">` +
      `<path d="M5 16c3.4-5 7-7 11-7s7.6 2 11 7c-3.4 5-7 7-11 7s-7.6-2-11-7z" stroke-width="2" stroke-linejoin="round"/>` +
      `<path d="M4 9.5V5h4.5M23.5 5H28v4.5M28 22.5V27h-4.5M8.5 27H4v-4.5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<circle cx="16" cy="16" r="3.2" fill="${pupil}" stroke="none"/></svg>`
  ).toString("base64");

export async function renderOgCard({ title, description, date }: Card) {
  const h = titleHue(title);
  const titleSize = title.length > 70 ? 54 : title.length > 40 ? 64 : 76;

  const tree = el(
    "div",
    {
      width: "100%",
      height: "100%",
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between",
      padding: "72px 80px",
      boxSizing: "border-box",
      overflow: "hidden",
      fontFamily: "Pretendard",
      color: INK,
      backgroundColor: PAPER,
      backgroundImage: [
        `radial-gradient(circle at 88% 8%, ${hsl(h, 65, 80, 0.45)} 0%, ${hsl(h, 70, 90, 0)} 45%)`,
        `radial-gradient(circle at 8% 110%, ${hsl(h + 50, 60, 82, 0.35)} 0%, ${hsl(h + 50, 65, 92, 0)} 50%)`,
      ].join(", "),
    },
    [
      // the blog's mark (same as the header), pupil tinted by the post's hue
      {
        type: "img",
        key: null,
        props: { src: mark(hsl(h, 60, 55)), width: 56, height: 56 },
      },
      el("div", { display: "flex", flexDirection: "column", gap: "22px" }, [
        el(
          "div",
          {
            fontSize: titleSize,
            fontWeight: 700,
            lineHeight: 1.15,
            letterSpacing: "-0.02em",
            wordBreak: "keep-all",
            lineClamp: 3,
            display: "block",
          },
          title
        ),
        description
          ? el(
              "div",
              {
                fontSize: 30,
                lineHeight: 1.45,
                color: MUTED,
                wordBreak: "break-word",
                lineClamp: 2,
                display: "block",
                maxWidth: "960px",
              },
              description
            )
          : null,
      ]),
      date
        ? el(
            "div",
            {
              display: "flex",
              fontSize: 26,
              color: MUTED,
              borderTop: "1px solid #e7e5e4",
              paddingTop: "26px",
            },
            date
          )
        : el("div", { display: "flex" }),
    ].filter(Boolean)
  );

  const svg = await satori(tree as Parameters<typeof satori>[0], {
    width: 1200,
    height: 630,
    embedFont: true,
    fonts: [...(await loadOgFonts())],
  });
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  return new Response(new Uint8Array(png), {
    headers: { "Content-Type": "image/png" },
  });
}
