import { INTEREST_THEMES } from './interests';
import {
  EVENT_TASTES,
  eventPlaceKinds,
  eventSeasonalKinds,
  featuredThemes,
  isGuidedTheme,
  normalizeEventTastes,
  THEME_GROUPS,
  themeLayout,
  tripStyle,
  type TripStyle,
} from './themeGroups';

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

  it.each(STYLES)('%s : tout reste accessible, chaque choix une seule fois, trois catégories dépliées au plus', (style) => {
    const { featured, others } = themeLayout(style);
    const all = [...featured, ...others];
    expect(all.flatMap((one) => one.themes).sort()).toEqual([...INTEREST_THEMES].sort());
    expect(all.flatMap((one) => one.events).sort()).toEqual([...EVENT_TASTES].sort());
    expect(featured.length).toBeLessThanOrEqual(3);
  });

  it('bivouac : la nature devant, les musées et la salle de sport derrière', () => {
    expect(themeLayout('bivouac').featured.map((one) => one.key)).toEqual(['outdoors', 'thrill']);
    expect(featuredThemes('bivouac')).toEqual(expect.arrayContaining(['nature', 'viewpoints']));
    expect(featuredThemes('bivouac')).not.toContain('museums');
    expect(themeLayout('bivouac').others.find((one) => one.key === 'thrill')?.themes).toEqual(['snow', 'fitness']);
    expect(featuredThemes('any')).toEqual([]);
  });
});
