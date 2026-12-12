import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Satori cannot read woff2, so the social images use Pretendard's OTF files.
// Pretendard also covers Hangul, should a title use it. Runs at build time.
const dir = join(process.cwd(), "node_modules/pretendard/dist/public/static");

export async function loadOgFonts() {
  const [regular, bold] = await Promise.all([
    readFile(join(dir, "Pretendard-Regular.otf")),
    readFile(join(dir, "Pretendard-Bold.otf")),
  ]);
  return [
    { name: "Pretendard", data: regular, weight: 400, style: "normal" },
    { name: "Pretendard", data: bold, weight: 700, style: "normal" },
  ] as const;
}
