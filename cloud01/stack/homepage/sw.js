/*
 * Service worker for dash.<domain> (Homepage).
 *
 * Makes the dashboard open instantly on every device after the first visit:
 *   - The page itself: served from this device's saved copy right away, then
 *     refreshed from the server in the background for next time.
 *   - Homepage's own scripts, styles and images (/_next/static, /icons, /images):
 *     saved once and reused. Their file names change with every Homepage
 *     release, so a saved copy is never wrong.
 *   - Everything under /api (status dots, widgets, calendar): always live,
 *     never saved.
 *
 * Off switch: open the dashboard with ?nosw on the end of the address, or set
 * ENABLED = false in custom.js. Either one removes this worker and its saved
 * copies from that browser.
 *
 * Bump VERSION to throw away every saved copy on every device.
 */
const VERSION = "1";
const PAGE_CACHE = `hl-dash-page-v${VERSION}`;
const STATIC_CACHE = `hl-dash-static-v${VERSION}`;
const MAX_STATIC_ENTRIES = 300;

const STATIC_PREFIXES = ["/_next/static/", "/icons/", "/images/"];
const STATIC_FILES = ["/favicon.ico", "/homepage.ico", "/site.webmanifest"];

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([PAGE_CACHE, STATIC_CACHE]);
      for (const name of await caches.keys()) {
        if (name.startsWith("hl-dash-") && !keep.has(name)) {
          await caches.delete(name);
        }
      }
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || req.headers.has("range")) return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;   // icons from the CDN: browser cache handles them
  if (url.pathname.startsWith("/api/")) return;       // live data, never cached
  if (url.pathname.startsWith("/_next/data/")) return;
  if (url.searchParams.has("nosw")) return;           // off switch must reach the network

  if (req.mode === "navigate") {
    event.respondWith(pageFirstFromCache(event, req));
    return;
  }

  if (
    STATIC_PREFIXES.some((p) => url.pathname.startsWith(p)) ||
    STATIC_FILES.includes(url.pathname)
  ) {
    event.respondWith(staticFromCache(req));
  }
});

// Page: answer from the saved copy at once, refresh it in the background.
// With no saved copy yet (first visit), wait for the network as normal.
async function pageFirstFromCache(event, req) {
  const cache = await caches.open(PAGE_CACHE);
  const key = new URL(req.url);
  key.search = "";                                   // one saved copy per path
  const cached = await cache.match(key.href, { ignoreVary: true });

  const refresh = fetch(req)
    .then(async (res) => {
      if (res.ok && res.type === "basic") {
        await cache.put(key.href, res.clone());
      }
      return res;
    })
    .catch(() => undefined);

  if (cached) {
    event.waitUntil(refresh);
    return cached;
  }
  return (await refresh) || Response.error();
}

// Static files: saved copy if we have it, otherwise fetch and save.
async function staticFromCache(req) {
  const cache = await caches.open(STATIC_CACHE);
  const cached = await cache.match(req, { ignoreVary: true });
  if (cached) return cached;

  const res = await fetch(req);
  if (res.ok && res.type === "basic") {
    await cache.put(req, res.clone());
    trim(cache);
  }
  return res;
}

// Old Homepage releases leave old files behind; keep the newest few hundred.
async function trim(cache) {
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - MAX_STATIC_ENTRIES; i++) {
    await cache.delete(keys[i]);
  }
}
