/**
 * « Le livre du voyage » : les photos rangées jour par jour, en pages A4 à garder ou à imprimer. Fichier PUR.
 *
 * Le livre SORT de l'app. Il n'y entre donc que :
 * - les photos que `canBroadcastMedia` autorise, et celles d'un AUTRE seulement après confirmation de son accord ;
 * - les prénoms, les dates, et les titres des étapes vues par TOUT le groupe.
 * Jamais d'adresse, d'heure, de référence, de note, de montant ni de point GPS. Le code au dos mène à l'accueil du site,
 * jamais au voyage.
 *
 * Une page est une liste d'éléments posés à une place exacte : l'aperçu, le site (`<canvas>`) et le téléphone (HTML)
 * dessinent la même (`src/features/book/BookPageView.tsx`, `src/services/tripBookPdf*`).
 */
import { diffDays, formatDayLong, tripDurationDays, zonedDayOf } from './dates';
import { formatTripDates } from './oneWay';
import { canBroadcastMedia, canView } from './permissions';
import { PICTURE_STICKERS, type PictureStickerId } from './postcardPictures';
import { qrDrawing } from './qrDrawing';
import { routeLabel } from './roadTrip';
import type { Album, ID, ISODate, MediaItem, PlanEvent, Trip } from './types';

/** A4 en points, comme le PDF. */
export const BOOK_PAGE = { width: 595, height: 842 } as const;
/**
 * Pour un imprimeur : l'A4 au centième, sans bord en plus ; au moins 24 pages, sinon le livre ne se relie pas ; un
 * multiple de quatre, sinon des pages blanches s'ajoutent. Exigences relevées : `.claude/rules/cartes-films.md`.
 */
export const PRINT_PAPER = { width: 595.276, height: 841.89 } as const;
export const PRINT_LEAST = 24;
const PRINT_MULTIPLE = 4;
/** Au-delà, le fichier devient trop lourd à fabriquer et à envoyer depuis un téléphone. */
export const BOOK_MAX_PHOTOS = 100;
const PER_PAGE = 4;
const MARGIN = 40;
const GAP = 36;

/** Couleurs du livre imprimé : fixes, comme celles des cartes postales. */
export const BOOK_COLORS = {
  lagon: { fill: '#0A7E8C', ink: '#FFFFFF', deep: '#06606B', tape: '#FFC94A' },
  corail: { fill: '#F2603F', ink: '#FFFFFF', deep: '#C9452A', tape: '#FFE3A3' },
  soleil: { fill: '#FFC94A', ink: '#0B1418', deep: '#E09A1F', tape: '#F2603F' },
  violet: { fill: '#6B4FBB', ink: '#FFFFFF', deep: '#4B3490', tape: '#FFC94A' },
  bleu: { fill: '#2F6FC4', ink: '#FFFFFF', deep: '#1F4E8F', tape: '#FF9A78' },
  paper: '#FFFFFF',
  cream: '#FEF3E7',
  night: '#0B1418',
} as const;
type Tint = (typeof BOOK_COLORS)['lagon' | 'corail' | 'soleil' | 'violet' | 'bleu'];
const TINTS: readonly Tint[] = [BOOK_COLORS.lagon, BOOK_COLORS.corail, BOOK_COLORS.soleil, BOOK_COLORS.violet, BOOK_COLORS.bleu];

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Inclinaison en degrés, autour du centre. */
  tilt?: number;
}

export type BookElement =
  | ({ kind: 'rect'; color: string; radius?: number; opacity?: number } & Box)
  | ({ kind: 'photo'; mediaId: ID } & Box)
  /** L'illustration du voyage (un dessin, jamais présenté comme une photo). */
  | ({ kind: 'cover' } & Box)
  | ({ kind: 'sticker'; sticker: PictureStickerId } & Box)
  | ({ kind: 'rays'; color: string; strength: number } & Box)
  /** Un code QR : `path` se dessine dans un carré de `cells` de côté. */
  | ({ kind: 'code'; path: string; cells: number; color: string } & Box)
  | ({ kind: 'text'; text: string; size: number; color: string; align: 'left' | 'center'; lines: number } & Box);

export interface BookPage {
  background: string;
  elements: BookElement[];
}

export type BookPhoto = Pick<MediaItem, 'id' | 'file' | 'width' | 'height' | 'takenAt' | 'authorId'>;

// ---------------------------------------------------------------------------
// Ce qui a le droit d'entrer dans le livre
// ---------------------------------------------------------------------------

export interface BookAlbum {
  album: Album;
  photos: number;
  /** Coché d'office : jamais un album privé quand on voyage à plusieurs. */
  preselected: boolean;
}

interface Source {
  trip: Pick<Trip, 'id' | 'memberIds' | 'timezone'>;
  viewerId: ID;
  albums: readonly Album[];
  media: readonly MediaItem[];
}

function allowedPhotos({ trip, viewerId, albums, media }: Source) {
  const byId = new Map(albums.map((album) => [album.id, album]));
  return media.flatMap((item) => {
    if (item.tripId !== trip.id || item.kind !== 'photo') return [];
    const decision = canBroadcastMedia(item, byId.get(item.albumId), viewerId, trip);
    return decision.allowed ? [{ item, consent: decision.needsAuthorConsent }] : [];
  });
}

/** Les albums à proposer : ceux que la personne voit et qui ont des photos. */
export function bookAlbums(source: Source): BookAlbum[] {
  const counts = new Map<ID, number>();
  for (const { item } of allowedPhotos(source)) counts.set(item.albumId, (counts.get(item.albumId) ?? 0) + 1);
  const solo = source.trip.memberIds.length <= 1;
  return source.albums
    .filter((album) => counts.has(album.id))
    .map((album) => ({ album, photos: counts.get(album.id) ?? 0, preselected: solo || album.visibility !== 'private' }));
}

export interface BookSelection {
  /** Les photos du livre, de la plus ancienne à la plus récente. */
  photos: BookPhoto[];
  /** Photos des autres dans les albums choisis, accord donné ou non. */
  others: { authorId: ID; photos: number }[];
  /** Laissées de côté : le livre s'arrête à `BOOK_MAX_PHOTOS`. */
  left: number;
}

export function bookSelection(source: Source & { albumIds: ReadonlySet<ID>; agreed: ReadonlySet<ID> }): BookSelection {
  const { viewerId, albumIds, agreed } = source;
  const found = allowedPhotos(source).filter(({ item }) => albumIds.has(item.albumId));
  const others = new Map<ID, number>();
  for (const { item, consent } of found) if (consent) others.set(item.authorId, (others.get(item.authorId) ?? 0) + 1);
  const wanted = found
    .filter(({ item, consent }) => !consent || agreed.has(item.authorId))
    .map(({ item }) => item)
    .sort((a, b) => a.takenAt.localeCompare(b.takenAt) || a.id.localeCompare(b.id));
  const kept = keepBest(wanted, viewerId);
  return { photos: kept, others: [...others].map(([authorId, photos]) => ({ authorId, photos })), left: wanted.length - kept.length };
}

/** Trop de photos : les favoris d'abord, puis d'autres prises régulièrement tout au long du voyage. */
function keepBest(photos: MediaItem[], viewerId: ID): MediaItem[] {
  if (photos.length <= BOOK_MAX_PHOTOS) return photos;
  const spread = (list: MediaItem[], count: number) => (count >= list.length ? list : Array.from({ length: count }, (_, i) => list[Math.floor((i * list.length) / count)]!));
  const favorites = spread(photos.filter((item) => item.favoriteBy.includes(viewerId)), BOOK_MAX_PHOTOS);
  const rest = photos.filter((item) => !item.favoriteBy.includes(viewerId));
  const kept = new Set([...favorites, ...spread(rest, BOOK_MAX_PHOTOS - favorites.length)]);
  return photos.filter((item) => kept.has(item));
}

const NOT_TOLD: readonly PlanEvent['type'][] = ['flight', 'train', 'bus', 'boat', 'car', 'lodging'];
const MAX_TITLES = 3;

/** Titres des étapes d'un jour : seulement celles que tout le groupe voit. */
function dayTitles(events: readonly PlanEvent[], trip: Pick<Trip, 'id' | 'memberIds'>, viewerId: ID, day: ISODate): string {
  return events
    .filter((event) => event.tripId === trip.id && !NOT_TOLD.includes(event.type) && event.visibility === 'group' && canView(event, viewerId, trip))
    .filter((event) => event.title.trim() !== '' && zonedDayOf(event.startsAt, event.startTimezone) === day)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    .slice(0, MAX_TITLES)
    .map((event) => event.title.trim())
    .join(' · ');
}

// ---------------------------------------------------------------------------
// Mise en page
// ---------------------------------------------------------------------------

export interface BookLabels {
  gang: string;
  /** « Jour 2 ». */
  day: (index: number) => string;
  others: string;
  days: (count: number) => string;
  photos: (count: number) => string;
  end: string;
  brand: string;
  /** « Organisez le vôtre », à côté du code. */
  own: string;
  /** Pages à remplir au stylo, seulement dans le livre pour l'imprimeur. */
  best: string;
  notes: string;
  /** Quatre débuts de phrase. */
  prompts: readonly string[];
  glue: string;
}

export interface BookInput {
  trip: Pick<Trip, 'id' | 'name' | 'destination' | 'startDate' | 'endDate' | 'oneWay' | 'timezone' | 'memberIds'>;
  viewerId: ID;
  /** Prénoms du groupe. */
  names: readonly string[];
  events: readonly PlanEvent[];
  photos: readonly BookPhoto[];
  /** Accueil du site, pour le code au dos. `null` : pas de code. */
  site: string | null;
  labels: BookLabels;
}

/** Largeur moyenne d'une lettre de Fredoka, rapportée à sa taille (un peu large exprès). */
const LETTER = 0.58;

/** La plus grande taille qui fait tenir le texte dans la largeur, sur `lines` lignes. */
function fitSize(text: string, width: number, lines: number, largest: number, smallest: number): number {
  const longest = text.split(/\s+/).reduce((most, word) => Math.max(most, word.length), 1);
  // Une ligne ne se remplit jamais tout à fait : les mots ne se coupent pas.
  const byLength = ((width * lines) / Math.max(1, text.length * LETTER)) * (lines > 1 ? 0.84 : 1);
  return Math.max(smallest, Math.floor(Math.min(largest, width / (longest * LETTER), byLength)));
}

function text(value: string, box: { x: number; y: number; w: number }, look: { size: number; color: string; align?: 'left' | 'center'; lines?: number }): BookElement {
  const lines = look.lines ?? 1;
  return { kind: 'text', text: value, ...box, h: Math.ceil(look.size * 1.2 * lines), size: look.size, color: look.color, align: look.align ?? 'left', lines };
}

function sticker(id: PictureStickerId, x: number, y: number, size: number, tilt = 0): BookElement {
  const ratio = PICTURE_STICKERS[id];
  return { kind: 'sticker', sticker: id, x, y, w: ratio > 1 ? size : size * ratio, h: ratio > 1 ? size / ratio : size, tilt };
}

/** Une photo collée : ombre, bord blanc, et un bout de ruban. */
function glued(photo: BookElement & Box, tint: Tint, tilt: number, tapeAt: number): BookElement[] {
  const border = 9;
  const { x, y, w, h } = photo;
  const frame = { x: x - border, y: y - border, w: w + 2 * border, h: h + 2 * border, tilt };
  const tape = Math.min(92, w * 0.4);
  // Le ruban suit l'inclinaison de la photo : on tourne sa place autour du centre.
  const angle = (tilt * Math.PI) / 180;
  const [dx, dy] = [(tapeAt - 0.5) * w * 0.5, -h / 2 - border];
  const cx = x + w / 2 + dx * Math.cos(angle) - dy * Math.sin(angle);
  const cy = y + h / 2 + dx * Math.sin(angle) + dy * Math.cos(angle);
  return [
    { kind: 'rect', ...frame, x: frame.x + 3, y: frame.y + 6, color: BOOK_COLORS.night, opacity: 0.2, radius: 4 },
    { kind: 'rect', ...frame, color: BOOK_COLORS.paper, radius: 4 },
    { ...photo, tilt },
    { kind: 'rect', x: cx - tape / 2, y: cy - 12, w: tape, h: 24, tilt: tilt + (tapeAt < 0.5 ? -4 : 4), color: tint.tape, opacity: 0.88, radius: 2 },
  ];
}

/** Proportions montrées : une photo très allongée est un peu recadrée, les autres restent entières. */
const shownRatio = ({ width, height }: Pick<BookPhoto, 'width' | 'height'>) => (width > 0 && height > 0 ? Math.min(1.8, Math.max(0.62, width / height)) : 4 / 3);

/** Façons de répartir n photos en rangées. */
const ROWS: Record<number, number[][]> = { 1: [[1]], 2: [[2], [1, 1]], 3: [[1, 2], [2, 1], [3], [1, 1, 1]], 4: [[2, 2], [1, 3], [3, 1], [1, 2, 1]] };

/** Place les photos dans la zone, en rangées, avec la disposition qui les montre le plus grand. */
export function placePhotos(photos: readonly Pick<BookPhoto, 'width' | 'height'>[], area: Box): Box[] {
  let best: { score: number; boxes: Box[] } = { score: -1, boxes: [] };
  for (const pattern of ROWS[photos.length] ?? []) {
    let from = 0;
    const rows = pattern.map((count) => {
      const ratios = photos.slice(from, from + count).map(shownRatio);
      from += count;
      return ratios;
    });
    const rowHeight = (ratios: number[], width: number) => (width - GAP * (ratios.length - 1)) / ratios.reduce((sum, ratio) => sum + ratio, 0);
    const free = area.h - GAP * (rows.length - 1);
    const full = rows.reduce((sum, ratios) => sum + rowHeight(ratios, area.w), 0);
    const scale = Math.min(1, free / full);
    const used = full * scale + GAP * (rows.length - 1);
    let y = area.y + (area.h - used) / 2;
    const boxes: Box[] = [];
    let smallest = Infinity;
    for (const ratios of rows) {
      const h = rowHeight(ratios, area.w) * scale;
      const width = ratios.reduce((sum, ratio) => sum + ratio * h, 0) + GAP * (ratios.length - 1);
      let x = area.x + (area.w - width) / 2;
      for (const ratio of ratios) {
        boxes.push({ x, y, w: ratio * h, h });
        smallest = Math.min(smallest, ratio * h * h);
        x += ratio * h + GAP;
      }
      y += h + GAP;
    }
    // La surface totale compte, mais aucune photo ne doit finir en timbre-poste.
    const score = boxes.reduce((sum, box) => sum + box.w * box.h, 0) + smallest * photos.length;
    if (score > best.score) best = { score, boxes };
  }
  return best.boxes;
}

/** 5 photos sur 2 pages → 3 + 2, plutôt que 4 + 1. */
export function splitPages<T>(items: readonly T[], pages = Math.ceil(items.length / PER_PAGE)): T[][] {
  const out: T[][] = [];
  let from = 0;
  for (let index = 0; index < pages; index += 1) {
    const count = Math.ceil((items.length - from) / (pages - index));
    out.push(items.slice(from, from + count));
    from += count;
  }
  return out;
}

/**
 * Combien de pages pour chaque journée : quatre photos par page. S'il faut étoffer le livre (`least` pages en tout), la
 * journée la plus serrée s'aère d'abord, jusqu'à une photo par page.
 */
export function spreadPages(photos: readonly number[], least: number): number[] {
  const pages = photos.map((count) => Math.ceil(count / PER_PAGE));
  for (let missing = least - pages.reduce((sum, count) => sum + count, 0); missing > 0; missing -= 1) {
    const dense = photos.map((count, index) => count / pages[index]!);
    const fullest = dense.indexOf(Math.max(...dense));
    if (!(dense[fullest]! > 1)) break;
    pages[fullest]! += 1;
  }
  return pages;
}

const TILTS = [-2.2, 1.8, 1.4, -1.6];
const DAY_STICKERS: readonly PictureStickerId[] = ['paperPlane', 'instant', 'worldGlobe', 'trunk', 'cones', 'snapshots', 'hotAir', 'photographer'];

interface Chapter {
  title: string;
  date: string;
  steps: string;
  photos: BookPhoto[];
}

function chapterPages(chapter: Chapter, index: number, pages: number): BookPage[] {
  const tint = TINTS[index % TINTS.length]!;
  return splitPages(chapter.photos, pages).map((photos, page) => {
    const first = page === 0;
    const top = first ? (chapter.steps ? 190 : 164) : MARGIN + 6;
    const area = { x: MARGIN, y: top, w: BOOK_PAGE.width - 2 * MARGIN, h: BOOK_PAGE.height - top - MARGIN };
    const elements: BookElement[] = [{ kind: 'rays', x: first ? 220 : -330, y: first ? -330 : 420, w: 760, h: 760, color: '#FFFFFF', strength: 0.3 }];
    if (first) {
      const width = 370;
      elements.push(
        text(chapter.title, { x: MARGIN, y: 34, w: width }, { size: fitSize(chapter.title, width, 1, 54, 24), color: tint.ink }),
        text(chapter.date, { x: MARGIN, y: 100, w: width }, { size: 20, color: tint.ink }),
      );
      if (chapter.steps) elements.push(text(chapter.steps, { x: MARGIN, y: 130, w: width }, { size: 15, color: tint.ink, lines: 2 }));
    }
    placePhotos(photos, area).forEach((box, i) => {
      const spot = i + page + index;
      elements.push(...glued({ kind: 'photo', mediaId: photos[i]!.id, ...box }, tint, TILTS[spot % TILTS.length]! * (photos.length === 1 ? 0.7 : 1), spot % 2 ? 0.75 : 0.25));
    });
    if (first) elements.push(sticker(DAY_STICKERS[index % DAY_STICKERS.length]!, 430, 30, 124, index % 2 ? 6 : -6));
    return { background: tint.fill, elements };
  });
}

function coverPage({ trip, labels }: BookInput, cover: BookPhoto | undefined): BookPage {
  const tint = BOOK_COLORS.lagon;
  const width = BOOK_PAGE.width - 2 * MARGIN;
  const ratio = cover ? Math.min(1.25, Math.max(0.85, shownRatio(cover))) : 1.15;
  const w = Math.min(430, 400 * ratio);
  const picture: Box = { x: (BOOK_PAGE.width - w) / 2, y: 74, w, h: w / ratio };
  const size = fitSize(trip.name, width, 2, 66, 30);
  const place = routeLabel(trip.destination);
  const details: BookElement[] = [];
  let y = 536 + size * 2.4;
  // « Week-end à Rome » dit déjà où : on ne répète pas « Rome, Italie ».
  if (place && !trip.name.toLowerCase().includes(place.split(',')[0]!.trim().toLowerCase())) {
    details.push(text(place, { x: MARGIN, y, w: width }, { size: fitSize(place, width, 1, 26, 14), color: BOOK_COLORS.soleil.fill, align: 'center' }));
    y += 36;
  }
  details.push(text(formatTripDates(trip), { x: MARGIN, y, w: width }, { size: 20, color: tint.ink, align: 'center' }));
  return {
    background: tint.fill,
    elements: [
      { kind: 'rays', x: -160, y: -180, w: 915, h: 915, color: '#FFFFFF', strength: 0.45 },
      ...glued(cover ? { kind: 'photo', mediaId: cover.id, ...picture } : { kind: 'cover', ...picture }, tint, -2.5, 0.5),
      sticker('trunk', 34, 400, 138, -8),
      sticker('paperPlane', 440, 38, 126, 8),
      text(trip.name, { x: MARGIN, y: 536, w: width }, { size, color: tint.ink, align: 'center', lines: 2 }),
      ...details,
      text(labels.brand, { x: MARGIN, y: BOOK_PAGE.height - 46, w: width }, { size: 14, color: tint.ink, align: 'center' }),
    ],
  };
}

function gangPage({ trip, names, photos, labels }: BookInput): BookPage | null {
  const people = names.map((name) => name.trim()).filter(Boolean).slice(0, 16);
  if (people.length < 2) return null;
  const size = people.length > 8 ? 24 : 32;
  const height = size * 1.75;
  const elements: BookElement[] = [
    { kind: 'rays', x: -80, y: -120, w: 760, h: 760, color: BOOK_COLORS.soleil.fill, strength: 0.7 },
    sticker('crew', 128, 60, 340, -2),
    text(labels.gang, { x: MARGIN, y: 350, w: 515 }, { size: 56, color: BOOK_COLORS.corail.fill, align: 'center' }),
  ];
  // Prénoms sur des étiquettes de couleur, rangée par rangée.
  const rows: { name: string; w: number }[][] = [[]];
  for (const name of people) {
    const w = Math.min(480, name.length * size * LETTER + size * 1.5);
    const row = rows[rows.length - 1]!;
    if (row.length > 0 && row.reduce((sum, item) => sum + item.w + 12, 0) + w > 500) rows.push([{ name, w }]);
    else row.push({ name, w });
  }
  let index = 0;
  rows.forEach((row, line) => {
    let x = (BOOK_PAGE.width - row.reduce((sum, item) => sum + item.w, 0) - 12 * (row.length - 1)) / 2;
    const y = 436 + line * (height + 12);
    for (const { name, w } of row) {
      const tint = TINTS[index % TINTS.length]!;
      const fitted = fitSize(name, w - size * 0.8, 1, size, 12);
      elements.push({ kind: 'rect', x, y, w, h: height, radius: height / 2, color: tint.fill }, text(name, { x, y: y + (height - fitted * 1.2) / 2, w }, { size: fitted, color: tint.ink, align: 'center' }));
      x += w + 12;
      index += 1;
    }
  });
  // Sans retour prévu, la durée n'est pas connue : on ne l'écrit pas.
  const facts = [trip.oneWay ? '' : labels.days(tripDurationDays(trip.startDate, trip.endDate)), labels.photos(photos.length)].filter(Boolean).join(' · ');
  elements.push(text(facts, { x: MARGIN, y: BOOK_PAGE.height - 76, w: 515 }, { size: 22, color: BOOK_COLORS.lagon.fill, align: 'center' }));
  return { background: BOOK_COLORS.cream, elements };
}

/**
 * Le petit carton du dos : un code vers l'accueil du site, pour qui veut organiser son propre voyage. Dessous, cinq
 * centimètres restent vides : les imprimeurs y mettent leurs codes-barres ou leur étiquette.
 */
function ownCard(site: string, labels: BookLabels): BookElement[] {
  const card = { x: 132, y: 584, w: 331, h: 116 };
  const beside = { x: card.x + 124, w: card.w - 140 };
  return [
    { kind: 'rect', ...card, x: card.x + 3, y: card.y + 6, color: BOOK_COLORS.night, opacity: 0.14, radius: 24 },
    { kind: 'rect', ...card, color: BOOK_COLORS.paper, radius: 24 },
    { kind: 'code', ...qrDrawing(site), x: card.x + 18, y: card.y + 14, w: 88, h: 88, color: BOOK_COLORS.night },
    text(labels.own, { ...beside, y: card.y + 20 }, { size: fitSize(labels.own, beside.w, 2, 23, 14), color: BOOK_COLORS.lagon.fill, lines: 2 }),
    text(labels.brand, { ...beside, y: card.y + 80 }, { size: 13, color: BOOK_COLORS.night }),
  ];
}

function endPage({ trip, labels, site }: BookInput): BookPage {
  const { fill, ink } = BOOK_COLORS.soleil;
  // Le carton prend le bas de la page : le reste remonte un peu.
  const up = site ? 138 : 0;
  return {
    background: fill,
    elements: [
      { kind: 'rays', x: -160, y: -60 - up, w: 915, h: 915, color: '#FFFFFF', strength: 0.7 },
      sticker('selfie', 118, 180 - up, 360, -3),
      text(labels.end, { x: MARGIN, y: 510 - up, w: 515 }, { size: fitSize(labels.end, 515, 2, 52, 28), color: ink, align: 'center', lines: 2 }),
      text(trip.name, { x: MARGIN, y: 650 - up, w: 515 }, { size: fitSize(trip.name, 515, 1, 22, 12), color: ink, align: 'center' }),
      ...(site ? ownCard(site, labels) : [text(labels.brand, { x: 150, y: BOOK_PAGE.height - 46, w: 295 }, { size: 14, color: ink, align: 'center' })]),
    ],
  };
}

/**
 * Toutes les pages du livre. Vide sans photo : un livre de photos sans photo n'a pas de sens. `least` : nombre de pages
 * à atteindre si possible, en aérant les photos.
 */
export function buildTripBook(input: BookInput, least = 0): BookPage[] {
  const { trip, viewerId, photos, events, labels } = input;
  if (photos.length === 0) return [];
  const days = new Map<ISODate, BookPhoto[]>();
  const outside: BookPhoto[] = [];
  for (const photo of photos) {
    const day = zonedDayOf(photo.takenAt, trip.timezone);
    if (day < trip.startDate || day > trip.endDate) outside.push(photo);
    else days.set(day, [...(days.get(day) ?? []), photo]);
  }
  const chapters: Chapter[] = [...days]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, list]) => ({ title: labels.day(diffDays(trip.startDate, day) + 1), date: formatDayLong(day), steps: dayTitles(events, trip, viewerId, day), photos: list }));
  if (outside.length > 0) chapters.push({ title: labels.others, date: '', steps: '', photos: outside });
  const wide = photos.find((photo) => photo.width >= photo.height);
  const gang = gangPage(input);
  const start = [coverPage(input, wide ?? photos[0]), ...(gang ? [gang] : [])];
  const counts = spreadPages(chapters.map((chapter) => chapter.photos.length), least - start.length - 1);
  return [...start, ...chapters.flatMap((chapter, index) => chapterPages(chapter, index, counts[index]!)), endPage(input)];
}

// ---------------------------------------------------------------------------
// Pour un imprimeur
// ---------------------------------------------------------------------------

/** Des lignes pour écrire. */
const rules = (x: number, y: number, w: number, count: number, step: number, color: string): BookElement[] =>
  Array.from({ length: count }, (_, index) => ({ kind: 'rect', x, y: y + index * step, w, h: 1.4, color, opacity: 0.35 }));

function penTitle(title: string, tint: Tint, id: PictureStickerId): BookElement[] {
  return [
    { kind: 'rays', x: 220, y: -330, w: 760, h: 760, color: '#FFFFFF', strength: 0.3 },
    text(title, { x: MARGIN, y: 46, w: 370 }, { size: fitSize(title, 370, 2, 40, 22), color: tint.ink, lines: 2 }),
    sticker(id, 430, 30, 124, 6),
  ];
}

const card = (box: Box): BookElement[] => [
  { kind: 'rect', ...box, x: box.x + 3, y: box.y + 6, color: BOOK_COLORS.night, opacity: 0.16, radius: 22 },
  { kind: 'rect', ...box, color: BOOK_COLORS.paper, radius: 22 },
];

/** Pas le jaune : illisible sur du blanc. */
const PEN_NAMES: readonly Tint[] = [BOOK_COLORS.violet, BOOK_COLORS.lagon, BOOK_COLORS.bleu, BOOK_COLORS.corail];

/** « Le meilleur moment de chacun » : un prénom, des lignes. */
function bestPage(names: readonly string[], labels: BookLabels): BookPage {
  const tint = BOOK_COLORS.corail;
  const people = names.map((name) => name.trim()).filter(Boolean).slice(0, 6);
  const height = Math.min(200, (BOOK_PAGE.height - 170 - MARGIN + 14) / Math.max(1, people.length) - 14);
  const lines = Math.max(1, Math.floor((height - 50) / 32));
  return {
    background: tint.fill,
    elements: [
      ...penTitle(labels.best, tint, 'crew'),
      ...people.flatMap((name, index) => {
        const y = 170 + index * (height + 14);
        const color = PEN_NAMES[index % PEN_NAMES.length]!.fill;
        const size = fitSize(name, 440, 1, 24, 13);
        return [...card({ x: MARGIN, y, w: 515, h: height }), text(name, { x: MARGIN + 22, y: y + 12, w: 470 }, { size, color }), ...rules(MARGIN + 22, y + 68, 470, lines, 32, BOOK_COLORS.night)];
      }),
    ],
  };
}

/** Quatre débuts de phrase à finir au stylo. */
function notesPage(labels: BookLabels): BookPage {
  const tint = BOOK_COLORS.violet;
  return {
    background: tint.fill,
    elements: [
      ...penTitle(labels.notes, tint, 'writer'),
      ...labels.prompts.slice(0, 4).flatMap((prompt, index) => {
        const y = 170 + index * 160;
        return [...card({ x: MARGIN, y, w: 515, h: 146 }), text(prompt, { x: MARGIN + 22, y: y + 14, w: 470 }, { size: fitSize(prompt, 470, 1, 22, 13), color: tint.fill }), ...rules(MARGIN + 22, y + 74, 470, 2, 38, BOOK_COLORS.night)];
      }),
    ],
  };
}

/** Une grande feuille où coller un billet, un ticket, une carte. */
function gluePage(labels: BookLabels): BookPage {
  const tint = BOOK_COLORS.bleu;
  const corner = (x: number, y: number, tilt: number): BookElement => ({ kind: 'rect', x: x - 50, y: y - 13, w: 100, h: 26, tilt, color: tint.tape, opacity: 0.9, radius: 2 });
  return {
    background: tint.fill,
    elements: [...penTitle(labels.glue, tint, 'cones'), ...card({ x: MARGIN, y: 178, w: 515, h: 612 }), corner(62, 196, -45), corner(533, 196, 45), corner(62, 772, 45), corner(533, 772, -45)],
  };
}

export interface PrinterBook {
  /** Vide s'il manque des photos. */
  pages: BookPage[];
  /** Photos à ajouter pour atteindre le minimum d'un livre relié. */
  missing: number;
}

/** Le même livre, prêt pour un imprimeur : assez de pages pour être relié, et des pages à écrire pour tomber juste. */
export function printerBook(input: BookInput): PrinterBook {
  const { labels, names } = input;
  const toWrite = [notesPage(labels), bestPage(names, labels), gluePage(labels)];
  const least = PRINT_LEAST - toWrite.length;
  const pages = buildTripBook(input, least);
  const last = pages.at(-1);
  // Au plus aéré, une photo de plus fait une page de plus.
  if (!last || pages.length < least) return { pages: [], missing: least - pages.length };
  const extra = (PRINT_MULTIPLE - (pages.length % PRINT_MULTIPLE)) % PRINT_MULTIPLE;
  // La dernière page reste le dos du livre.
  return { pages: [...pages.slice(0, -1), ...toWrite.slice(0, extra), last], missing: 0 };
}

/** Rayons de lumière en éventail, dans un carré de côté `size` (même dessin que `Rays`). */
export function raysPath(size: number): string {
  const COUNT = 14;
  const r = size / 2;
  return Array.from({ length: COUNT }, (_, index) => {
    // Un rayon sur deux est plus fin : l'éventail a l'air dessiné à la main.
    const half = (Math.PI / COUNT) * (index % 2 ? 0.34 : 0.58);
    const angle = (index * 2 * Math.PI) / COUNT;
    const [x1, y1, x2, y2] = [Math.cos(angle - half), Math.sin(angle - half), Math.cos(angle + half), Math.sin(angle + half)].map((v) => (r + v * r).toFixed(1));
    return `M${r} ${r}L${x1} ${y1}L${x2} ${y2}Z`;
  }).join('');
}

/** « Rome en famille - Livre du voyage.pdf ». */
export function bookFileName(tripName: string, title: string): string {
  const name = tripName.replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60).trim();
  return `${[name, title].filter(Boolean).join(' - ')}.pdf`;
}
