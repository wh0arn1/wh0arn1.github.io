import type { CollectionEntry } from "astro:content";
import { getRelativeLocaleUrl } from "astro:i18n";
import { slugifyStr } from "./slugify";

/** URL of a tag's page: /tags/<slug>/ */
export const tagUrl = (tag: string, locale?: string) =>
  getRelativeLocaleUrl(locale ?? "en", `tags/${slugifyStr(tag)}`);

/**
 * Every tag used by these posts, keyed by slug so "Kimsuky" and "kimsuky"
 * share one page. The name shown is the first spelling met.
 */
export function collectTags(posts: CollectionEntry<"posts">[]) {
  const tags = new Map<string, { name: string; posts: typeof posts }>();
  for (const post of posts) {
    for (const name of post.data.tags) {
      const slug = slugifyStr(name);
      if (!slug) continue;
      const entry = tags.get(slug) ?? { name, posts: [] };
      entry.posts.push(post);
      tags.set(slug, entry);
    }
  }
  return tags;
}
