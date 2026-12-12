import { defineAstroPaperConfig } from "./src/types/config";
// Blog title, description and author live in src/data/site.json.
import siteText from "./src/data/site.json";

// Site settings. For a project site (repo not named <id>.github.io) use
// "https://<id>.github.io/<repo>/" as url; the base path follows it.
export default defineAstroPaperConfig({
  site: {
    url: "https://wh0arn1.github.io/",
    title: siteText.title,
    description: siteText.description,
    author: siteText.author,
    profile: "",
    lang: "en",
    timezone: "Asia/Seoul",
    dir: "ltr",
  },
  posts: {
    perPage: 10,
    perIndex: 6,
  },
  features: {
    lightAndDarkMode: true,
    dynamicOgImage: true,
    showArchives: false,
    showBackButton: true,
    editPost: { enabled: false },
    search: "pagefind",
    toc: true,
  },
  socials: [
    { name: "x", url: "https://x.com/wh0arn1", linkTitle: "@wh0arn1 on X" },
    {
      name: "mail",
      url: "mailto:wh0arn1@proton.me",
      linkTitle: "Email wh0arn1@proton.me",
    },
  ],
  shareLinks: [],
});
