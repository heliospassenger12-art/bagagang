/**
 * Ouvre BagaGang sans réseau. Posé à la racine du site par `scripts/web-app.mjs`, qui remplit la liste des fichiers.
 *
 * Jamais d'ancienne version sur un téléphone qui a du réseau : la page vient TOUJOURS du réseau d'abord ; la copie ne
 * sert que sans réseau, ou s'il ne répond pas en 5 secondes. Ne garde que les fichiers de l'app (code, polices, dessins,
 * tous nommés par leur contenu) : aucune donnée des voyages, rien des autres sites, pas la vidéo d'ouverture.
 */
/* global FICHIERS */
const { base: BASE, core: CORE, more: MORE, assets: ASSETS } = FICHIERS;
const PAGE = `${BASE}/index.html`;
const FILES = 'bagagang-fichiers';
const KNOWN = new Set([...CORE, ...MORE, ...ASSETS]);

/** Ajoute ce qui manque, quelques fichiers à la fois. `strict` : un raté arrête tout. */
async function keep(paths, strict) {
  const cache = await caches.open(FILES);
  const todo = [];
  for (const path of paths) if (!(await cache.match(path))) todo.push(path);
  const work = async () => {
    for (let path = todo.pop(); path; path = todo.pop()) {
      try {
        await cache.add(path);
      } catch (error) {
        if (strict) throw error;
      }
    }
  };
  await Promise.all([work(), work(), work(), work()]);
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      await keep(CORE, true);
      // La page en dernier : la copie n'est jamais plus récente que ses fichiers.
      const page = await fetch(PAGE, { cache: 'no-cache' });
      if (!page.ok) throw new Error(String(page.status));
      await (await caches.open(FILES)).put(PAGE, page);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(FILES);
      for (const request of await cache.keys()) {
        const { pathname } = new URL(request.url);
        if (pathname !== PAGE && !KNOWN.has(pathname)) await cache.delete(request);
      }
      await self.clients.claim();
    })(),
  );
});

// La page le demande une fois ouverte et tranquille : les autres écrans, pour qu'ils s'ouvrent aussi sans réseau.
self.addEventListener('message', (event) => {
  // `seen` : les dessins déjà affichés avant que ce fichier prenne la main.
  const seen = Array.isArray(event.data?.seen) ? event.data.seen.filter((path) => KNOWN.has(path)) : null;
  if (seen) event.waitUntil(keep([...MORE, ...seen], false));
});

async function page(request) {
  const online = fetch(request);
  const late = new Promise((resolve) => setTimeout(resolve, 5000));
  const answer = await Promise.race([online.catch(() => undefined), late]);
  return answer ?? (await caches.match(PAGE)) ?? online;
}

async function file(request, path) {
  const cache = await caches.open(FILES);
  const kept = await cache.match(path);
  if (kept) return kept;
  const response = await fetch(request);
  if (response.status === 200) await cache.put(path, response.clone()).catch(() => undefined);
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') event.respondWith(page(request));
  // Un morceau de fichier (« Range », vidéo et sons) ne se range pas.
  else if (KNOWN.has(url.pathname) && !request.headers.has('range')) event.respondWith(file(request, url.pathname));
});
