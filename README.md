# omareader.com

The website for [Omareader](https://github.com/badenpiland/omareader): one static page, hosted on Cloudflare Workers Static Assets.

- `public/` is the site: plain HTML, CSS and a little JavaScript. No framework.
- `public/_redirects` holds the short links (`/install`, `/uninstall`, `/github`, `/releases`, `/changelog`).
- `public/_headers` sets the security headers and asset caching.
- `wrangler.jsonc` configures Cloudflare Workers Static Assets (`dist/` and custom `404.html`).
- `scripts/build.mjs` copies `public/` to `dist/`, fills in the latest Omareader release, and pins the inline theme script in the Content-Security-Policy by its hash.

## Develop

```bash
npm run build      # writes dist/
npm run preview    # build, then serve dist/ with redirects and headers on http://localhost:8787
```

Node 20 or newer. There are no dependencies; `preview` and `deploy` fetch Wrangler with npx.

Set `OMAREADER_VERSION=0.4.4` to skip the GitHub lookup.

## Deploy

Cloudflare Workers Builds builds every push to `main` and gives each pull request its own preview URL.

| Setting | Value |
| --- | --- |
| Build command | `node scripts/build.mjs` |
| Deploy command | `npx wrangler deploy` |
| Non-production branch deploy command | `npx wrangler versions upload` |
| Root directory | (blank) |

### Post-connect Cloudflare dashboard checklist

1. **Custom domain**: attach `omareader.com` under the Worker's **Domains & Routes**.
2. **`www` redirect**: add a Cloudflare Redirect Rule (301) from `www.omareader.com/*` to `https://omareader.com/$1`.
3. **Avoid duplicate indexing**: disable the `*.workers.dev` route once `omareader.com` is live (or add `X-Robots-Tag: noindex` for it).
4. **HSTS**: `public/_headers` already sends `Strict-Transport-Security`, so leave Cloudflare's dashboard HSTS toggle off to avoid duplicate headers.
5. **Auto-rebuild on release**: create a Cloudflare Deploy Hook for this project and save its URL as the `CLOUDFLARE_DEPLOY_HOOK_URL` secret in `badenpiland/omareader`.

The page shows the release version from build time. Publishing a new release in `badenpiland/omareader` (with the Deploy Hook configured), pushing to `main`, or retrying the latest deployment picks up a new release.

## Theme switching

The site wears Omarchy's themes the way omarchy.org does: press `t` or the palette icon, browse with the arrow keys, Enter applies. The choice is saved in `localStorage` under `omareader-site-theme`, and a small inline script applies it before first paint.

## License

MIT. Fonts: JetBrains Mono and Geist (SIL Open Font License 1.1) and Omarchy Font (MIT), licenses in `LICENSES/`.
