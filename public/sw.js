/* Offline shell. Weather API responses are never cached. */
const CACHE = "bora-pro-play-shell-v1";

const PAGES = [
  "/",
  "/points",
  "/offline",
  "/points/point-do-lelis",
  "/points/point-do-italiano",
  "/points/arena-santista",
  "/points/familia-beach-tennis",
];

const ASSETS = [
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/icons/apple-touch-icon.png",
  "/icons/favicon-32.png",
  "/icons/icon-1024.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await Promise.all(ASSETS.map((path) => cacheFirstParty(cache, path)));
      await Promise.all(PAGES.map((path) => cachePage(cache, path)));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request));
    return;
  }

  event.respondWith(cacheFirst(request));
});

async function cacheFirstParty(cache, path) {
  try {
    const response = await fetch(path, { cache: "reload" });
    if (response.ok) await cache.put(path, response);
  } catch {
    /* install still succeeds; runtime fetches fill the gaps */
  }
}

async function cachePage(cache, path) {
  try {
    const response = await fetch(path, { cache: "reload" });
    if (!response.ok) return;
    const html = await response.clone().text();
    await cache.put(path, response);

    const found = new Set();
    const pattern = /(?:src|href)="(\/[^"]+)"/g;
    for (const match of html.matchAll(pattern)) {
      const asset = match[1].split("#")[0];
      if (asset.startsWith("/_next/") || asset.startsWith("/icons/")) found.add(asset);
    }

    await Promise.all([...found].map((asset) => cacheFirstParty(cache, asset)));
  } catch {
    /* same as above */
  }
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const fresh = await fetch(request);
    if (fresh.ok) await cache.put(request, fresh.clone());
    return fresh;
  } catch {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    const offline = await cache.match("/offline");
    if (offline) return offline;
    return new Response("Offline", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;

  try {
    const fresh = await fetch(request);
    if (fresh.ok) await cache.put(request, fresh.clone());
    return fresh;
  } catch {
    return new Response("", { status: 503 });
  }
}
