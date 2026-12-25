/**
 * Photos des lieux, venues de Wikimedia Commons (la photothèque libre de Wikipédia) : gratuites,
 * sans compte ni clé, mais l'auteur et la licence DOIVENT être cités à côté de la photo.
 *
 * - Lieux du catalogue : photo choisie à l'avance par `docs/photos/gen.py` (image de l'article Wikipédia
 *   du lieu, ou photo prise sur place dont le nom cite le lieu ; relue à la main), rangée dans
 *   `src/data/placePhotos.ts` (fichier GÉNÉRÉ, ne pas l'éditer à la main). Restaurant ou café sans photo
 *   de lui : ILLUSTRATION de ce qu'on y sert (`illustration` rempli), toujours annoncée à l'écran.
 * - Lieux d'OpenStreetMap : seulement si OpenStreetMap donne la photo du lieu sur Commons
 *   (`wikimedia_commons=File:…`, ou `image=` vers Commons) ou son lien Wikidata (`wikidata=Q…`) ;
 *   la photo est alors lue sur le téléphone. Jamais de recherche « au nom » : pas de photo d'un autre lieu.
 *
 * Tout ce qui arrive du réseau passe par `sanitizePlacePhoto` : adresse d'image Wikimedia en https
 * seulement, textes nettoyés et bornés, licence et auteur obligatoires.
 * Logique PURE, testée dans placePhotos.test.ts.
 */

export interface PlacePhoto {
  /** Image réduite (https://upload.wikimedia.org/…), ~640 px de large. */
  url: string;
  width: number;
  height: number;
  /** Auteur tel qu'indiqué sur Commons (texte, sans HTML). */
  author: string;
  /** Licence courte : « CC BY-SA 4.0 », « Domaine public »… */
  license: string;
  /** Page de la photo sur Commons (auteur, licence complète). */
  pageUrl: string;
  /**
   * Rempli quand ce n'est PAS une photo du lieu mais une illustration de ce qu'on y mange ou boit
   * (« cacio e pepe », « glace italienne »…) : l'écran l'annonce toujours (« Illustration »).
   */
  illustration?: string;
  /**
   * Photo prêtée par un photographe partenaire (licence écrite, voir `partnerPhotos.ts`) : elle ne
   * vient pas de Wikimedia Commons ; `pageUrl` est alors la page choisie par le photographe.
   */
  partner?: boolean;
}

/** Ce qui est écrit à côté du nom d'un photographe partenaire, à la place de la licence libre. */
export const PARTNER_PHOTO_LICENSE = 'photographe partenaire';

const IMAGE_HOST = 'https://upload.wikimedia.org/';
const PAGE_HOST = 'https://commons.wikimedia.org/';
const MAX_TEXT = 80;
/** Un nom de fichier en grec ou en cyrillique devient très long une fois écrit dans une adresse. */
const MAX_URL = 1200;

/** Adresse de l'API Commons pour un fichier (image réduite + auteur + licence). */
export const COMMONS_API = 'https://commons.wikimedia.org/w/api.php';
/** Adresse de l'API Wikidata (image officielle d'un lieu : propriété P18). */
export const WIKIDATA_API = 'https://www.wikidata.org/w/api.php';
/** Largeur demandée pour l'image réduite. */
export const PHOTO_WIDTH = 640;

/** Licences libres acceptées (Commons n'héberge que des fichiers libres, on revérifie quand même). */
function isFreeLicense(license: string): boolean {
  const value = license.toLowerCase();
  return (
    value.startsWith('cc by') ||
    value.startsWith('cc0') ||
    value.startsWith('cc-by') ||
    value.includes('public domain') ||
    value.includes('domaine public') ||
    value === 'pd' ||
    value.startsWith('pd-') ||
    value.startsWith('gfdl') ||
    value.startsWith('fal') ||
    value.startsWith('attribution')
  );
}

/**
 * Adresse d'image Commons ramenée à la forme stable `https://upload.wikimedia.org/…` : Commons
 * répond parfois avec `thumb.wikimedia.org` et des paramètres de suivi (`?utm_source=…`), retirés ici.
 */
export function normalizeImageUrl(url: string): string {
  const bare = url.split(/[?#]/)[0] ?? '';
  return bare.startsWith('https://thumb.wikimedia.org/') ? `${IMAGE_HOST}${bare.slice('https://thumb.wikimedia.org/'.length)}` : bare;
}

/** Texte lisible à partir du HTML de Commons (« <a href…>Jean</a> » → « Jean »). */
export function plainText(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, '\u2019')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#\d+;|&[a-z]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function shorten(text: string): string {
  return text.length > MAX_TEXT ? `${text.slice(0, MAX_TEXT - 1).trimEnd()}…` : text;
}

/** Photo sûre à afficher, ou `null` (adresse étrangère, licence ou auteur manquant, taille absurde). */
export function sanitizePlacePhoto(raw: unknown): PlacePhoto | null {
  if (!raw || typeof raw !== 'object') return null;
  const value = raw as Record<string, unknown>;
  const url = typeof value.url === 'string' ? value.url : '';
  const pageUrl = typeof value.pageUrl === 'string' ? value.pageUrl : '';
  const width = typeof value.width === 'number' ? Math.round(value.width) : 0;
  const height = typeof value.height === 'number' ? Math.round(value.height) : 0;
  const author = shorten(plainText(typeof value.author === 'string' ? value.author : ''));
  const license = shorten(plainText(typeof value.license === 'string' ? value.license : ''));
  if (!url.startsWith(IMAGE_HOST) || /\s/.test(url) || url.length > MAX_URL) return null;
  if (!pageUrl.startsWith(PAGE_HOST) || /\s/.test(pageUrl) || pageUrl.length > MAX_URL) return null;
  if (width < 50 || height < 50 || width > 4000 || height > 4000) return null;
  if (!author || !license || !isFreeLicense(license)) return null;
  const illustration = typeof value.illustration === 'string' ? plainText(value.illustration).slice(0, 40).trim() : '';
  return illustration
    ? { url, width, height, author, license, pageUrl, illustration }
    : { url, width, height, author, license, pageUrl };
}

/** Photo relevée à l'avance, écrite court dans les fichiers générés : l'adresse se recompose à partir du nom du fichier. */
export type CommonsPhoto = readonly [file: string, folder: string, author: string, license: string, width: number, height: number];

export function decodeCommonsPhoto([file, folder, author, license, width, height]: CommonsPhoto): PlacePhoto | null {
  const name = encodeURIComponent(file.replace(/ /g, '_'));
  return sanitizePlacePhoto({
    url: `${IMAGE_HOST}wikipedia/commons/thumb/${folder[0]}/${folder}/${name}/${width}px-${name}`,
    width,
    height,
    author,
    license,
    pageUrl: `${PAGE_HOST}wiki/File:${name}`,
  });
}

/** La même image en petit : 250 px pour une vignette de liste, 500 px pour une tuile (tailles toutes prêtes chez Wikimedia). */
export function thumbUrl(photo: Pick<PlacePhoto, 'url' | 'width'>, width: 250 | 500 = 250): string {
  return photo.url.startsWith(IMAGE_HOST) && photo.width > width ? photo.url.replace(/\/\d+px-([^/]+)$/, `/${width}px-$1`) : photo.url;
}

/** Identifiant Wikidata (« Q12345 ») lu dans les étiquettes OpenStreetMap, sinon `null`. */
export function wikidataIdOf(tags: Record<string, string> | undefined): string | null {
  const value = (tags?.wikidata ?? '').trim();
  return /^Q\d{1,12}$/.test(value) ? value : null;
}

function commonsFileName(value: string): string | null {
  let text = value.trim();
  const fromUrl = /^https:\/\/commons\.wikimedia\.org\/wiki\/(.+)$/.exec(text);
  if (fromUrl) {
    try {
      text = decodeURIComponent(fromUrl[1]).replace(/_/g, ' ');
    } catch {
      return null;
    }
  }
  const file = /^(?:File|Fichier):(.+\.(?:jpe?g|png|webp))$/i.exec(text)?.[1]?.trim();
  if (!file || file.length > 240 || /[<>{}|#\[\]]/.test(file)) return null;
  return file;
}

/**
 * Photo du lieu sur Commons donnée par OpenStreetMap (`wikimedia_commons=File:…`, ou `image=` vers une page
 * Commons), sinon `null`. Une catégorie (`Category:…`) ou une autre adresse ne compte pas.
 */
export function commonsFileOf(tags: Record<string, string> | undefined): string | null {
  for (const value of [tags?.wikimedia_commons, tags?.image]) {
    const file = value ? commonsFileName(value) : null;
    if (file) return file;
  }
  return null;
}

/** Adresse : image officielle (P18) d'un élément Wikidata. */
export function wikidataImageUrl(wikidataId: string): string {
  return `${WIKIDATA_API}?action=wbgetclaims&format=json&origin=*&property=P18&entity=${encodeURIComponent(wikidataId)}`;
}

/** Nom du fichier Commons de l'image officielle, lu dans la réponse Wikidata, sinon `null`. */
export function imageFileFromWikidata(json: unknown): string | null {
  const claims = (json as { claims?: { P18?: unknown } } | null)?.claims?.P18;
  if (!Array.isArray(claims)) return null;
  for (const claim of claims as { rank?: string; mainsnak?: { datavalue?: { value?: unknown } } }[]) {
    if (claim?.rank === 'deprecated') continue;
    const file = claim?.mainsnak?.datavalue?.value;
    if (typeof file === 'string' && file.trim() && file.length < 250 && !/[<>{}|#\[\]]/.test(file)) return file.trim();
  }
  return null;
}

/** Adresse : image réduite, auteur et licence d'un fichier Commons. */
export function commonsInfoUrl(file: string): string {
  const title = `File:${file.replace(/^(File|Fichier):/i, '')}`;
  return `${COMMONS_API}?action=query&format=json&origin=*&prop=imageinfo&iiprop=url%7Csize%7Cextmetadata&iiurlwidth=${PHOTO_WIDTH}&titles=${encodeURIComponent(title)}`;
}

/** Photo lue dans la réponse « imageinfo » de Commons (passée par `sanitizePlacePhoto`), sinon `null`. */
export function photoFromCommons(json: unknown): PlacePhoto | null {
  const pages = (json as { query?: { pages?: Record<string, unknown> } } | null)?.query?.pages;
  if (!pages || typeof pages !== 'object') return null;
  for (const page of Object.values(pages) as { missing?: unknown; imageinfo?: unknown }[]) {
    if (!page || page.missing !== undefined || !Array.isArray(page.imageinfo)) continue;
    const info = page.imageinfo[0] as
      | {
          thumburl?: string;
          thumbwidth?: number;
          thumbheight?: number;
          descriptionurl?: string;
          extmetadata?: Record<string, { value?: unknown } | undefined>;
        }
      | undefined;
    if (!info) continue;
    const meta = info.extmetadata ?? {};
    const text = (key: string) => (typeof meta[key]?.value === 'string' ? (meta[key]?.value as string) : '');
    return sanitizePlacePhoto({
      url: typeof info.thumburl === 'string' ? normalizeImageUrl(info.thumburl) : '',
      width: info.thumbwidth,
      height: info.thumbheight,
      pageUrl: info.descriptionurl,
      author: text('Artist') || text('Credit'),
      license: text('LicenseShortName') || text('UsageTerms'),
    });
  }
  return null;
}

/** Crédit à afficher sous la photo : « Photo : Jean Dupont · CC BY-SA 4.0 · Wikimedia Commons ». */
export function photoCredit(photo: Pick<PlacePhoto, 'author' | 'license' | 'partner'>): string {
  // Photographe partenaire : son nom et la nature du lien, sans laisser croire à une photo de Wikimedia.
  if (photo.partner) return `${photo.author} · ${PARTNER_PHOTO_LICENSE}`;
  return `${photo.author} · ${photo.license} · Wikimedia Commons`;
}
