// Precaches the app shell at install, so the app opens with no network after one visit.
const CACHE = "tasks-v2";

// The shell is the page and the files it names, so the built, hashed filenames are right.
async function precache() {
  const cache = await caches.open(CACHE);
  const page = await fetch("/", { cache: "reload" });
  if (!page.ok) throw new Error("app shell not available");
  const html = await page.clone().text();
  const assets = [...html.matchAll(/(?:src|href)="(\/[^"/][^"]*)"/g)].map((m) => m[1]);
  await cache.put("/", page);
  await cache.addAll(assets.map((url) => new Request(url, { cache: "reload" })));
}

self.addEventListener("install", (event) => event.waitUntil(precache().then(() => self.skipWaiting())));

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      // Only app-shell paths, those precached at install, are ever stored or served from the cache.
      const known = await cache.match(request, { ignoreVary: true });
      const shell = known ?? (request.mode === "navigate" ? await cache.match("/") : undefined);
      try {
        const response = await fetch(request);
        if (known && response.ok) event.waitUntil(cache.put(request, response.clone()));
        return response;
      } catch {
        return shell ?? Response.error();
      }
    }),
  );
});
