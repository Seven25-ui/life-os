const CACHE_NAME = 'life-os-v1'

self.addEventListener('install', (event) => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim())
})

self.addEventListener('fetch', (event) => {
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  )
})

self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : {}
  event.waitUntil((async () => {
    const tabs = await clients.matchAll({ type: 'window', includeUncontrolled: true })
    // no popup while the chat is already on screen
    if (tabs.some((t) => t.visibilityState === 'visible' && new URL(t.url).pathname === '/messages')) return
    await self.registration.showNotification(data.title || 'Life OS', { body: data.body || '' })
  })())
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil((async () => {
    const tabs = await clients.matchAll({ type: 'window', includeUncontrolled: true })
    const open = tabs.find((t) => new URL(t.url).pathname === '/messages')
    if (open) return open.focus()
    return clients.openWindow('/messages')
  })())
})
