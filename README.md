# SplitMyTeam

Random team generator: paste a list of names, choose the number of teams (or people per team) and get balanced,
random teams. Static site, no accounts, no backend – names never leave the browser.

Built with [Astro](https://astro.build) + TypeScript + Tailwind CSS 4, icons from [Lucide](https://lucide.dev),
tests with Vitest.

## Features

- One name per line; blank lines ignored, duplicates kept, live “N participants detected” counter
- Split by **number of teams** or **people per team** (team count = `ceil(people / size)`)
- **Balanced teams** – sizes differ by at most 1 (12 → 4/4/4, 11 → 4/4/3); larger teams listed first
- **Random captains** (one per team, shown first)
- **Keep people apart** – one rule per line (`Anna, Ben`); everyone on a line lands in a different team
- **Shuffle**, **Copy all**, **Copy team**, **Export TXT / CSV**, **Share link**, **Clear**
- Share links store the result in the URL fragment (`/#s=…`), which is never sent to the server
- Validation with inline messages (2–500 names, ≤ 60 chars each, 2+ teams, impossible rules)
- SEO: canonical URLs, Open Graph/Twitter tags, `WebApplication` + `FAQPage` JSON-LD, sitemap, robots.txt

Randomness: Fisher–Yates shuffle using `crypto.getRandomValues`. Without rules every arrangement is equally likely;
with rules the most constrained people are placed first with random retries.

## Pages

| URL                        | Purpose                                         |
| -------------------------- | ----------------------------------------------- |
| `/`                        | Random Team Generator (main keyword)            |
| `/random-group-generator/` | Groups for classrooms, workshops and meetings   |
| `/split-into-teams/`       | Sports, games, tournaments, fair-by-skill tips  |
| `/about/`, `/privacy-policy/`, `/404` | Supporting pages                     |

## Project structure

```
public/                    favicon.svg, og-image.png, _headers (security + cache headers)
src/components/            TeamGenerator, NameInput, TeamResults, FAQ, Header, AdPlaceholder
src/layouts/MainLayout.astro  meta, canonical, OG, JSON-LD, header/footer
src/scripts/team-generator.ts DOM wiring (only client-side JS)
src/utils/                 shuffle.ts, teams.ts, validation.ts, format.ts, share.ts, analytics.ts (pure, tested)
src/pages/                 pages + robots.txt
tests/                     Vitest unit tests
```

## Development

Requires Node 22.23.4+ (Astro 7 minimum).

```sh
npm install
npm run dev        # http://localhost:4321
npm test           # unit tests
npm run build      # astro check + static build into dist/
npm run preview    # serve dist/
```

## Deploying to Cloudflare

`wrangler.jsonc` deploys the static `dist/` as a Cloudflare Worker with static assets (no adapter needed).
`npx wrangler deploy` runs `npm ci && npm run build` and uploads `dist` (with `_headers` and the custom 404 page).

1. Cloudflare dashboard → Workers & Pages → Create → Import a repository → select this repository.
   Keep the default deploy command `npx wrangler deploy`; no build command is needed.
2. Build variables: `SITE_URL=https://splitmyteam.com` (canonical URLs, sitemap, robots, OG; this is the default).
3. Production branch: `main`. Pull requests get preview builds.
4. Settings → Domains & Routes → add the custom domain.
5. Google Search Console: the verification meta tag comes from `GOOGLE_SITE_VERIFICATION` in `src/site.ts`
   (override with `PUBLIC_GOOGLE_SITE_VERIFICATION`). Keep it after verifying, then submit
   `https://splitmyteam.com/sitemap-index.xml`.

## Analytics and ads

- No analytics script is included yet. `src/utils/analytics.ts` emits `teams_generate`, `teams_shuffle`,
  `teams_copy`, `teams_export`, `teams_share` and `validation_error` with counts only (never names), but only if
  `window.gtag` exists. Add GA4 together with a consent solution (Google Consent Mode) and update `/privacy-policy/`.
- `AdPlaceholder` reserves an ad slot below the tool; it renders only when `PUBLIC_SHOW_AD_SLOTS=true`.

## Not in the MVP

Dark mode, saved lists, skill-based balancing, custom team names, accounts.
