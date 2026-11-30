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
