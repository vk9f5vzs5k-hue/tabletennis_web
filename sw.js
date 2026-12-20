const CACHE_NAME = "tabletennis-v1";

const FILES = [
    "./index.html",
    "./style.css",
    "./record.js",
    "./manifest.json"
];


// アプリのファイルを保存
self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache => {
            return cache.addAll(FILES);
        })
    );

    self.skipWaiting();
});


// 古いキャッシュを削除
self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys().then(keys => {
            return Promise.all(
                keys
                    .filter(key =>
                        key.startsWith("tabletennis-") &&
                        key !== CACHE_NAME
                    )
                    .map(key => caches.delete(key))
            );
        }).then(() => self.clients.claim())
    );
});


// オフライン時は保存済みファイルを使用
self.addEventListener("fetch", event => {
    if (event.request.method !== "GET") return;

    const url = new URL(event.request.url);

    if (url.origin !== self.location.origin) return;

    if (!FILES.some(file =>
        new URL(file, self.location.href).href === url.href
    )) return;

    event.respondWith(
        caches.match(event.request).then(response => {
            return response || fetch(event.request);
        })
    );
});