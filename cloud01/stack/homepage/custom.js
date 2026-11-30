/* --- Instant load: service worker (see sw.js) --- */
(() => {
  const ENABLED = true;   // false = remove it from every browser on its next visit

  if (!("serviceWorker" in navigator)) return;
  const off = !ENABLED || new URLSearchParams(location.search).has("nosw");

  if (off) {
    navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => r.unregister()));
    if (window.caches) {
      caches.keys().then((names) =>
        names.filter((n) => n.startsWith("hl-dash-")).forEach((n) => caches.delete(n))
      );
    }
    return;
  }

  navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
})();
/* --- end instant load --- */
