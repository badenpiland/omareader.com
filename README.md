# omareader.com

The website for [Omareader](https://github.com/badenpiland/omareader): one static page, hosted on Cloudflare Pages.

- `public/` is the site: plain HTML, CSS and a little JavaScript. No framework.
- `public/_redirects` holds the short links (`/install`, `/github`, `/releases`, `/changelog`).
- `public/_headers` sets the security headers and font caching.
- `scripts/build.mjs` copies `public/` to `dist/`, fills in the latest Omareader release, and pins the inline theme script in the Content-Security-Policy by its hash.

## Develop

```bash
npm run build      # writes dist/
npm run preview    # build, then serve dist/ with redirects and headers on http://localhost:8788
```

Node 20 or newer. There are no dependencies; `preview` fetches Wrangler with npx.

Set `OMAREADER_VERSION=0.4.4` to skip the GitHub lookup.

## Deploy

Cloudflare Pages builds every push to `main` and gives each pull request its own preview URL.

| Setting | Value |
| --- | --- |
| Framework preset | None |
| Build command | `node scripts/build.mjs` |
| Build output directory | `dist` |
| Root directory | (blank) |

The page shows the release version from build time. Pushing to `main` or retrying the latest deployment picks up a new release.

## Theme switching

The site wears Omarchy's themes the way omarchy.org does: press `t` or the palette icon, browse with the arrow keys, Enter applies. The choice is saved in `localStorage` under `omareader-site-theme`, and a small inline script applies it before first paint.

## License

MIT. Fonts: JetBrains Mono and Geist (SIL Open Font License 1.1) and Omarchy Font (MIT), licenses in `LICENSES/`.
