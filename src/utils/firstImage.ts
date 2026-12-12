import type { ImageMetadata } from "astro";

// Images that sit next to the posts in img/
const images = import.meta.glob<ImageMetadata>(
  "/src/content/posts/**/*.{png,jpg,jpeg,webp,gif,avif}",
  { eager: true, import: "default" }
);

// The first image in a post's body, as an optimizable image, or undefined.
// Understands ![alt](img/x.png) and Obsidian's ![[x.png]].
export function firstImage(
  body: string | undefined,
  filePath: string | undefined
): ImageMetadata | undefined {
  if (!body) return undefined;
  const text = body.replace(/```[\s\S]*?```/g, "");
  const m =
    text.match(/!\[[^\]]*\]\(\s*<?([^)>\s]+)>?(?:\s+"[^"]*")?\s*\)/) ??
    text.match(/!\[\[([^\]|#]+)/);
  if (!m) return undefined;
  let ref = m[1].trim();
  if (/^[a-z]+:/i.test(ref)) return undefined; // web images are not fetched
  try {
    ref = decodeURIComponent(ref);
  } catch {
    // keep as written
  }
  const dir = "/" + (filePath ?? "src/content/posts/x").replace(/^\/+/, "");
  const base = dir.slice(0, dir.lastIndexOf("/"));
  const joined = new URL(ref, `file://${base}/`).pathname;
  if (images[joined]) return images[joined];
  // ![[name.png]] gives only the file name: find it anywhere under posts
  const name = ref.split("/").pop();
  const hit = Object.keys(images).find(k => k.endsWith("/" + name));
  return hit ? images[hit] : undefined;
}
