import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { artName, renderArt } from "@/utils/postArt";
import { postFilter } from "@/utils/postFilter";
import { postLang } from "@/utils/postLang";

// Each listed post's picture (utils/postArt.ts) as a wide banner and a list
// thumbnail: /art/<file name>-banner.webp and /art/<file name>-thumb.webp.
// A translation shares the file name and so the picture; the English headline
// (or title) wins.
export async function getStaticPaths() {
  const posts = (await getCollection("posts"))
    .filter(postFilter)
    .sort((a, b) => Number(postLang(a) !== "en") - Number(postLang(b) !== "en"));
  const seen = new Set<string>();
  return posts.flatMap(post => {
    const name = artName(post.id);
    if (seen.has(name)) return [];
    seen.add(name);
    return (["banner", "thumb"] as const).map(size => ({
      params: { name: `${name}-${size}` },
      props: { id: post.id, title: post.data.headline ?? post.data.title, size },
    }));
  });
}

export const GET: APIRoute = async ({ props }) => {
  const body = await renderArt(props.id, props.title, props.size);
  return new Response(new Uint8Array(body), { headers: { "Content-Type": "image/webp" } });
};
