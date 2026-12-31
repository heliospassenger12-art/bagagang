import { CATEGORY_ORDER, getTemplate, templatesFor, type TemplateItem } from './checklistTemplates';
import {
  activitiesOfEvent,
  activitiesUsedBy,
  adaptPackingItems,
  adaptTemplateItems,
  packingContext,
  quantityFor,
  sanitizePackingContext,
  type PackingContext,
} from './packingPlan';

const qty = (items: TemplateItem[], label: string) => items.find((item) => item.label === label)?.quantity;
const has = (items: TemplateItem[], label: string) => items.some((item) => item.label === label);
const beach = getTemplate('packing-beach')!;
const city = getTemplate('packing-city')!;

function ctx(partial: Partial<PackingContext>): PackingContext {
  return { days: 7, nights: 6, people: 1, seasons: ['summer'], activities: [], ...partial };
}

describe('valise sur mesure', () => {
  it('contexte : nuits, jours, saisons couvertes, pays chaud toute l’année', () => {
    const july = packingContext({ startDate: '2027-07-10', endDate: '2027-07-14' })!;
    expect([july.nights, july.days, july.seasons]).toEqual([4, 5, ['summer']]);
    expect(packingContext({ startDate: '2027-02-25', endDate: '2027-03-04' })!.seasons).toEqual(['winter', 'spring']);
    expect(packingContext({ startDate: '2026-12-20', endDate: '2027-04-10' })!.seasons).toEqual(['winter', 'spring']);
    expect(packingContext({ startDate: '2027-01-10', endDate: '2027-01-20', countries: ['TH'] })!.seasons).toEqual(['hot']);
    expect(packingContext({ startDate: 'n’importe', endDate: '2027-01-20' })).toBeNull();
  });

  it('activités : goûts et étapes du planning (titre, bateau)', () => {
    expect(activitiesOfEvent({ type: 'activity', title: 'Randonnée au Mont Ventoux' })).toEqual(['nature']);
    expect(activitiesOfEvent({ type: 'activity', title: 'Plongée et snorkeling' })).toEqual(['water']);
    expect(activitiesOfEvent({ type: 'boat', title: 'Ferry pour Bastia' })).toEqual(['boatTrip']);
    expect(activitiesOfEvent({ type: 'activity', title: 'Musée du Louvre' })).toEqual(['culture']);
    expect(activitiesOfEvent({ type: 'activity', title: 'Déjeuner au port' })).toEqual([]);
    expect(activitiesOfEvent({ type: 'activity', title: 'Bivouac au lac' })).toEqual(['camping']);
    expect(activitiesOfEvent({ type: 'activity', title: 'Ultra Europe', show: true })).toEqual(['festival']);
    expect(activitiesOfEvent({ type: 'activity', title: 'Visite du palais de Dioclétien' })).toEqual(['culture']);
    const context = packingContext({
      startDate: '2027-07-10',
      endDate: '2027-07-14',
      themes: ['museums', 'nightlife', 'nature'],
      events: [{ type: 'activity', title: 'Soirée au spa' }],
    })!;
    expect(context.activities).toEqual(['nature', 'culture', 'nightlife', 'wellness']);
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

  it('ajoute la saison sans doublon ; le chaud prend la place du léger', () => {
    const winter = adaptPackingItems(city.items, ctx({ seasons: ['winter'] }));
    for (const label of ['Manteau chaud', 'Pull chaud', 'Bonnet, gants et écharpe', 'Chaussures chaudes pour la pluie ou la neige']) expect(has(winter, label)).toBe(true);
    for (const label of ['Veste ou imperméable', 'Pull ou gilet', 'Chaussures de marche confortables']) expect(has(winter, label)).toBe(false);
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
    expect(items.filter((item) => /maillot/i.test(item.label))).toHaveLength(1); // l'été l'a déjà mis
    expect(has(items, 'Chaussures d’eau')).toBe(true);
    expect(has(items, 'Tenue pour sortir le soir')).toBe(true);
    expect(has(items, 'Contre le mal de mer (demander conseil au pharmacien)')).toBe(true);
    const labels = items.map((item) => item.label);
    expect(new Set(labels).size).toBe(labels.length);
  });

  it('sans contexte, le modèle reste tel quel ; un contexte reçu est borné', () => {
    expect(adaptPackingItems(beach.items, null).map((item) => item.label)).toEqual(beach.items.map((item) => item.label));
    const safe = sanitizePackingContext({ days: 999, nights: 999, people: 1, seasons: ['winter', 'x' as never], activities: ['ski', 'y' as never] })!;
    expect(safe).toEqual({ nights: 60, days: 61, people: 1, seasons: ['winter'], activities: ['ski'], needless: [] });
    expect(sanitizePackingContext(null)).toBeNull();
  });

  it('rando-bivouac : le type du voyage suffit, et le matériel commun suit le nombre de personnes', () => {
    const context = packingContext({ startDate: '2027-07-01', endDate: '2027-07-05', tripType: 'trek', people: 6 })!;
    expect(context.activities).toEqual(['nature', 'camping']);
    const trek = adaptTemplateItems(getTemplate('packing-trek')!, context);
    expect(has(trek, 'Sac de couchage')).toBe(true);
    expect(trek.filter((item) => /sac de couchage/i.test(item.label))).toHaveLength(1);
    const group = adaptTemplateItems(getTemplate('packing-group')!, context);
    expect([qty(group, 'Tentes'), qty(group, 'Réchauds'), qty(group, 'Trousse de secours du groupe')]).toEqual([3, 2, 1]);
    // Le matériel commun ne reçoit ni la saison ni les affaires perso.
    expect(has(group, 'Crème solaire')).toBe(false);
    const todo = adaptTemplateItems(getTemplate('todo-preparation')!, context);
    expect(has(todo, 'Vérifier où le bivouac et le feu sont autorisés')).toBe(true);
  });

  it('12 amis à Split, concerts et visites : valise et préparatifs adaptés', () => {
    const context = packingContext({
      startDate: '2027-07-08',
      endDate: '2027-07-14',
      countries: ['HR'],
      tripType: 'city',
      people: 12,
      themes: ['history'],
      events: [{ type: 'activity', title: 'Ultra Europe', show: true }],
    })!;
    expect(context.activities).toEqual(['festival', 'culture']);
    const bag = adaptTemplateItems(city, context);
    for (const label of ['Bouchons d’oreilles', 'Poncho de pluie', 'Billets ou bracelet du festival', 'Tenue couvrant épaules et genoux (lieux religieux)'])
      expect(has(bag, label)).toBe(true);
    expect(bag.filter((item) => /batterie/i.test(item.label))).toHaveLength(1);
    const todo = adaptTemplateItems(getTemplate('todo-preparation')!, context);
    expect(has(todo, 'Réserver les restaurants à l’avance (grand groupe)')).toBe(true);
    expect(has(todo, 'Convenir d’un point de rendez-vous si on se perd')).toBe(true);
    // « Jour du départ » ne change pas.
    const departure = getTemplate('todo-departure')!;
    expect(adaptTemplateItems(departure, context)).toHaveLength(departure.items.length);
    const group = adaptTemplateItems(getTemplate('packing-group')!, context);
    expect(qty(group, 'Multiprises')).toBe(3);
  });
});

describe('mobilité réduite', () => {
  it('sa valise porte la carte (CMI), et n’est proposée qu’à qui l’a cochée', () => {
    const model = getTemplate('packing-reduced')!;
    const items = adaptPackingItems(model.items, ctx({}));
    expect(items.some((item) => /CMI/.test(item.label))).toBe(true);
    expect(model.companion).toBe('reduced');
    expect(templatesFor('packing', null).some((one) => one.companion === 'reduced')).toBe(false);
    expect(templatesFor('packing', null, ['reduced']).some((one) => one.companion === 'reduced')).toBe(true);
  });
});

describe('road trip', () => {
  it('ajoute de quoi rouler, seulement pour un voyage à plusieurs étapes', () => {
    const base = { startDate: '2027-07-10', endDate: '2027-07-19' } as const;
    expect(packingContext({ ...base, roadTrip: true })?.activities).toContain('roadTrip');
    expect(packingContext(base)?.activities).not.toContain('roadTrip');
  });
});

describe('une liste courte et juste', () => {
  const january = { startDate: '2027-01-15', endDate: '2027-01-19', tripType: 'city', countries: ['FR'], latitudes: [45.9] } as const;
  const labels = (input: Parameters<typeof packingContext>[0], key = 'packing-city') => adaptTemplateItems(getTemplate(key)!, packingContext(input)).map((item) => item.label);

  it('Annecy en janvier, en voiture, chez la tante : moins de trente choses, rien d’un autre voyage', () => {
    const list = labels({ ...january, themes: ['nature', 'snow', 'monuments', 'beaches'], noTicket: true, noBooking: true });
    expect(list.length).toBeLessThan(30);
    expect(list.join(' | ')).not.toMatch(/moustique|Adaptateur|européenne|Billets \(|Réservation|solaire$|Tongs|Maillot|épaules|Lunettes de soleil/);
    expect(list).toEqual(expect.arrayContaining(['Manteau chaud', 'Masque de ski', 'Pantalon de ski ou imperméable']));
    // En train et en location : le billet et la réservation reviennent.
    expect(labels(january)).toEqual(expect.arrayContaining(['Billets (avion, train)', 'Réservation de l’hébergement']));
    expect(labels(january).length).toBeLessThanOrEqual(25);
  });

  it('Londres : adaptateur et carte européenne ; Lisbonne : notre prise y entre', () => {
    expect(labels({ ...january, countries: ['GB'], latitudes: [51.5] })).toEqual(expect.arrayContaining(['Adaptateur de prise', 'Carte européenne d’assurance maladie']));
    const lisbon = labels({ ...january, countries: ['PT'], latitudes: [38.7] });
    expect(lisbon).toContain('Carte européenne d’assurance maladie');
    expect(lisbon).not.toContain('Adaptateur de prise');
  });

  it('pays inconnu : on ne retire rien', () => {
    expect(labels({ startDate: '2027-01-15', endDate: '2027-01-19' })).toEqual(expect.arrayContaining(['Adaptateur de prise', 'Carte européenne d’assurance maladie']));
  });

  it('un goût hors saison ne compte pas, une étape du programme si', () => {
    const theme = packingContext({ ...january, themes: ['beaches', 'water'] })!;
    expect(theme.activities).toEqual([]);
    expect(packingContext({ ...january, events: [{ type: 'activity', title: 'Baptême de plongée' }] })!.activities).toEqual(['water']);
    expect(packingContext({ startDate: '2027-07-10', endDate: '2027-07-14', themes: ['beaches', 'snow'] })!.activities).toEqual(['beach']);
  });

  it('préparatifs en France, en voiture, chez des proches : rien sur les papiers, la banque ou le vol', () => {
    const list = labels({ ...january, noTicket: true, noBooking: true }, 'todo-preparation');
    expect(list).toEqual(['Télécharger les cartes hors ligne', 'Faire garder les animaux et arroser les plantes', 'Partager l’itinéraire avec un proche']);
    expect(labels({ ...january, noTicket: true }, 'todo-preparation')).toContain('Télécharger billets et réservations dans l’app');
  });

  it('à la journée : ni pyjama, ni trousse de toilette, ni hébergement', () => {
    const list = labels({ ...january, endDate: january.startDate }).join(' | ');
    expect(list).not.toMatch(/Pyjama|Brosse|hébergement/);
    expect(list).toContain('Billets (avion, train)');
  });

  it('road trip : les papiers de la voiture, sans les confondre avec la carte d’assurance maladie', () => {
    const list = labels({ startDate: '2027-07-10', endDate: '2027-07-19', countries: ['PT'], latitudes: [38.7, 37.1], roadTrip: true });
    expect(list).toEqual(expect.arrayContaining(['Papiers du véhicule et assurance', 'Carte européenne d’assurance maladie', 'Maillot de bain', 'Crème solaire']));
    expect(list.filter((label) => /gourde/i.test(label))).toHaveLength(1);
  });

  it('le contexte envoyé garde seulement des besoins connus', () => {
    expect(sanitizePackingContext(ctx({ needless: ['adapter', 'x' as never] }))!.needless).toEqual(['adapter']);
  });
});

const COMPANION_KEYS = ['baby', 'child', 'teen', 'dog', 'cat', 'rabbit', 'rodent', 'bird', 'pet'].map((one) => `packing-${one}`);

describe('valises des enfants et des animaux', () => {
  it('« autre » animal : une valise vide, à compléter, jamais proposée d’office', () => {
    const other = getTemplate('packing-other')!;
    expect(adaptTemplateItems(other, null)).toEqual([]);
    expect(keys()).not.toContain('packing-other');
    expect(keys(['other'])).toContain('packing-other');
  });

  const keys = (companions?: Parameters<typeof templatesFor>[2]) => templatesFor('packing', 'beach', companions).map((template) => template.key);

  it('proposées seulement à qui a dit voyager avec eux, juste après le modèle conseillé', () => {
    for (const key of COMPANION_KEYS) expect(keys()).not.toContain(key);
    expect(keys(['baby'])).toContain('packing-baby');
    expect(keys(['baby'])).not.toContain('packing-child');
    expect(keys(['baby', 'child', 'dog', 'cat']).slice(0, 5)).toEqual(['packing-beach', 'packing-baby', 'packing-child', 'packing-dog', 'packing-cat']);
    // Jamais parmi les to-do.
    expect(templatesFor('todo', 'beach', ['baby', 'child', 'dog', 'cat']).some((template) => template.companion)).toBe(false);
  });

  it('listes courtes, distinctes, dans les catégories existantes (aucune nouvelle catégorie en base)', () => {
    for (const key of COMPANION_KEYS) {
      const template = getTemplate(key)!;
      expect(template.items.length).toBeGreaterThanOrEqual(8);
      expect(template.items.length).toBeLessThanOrEqual(15);
      for (const item of template.items) expect(CATEGORY_ORDER).toContain(item.category);
      expect(new Set(template.items.map((item) => item.label)).size).toBe(template.items.length);
    }
    expect(getTemplate('packing-baby')!.title).not.toBe(getTemplate('packing-child')!.title);
  });

  it('papiers : rien n’est affirmé, tout est « à vérifier »', () => {
    for (const key of COMPANION_KEYS) {
      const papers = getTemplate(key)!.items.filter((item) => item.category === 'documents').map((item) => item.label);
      expect(papers.some((label) => /à vérifier selon le pays/.test(label))).toBe(true);
      // Aucune règle écrite (obligatoire, âge, délai…).
      for (const item of getTemplate(key)!.items) expect(item.label).not.toMatch(/obligatoire|interdit|\d+ (mois|ans|jours|semaines)/i);
    }
  });

  it('suivent la durée et la saison, sans les ajouts d’adulte (sorties, grands groupes)', () => {
    const template = getTemplate('packing-baby')!;
    const context = packingContext({ startDate: '2027-01-10', endDate: '2027-01-13', themes: ['nightlife', 'snow', 'thrills'], people: 9 })!;
    const items = adaptTemplateItems(template, context);
    expect(items.map((item) => item.label)).toEqual([...template.items.map((item) => item.label), 'Combinaison chaude, bonnet et moufles']);
    const july = adaptTemplateItems(getTemplate('packing-child')!, packingContext({ startDate: '2027-07-10', endDate: '2027-07-13' }), 2);
    expect(july.at(-1)).toMatchObject({ label: 'Casquette, maillot de bain et crème solaire', quantity: 2 });
    // 4 jours : 4 bodys, pas 8.
    expect(items.find((item) => item.label === 'Bodys et pyjamas')?.quantity).toBe(4);
    expect(activitiesUsedBy(template, context)).toEqual([]);
    // Le goût « Sensations fortes » ajoute la tenue de sport à la valise de la personne.
    expect(context.activities).toContain('sport');
  });

  it('deux bébés : ce qui se compte par bébé double, ce qui est unique non', () => {
    const template = getTemplate('packing-baby')!;
    const context = packingContext({ startDate: '2027-05-03', endDate: '2027-05-06' })!;
    const items = adaptTemplateItems(template, context, 2);
    const quantity = (label: string) => items.find((item) => item.label.startsWith(label))?.quantity;
    expect(quantity('Bodys')).toBe(8);
    expect(quantity('Paquets de couches')).toBe(2);
    expect(quantity('Lit de voyage')).toBe(2);
    expect(quantity('Carnet de santé')).toBe(1);
    expect(quantity('Matelas à langer')).toBe(1);
    // Sans dates, le modèle se multiplie aussi.
    expect(adaptTemplateItems(template, null, 2).find((item) => item.label.startsWith('Bodys'))?.quantity).toBe(16);
  });

  it('chien et chat : deux listes différentes', () => {
    const labels = (key: string) => getTemplate(key)!.items.map((item) => item.label).join('|');
    expect(labels('packing-dog')).toMatch(/Laisse.*Sacs à déjections/);
    expect(labels('packing-dog')).not.toMatch(/litière/i);
    expect(labels('packing-cat')).toMatch(/Caisse de transport.*litière/i);
    expect(labels('packing-cat')).not.toMatch(/Laisse/);
    const two = adaptTemplateItems(getTemplate('packing-dog')!, null, 2);
    expect(two.find((item) => item.label === 'Laisse')?.quantity).toBe(2);
    expect(two.find((item) => item.label === 'Sacs à déjections')?.quantity).toBe(1);
  });
});
