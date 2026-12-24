const version = '1.7.6'
const base = self.registration.scope
const home = base + 'index.html'
const cacheName = 'yueji:' + base + ':' + version
const assets = ['manifest.webmanifest', 'icon.png'].map(path => base + path)

async function fetchPage(installing) {
  const response = await fetch(home, { cache: 'no-store' })
  if (!response.ok || !response.headers.get('content-type')?.includes('text/html'))
    throw Error('Page unavailable')
  const text = await response.clone().text()
  if (!text.includes('id="root"') || !text.includes('<!--yueji-ready-->') ||
      (installing && !text.includes('name="yueji-version" content="' + version + '"')))
    throw Error('Incomplete release')
  try {
    await (await caches.open(cacheName)).put(home, response.clone())
    // A final in-flight navigation from the previous worker may recreate its cache.
    if (!installing) await caches.delete("yueji-startup-2-" + base)
  } catch (error) {
    if (installing) throw error
  }
  return response
}

self.addEventListener('install', event => event.waitUntil((async () => {
  await fetchPage(true)
  const cache = await caches.open(cacheName)
  await cache.addAll(assets.map(url => new Request(url, { cache: 'reload' })))
  await self.skipWaiting()
})()))

self.addEventListener('activate', event => event.waitUntil((async () => {
  await self.clients.claim()
  for (const key of await caches.keys()) {
    if (key === 'yueji-startup-2-' + base ||
        (key.startsWith('yueji:' + base + ':') && key !== cacheName))
      await caches.delete(key)
  }
})()))

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return
  const url = new URL(event.request.url)
  url.search = ''
  url.hash = ''
  if (assets.includes(url.href)) {
    event.respondWith(caches.open(cacheName).then(async cache =>
      (await cache.match(url.href)) || fetch(event.request)))
    return
  }
  if (event.request.mode !== 'navigate' || ![base, home].includes(url.href)) return
  event.respondWith(fetchPage(false).catch(async () => {
    const cache = await caches.open(cacheName)
    return (await cache.match(home)) || new Response('请联网后重新打开月迹。', {
      status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' }
    })
  }))
})
