/**
 * Tout ce qu'OpenStreetMap connaît AU PIED de chaque station de ski de l'app (`src/data/ski/`) : boutiques, services, activités, restos.
 * Un fichier par station : `public/neige/Q….json`. Les cases de la France et du monde n'ont ni les magasins de sport, ni les fromagers,
 * ni ce qui n'a pas de nom sur la carte (une patinoire, un bowling) : au ski, on reste dans la station, et c'est ce que l'on cherche.
 *
 *     NEIGE_CACHE=… node scripts/stay/stations.mjs relever    lit OpenStreetMap station par station (environ une heure, relançable ; « relever Q… » : celles-là)
 *     NEIGE_CACHE=… node scripts/stay/stations.mjs ranger     écrit les fichiers de l'app
 *
 * Serveur d'OpenStreetMap France, UNE demande à la fois et une pause : à deux de front, il a fini par tout refuser (405, le 31/12). Un refus arrête le
 * relevé : on revient plus tard, on n'insiste pas. La France d'abord. La lecture est celle de l'app. © contributeurs OpenStreetMap (ODbL).
 */
import { Buffer } from 'node:buffer';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

import { ask, FRESH_MS, isClosed, loadApp, ROOT } from './commun.mjs';

const CACHE = process.env.NEIGE_CACHE;
if (!CACHE) throw new Error('NEIGE_CACHE : un dossier hors du dépôt');
const app = await loadApp();
const fileOf = (resort) => path.join(CACHE, `${resort.id}.json.gz`);

/** Ce que l'on demande autour d'une station, avec ou sans nom. */
const FILTERS = [
  '[shop]',
  '[amenity~"^(restaurant|cafe|bar|pub|fast_food|ice_cream|nightclub|casino|cinema|theatre|arts_centre|library|marketplace|public_bath|spa|sauna|ski_school|ski_rental|bicycle_rental|boat_rental|dive_centre|pharmacy|doctors|clinic|hospital|post_office|bank|veterinary|luggage_locker)$"]',
  '[leisure~"^(ice_rink|bowling_alley|miniature_golf|escape_game|amusement_arcade|golf_course|fitness_centre|spa|sauna|sports_centre|sports_hall|swimming_pool|swimming_area|water_park|horse_riding|playground|indoor_play|trampoline_park|dog_park|fishing|park|garden|beach_resort|marina|track|adventure_park|dance|resort)$"]',
  '[tourism~"^(museum|attraction|viewpoint|gallery|zoo|theme_park|aquarium|alpine_hut)$"]',
  '[tourism=information][information=office]',
  '[attraction]',
  '[sport]',
  '[office=guide]',
  '[craft=winery]',
  '["piste:type"~"^(sled|sleigh|nordic|hike|skitour|ice_skate|snow_park)$"]',
  '[aerialway=zip_line]',
  '[highway=via_ferrata]',
  '[historic~"^(monument|castle|ruins|archaeological_site|city_gate|fort)$"][name]',
  '[amenity=place_of_worship][wikidata]',
  '[natural=water][water~"^(lake|reservoir)$"][name]',
  '[natural=beach]',
];

/** Le carré autour du cercle d'une station : bien plus léger pour le serveur qu'un cercle. [sud, ouest, nord, est] */
function boxOf({ latitude, longitude }) {
  const [up, side] = [app.RESORT_PACK_KM / 111, app.RESORT_PACK_KM / (111 * Math.cos((latitude * Math.PI) / 180))];
  return [latitude - up, longitude - side, latitude + up, longitude + side];
}
const query = (box) => `[out:json][timeout:120][bbox:${box.map((one) => one.toFixed(4)).join(',')}];(${FILTERS.map((filter) => `nwr${filter};`).join('')});out center tags qt;`;

/** Les stations voisines se demandent ensemble : dix fois moins de demandes dans les Alpes. */
const CELL = 0.4;
function groupsOf(resorts) {
  const cells = new Map();
  for (const resort of resorts) {
    const key = `${Math.floor(resort.latitude / CELL)}_${Math.floor(resort.longitude / CELL)}`;
    cells.set(key, [...(cells.get(key) ?? []), resort]);
  }
  return [...cells.values()].map((group) => {
    const boxes = group.map(boxOf);
    return { group, box: [0, 1, 2, 3].map((side) => (side < 2 ? Math.min : Math.max)(...boxes.map((box) => box[side]))) };
  });
}

async function relever() {
  fs.mkdirSync(CACHE, { recursive: true });
  const only = process.argv.slice(3);
  const fresh = (resort) => fs.existsSync(fileOf(resort)) && Date.now() - fs.statSync(fileOf(resort)).mtimeMs < FRESH_MS;
  const resorts = app
    .skiResorts()
    .filter((resort) => (only.length === 0 || only.includes(resort.id)) && !fresh(resort))
    .sort((a, b) => Number(b.country === 'FR') - Number(a.country === 'FR') || b.fame - a.fame);
  const groups = groupsOf(resorts);
  console.log(resorts.length, 'stations,', groups.length, 'demandes');
  let failed = 0;
  for (const [row, { group, box }] of groups.entries()) {
    try {
      const { elements } = await ask(query(box), { timeoutMs: 180_000, attempts: 5 });
      for (const resort of group) {
        const [south, west, north, east] = boxOf(resort);
        const here = elements.filter((one) => {
          const [lat, lon] = [one.lat ?? one.center?.lat, one.lon ?? one.center?.lon];
          return lat >= south && lat <= north && lon >= west && lon <= east;
        });
        const file = fileOf(resort);
        fs.writeFileSync(`${file}.tmp`, zlib.gzipSync(JSON.stringify(here)));
        fs.renameSync(`${file}.tmp`, file);
      }
      console.log(row + 1, '/', groups.length, group[0].country, group[0].name, group.length, 'stations', elements.length, new Date().toISOString().slice(11, 19));
    } catch (error) {
      failed += group.length;
      console.log(group[0].name, group.length, 'ÉCHEC', error.message);
      // 405, 403 : le serveur ne veut plus de nous. On n'insiste pas.
      if (/^40[356]$/.test(error.message)) {
        console.log('le serveur refuse : reprendre plus tard');
        process.exitCode = 1;
        return;
      }
    }
    await new Promise((done) => setTimeout(done, 3000));
  }
  console.log('fini :', failed, 'stations à relancer');
}

/** La lecture de la planète entière (`docs/liens/README.md`) : les cellules d'un vingtième de degré autour des stations… */
function cellules() {
  const cells = Buffer.alloc((7200 * 3600) / 8);
  for (const resort of app.skiResorts()) {
    const [south, west, north, east] = boxOf(resort).map((side, row) => Math.floor((side + (row % 2 ? 180 : 90)) * 20));
    for (let y = south; y <= north; y += 1) for (let x = west; x <= east; x += 1) cells[(y * 7200 + x) >> 3] |= 1 << ((y * 7200 + x) & 7);
  }
  fs.writeFileSync(process.argv[3], cells);
}

/** … puis ce qu'elle a trouvé, rangé station par station. */
function planete() {
  fs.mkdirSync(CACHE, { recursive: true });
  const [folder, date] = process.argv.slice(3);
  const types = { n: 'node', w: 'way', r: 'relation' };
  const tiles = new Map();
  const tile = (name) => {
    if (!tiles.has(name)) {
      const file = path.join(folder, `${name}.jsonl`);
      const rows = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').filter(Boolean) : [];
      tiles.set(name, rows.map((row) => { const [type, id, lat, lon, ...tags] = row.split('\t'); return { type: types[type], id: Number(id), lat: Number(lat), lon: Number(lon), text: tags.join('\t') }; }));
      if (tiles.size > 6) tiles.delete(tiles.keys().next().value);
    }
    return tiles.get(name);
  };
  const order = (resort) => Math.floor(resort.latitude / 4) * 1000 + Math.floor(resort.longitude / 4);
  for (const resort of [...app.skiResorts()].sort((a, b) => order(a) - order(b))) {
    const [south, west, north, east] = boxOf(resort);
    const here = [];
    for (let y = Math.floor(south / 4) * 4; y <= north; y += 4)
      for (let x = Math.floor(west / 4) * 4; x <= east; x += 4)
        for (const { text, ...one } of tile(`${y}_${x}`)) if (one.lat >= south && one.lat <= north && one.lon >= west && one.lon <= east) here.push({ ...one, tags: JSON.parse(text) });
    fs.writeFileSync(fileOf(resort), zlib.gzipSync(JSON.stringify(here)));
    fs.utimesSync(fileOf(resort), new Date(date), new Date(date));
  }
}

const OUT = path.join(ROOT, 'public', 'neige');
/** Au plus, par métier ou genre, et en tout : les plus proches de la station (une station au-dessus d'une grande ville en a des centaines). */
const PER_LABEL = 60;
const MOST = 400;
/** Sans nom sur la carte : un seul par endroit, et aucun à côté du même lieu nommé. */
const SAME_SPOT_M = 500;

const readTile = (name) => app.readSiteTile(JSON.parse(fs.readFileSync(path.join(ROOT, 'public', `${name}.json`), 'utf8')));
const readIndex = (region) => app.readSiteIndex(JSON.parse(fs.readFileSync(path.join(ROOT, 'public', region, 'index.json'), 'utf8')));
const indexes = { france: readIndex('france'), monde: readIndex('monde') };
const tiles = new Map();
/** Ce que les cases du séjour montrent déjà autour d'ici : inutile de l'écrire deux fois. */
function known(resort) {
  const region = app.inSiteCatalog(indexes.france, resort) ? 'france' : 'monde';
  const ids = new Set();
  for (const name of app.siteTiles(indexes[region], 'sorties', resort, app.RESORT_PACK_KM)) {
    const key = `${region}/sorties/${name}`;
    if (!tiles.has(key)) {
      const tile = readTile(key);
      tiles.set(key, new Set(['visit', 'fun', 'extra', 'guide'].flatMap((job) => (tile[job] ?? []).map((place) => place.id))));
      if (tiles.size > 12) tiles.delete(tiles.keys().next().value);
    }
    for (const id of tiles.get(key)) ids.add(id);
  }
  return ids;
}

const labelOf = (place) => app.DISCOVER_TEXTS.trades[place.topKind] ?? app.DISCOVER_TEXTS.kinds[place.kind];

/** Les lieux d'une station, du plus proche au plus loin. */
function placesOf(resort, elements) {
  const already = known(resort);
  const near = app
    .placesFromOverpass({ elements }, 'resort')
    .map((place) => ({ place, meters: app.haversineMeters(resort, place), label: labelOf(place) }))
    .filter(({ place, meters }) => meters <= app.RESORT_PACK_KM * 1000 && !already.has(place.id) && !isClosed(app.encodeCatalogPlace(place)))
    .sort((a, b) => a.meters - b.meters);
  const kept = [];
  const count = new Map();
  for (const one of near) {
    const { place, label } = one;
    const twin = (other) => other.label === label && app.haversineMeters(other.place, place) < SAME_SPOT_M;
    if (!place.name && (near.some((other) => other.place.name && twin(other)) || kept.some(twin))) continue;
    if ((count.get(label) ?? 0) >= PER_LABEL || kept.length >= MOST) continue;
    count.set(label, (count.get(label) ?? 0) + 1);
    // Une patinoire que personne n'a nommée s'appelle « Patinoire » : son genre, rien d'inventé.
    kept.push({ ...one, place: place.name ? place : { ...place, name: label } });
  }
  return kept.map(({ place }) => place);
}

function ranger() {
  fs.mkdirSync(OUT, { recursive: true });
  let rows = 0;
  let bytes = 0;
  let missing = 0;
  for (const resort of app.skiResorts()) {
    const file = fileOf(resort);
    if (!fs.existsSync(file)) {
      missing += 1;
      continue;
    }
    const places = placesOf(resort, JSON.parse(zlib.gunzipSync(fs.readFileSync(file))));
    const json = JSON.stringify({ at: fs.statSync(file).mtime.toISOString(), rows: places.map(app.encodeCatalogPlace) });
    fs.writeFileSync(path.join(OUT, `${resort.id}.json`), json);
    rows += places.length;
    bytes += json.length;
  }
  console.log(rows, 'lieux,', (bytes / 1e6).toFixed(1), 'Mo,', missing, 'stations sans relevé');
}

if (process.argv[2] === 'relever') await relever();
else if (process.argv[2] === 'cellules') cellules();
else if (process.argv[2] === 'planete') planete();
else if (process.argv[2] === 'ranger') ranger();
else console.log('relever, cellules, planete ou ranger ?');
