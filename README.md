# CTI Notes

Threat intelligence blog built on the [AstroPaper](https://github.com/satnaing/astro-paper) theme (MIT, see LICENSE). Published at https://wh0arn1.github.io/.

## Posts

- English posts live in `src/content/posts/`, Korean versions in `src/content/posts/ko/` under the same file name. The post page switches between them with ENG/KOR.
- The file name becomes the URL: `<date>-<title-slug>.md` → `/posts/<date>-<title-slug>/`.
- Images go in `src/content/posts/img/`. The first image is the list thumbnail unless `cover` is set.
- `draft: true` keeps a post off the site. Files and folders starting with `_` are not published.

## Preview and publish

```bash
npm run dev       # preview at http://localhost:4321
npm run build     # type check, build and search index
```

Every push to `main` deploys through `.github/workflows/deploy.yml`. The blog title and description are in `src/data/site.json`.
