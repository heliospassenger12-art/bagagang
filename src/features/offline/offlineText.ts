/**
 * Textes et icônes de l'écran « Hors ligne », au même endroit pour toutes ses cartes.
 */
import { deviceTimeZone, formatDateTime, formatTime, zonedDayOf } from '@/domain/dates';
import type { OfflineCategoryId, OfflineCategoryReport, OfflineFileKind, OfflineFileRef } from '@/domain/offline';
import type { ISODateTime } from '@/domain/types';
import { t, tn, type TKey } from '@/i18n';
import type { IconName } from '@/ui';

interface CategoryText {
  icon: IconName;
  title: TKey;
  /** Clé de pluriel du nombre d'éléments, ex. « 3 listes ». */
  count: string;
  /** Clé de pluriel du détail (lignes, photos…), s'il y en a un. */
  inner?: string;
}

export const CATEGORY_TEXT: Record<OfflineCategoryId, CategoryText> = {
  checklists: {
    icon: 'checkbox-outline',
    title: 'offline.categories.checklists',
    count: 'offline.counts.checklists',
    inner: 'offline.counts.checklistItems',
  },
  expenses: { icon: 'wallet-outline', title: 'offline.categories.expenses', count: 'offline.counts.expenses' },
  planning: {
    icon: 'calendar-outline',
    title: 'offline.categories.planning',
    count: 'offline.counts.planning',
    inner: 'offline.counts.planningPlaced',
  },
  tickets: { icon: 'ticket-outline', title: 'offline.categories.tickets', count: 'offline.counts.tickets' },
  albums: {
    icon: 'images-outline',
    title: 'offline.categories.albums',
    count: 'offline.counts.albums',
    inner: 'offline.counts.media',
  },
  chat: { icon: 'chatbubbles-outline', title: 'offline.categories.chat', count: 'offline.counts.chat' },
  postcards: { icon: 'mail-outline', title: 'offline.categories.postcards', count: 'offline.counts.postcards' },
  montages: { icon: 'film-outline', title: 'offline.categories.montages', count: 'offline.counts.montages' },
};

export interface NetworkNeed {
  id: string;
  icon: IconName;
  title: TKey;
  hint: TKey;
}

/**
 * Carte « Ce qui demande du réseau » : les SEULES actions de l'app qui ont besoin d'une connexion.
 * L'écran annonce que « tout le reste marche sans » : toute nouvelle action en ligne s'ajoute ici.
 */
export const NETWORK_NEEDS: readonly NetworkNeed[] = [
  { id: 'map', icon: 'map-outline', title: 'offline.needsNetwork.map', hint: 'offline.needsNetwork.mapHint' },
  // « En direct » (où sont les bus et les trams, à l'instant) et le plan des lignes sur la carte en 3D.
  { id: 'live-transit', icon: 'bus-outline', title: 'offline.needsNetwork.liveTransit', hint: 'offline.needsNetwork.liveTransitHint' },
  // « Trains », sur le globe : tout vient du relevé de la SNCF.
  { id: 'radar', icon: 'navigate-circle-outline', title: 'offline.needsNetwork.radar', hint: 'offline.needsNetwork.radarHint' },
  // « Qui est en route ? » : le trajet et l'heure sont dans le téléphone ; la carte, la météo et la route viennent d'Internet.
  { id: 'journeys', icon: 'airplane-outline', title: 'offline.needsNetwork.journeys', hint: 'offline.needsNetwork.journeysHint' },
  // « Où est le gang ? » : les positions partagées passent par le serveur, chiffrées.
  { id: 'positions', icon: 'location-outline', title: 'offline.needsNetwork.positions', hint: 'offline.needsNetwork.positionsHint' },
  {
    id: 'geocoding',
    icon: 'search-outline',
    title: 'offline.needsNetwork.geocoding',
    hint: 'offline.needsNetwork.geocodingHint',
  },
  // « Y aller », « Ouvrir la journée » : liens vers Plans / Google Maps, qui calculent le trajet en ligne.
  { id: 'map-apps', icon: 'navigate-outline', title: 'offline.needsNetwork.mapApps', hint: 'offline.needsNetwork.mapAppsHint' },
  {
    id: 'postcard',
    icon: 'paper-plane-outline',
    title: 'offline.needsNetwork.postcard',
    hint: 'offline.needsNetwork.postcardHint',
  },
  // « Le faire imprimer » : le livre se fabrique sans réseau ; l'imprimeur, lui, a un site.
  { id: 'book-print', icon: 'print-outline', title: 'offline.needsNetwork.bookPrint', hint: 'offline.needsNetwork.bookPrintHint' },
  // Feuille de partage du téléphone (photos, cartes postales, montages) vers WhatsApp, Mail, réseaux.
  { id: 'share-out', icon: 'share-outline', title: 'offline.needsNetwork.shareOut', hint: 'offline.needsNetwork.shareOutHint' },
  // « Organiser le séjour » : météo d'Open-Meteo (le brouillon se fait sans elle hors ligne).
  { id: 'weather', icon: 'partly-sunny-outline', title: 'offline.needsNetwork.weather', hint: 'offline.needsNetwork.weatherHint' },
  // « Je suis arrivé » : traduction en direct dans Google Traduction (sauf langues téléchargées dans l'app).
  { id: 'translate', icon: 'language-outline', title: 'offline.needsNetwork.translate', hint: 'offline.needsNetwork.translateHint' },
  // « Papiers d'entrée » : la demande (ETA, ESTA…) et la source se font sur les sites officiels.
  { id: 'entry-docs', icon: 'id-card-outline', title: 'offline.needsNetwork.entryDocs', hint: 'offline.needsNetwork.entryDocsHint' },
  { id: 'calls', icon: 'call-outline', title: 'offline.needsNetwork.calls', hint: 'offline.needsNetwork.callsHint' },
  { id: 'capcut', icon: 'cut-outline', title: 'offline.needsNetwork.capcut', hint: 'offline.needsNetwork.capcutHint' },
  // « Découvrir » : lieux d'OpenStreetMap hors de la sélection Escale (les résultats gardés restent lisibles).
  { id: 'places-search', icon: 'compass-outline', title: 'discover.offline.title', hint: 'discover.offline.hint' },
  // Rendez-vous éphémères : « Vérifier les dates » et « Sur le moment » ouvrent une recherche web (le relevé, lui, est embarqué).
  { id: 'live-search', icon: 'flash-outline', title: 'discover.offline.liveTitle', hint: 'discover.offline.liveHint' },
  // Station de ski : forfaits, plan des pistes, enneigement et logements s'ouvrent sur le web (nom et altitude sont embarqués).
  { id: 'ski-search', icon: 'snow-outline', title: 'discover.offline.skiTitle', hint: 'discover.offline.skiHint' },
  // Catalogue du séjour : téléchargé d'avance (OpenStreetMap) ; ce qui est arrivé se lit sans réseau.
  { id: 'stay-catalog', icon: 'cloud-download-outline', title: 'stay.offline.title', hint: 'stay.offline.hint' },
  // Photos des lieux (Wikimedia Commons) : chargées en ligne ; sans réseau, l'icône du lieu reste.
  { id: 'place-photos', icon: 'image-outline', title: 'discover.offline.photosTitle', hint: 'discover.offline.photosHint' },
  // « Comment se déplacer ici ? » : apps et sites de transport (Uber, BlaBlaCar, métro…), réservations et horaires en ligne.
  { id: 'transport-apps', icon: 'navigate-outline', title: 'transport.network.title', hint: 'transport.network.hint' },
  // « Billets et réservation », « Réserver une table » : site du partenaire ou recherche web.
  { id: 'booking', icon: 'ticket-outline', title: 'partners.network.title', hint: 'partners.network.hint' },
  // « Rembourser » : PayPal et Wero paient en ligne ; « C'est payé » s'enregistre, lui, sans réseau.
  { id: 'payments', icon: 'card-outline', title: 'payments.networkTitle', hint: 'payments.networkHint' },
];

/** « 3 listes · 24 lignes · 2 fichiers », ou « Rien pour l'instant ». */
export function categoryDetail(category: OfflineCategoryReport): string {
  if (category.count === 0) return t('offline.categories.empty');
  const text = CATEGORY_TEXT[category.id];
  const parts = [tn(text.count, category.count)];
  if (text.inner && category.innerCount !== null && category.innerCount > 0) {
    parts.push(tn(text.inner, category.innerCount));
  }
  if (category.fileCount > 0) parts.push(tn('offline.total.files', category.fileCount));
  return parts.join(' · ');
}

const KIND_KEYS: Record<OfflineFileKind, TKey> = {
  'ticket-file': 'offline.missing.kinds.ticketFile',
  photo: 'offline.missing.kinds.photo',
  video: 'offline.missing.kinds.video',
  thumbnail: 'offline.missing.kinds.thumbnail',
  'chat-photo': 'offline.missing.kinds.chatPhoto',
  'chat-video': 'offline.missing.kinds.chatVideo',
  'postcard-image': 'offline.missing.kinds.postcardImage',
  'postcard-photo': 'offline.missing.kinds.postcardPhoto',
  'montage-video': 'offline.missing.kinds.montageVideo',
};

/** « Fichier du billet · Leonardo Express » : dit quel fichier manque, sans montrer son chemin. */
export function missingFileLabel(file: OfflineFileRef): string {
  const kind = t(KIND_KEYS[file.kind]);
  return file.itemTitle ? t('offline.missing.withItem', { kind, item: file.itemTitle }) : kind;
}

/** « aujourd'hui à 14:32 », ou la date complète si le contrôle date d'un autre jour. */
export function checkedWhen(checkedAt: ISODateTime, now: Date = new Date()): string {
  const tz = deviceTimeZone();
  const sameDay = zonedDayOf(checkedAt, tz) === zonedDayOf(now.toISOString(), tz);
  return sameDay ? t('offline.check.todayAt', { time: formatTime(checkedAt, tz) }) : formatDateTime(checkedAt, tz);
}
