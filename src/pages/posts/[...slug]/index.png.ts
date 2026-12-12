import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { renderArt } from "@/utils/postArt";
import { getPostSlug } from "@/utils/getPostPaths";
import { postFilter } from "@/utils/postFilter";
import config from "@/config";

export async function getStaticPaths() {
  if (!config.features.dynamicOgImage) {
    return [];
  }

  const posts = await getCollection("posts").then(p =>
    p.filter(post => postFilter(post) && !post.data.ogImage)
  );

  return posts.map(post => ({
    params: { slug: getPostSlug(post.id, post.filePath) },
    props: post,
  }));
}

export const GET: APIRoute = async ({ props }) => {
  if (!config.features.dynamicOgImage) {
    return new Response(null, { status: 404, statusText: "Not found" });
  }

  // The post's own picture (utils/postArt.ts), the same one as its list thumbnail
  const png = await renderArt(props.id, props.data.headline ?? props.data.title, "og");
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png" } });
};
