const CACHE_NAME = "medlex-pwa-v1";
const FONT_CACHE_NAME = "medlex-fonts-v1";

const APP_SHELL_ASSETS = [
  "/",
  "/index.html",
  "/manifest.json",
  "/icon.svg",
  "/pwa-192x192.png",
  "/pwa-512x512.png",
  "/pwa-maskable-512x512.png",
  "/apple-touch-icon.png",
];

function extractSameOriginAssetUrls(htmlText) {
  const urls = new Set();
  const attrRegex = /(?:src|href)=["'](\/assets\/[^"'?#]+)["']/gi;
  let match;
  while ((match = attrRegex.exec(htmlText)) !== null) {
    urls.add(match[1]);
  }
  return Array.from(urls);
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      await Promise.allSettled(
        APP_SHELL_ASSETS.map(async (url) => {
          const response = await fetch(new Request(url, { cache: "reload" }));
          if (response.ok) {
            await cache.put(url, response.clone());
          }
        })
      );

      // Parse built index.html so Vite-hashed JS/CSS bundles are cached immediately on install
      try {
        const htmlResponse = await cache.match("/index.html");
        if (htmlResponse) {
          const htmlText = await htmlResponse.text();
          const builtAssets = extractSameOriginAssetUrls(htmlText);
          await Promise.allSettled(
            builtAssets.map(async (assetUrl) => {
              const res = await fetch(assetUrl);
              if (res.ok) {
                await cache.put(assetUrl, res);
              }
            })
          );
        }
      } catch {
        // Runtime fetch handler will also populate assets as they are requested
      }

      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME && key !== FONT_CACHE_NAME)
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    void self.skipWaiting();
  }
});

function isStaticAsset(pathname) {
  return (
    pathname.startsWith("/assets/") ||
    /\.(?:js|mjs|css|svg|png|jpg|jpeg|webp|gif|ico|woff|woff2|ttf)$/i.test(pathname) ||
    pathname === "/manifest.json"
  );
}

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Never intercept non-GET requests (POST /api/*, etc.) or non-HTTP(S) schemes
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.protocol !== "http:" && url.protocol !== "https:") return;

  // Never intercept backend API requests
  if (url.origin === self.location.origin && url.pathname.startsWith("/api/")) {
    return;
  }

  // Google Fonts caching (Cache-First) so Arabic/English fonts remain readable offline
  if (
    url.origin === "https://fonts.googleapis.com" ||
    url.origin === "https://fonts.gstatic.com"
  ) {
    event.respondWith(
      (async () => {
        const fontCache = await caches.open(FONT_CACHE_NAME);
        const cached = await fontCache.match(request);
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response.status === 200 || response.type === "opaque") {
            await fontCache.put(request, response.clone());
          }
          return response;
        } catch {
          return cached || new Response("", { status: 504 });
        }
      })()
    );
    return;
  }

  // Ignore other cross-origin requests
  if (url.origin !== self.location.origin) {
    return;
  }

  // App navigation requests: Network-First so new Vercel deployments update immediately,
  // with fallback to cached /index.html when offline.
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        try {
          const fresh = await fetch(request);
          if (fresh.ok) {
            await cache.put("/index.html", fresh.clone());
          }
          return fresh;
        } catch {
          return (
            (await cache.match("/index.html")) ||
            (await cache.match("/")) ||
            new Response("Offline", {
              status: 503,
              headers: { "Content-Type": "text/plain; charset=utf-8" },
            })
          );
        }
      })()
    );
    return;
  }

  // Same-origin static assets (JS/CSS/images/icons/manifest): Cache-First with background update
  if (isStaticAsset(url.pathname)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then(async (response) => {
            if (response.ok) {
              await cache.put(request, response.clone());
            }
            return response;
          })
          .catch(() => undefined);

        if (cached) {
          event.waitUntil(networkPromise);
          return cached;
        }

        const networkResponse = await networkPromise;
        return (
          networkResponse ||
          new Response("", { status: 504, statusText: "Offline asset unavailable" })
        );
      })()
    );
  }
});
