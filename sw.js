/* ================================================================
   Resume Kit - service worker
   Purpose: always run the newest deployed build.

   Browsers happily keep serving a cached index.html after a deploy,
   which is why a phone shows the previous version until a hard
   refresh. While this worker is in control, every same-origin GET
   goes to the network first (cache: 'no-store' skips the HTTP cache),
   so the page and its css/js are fresh on the very next load. The
   cache is only used as a fallback when the network is unreachable.
   ================================================================ */

const CACHE_NAME = 'resumekit-shell-v1';
const SHELL = ['./', './index.html', './css/style.css', './favicon.ico'];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(SHELL))
            .catch(() => undefined) // a missing optional asset must not block install
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(
                keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
            ))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const request = event.request;

    // Only GETs are cacheable, and only our own files are handled here:
    // the Tailwind, Font Awesome and jsPDF CDNs are left to the browser.
    if (request.method !== 'GET') return;

    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;

    event.respondWith(
        fetch(request, { cache: 'no-store' })
            .then((response) => {
                if (response && response.ok) {
                    const copy = response.clone();
                    caches.open(CACHE_NAME)
                        .then((cache) => cache.put(request, copy))
                        .catch(() => undefined);
                }
                return response;
            })
            .catch(() =>
                caches.match(request)
                    .then((hit) => hit || caches.match('./index.html'))
            )
    );
});
