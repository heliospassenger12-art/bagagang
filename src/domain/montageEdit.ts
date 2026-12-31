/**
 * Montage JOUÉ DANS ESCALE : réglages (style, musique, transitions, effets, textes) et « partition »
 * de lecture. Logique PURE, testée dans `montageEdit.test.ts`.
 *
 * Escale ne fabrique pas de fichier vidéo (impossible dans Expo Go) : le lecteur plein écran joue
 * le montage en direct à partir de cette partition. Les réglages sont enregistrés dans
 * `Montage.edit` ; tout ce qui est lu en base passe par `normalizeMontageEdit`, qui remet d'aplomb
 * une valeur absente, ancienne ou abîmée.
 */
import { cleanMediaIds, titleCardText } from './montage';
import { findMusic } from './montageMusic';
import type {
  ID,
  ISODate,
  MediaItem,
  Montage,
  MontageClipEdit,
  MontageEdit,
  MontageFilterId,
  MontageStyleId,
  MontageTransitionId,
} from './types';

// ---------------------------------------------------------------------------
// Listes et limites
// ---------------------------------------------------------------------------

/** Transitions proposées, dans l'ordre d'affichage. */
export const MONTAGE_TRANSITIONS: readonly MontageTransitionId[] = [
  'fade',
  'fadeBlack',
  'mix',
  'slideLeft',
  'slideRight',
  'slideUp',
  'zoom',
  'rotate',
  'blur',
  'wipe',
  'curtain',
  'cube',
  'none',
];

/** Ce que « Variées » enchaîne, dans l'ordre. */
export const MIX_SEQUENCE: readonly Exclude<MontageTransitionId, 'mix' | 'none'>[] = [
  'slideLeft',
  'zoom',
  'slideUp',
  'cube',
  'rotate',
  'wipe',
  'fade',
];

export const MONTAGE_FILTERS: readonly MontageFilterId[] = ['none', 'warm', 'cool', 'vivid', 'mono', 'sepia', 'vintage'];
export const MONTAGE_STYLES_ORDER: readonly MontageStyleId[] = ['soft', 'energetic', 'cinema', 'retro'];

/** Temps de passage d'une photo proposés (ms). */
export const PHOTO_DURATIONS: readonly number[] = [2000, 3000, 4000, 5000, 7000];
export const PHOTO_DURATION_MIN = 1000;
export const PHOTO_DURATION_MAX = 15000;
/** Vitesses de transition proposées (ms) : rapide, normale, lente. */
export const TRANSITION_SPEEDS: readonly number[] = [350, 800, 1300];
export const TRANSITION_MS_MAX = 2000;
/** Volumes de musique proposés. */
export const MUSIC_VOLUMES: readonly number[] = [0.25, 0.5, 0.75, 1];
export const CAPTION_MAX = 80;
export const END_CREDITS_TEXT_MAX = 120;
/** Export vers CapCut : sélection libre, mais bornée pour rester raisonnable. */
export const MAX_CAPCUT_MEDIA = 300;

export const EDIT_TITLE_CARD_MS = 3000;
export const CREDITS_MS = 5000;
/** Vidéo dont on ne connaît pas la durée. */
export const EDIT_VIDEO_FALLBACK_MS = 5000;
/** Pendant une vidéo avec son, la musique descend à cette part de son volume. */
export const MUSIC_DUCK = 0.25;
export const MUSIC_FADE_IN_MS = 2000;
export const MUSIC_FADE_OUT_MS = 3000;

/** Réglages qu'un style prêt à l'emploi fixe d'un toucher. */
export type StyleSettings = Pick<
  MontageEdit,
  | 'photoDurationMs'
  | 'transition'
  | 'transitionMs'
  | 'filter'
  | 'kenBurns'
  | 'vignette'
  | 'grain'
  | 'letterbox'
  | 'musicId'
  | 'musicVolume'
>;

export const MONTAGE_STYLES: Record<MontageStyleId, StyleSettings> = {
  soft: {
    photoDurationMs: 4000,
    transition: 'fade',
    transitionMs: 1300,
    filter: 'warm',
    kenBurns: true,
    vignette: false,
    grain: false,
    letterbox: false,
    musicId: 'douce-balade',
    musicVolume: 0.75,
  },
  energetic: {
    photoDurationMs: 2000,
    transition: 'mix',
    transitionMs: 350,
    filter: 'vivid',
    kenBurns: true,
    vignette: false,
    grain: false,
    letterbox: false,
    musicId: 'energique-ville',
    musicVolume: 1,
  },
  cinema: {
    photoDurationMs: 5000,
    transition: 'fadeBlack',
    transitionMs: 1300,
    filter: 'cool',
    kenBurns: true,
    vignette: true,
    grain: false,
    letterbox: true,
    musicId: 'epique-horizon',
    musicVolume: 0.75,
  },
  retro: {
    photoDurationMs: 3000,
    transition: 'wipe',
    transitionMs: 800,
    filter: 'vintage',
    kenBurns: false,
    vignette: true,
    grain: true,
    letterbox: false,
    musicId: 'retro-arcade',
    musicVolume: 0.75,
  },
};

const STYLE_KEYS = Object.keys(MONTAGE_STYLES.soft) as (keyof StyleSettings)[];

/** Réglages d'un nouveau montage : le style « Doux », textes et générique activés. */
export const DEFAULT_MONTAGE_EDIT: MontageEdit = {
  styleId: 'soft',
  ...MONTAGE_STYLES.soft,
  titleCard: true,
  captions: true,
  endCredits: true,
  endCreditsText: '',
  musicFadeIn: true,
  musicFadeOut: true,
  videoSound: true,
  clips: {},
};

// ---------------------------------------------------------------------------
// Remise d'aplomb
// ---------------------------------------------------------------------------

function isObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

function bool(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

function cleanLine(value: unknown, max: number): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '';
}

function cleanClip(raw: unknown): MontageClipEdit | null {
  if (!isObject(raw)) return null;
  const transition =
    raw.transition === null || raw.transition === undefined
      ? null
      : oneOf<MontageTransitionId | ''>(raw.transition, MONTAGE_TRANSITIONS, '') || null;
  const caption = cleanLine(raw.caption, CAPTION_MAX);
  const durationMs =
    typeof raw.durationMs === 'number' && Number.isFinite(raw.durationMs)
      ? Math.round(clampNumber(raw.durationMs, PHOTO_DURATION_MIN, PHOTO_DURATION_MAX, 0))
      : null;
  const clip: MontageClipEdit = { transition, caption, durationMs };
  return isEmptyClip(clip) ? null : clip;
}

export function isEmptyClip(clip: MontageClipEdit): boolean {
  return clip.transition === null && clip.caption === '' && clip.durationMs === null;
}

/**
 * Réglages toujours valides, quelle que soit la valeur lue (absente, ancienne version, abîmée).
 * `mediaIds` (facultatif) : les réglages des médias qui ne sont plus dans le montage sont oubliés.
 */
export function normalizeMontageEdit(raw: unknown, mediaIds?: readonly ID[]): MontageEdit {
  const source = isObject(raw) ? raw : {};
  const d = DEFAULT_MONTAGE_EDIT;
  const keep = mediaIds ? new Set(mediaIds) : null;
  const clips: Record<ID, MontageClipEdit> = {};
  if (isObject(source.clips)) {
    for (const [id, value] of Object.entries(source.clips)) {
      if (!id || (keep && !keep.has(id))) continue;
      const clip = cleanClip(value);
      if (clip) clips[id] = clip;
    }
  }
  const music = source.musicId === null ? null : typeof source.musicId === 'string' ? source.musicId : d.musicId;
  const edit: MontageEdit = {
    styleId: source.styleId === null ? null : oneOf(source.styleId, MONTAGE_STYLES_ORDER, d.styleId ?? 'soft'),
    photoDurationMs: Math.round(clampNumber(source.photoDurationMs, PHOTO_DURATION_MIN, PHOTO_DURATION_MAX, d.photoDurationMs)),
    transition: oneOf(source.transition, MONTAGE_TRANSITIONS, d.transition),
    transitionMs: Math.round(clampNumber(source.transitionMs, 0, TRANSITION_MS_MAX, d.transitionMs)),
    filter: oneOf(source.filter, MONTAGE_FILTERS, d.filter),
    kenBurns: bool(source.kenBurns, d.kenBurns),
    vignette: bool(source.vignette, d.vignette),
    grain: bool(source.grain, d.grain),
    letterbox: bool(source.letterbox, d.letterbox),
    titleCard: bool(source.titleCard, d.titleCard),
    captions: bool(source.captions, d.captions),
    endCredits: bool(source.endCredits, d.endCredits),
    endCreditsText: cleanLine(source.endCreditsText, END_CREDITS_TEXT_MAX),
    // Un morceau retiré du catalogue : on joue sans musique plutôt qu'un fichier introuvable.
    musicId: music && findMusic(music) ? music : null,
    musicVolume: clampNumber(source.musicVolume, 0, 1, d.musicVolume),
    musicFadeIn: bool(source.musicFadeIn, d.musicFadeIn),
    musicFadeOut: bool(source.musicFadeOut, d.musicFadeOut),
    videoSound: bool(source.videoSound, d.videoSound),
    // Un ancien `capcutMediaIds` lu en base est volontairement oublié : il ne doit plus être partagé.
    clips,
  };
  // Un style annoncé dont les réglages ont changé n'est plus ce style.
  if (edit.styleId && !matchesStyle(edit, edit.styleId)) edit.styleId = null;
  return edit;
}

/** Vrai si deux jeux de réglages sont identiques (pour savoir s'il reste des changements à enregistrer). */
export function sameMontageEdit(a: MontageEdit, b: MontageEdit): boolean {
  return JSON.stringify(normalizeMontageEdit(a)) === JSON.stringify(normalizeMontageEdit(b));
}

// ---------------------------------------------------------------------------
// Styles et changements
// ---------------------------------------------------------------------------

export function matchesStyle(edit: MontageEdit, styleId: MontageStyleId): boolean {
  const style = MONTAGE_STYLES[styleId];
  return STYLE_KEYS.every((key) => edit[key] === style[key]);
}

/** Le style dont les réglages correspondent exactement, sinon `null` (« Personnalisé »). */
export function detectStyle(edit: MontageEdit): MontageStyleId | null {
  return MONTAGE_STYLES_ORDER.find((id) => matchesStyle(edit, id)) ?? null;
}

/** Applique un style d'un toucher (textes, son des vidéos et réglages par média sont gardés). */
export function applyMontageStyle(edit: MontageEdit, styleId: MontageStyleId): MontageEdit {
  return { ...edit, ...MONTAGE_STYLES[styleId], styleId };
}

/** Change des réglages généraux ; le style affiché suit (« Personnalisé » dès qu'on s'en écarte). */
export function changeMontageEdit(edit: MontageEdit, patch: Partial<Omit<MontageEdit, 'styleId' | 'clips'>>): MontageEdit {
  const next = { ...edit, ...patch };
  return { ...next, styleId: detectStyle(next) };
}

export function clipFor(edit: MontageEdit, mediaId: ID): MontageClipEdit {
  return edit.clips[mediaId] ?? { transition: null, caption: '', durationMs: null };
}

/** Change les réglages d'un média ; revenu aux réglages généraux, il disparaît de `clips`. */
export function setClipEdit(edit: MontageEdit, mediaId: ID, patch: Partial<MontageClipEdit>): MontageEdit {
  const merged = { ...clipFor(edit, mediaId), ...patch };
  const clean = cleanClip(merged);
  const clips = { ...edit.clips };
  if (clean) clips[mediaId] = clean;
  else delete clips[mediaId];
  return { ...edit, clips };
}

// ---------------------------------------------------------------------------
// Partition de lecture
// ---------------------------------------------------------------------------

/** Transition réelle (jamais `mix`) pour arriver sur la diapositive `index`. */
export function resolveTransition(transition: MontageTransitionId, index: number): Exclude<MontageTransitionId, 'mix'> {
  if (transition !== 'mix') return transition;
  return MIX_SEQUENCE[Math.abs(index) % MIX_SEQUENCE.length];
}

export interface CreditsInfo {
  /** Prénoms des participants du voyage. */
  names: readonly string[];
  startDate: ISODate;
  endDate: ISODate;
}

interface SlideBase {
  key: string;
  /** Début de la diapositive dans le film (ms). */
  startMs: number;
  durationMs: number;
  /** Transition pour arriver sur cette diapositive. */
  transition: Exclude<MontageTransitionId, 'mix'>;
  transitionMs: number;
}

export type PlaybackSlide =
  | (SlideBase & { kind: 'title'; text: string; subtitle: string })
  | (SlideBase & { kind: 'photo'; media: MediaItem; caption: string; motion: KenBurnsMotion | null })
  | (SlideBase & { kind: 'video'; media: MediaItem; caption: string })
  | (SlideBase & { kind: 'credits'; title: string; names: string[]; startDate: ISODate; endDate: ISODate; text: string });

export interface Playback {
  slides: PlaybackSlide[];
  totalMs: number;
  edit: MontageEdit;
}

/** Mouvement lent d'une photo : échelle et décalage (en part de la taille du cadre) au début et à la fin. */
export interface KenBurnsMotion {
  fromScale: number;
  toScale: number;
  fromX: number;
  toX: number;
  fromY: number;
  toY: number;
}

/** Quatre mouvements qui alternent : on avance, on recule, on glisse à gauche puis à droite. */
export function kenBurnsMotion(index: number): KenBurnsMotion {
  const moves: KenBurnsMotion[] = [
    { fromScale: 1.02, toScale: 1.16, fromX: 0, toX: -0.02, fromY: 0, toY: -0.02 },
    { fromScale: 1.16, toScale: 1.03, fromX: 0.02, toX: 0, fromY: 0.02, toY: 0 },
    { fromScale: 1.12, toScale: 1.12, fromX: 0.04, toX: -0.04, fromY: 0, toY: 0 },
    { fromScale: 1.1, toScale: 1.14, fromX: -0.04, toX: 0.03, fromY: 0.01, toY: -0.01 },
  ];
  return moves[Math.abs(index) % moves.length];
}

function videoMs(media: Pick<MediaItem, 'durationMs'>): number {
  const value = media.durationMs;
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : EDIT_VIDEO_FALLBACK_MS;
}

/**
 * La partition du montage : carton de titre, médias (avec leur transition, légende, mouvement),
 * générique de fin, et la durée totale. `items` = SEULEMENT les médias que la personne qui
 * regarde a le droit de voir (`visibleMontageMedia` / `exportableMontageMedia`).
 */
export function buildPlayback(input: {
  montage: Pick<Montage, 'title' | 'intro' | 'mediaIds'> & { edit?: unknown };
  items: readonly MediaItem[];
  credits: CreditsInfo;
}): Playback {
  const { montage, items, credits } = input;
  // `items` = les médias que la personne voit : on ne lit les réglages (légendes) que de ceux-là.
  const shown = new Set(items.map((media) => media.id));
  const edit = normalizeMontageEdit(
    montage.edit,
    montage.mediaIds.filter((id) => shown.has(id)),
  );
  const slides: PlaybackSlide[] = [];
  let cursor = 0;
  const push = (slide: PlaybackSlide) => {
    slides.push({ ...slide, startMs: cursor });
    cursor += slide.durationMs;
  };
  const generalMs = edit.transition === 'none' ? 0 : edit.transitionMs;

  const titleText = titleCardText(montage);
  if (edit.titleCard && titleText) {
    push({
      key: 'title',
      kind: 'title',
      text: titleText,
      subtitle: montage.title.trim() !== titleText ? montage.title.trim() : '',
      startMs: 0,
      durationMs: EDIT_TITLE_CARD_MS,
      transition: 'fade',
      transitionMs: generalMs > 0 ? Math.max(generalMs, 600) : 600,
    });
  }

  items.forEach((media, position) => {
    const clip = clipFor(edit, media.id);
    const chosen = clip.transition ?? edit.transition;
    const transition = resolveTransition(chosen, slides.length);
    const transitionMs = transition === 'none' ? 0 : edit.transitionMs || 600;
    const caption = edit.captions ? clip.caption : '';
    if (media.kind === 'video') {
      push({ key: media.id, kind: 'video', media, caption, startMs: 0, durationMs: videoMs(media), transition, transitionMs });
    } else {
      push({
        key: media.id,
        kind: 'photo',
        media,
        caption,
        motion: edit.kenBurns ? kenBurnsMotion(position) : null,
        startMs: 0,
        durationMs: clip.durationMs ?? edit.photoDurationMs,
        transition,
        transitionMs,
      });
    }
  });

  if (edit.endCredits && items.length > 0) {
    push({
      key: 'credits',
      kind: 'credits',
      title: montage.title.trim(),
      names: credits.names.map((name) => name.trim()).filter(Boolean),
      startDate: credits.startDate,
      endDate: credits.endDate,
      text: edit.endCreditsText,
      startMs: 0,
      durationMs: CREDITS_MS,
      transition: edit.transition === 'none' ? 'none' : 'fadeBlack',
      transitionMs: Math.max(800, edit.transitionMs),
    });
  }

  return { slides, totalMs: cursor, edit };
}

/** Durée estimée du montage joué (titre, médias, générique). */
export function playbackDurationMs(playback: Pick<Playback, 'totalMs'>): number {
  return playback.totalMs;
}

/**
 * Volume de la musique à un instant du film : volume choisi, fondu d'entrée et de sortie,
 * et baisse pendant une vidéo dont on garde le son.
 */
export function musicVolumeAt(
  edit: Pick<MontageEdit, 'musicVolume' | 'musicFadeIn' | 'musicFadeOut' | 'videoSound'>,
  positionMs: number,
  totalMs: number,
  onVideo: boolean,
): number {
  let volume = edit.musicVolume;
  const position = Math.max(0, positionMs);
  if (edit.musicFadeIn && position < MUSIC_FADE_IN_MS) volume *= position / MUSIC_FADE_IN_MS;
  const left = totalMs - position;
  if (edit.musicFadeOut && totalMs > 0 && left < MUSIC_FADE_OUT_MS) volume *= Math.max(0, left) / MUSIC_FADE_OUT_MS;
  if (onVideo && edit.videoSound) volume *= MUSIC_DUCK;
  return Math.round(Math.min(1, Math.max(0, volume)) * 1000) / 1000;
}

/** Diapositive jouée à l'instant `positionMs` (la dernière si on dépasse la fin). */
export function slideIndexAt(slides: readonly Pick<PlaybackSlide, 'startMs' | 'durationMs'>[], positionMs: number): number {
  for (let index = slides.length - 1; index >= 0; index -= 1) {
    if (positionMs >= slides[index].startMs) return index;
  }
  return 0;
}

// ---------------------------------------------------------------------------
// Export vers CapCut : sélection libre
// ---------------------------------------------------------------------------

/**
 * Sélection proposée pour CapCut : la dernière choisie par l'auteur (gardée sur SON téléphone,
 * jamais dans la ligne partagée du montage), sinon celle du montage.
 */
export function capcutSelection(montage: Pick<Montage, 'mediaIds'>, saved?: readonly ID[] | null): ID[] {
  return saved ? cleanMediaIds(saved).slice(0, MAX_CAPCUT_MEDIA) : cleanMediaIds(montage.mediaIds);
}

/** Tous les identifiants d'une liste de groupes (« tout sélectionner »). `max` : ce que cet appareil envoie d'un coup. */
export function allIdsOf(groups: readonly { items: readonly Pick<MediaItem, 'id'>[] }[], max = MAX_CAPCUT_MEDIA): ID[] {
  return cleanMediaIds(groups.flatMap((group) => group.items.map((item) => item.id))).slice(0, max);
}

/** Coche ou décoche tous les médias d'un album, sans dépasser la limite de l'export. */
export function toggleGroup(selected: readonly ID[], groupIds: readonly ID[], add: boolean, max = MAX_CAPCUT_MEDIA): ID[] {
  if (!add) {
    const remove = new Set(groupIds);
    return selected.filter((id) => !remove.has(id));
  }
  return cleanMediaIds([...selected, ...groupIds]).slice(0, max);
}

/** Durée du film joué (titre, médias avec leurs réglages, générique), pour les résumés. */
export function filmDurationMs(
  montage: Pick<Montage, 'title' | 'intro' | 'mediaIds'> & { edit?: unknown },
  items: readonly MediaItem[],
): number {
  if (items.length === 0) return 0;
  return buildPlayback({ montage, items, credits: { names: [], startDate: '', endDate: '' } }).totalMs;
}
