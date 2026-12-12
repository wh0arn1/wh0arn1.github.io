import type { CollectionEntry } from "astro:content";
import { BLOG_PATH } from "@/content.config";
import { getSortedPosts } from "./getSortedPosts";

type Post = CollectionEntry<"posts">;
export type PostLang = "ko" | "en";

/**
 * A report comes in two versions: English in src/content/posts/ (the default),
 * Korean in src/content/posts/ko/ under the same file name. The post page links the two
 * with a KOR/ENG switch, and lists show each report once.
 */
function relPath(post: Post): string {
  return (post.filePath ?? "").replace(BLOG_PATH, "").replace(/^\/+/, "");
}

export function postLang(post: Post): PostLang {
  return relPath(post).startsWith("ko/") ? "ko" : "en";
}

/** The file name both versions share. */
export function reportKey(post: Post): string {
  return relPath(post).replace(/^ko\//, "");
}

/** The other language's version of this report, if it exists and is listed. */
export function translationOf(post: Post, posts: Post[]): Post | undefined {
  const key = reportKey(post);
  const lang = postLang(post);
  return getSortedPosts(posts).find(
    p => reportKey(p) === key && postLang(p) !== lang
  );
}

/**
 * Listed posts, newest first, one entry per report: the English version when
 * there is one, else the Korean one. Cards switch to the reader's language.
 */
export function getListedPosts(posts: Post[]): Post[] {
  const sorted = getSortedPosts(posts);
  const pick = new Map<string, Post>();
  for (const post of sorted) {
    const key = reportKey(post);
    const seen = pick.get(key);
    if (!seen || (postLang(seen) === "ko" && postLang(post) === "en")) {
      pick.set(key, post);
    }
  }
  const out: Post[] = [];
  const done = new Set<string>();
  for (const post of sorted) {
    const key = reportKey(post);
    if (done.has(key)) continue;
    done.add(key);
    out.push(pick.get(key)!);
  }
  return out;
}
