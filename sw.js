// Service Worker: sorgt dafür, dass die App ohne Internet startet.
//
// So funktioniert es:
// 1. Beim ersten Öffnen (mit Internet) werden alle Dateien aus DATEIEN in
//    einen Speicher auf dem Gerät kopiert ("Cache").
// 2. Danach liefert der Service Worker die Dateien aus diesem Speicher –
//    egal ob Internet da ist oder nicht.
// 3. Ändert sich die Versionsnummer in version.js, legt er einen neuen
//    Speicher an, löscht den alten, und die App lädt sich einmal neu.
//
// WICHTIG: Kommt eine neue Datei zur App hinzu, muss sie unten in DATEIEN.

importScripts('version.js');

const CACHE = 'einkauf-' + self.APP_VERSION;

const DATEIEN = [
  'index.html',
  'manifest.webmanifest',
  'version.js',
  'css/app.css',
  'js/app.js',
  'js/bausteine.js',
  'js/beobachtet.js',
  'js/daten.js',
  'js/dom.js',
  'js/format.js',
  'js/geraetespeicher.js',
  'js/github.js',
  'js/ketten.js',
  'js/preise.js',
  'js/speicher.js',
  'js/symbole.js',
  'js/ansichten/einstellungen.js',
  'js/ansichten/liste.js',
  'js/ansichten/suche.js',
  'beispieldaten.json',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
];

// Installieren: alle Dateien frisch vom Server holen und speichern
self.addEventListener('install', (ereignis) => {
  ereignis.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(DATEIEN.map((datei) => new Request(datei, { cache: 'reload' })));
    await self.skipWaiting(); // neue Version sofort übernehmen
  })());
});

// Aktivieren: Speicher alter Versionen löschen
self.addEventListener('activate', (ereignis) => {
  ereignis.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith('einkauf-') && name !== CACHE) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

// Jede Anfrage der App: erst im Speicher nachsehen, sonst ins Internet
self.addEventListener('fetch', (ereignis) => {
  const anfrage = ereignis.request;
  if (anfrage.method !== 'GET') return;
  // Fremde Adressen (später z. B. die GitHub-API für die Preisdaten) nicht anfassen
  if (new URL(anfrage.url).origin !== self.location.origin) return;

  ereignis.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (anfrage.mode === 'navigate') {
      return (await cache.match('index.html')) ?? fetch(anfrage);
    }
    return (await cache.match(anfrage, { ignoreSearch: true })) ?? fetch(anfrage);
  })());
});
