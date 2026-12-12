import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { glob } from "astro/loaders";
import config from "@/config";

export const BLOG_PATH = "src/content/posts";

const posts = defineCollection({
  loader: glob({ pattern: ["[^_]*.{md,mdx}", "[^_.]*/**/[^_]*.{md,mdx}"], base: `./${BLOG_PATH}` }),
  schema: ({ image }) =>
    z.object({
      // Shown as "Authored by @<author>"; wh0arn1 when left out
      author: z.string().default(config.site.author),
      // coerce: the CMS may save dates as ISO strings
      pubDatetime: z.coerce.date(),
      modDatetime: z.preprocess(
        v => (v === "" ? undefined : v),
        z.coerce.date().optional().nullable()
      ),
      title: z.string(),
      // A short headline for the post's picture (utils/postArt.ts): the core of
      // the title in a few words. The full title is used when it is missing.
      headline: z.string().optional(),
      // Thumbnail on the home page list: an image next to the post, e.g.
      // ./img/cover.png. Empty means none.
      cover: z.preprocess(
        v => (v === "" || v === null ? undefined : v),
        image().optional()
      ),
      // Campaign thumbnail drawn from the lure (components/LureThumb.astro):
      //   thumb: paper | chain | title | redacted
      //   lure: the lure's title, lureImage: ./img/<first page>.png
      //   accent: kakao | naver | google | crypto | red | #rrggbb
      //   chain: ["ZIP mail", "LNK lure", "PS1 dpaste", "C2 memo"]
      //   meta: one short mono line, e.g. "kakao mail · .lnk → .hwpx"
      thumb: z.enum(["paper", "chain", "title", "redacted"]).optional(),
      lure: z.string().optional(),
      lureImage: z.preprocess(
        v => (v === "" || v === null ? undefined : v),
        image().optional()
      ),
      accent: z.string().optional(),
      chain: z.array(z.string()).optional(),
      meta: z.string().optional(),
      featured: z.boolean().optional(),
      draft: z.boolean().optional(),
      // Shown as chips on the home list; each links to /tags/<tag>/
      tags: z.preprocess(v => v ?? [], z.array(z.string())),
      ogImage: image().or(z.string()).optional(),
      // Optional: only used for link previews and the feed
      description: z.string().optional(),
      canonicalURL: z.string().optional(),
      hideEditPost: z.boolean().optional(),
      hideToc: z.boolean().optional(),
      // An empty value means "not set", so the site timezone applies.
      timezone: z
        .string()
        .optional()
        .transform(tz => tz || undefined),
    }),
});

export const collections = { posts };
