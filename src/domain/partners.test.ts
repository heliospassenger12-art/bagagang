import { catalogPlacesOf } from '@/data/catalog';
import { PARTNER_PHOTOS, PARTNER_PROGRAMS, PLACE_PARTNERSHIPS } from '@/data/partners';

import type { InterestProfile } from './interests';
import {
  bookingCategoryFor,
  featuredPartnerPlace,
  hostOf,
  isActiveProgram,
  isPartnershipActive,
  placeBookingLink,
  transportLink,
  withTracking,
  type PartnerProgram,
  type PlacePartnership,
} from './partners';
import { rankPlaces, type Place } from './places';

const HINT = { activities: 'billets', restaurants: 'réserver une table' };
const COLISEE = { latitude: 41.8902, longitude: 12.4922 };
const rome = catalogPlacesOf('rome');

function place(overrides: Partial<Place>): Place {
  return {
    id: 'test-place',
    city: 'rome',
    name: 'Musée test',
    kind: 'museum',
    themes: ['museums'],
    durationMin: 60,
    price: 2,
    priceNote: '',
    hours: '',
    description: '',
    address: '',
    escaleStars: 2,
    bookingAdvised: false,
    source: 'catalog',
    latitude: 41.9,
    longitude: 12.5,
    ...overrides,
  };
}

const signedActivities: PartnerProgram = {
  id: 'activities-demo',
  name: 'Activités Démo',
  category: 'activities',
  hosts: ['activities.example.com'],
  searchUrl: 'https://activities.example.com/s/?q={query}',
  tracking: { type: 'param', param: 'partner_id', value: 'BAGA42' },
};
const unsignedActivities: PartnerProgram = { ...signedActivities, id: 'activities-unsigned', tracking: null };
const signedTrains: PartnerProgram = {
  id: 'trains-demo',
  name: 'Trains Démo',
  category: 'transport',
  hosts: ['trains.example.com'],
  tracking: { type: 'wrap', template: 'https://track.example.net/go?u={url}&aff=7' },
};

describe('programmes partenaires livrés avec l’app', () => {
  it('aucun programme n’est actif tant qu’aucun contrat n’est signé', () => {
    expect(PARTNER_PROGRAMS.filter(isActiveProgram)).toEqual([]);
  });

  it('aucun lieu partenaire n’est livré par défaut', () => {
    expect(PLACE_PARTNERSHIPS).toEqual([]);
    // Aucune licence de photographe n'est signée : aucune photo partenaire n'est livrée.
    expect(PARTNER_PHOTOS).toEqual([]);
  });

  it('un suivi vide ou mal formé ne rend pas un programme actif', () => {
    expect(isActiveProgram({ ...signedActivities, tracking: { type: 'param', param: 'id', value: '  ' } })).toBe(false);
    expect(isActiveProgram({ ...signedActivities, tracking: { type: 'wrap', template: 'http://x.com/?u={url}' } })).toBe(false);
    expect(isActiveProgram({ ...signedActivities, tracking: { type: 'wrap', template: 'https://x.com/go' } })).toBe(false);
    expect(isActiveProgram(signedActivities)).toBe(true);
    expect(isActiveProgram(signedTrains)).toBe(true);
  });
});

describe('liens et suivi', () => {
  it('ajoute le paramètre avant l’ancre, avec le bon séparateur', () => {
    const tracking = { type: 'param' as const, param: 'aid', value: 'a b' };
    expect(withTracking('https://site.com/page', tracking)).toBe('https://site.com/page?aid=a%20b');
    expect(withTracking('https://site.com/page?x=1', tracking)).toBe('https://site.com/page?x=1&aid=a%20b');
    expect(withTracking('https://site.com/page?x=1#top', tracking)).toBe('https://site.com/page?x=1&aid=a%20b#top');
  });

  it('enveloppe le lien d’origine, encodé', () => {
    expect(withTracking('https://trains.example.com/?a=1', signedTrains.tracking!)).toBe(
      'https://track.example.net/go?u=https%3A%2F%2Ftrains.example.com%2F%3Fa%3D1&aff=7',
    );
  });

  it('lit le nom de domaine sans www, refuse ce qui n’est pas en https', () => {
    expect(hostOf('https://www.Trains.example.com/fr?x')).toBe('trains.example.com');
    expect(hostOf('http://trains.example.com')).toBeNull();
    expect(hostOf('javascript:alert(1)')).toBeNull();
  });
});

describe('réserver un lieu', () => {
  it('rien à réserver pour un lieu gratuit ou en plein air, une table pour un restaurant', () => {
    expect(bookingCategoryFor(place({ price: 0 }))).toBeNull();
    expect(bookingCategoryFor(place({ kind: 'park', price: 1 }))).toBeNull();
    expect(bookingCategoryFor(place({ kind: 'viewpoint', price: null, bookingAdvised: true }))).toBe('activities');
    expect(bookingCategoryFor(place({ kind: 'restaurant' }))).toBe('restaurants');
    expect(bookingCategoryFor(place({ kind: 'gelateria' }))).toBeNull();
    expect(bookingCategoryFor(place({ kind: 'museum' }))).toBe('activities');
  });

  it('sans contrat : recherche neutre, aucun partenaire', () => {
    const link = placeBookingLink(place({ name: 'Galleria Borghese' }), 'Rome', [unsignedActivities], HINT);
    expect(link).toEqual({
      url: 'https://www.google.com/search?q=Galleria%20Borghese%20Rome%20billets',
      partner: null,
    });
  });

  it('avec un programme signé : lien du partenaire avec son suivi, et le partenaire est signalé', () => {
    const link = placeBookingLink(place({ name: 'Galleria Borghese' }), 'Rome', [signedActivities], HINT);
    expect(link?.partner?.id).toBe('activities-demo');
    expect(link?.url).toBe('https://activities.example.com/s/?q=Galleria%20Borghese%20Rome&partner_id=BAGA42');
  });

  it('un programme d’une autre catégorie ne s’applique pas aux restaurants', () => {
    const link = placeBookingLink(place({ kind: 'pizzeria', name: 'Da Remo' }), 'Rome', [signedActivities], HINT);
    expect(link?.partner).toBeNull();
    expect(link?.url).toContain('r%C3%A9server%20une%20table');
  });

  it('le lien ne contient que le nom du lieu et la ville : aucune donnée personnelle', () => {
    const link = placeBookingLink(place({ name: 'Colisée' }), 'Rome', [signedActivities], HINT);
    const decoded = decodeURIComponent(link!.url);
    expect(decoded).toBe('https://activities.example.com/s/?q=Colisée Rome&partner_id=BAGA42');
  });
});

describe('liens de transport', () => {
  it('inchangés sans programme actif pour ce site', () => {
    expect(transportLink('https://www.trenitalia.com/', [signedTrains])).toEqual({ url: 'https://www.trenitalia.com/', partner: null });
    expect(transportLink('https://trains.example.com/', [{ ...signedTrains, tracking: null }]).partner).toBeNull();
  });

  it('suivis et signalés quand le site appartient à un programme signé', () => {
    const link = transportLink('https://www.trains.example.com/', [signedTrains]);
    expect(link.partner?.name).toBe('Trains Démo');
    expect(link.url.startsWith('https://track.example.net/go?u=')).toBe(true);
  });
});

describe('lieux partenaires', () => {
  const camille: InterestProfile = { userId: 'camille', themes: ['monuments', 'museums', 'history'], wishes: [], shared: true };
  const ranked = rankPlaces(rome, { profiles: [camille], anchor: COLISEE, radiusKm: 3 });
  const deal = (placeId: string, start = '2026-01-01', end = '2026-12-31'): PlacePartnership => ({
    placeId,
    partnerName: 'Société Démo',
    start,
    end,
  });

  it('bornes de la période incluses', () => {
    expect(isPartnershipActive(deal('x', '2026-06-01', '2026-06-30'), '2026-06-01')).toBe(true);
    expect(isPartnershipActive(deal('x', '2026-06-01', '2026-06-30'), '2026-06-30')).toBe(true);
    expect(isPartnershipActive(deal('x', '2026-06-01', '2026-06-30'), '2026-07-01')).toBe(false);
  });

  it('un partenariat ne change JAMAIS le classement des suggestions', () => {
    const last = ranked[ranked.length - 1];
    const again = rankPlaces(rome, { profiles: [camille], anchor: COLISEE, radiusKm: 3 });
    featuredPartnerPlace(again, [deal(last.place.id)], '2026-06-15', true);
    expect(again.map((entry) => [entry.place.id, entry.score])).toEqual(ranked.map((entry) => [entry.place.id, entry.score]));
  });

  it('mis en avant seulement s’il est déjà parmi les suggestions et plaît au groupe', () => {
    const liked = ranked.find((entry) => entry.likedBy.length > 0)!;
    expect(featuredPartnerPlace(ranked, [deal(liked.place.id)], '2026-06-15', true)?.ranked.place.id).toBe(liked.place.id);
    // Hors des suggestions (trop loin, filtré) : rien.
    expect(featuredPartnerPlace(ranked, [deal('lieu-absent')], '2026-06-15', true)).toBeNull();
    // Ne plaît à personne alors que le groupe a des goûts : rien.
    const notLiked = ranked.find((entry) => entry.likedBy.length === 0);
    if (notLiked) expect(featuredPartnerPlace(ranked, [deal(notLiked.place.id)], '2026-06-15', true)).toBeNull();
    // Contrat terminé : rien.
    expect(featuredPartnerPlace(ranked, [deal(liked.place.id, '2025-01-01', '2025-12-31')], '2026-06-15', true)).toBeNull();
  });

  it('un seul encart, même avec plusieurs partenaires', () => {
    const liked = ranked.filter((entry) => entry.likedBy.length > 0).slice(0, 3);
    const featured = featuredPartnerPlace(ranked, liked.map((entry) => deal(entry.place.id)), '2026-06-15', true);
    expect(featured?.ranked.place.id).toBe(liked[0].place.id);
  });
});
