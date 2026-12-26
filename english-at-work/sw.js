// Guarda a app no dispositivo para funcionar sem internet.
// Ao mudar qualquer ficheiro, aumentar a versão para os dispositivos receberem a nova versão.
const VERSION = 'ingles-v1';
const AUDIO = 'ingles-audio'; // os sons ficam à parte: o nome do ficheiro muda quando o som muda
const FILES = ['./', 'index.html', 'style.css', 'content.js', 'vocab.js', 'app.js', 'audio/index.js', 'manifest.webmanifest',
  'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'fonts/archivo-latin-wdth-normal.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // Só apaga versões antigas desta app: as outras apps do Educa partilham o mesmo domínio.
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('ingles-') && k !== VERSION && k !== AUDIO).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Rede primeiro (para receber atualizações), cópia guardada quando não há internet.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || e.request.url.endsWith('.mp3')) return; // a app trata do áudio
  e.respondWith(
    fetch(e.request)
      .then(res => {
        if (res.ok && new URL(e.request.url).origin === location.origin) {
          const copy = res.clone();
          caches.open(VERSION).then(c => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.open(VERSION).then(c => c.match(e.request, {ignoreSearch: true}).then(r => r || (e.request.mode === 'navigate' ? c.match('index.html') : Response.error()))))
  );
});
