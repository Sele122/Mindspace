const version = 'mindspace-shell-v4'
const shell = [
  '/',
  '/app',
  '/manifest.webmanifest',
  '/hills.png',
  '/mindspace-192.png',
  '/mindspace-512.png',
]
const asset = (url) => url.startsWith(self.location.origin + '/_next/static/')
self.addEventListener('install', (e) =>
  e.waitUntil(
    Promise.all([caches.open(version).then((c) => c.addAll(shell)), self.skipWaiting()]),
  ),
)
self.addEventListener('activate', (e) =>
  e.waitUntil(
    Promise.all([
      self.clients.claim(),
      caches
        .keys()
        .then((keys) =>
          Promise.all(
            keys
              .filter((key) => key.startsWith('mindspace-shell-') && key !== version)
              .map((key) => caches.delete(key)),
          ),
        ),
    ]),
  ),
)
self.addEventListener('message', (e) => {
  if (Array.isArray(e.data))
    e.waitUntil(caches.open(version).then((c) => c.addAll([...new Set(e.data.filter(asset))])))
})
self.addEventListener('fetch', (e) => {
  const r = e.request
  const u = new URL(r.url)
  if (r.method !== 'GET' || u.origin !== location.origin) return
  const page = r.mode === 'navigate' && ['/', '/app'].includes(u.pathname)
  if (!page && !asset(r.url) && !shell.slice(2).includes(u.pathname)) return
  e.respondWith(
    (async () => {
      const cache = await caches.open(version)
      const key = page ? u.pathname : r
      const hit = await cache.match(key)
      if (hit && !page) return hit
      try {
        const fresh = await fetch(r)
        if (fresh.ok && !fresh.redirected && !u.search) await cache.put(key, fresh.clone())
        return fresh
      } catch {
        return hit || Response.error()
      }
    })(),
  )
})
