# Homepage config

Copy these into `data/homepage/` on cloud01 (drop the `.example`), replace
`example.com`, and `chown -R 1000:1000 data/homepage`. Filebrowser edits them
from the browser afterwards; Homepage picks up changes on refresh.

Passwords never go in these files. `{{HOMEPAGE_VAR_...}}` placeholders are
filled from the container's environment, which comes from `.env`.

## Instant load (service worker)

`sw.js` and `custom.js` make the dashboard open instantly on every browser
after its first visit. The page comes from the browser's saved copy and is
refreshed in the background; everything under `/api` (status dots, widgets,
calendar) is always fetched live.

- `sw.js` sits in `data/homepage/` and compose mounts it to
  `/app/public/sw.js`, which Homepage serves at `/sw.js`. It has to be served
  from the site root to control the whole page.
- `custom.js` registers it. Homepage loads `custom.js` on every page.
- **Turn it off on one device:** open `https://dash.cloud.example.com/?nosw`.
- **Turn it off everywhere:** set `ENABLED = false` in `custom.js`. Each
  browser removes the worker on its next visit.
- **Throw away every saved copy:** bump `VERSION` in `sw.js`, then
  `docker compose restart homepage`. A single-file mount keeps showing the old
  file after most editors save, so the restart is needed after any `sw.js` edit.
- If you already have a `custom.js`, append this one to it instead of
  replacing it.

After editing the dashboard layout, each device shows the old layout once
and the new one from the next load (Homepage also reloads itself when it
notices a config change).

## Local icons

`localize-icons.sh` downloads every `name.png` / `sh-name.png` icon in
`services.yaml` and `bookmarks.yaml` into `data/homepage/icons/` and rewrites
the config to `/icons/name.png`. Compose mounts that folder at
`/app/public/icons`, so the icons are served by Homepage itself, never vanish
when an upstream icon library renames or drops one, and are cached by the
service worker. Re-run it after adding a service; icons already local are
skipped. `mdi-` and `si-` icons are left on the CDN because Homepage styles them.
