const CACHE = 'guida-gm2-v1';
const ASSETS = ['./','./index.html','./style.css','./app.js','./dati/gm2-data.js','./manifest.json','./icon.svg'];
self.addEventListener('install', event => { event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS))); });
self.addEventListener('fetch', event => { event.respondWith(caches.match(event.request).then(resp => resp || fetch(event.request))); });
