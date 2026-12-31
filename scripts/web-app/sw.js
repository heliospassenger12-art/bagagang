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

/** Le premier écran : tout, ou rien. */
async function keepCore() {
  const cache = await caches.open(FILES);
  const todo = [];
  for (const path of CORE) if (!(await cache.match(path))) todo.push(path);
  const work = async () => {
    for (let path = todo.pop(); path; path = todo.pop()) await cache.add(path);
  };
  await Promise.all([work(), work(), work(), work()]);
}

// Les autres écrans, rangés en arrière-plan : UNE seule file (chaque page ouverte la redemande), deux fichiers à la fois,
// et jamais devant ce que la page attend. Sinon, à la première visite, ses images arrivent après des centaines de fichiers.
const queue = new Set();
let storing = null;
let asked = 0;

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Laisse passer la page, dix secondes au plus : une demande bloquée n'arrête pas tout. */
async function afterPage() {
  for (let turn = 0; asked > 0 && turn < 100; turn += 1) await pause(100);
}

async function store() {
  const cache = await caches.open(FILES);
  const work = async () => {
    for (const path of queue) {
      queue.delete(path);
      if (await cache.match(path)) continue;
      await afterPage();
      await cache.add(new Request(path, { priority: 'low' })).catch(() => undefined);
    }
  };
  await Promise.all([work(), work()]);
}

function keepLater(paths) {
  for (const path of paths) queue.add(path);
  storing ??= store().finally(() => {
    storing = null;
  });
  return storing;
}

/** Une demande de la page elle-même : elle passe devant la file. */
async function first(request) {
  asked += 1;
  try {
    return await fetch(request);
  } finally {
    asked -= 1;
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      await keepCore();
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
  if (seen) event.waitUntil(keepLater([...MORE, ...seen]));
});

async function page(request) {
  const online = first(request);
  const late = new Promise((resolve) => setTimeout(resolve, 5000));
  const answer = await Promise.race([online.catch(() => undefined), late]);
  return answer ?? (await caches.match(PAGE)) ?? online;
}

async function file(request, path) {
  const cache = await caches.open(FILES);
  const kept = await cache.match(path);
  if (kept) return kept;
  const response = await first(request);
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
