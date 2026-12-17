import { getTemplate, type TemplateItem } from './checklistTemplates';
import {
  activitiesOfEvent,
  adaptPackingItems,
  packingContext,
  quantityFor,
  sanitizePackingContext,
  seasonOfMonth,
  type PackingContext,
} from './packingPlan';

const qty = (items: TemplateItem[], label: string) => items.find((item) => item.label === label)?.quantity;
const has = (items: TemplateItem[], label: string) => items.some((item) => item.label === label);
const beach = getTemplate('packing-beach')!;
const city = getTemplate('packing-city')!;

function ctx(partial: Partial<PackingContext>): PackingContext {
  return { days: 7, nights: 6, seasons: ['summer'], activities: [], ...partial };
}

describe('valise sur mesure', () => {
  it('saisons par mois (hémisphère nord)', () => {
    expect([1, 3, 6, 9, 12].map(seasonOfMonth)).toEqual(['winter', 'spring', 'summer', 'autumn', 'winter']);
  });

  it('contexte : nuits, jours, saisons couvertes, pays chaud toute l’année', () => {
    const july = packingContext({ startDate: '2027-07-10', endDate: '2027-07-14' })!;
    expect([july.nights, july.days, july.seasons]).toEqual([4, 5, ['summer']]);
    expect(packingContext({ startDate: '2027-02-25', endDate: '2027-03-04' })!.seasons).toEqual(['winter', 'spring']);
    expect(packingContext({ startDate: '2027-01-10', endDate: '2027-01-20', countryCode: 'TH' })!.seasons).toEqual(['summer']);
    expect(packingContext({ startDate: 'n’importe', endDate: '2027-01-20' })).toBeNull();
  });

  it('activités : goûts et étapes du planning (titre, bateau)', () => {
    expect(activitiesOfEvent({ type: 'activity', title: 'Randonnée au Mont Ventoux' })).toEqual(['nature']);
    expect(activitiesOfEvent({ type: 'activity', title: 'Plongée et snorkeling' })).toEqual(['water']);
    expect(activitiesOfEvent({ type: 'boat', title: 'Ferry pour Bastia' })).toEqual(['boatTrip']);
    expect(activitiesOfEvent({ type: 'activity', title: 'Musée du Louvre' })).toEqual([]);
    const context = packingContext({
      startDate: '2027-07-10',
      endDate: '2027-07-14',
      themes: ['museums', 'nightlife', 'nature'],
      events: [{ type: 'activity', title: 'Soirée au spa' }],
    })!;
    expect(context.activities).toEqual(['nature', 'nightlife', 'wellness']);
  });

  it('les quantités suivent le nombre de jours, avec un plafond (lessive)', () => {
    const tshirt = { label: 'T-shirts', category: 'clothes', quantity: 5, per: 1, max: 7 } as const;
    expect([1, 3, 7, 20].map((days) => quantityFor(tshirt, days))).toEqual([1, 3, 7, 7]);
    expect(quantityFor({ label: 'Pyjama', category: 'clothes' }, 20)).toBe(1);
    const weekend = adaptPackingItems(beach.items, ctx({ days: 3, nights: 2 }));
    expect([qty(weekend, 'T-shirts'), qty(weekend, 'Sous-vêtements'), qty(weekend, 'Shorts')]).toEqual([3, 3, 1]);
    const long = adaptPackingItems(beach.items, ctx({ days: 15, nights: 14 }));
    expect([qty(long, 'T-shirts'), qty(long, 'Sous-vêtements'), qty(long, 'Maillots de bain')]).toEqual([7, 8, 3]);
    expect(has(long, 'Lessive de voyage')).toBe(true);
    expect(has(weekend, 'Lessive de voyage')).toBe(false);
  });

  it('ajoute la saison sans doublon', () => {
    const winter = adaptPackingItems(city.items, ctx({ seasons: ['winter'] }));
    for (const label of ['Manteau chaud', 'Bonnet', 'Gants', 'Écharpe ou tour de cou']) expect(has(winter, label)).toBe(true);
    // Plage en été : la crème solaire et les lunettes y sont déjà.
    const summer = adaptPackingItems(beach.items, ctx({ seasons: ['summer'] }));
    expect(summer.filter((item) => /crème solaire/i.test(item.label))).toHaveLength(1);
    expect(summer.filter((item) => /lunettes de soleil/i.test(item.label))).toHaveLength(1);
    // Ski en hiver : la veste de ski compte comme manteau.
    const ski = adaptPackingItems(getTemplate('packing-ski')!.items, ctx({ seasons: ['winter'] }));
    expect(has(ski, 'Manteau chaud')).toBe(false);
    const autumn = adaptPackingItems(city.items, ctx({ seasons: ['autumn'] }));
    expect(autumn.filter((item) => /parapluie/i.test(item.label))).toHaveLength(1);
  });

  it('ajoute ce que demandent les activités', () => {
    const items = adaptPackingItems(city.items, ctx({ activities: ['nature', 'water', 'nightlife', 'boatTrip'] }));
    expect(has(items, 'Petit sac à dos pour la journée')).toBe(false); // « Sac à dos ou sac bandoulière » suffit
    expect(has(items, 'Maillots de bain')).toBe(true);
    expect(has(items, 'Chaussures d’eau')).toBe(true);
    expect(has(items, 'Tenue pour sortir le soir')).toBe(false); // « Tenue pour le restaurant » y est
    expect(has(items, 'Contre le mal de mer (demander conseil au pharmacien)')).toBe(true);
    const labels = items.map((item) => item.label);
    expect(new Set(labels).size).toBe(labels.length);
  });

  it('sans contexte, le modèle reste tel quel ; un contexte reçu est borné', () => {
    expect(adaptPackingItems(beach.items, null).map((item) => item.label)).toEqual(beach.items.map((item) => item.label));
    const safe = sanitizePackingContext({ days: 999, nights: 999, seasons: ['winter', 'x' as never], activities: ['ski', 'y' as never] })!;
    expect(safe).toEqual({ nights: 60, days: 61, seasons: ['winter'], activities: ['ski'] });
    expect(sanitizePackingContext(null)).toBeNull();
  });
});
