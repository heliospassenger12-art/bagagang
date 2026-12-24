import { INTEREST_THEMES } from './interests';
import {
  EVENT_TASTES,
  eventPlaceKinds,
  eventSeasonalKinds,
  featuredThemes,
  fittingEvents,
  fittingThemes,
  isGuidedTheme,
  isWildStyle,
  kindFits,
  normalizeEventTastes,
  offeredThemes,
  THEME_GROUPS,
  themeLayout,
  tripStyle,
  type TripStyle,
} from './themeGroups';
import type { PlaceKind } from './places';
import type { InterestTheme } from './types';

const STYLES: TripStyle[] = ['city', 'weekend', 'beach', 'boat', 'ski', 'trek', 'bivouac', 'festival', 'roadTrip', 'any'];

describe('thèmes rangés par catégories', () => {
  it('« Excursions » est proposé avec « Dehors » et « Sensations », pas avec les musées ni « Tout »', () => {
    expect(['nature', 'water', 'snow', 'thrills'].every(isGuidedTheme)).toBe(true);
    expect(['museums', 'localFood', 'wellness', 'all', 'group'].some(isGuidedTheme)).toBe(false);
  });

  it('chaque thème est dans une catégorie, et une seule', () => {
    expect(THEME_GROUPS.flatMap((group) => group.themes).sort()).toEqual([...INTEREST_THEMES].sort());
  });

  it('nettoie les envies d’événements gardées sur le téléphone', () => {
    expect(normalizeEventTastes(['cinema', 'avant-premiere', 'matches', 'cinema'])).toEqual(['matches', 'cinema']);
    expect(normalizeEventTastes(undefined)).toEqual([]);
  });

  it('relie chaque envie à ce que l’app sait trouver', () => {
    expect(eventPlaceKinds(['matches', 'concerts', 'shows'])).toEqual(['stadium', 'theatre', 'opera']);
    expect(eventSeasonalKinds('festivals')).toContain('festival');
    expect(eventSeasonalKinds('concerts')).toEqual([]);
  });
});

describe('thèmes selon le genre du voyage', () => {
  const trip = (type: string, name = 'Essai', destination = 'Strasbourg') => ({ type, name, destination }) as Parameters<typeof tripStyle>[0];

  it('le type réglé fait foi ; le nom précise ce que la création met d’office', () => {
    expect(tripStyle(trip('city'))).toBe('city');
    expect(tripStyle(trip('trek'))).toBe('trek');
    expect(tripStyle(trip('trek', 'Bivouac entre amis'))).toBe('bivouac');
    expect(tripStyle(trip('city', 'Bivouac dans les Vosges'))).toBe('bivouac');
    expect(tripStyle(trip('city', 'Randonnée d’essai'))).toBe('trek');
    expect(tripStyle(trip('city', 'Essai', 'Lisbonne → Porto'))).toBe('roadTrip');
    expect(tripStyle(trip('weekend', 'Festival d’essai'))).toBe('festival');
    // « Plage » choisi exprès : le mot « camping » n'y change rien.
    expect(tripStyle(trip('beach', 'Camping'))).toBe('beach');
    // Un mot collé à d'autres lettres ne compte pas.
    expect(tripStyle(trip('city', 'Essai', 'Trekville'))).toBe('city');
    expect(tripStyle(trip('other'))).toBe('any');
  });

  it.each(STYLES.filter((style) => !isWildStyle(style)))('%s : tout reste accessible, chaque choix une seule fois, trois catégories dépliées au plus', (style) => {
    const { featured, others } = themeLayout(style);
    const all = [...featured, ...others];
    expect(all.flatMap((one) => one.themes).sort()).toEqual([...INTEREST_THEMES].sort());
    expect(all.flatMap((one) => one.events).sort()).toEqual([...EVENT_TASTES].sort());
    expect(featured.length).toBeLessThanOrEqual(3);
  });

  it.each(['trek', 'bivouac'] as const)('%s : aucune sortie en ville, nulle part', (style) => {
    const { featured, others } = themeLayout(style);
    expect(others).toEqual([]);
    expect(featured.map((one) => one.key)).toEqual(['outdoors', 'thrill']);
    expect(featured.flatMap((one) => one.events)).toEqual([]);
    expect(offeredThemes(style).sort()).toEqual(['nature', 'photo', 'sport', 'thrills', 'viewpoints', 'water']);
    // « Musées » et « Cinéma » déjà cochés (ma fiche, ou le voyage a changé de genre) : gardés, mais pas proposés.
    expect(themeLayout(style, { chosen: ['museums', 'cinema'] }).others).toEqual([]);
    expect(fittingThemes(['museums', 'nature'], style)).toEqual(['nature']);
    expect(fittingEvents(['cinema'], style)).toEqual([]);
    expect(['museum', 'monument', 'restaurant', 'stadium', 'zoo'].some((kind) => kindFits(kind as never, style))).toBe(false);
    expect(kindFits('viewpoint', style)).toBe(true);
  });

  it('ailleurs, rien n’est écarté par le genre du voyage', () => {
    expect(fittingThemes(['museums'], 'city')).toEqual(['museums']);
    expect(fittingEvents(['cinema'], 'beach')).toEqual(['cinema']);
    expect(kindFits('museum', 'beach')).toBe(true);
    expect(featuredThemes('any')).toEqual([]);
  });
});

describe('thèmes selon ce qu’il y a vraiment autour du séjour', () => {
  const nearby = (themes: InterestTheme[], kinds: PlaceKind[] = []) => ({ themes: new Set(themes), kinds: new Set(kinds) });

  it('un thème sans aucun lieu n’est pas proposé, sauf s’il est déjà coché', () => {
    const around = nearby(['museums', 'localFood', 'nature'], ['cinema']);
    expect(offeredThemes('city', { nearby: around }).sort()).toEqual(['localFood', 'museums', 'nature']);
    expect(offeredThemes('city', { nearby: around, chosen: ['beaches'] })).toContain('beaches');
    // Pas de stade ni de théâtre ; un cinéma ; concerts et fêtes se cherchent par dates.
    const { featured, others } = themeLayout('city', { nearby: around });
    expect([...featured, ...others].flatMap((one) => one.events)).toEqual(['concerts', 'festivals', 'cinema']);
  });

  it('carte muette en ville : on ne s’y fie pas ; en pleine nature, la nature reste', () => {
    expect(offeredThemes('city', { nearby: nearby(['snow']) })).toHaveLength(INTEREST_THEMES.length);
    expect(offeredThemes('bivouac', { nearby: nearby([]) })).toEqual(['nature', 'viewpoints']);
    expect(offeredThemes('bivouac', { nearby: nearby(['water', 'museums']) })).toEqual(['nature', 'viewpoints', 'water']);
  });
});
