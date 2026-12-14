# TSEC CodeCell website

The site at [tseccodecell.com](https://www.tseccodecell.com): one static page with Home, Events (TSEC Hacks, Weekly Challenges, Mini Event) and About Us, switched by `#` links.

## Where things are

| Path | What it is |
| --- | --- |
| `public/index.html` | The whole site: markup, styles and scripts. Season data, crew, FAQ and countdowns are in its inline scripts. |
| `public/img/` | Photos, crew portraits, Mini Event clips and the home page audio. |
| `public/data/problems/` | Season 1 problem pages (statement, samples, editorial), pre-rendered to HTML from the Weekly Challenges database. The list itself (titles, points, limits, solve counts) is `S1P` in `index.html`. |
| `public/vendor/katex/` | KaTeX styles and fonts for the maths in problem pages. |
| `next.config.ts` | Serves `index.html` at `/`, redirects old site paths (such as `/events/weekly-challenges` and `/about-us`) to the matching section, and sets security headers. |
| `pages/404.tsx` | The page for paths that don't exist. |

Next.js only hosts the page, so the Vercel project keeps its Next.js preset.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000. `npm run build` runs the typecheck and lint, then builds.

## Deploying

Pushing to `main` deploys on Vercel.
