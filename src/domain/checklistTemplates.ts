/**
 * Modèles de listes selon le type de voyage. Ce sont des contenus de départ :
 * une fois la liste créée, l'utilisateur ajoute, retire et renomme librement.
 */
import type { ChecklistCategory, ChecklistKind, TripType } from './types';

export interface TemplateItem {
  label: string;
  category: ChecklistCategory;
  /** Quantité par défaut (voyage d'environ une semaine, ou dates inconnues). */
  quantity?: number;
  /**
   * Quantité qui suit la durée du voyage : une pièce tous les `per` jours, jamais plus de `max`
   * (au-delà, on compte sur une lessive). Voir `adaptPackingItems` (src/domain/packingPlan.ts).
   */
  per?: number;
  max?: number;
  /** Matériel commun : une pièce pour `perPeople` personnes du voyage. */
  perPeople?: number;
}

export interface ChecklistTemplate {
  key: string;
  kind: ChecklistKind;
  /** `null` = modèle générique, valable pour tous les voyages. */
  tripType: TripType | null;
  title: string;
  description: string;
  /** `group` : matériel commun à répartir (quantités selon le nombre de personnes). Absent : liste perso. */
  audience?: 'group';
  /**
   * Valise d'un compagnon de voyage (bébé, enfant, animal) : proposée seulement à qui a dit voyager avec lui
   * (`templatesFor`). Quantités selon la durée, sans les ajouts « saison » et « activités » d'un adulte.
   */
  companion?: 'baby' | 'child' | 'pet';
  items: TemplateItem[];
}

/** Ordre d'affichage des catégories dans une liste. */
export const CATEGORY_ORDER: ChecklistCategory[] = [
  'documents',
  'clothes',
  'toiletries',
  'health',
  'electronics',
  'gear',
  'tasks',
  'misc',
];

/** Une ligne : texte seul, [texte, quantité], ou [texte, quantité, une tous les N jours, maximum]. */
type Entry = string | [string, number] | [string, number, number, number];

function of(category: ChecklistCategory, labels: Entry[]): TemplateItem[] {
  return labels.map((entry) => {
    if (typeof entry === 'string') return { label: entry, category };
    const [label, quantity, per, max] = entry;
    return per === undefined ? { label, category, quantity } : { label, category, quantity, per, max };
  });
}

const DOCUMENTS = of('documents', [
  'Carte d’identité ou passeport',
  'Billets (avion, train)',
  'Réservation de l’hébergement',
  'Carte bancaire',
  'Carte européenne d’assurance maladie',
  'Un peu d’espèces',
]);

const TOILETRIES = of('toiletries', [
  'Brosse à dents et dentifrice',
  'Déodorant',
  'Shampoing et gel douche',
  'Brosse ou peigne',
  'Rasoir',
]);

const ELECTRONICS = of('electronics', [
  'Téléphone',
  'Chargeur de téléphone',
  'Batterie externe',
  'Écouteurs',
]);

const HEALTH = of('health', ['Médicaments personnels', 'Pansements', 'Antidouleur']);

export const CHECKLIST_TEMPLATES: ChecklistTemplate[] = [
  {
    key: 'packing-beach',
    kind: 'packing',
    tripType: 'beach',
    title: 'Valise plage',
    description: 'Soleil, sable et baignade.',
    items: [
      ...DOCUMENTS,
      ...of('clothes', [
        ['Maillots de bain', 2, 3, 3],
        ['T-shirts', 5, 1, 7],
        ['Shorts', 3, 3, 3],
        'Robe ou tenue légère pour le soir',
        ['Sous-vêtements', 7, 1, 8],
        'Pull léger pour le soir',
        'Tongs ou sandales',
        'Chaussures confortables',
        'Chapeau ou casquette',
        'Paréo',
      ]),
      ...TOILETRIES,
      ...of('toiletries', ['Crème solaire', 'Après-soleil', 'Baume à lèvres']),
      ...HEALTH,
      ...of('health', ['Anti-moustiques']),
      ...ELECTRONICS,
      ...of('gear', [
        'Lunettes de soleil',
        'Serviette de plage',
        'Sac de plage',
        'Masque et tuba',
        'Gourde',
        'Livre ou liseuse',
        'Pochette étanche pour le téléphone',
      ]),
    ],
  },
  {
    key: 'packing-boat',
    kind: 'packing',
    tripType: 'boat',
    title: 'Valise bateau',
    description: 'Croisière, voilier ou ferry : léger, souple et étanche.',
    items: [
      ...DOCUMENTS,
      ...of('clothes', [
        ['Maillots de bain', 2, 3, 3],
        ['T-shirts', 5, 1, 7],
        ['Shorts', 3, 3, 3],
        ['Sous-vêtements', 7, 1, 8],
        'Coupe-vent imperméable',
        'Pull chaud pour le soir',
        'Chaussures de pont (semelle claire, qui ne glisse pas)',
        'Sandales',
        'Casquette ou chapeau qui tient au vent',
      ]),
      ...TOILETRIES,
      ...of('toiletries', ['Crème solaire', 'Après-soleil', 'Baume à lèvres']),
      ...HEALTH,
      ...of('health', ['Contre le mal de mer (demander conseil au pharmacien)']),
      ...ELECTRONICS,
      ...of('gear', [
        'Sac souple plutôt qu’une valise rigide',
        'Sac étanche',
        'Pochette étanche pour le téléphone',
        'Lunettes de soleil avec cordon',
        'Serviette',
        'Masque et tuba',
        'Lampe frontale',
        'Gourde',
      ]),
    ],
  },
  {
    key: 'packing-ski',
    kind: 'packing',
    tripType: 'ski',
    title: 'Valise ski',
    description: 'Tout pour la neige et les pistes.',
    items: [
      ...DOCUMENTS,
      ...of('documents', ['Forfait de ski ou confirmation', 'Assurance ski (carte ou attestation)']),
      ...of('clothes', [
        'Veste de ski',
        'Pantalon de ski',
        ['Sous-vêtements thermiques', 2, 3, 3],
        ['Polaires ou pulls chauds', 2, 3, 3],
        ['Chaussettes de ski', 4, 2, 4],
        ['Sous-vêtements', 7, 1, 8],
        'Bonnet',
        'Gants ou moufles',
        'Tour de cou',
        'Après-ski ou chaussures chaudes',
        'Tenue confortable pour le chalet',
        'Maillot de bain (spa)',
      ]),
      ...TOILETRIES,
      ...of('toiletries', ['Crème solaire montagne', 'Stick à lèvres', 'Crème hydratante']),
      ...HEALTH,
      ...ELECTRONICS,
      ...of('gear', [
        'Masque de ski',
        'Lunettes de soleil',
        'Casque',
        'Skis ou snowboard (ou bon de location)',
        'Chaussures de ski',
        'Sac à dos',
        'Chaufferettes',
        'Gourde ou thermos',
      ]),
    ],
  },
  {
    key: 'packing-trek',
    kind: 'packing',
    tripType: 'trek',
    title: 'Sac rando-bivouac',
    description: 'Marcher plusieurs jours et dormir dehors, léger.',
    items: [
      ...of('documents', [
        'Carte d’identité',
        'Carte bancaire',
        'Un peu d’espèces',
        'Carte européenne d’assurance maladie',
        'Carte papier ou carte hors ligne téléchargée',
      ]),
      ...of('clothes', [
        ['T-shirts respirants', 2, 2, 3],
        'Pantalon de randonnée',
        'Short',
        'Polaire',
        'Veste imperméable',
        'Doudoune légère pour le soir',
        ['Sous-vêtements', 4, 1, 6],
        ['Chaussettes de randonnée', 3, 2, 4],
        'Bonnet et gants légers',
        'Chaussures de randonnée déjà portées',
        'Sandales légères pour le camp',
        'Casquette',
      ]),
      ...of('toiletries', [
        'Brosse à dents et dentifrice',
        'Savon biodégradable',
        'Crème solaire',
        'Baume à lèvres',
        'Papier toilette et sachets',
        'Petite serviette microfibre',
      ]),
      ...of('health', [
        'Trousse de secours (pansements, désinfectant)',
        'Pansements anti-ampoules',
        'Médicaments personnels',
        'Couverture de survie',
      ]),
      ...of('electronics', ['Téléphone', 'Batterie externe', 'Câble de charge']),
      ...of('gear', [
        'Sac à dos de randonnée',
        'Tente (ou une place dans celle d’un autre)',
        'Sac de couchage',
        'Matelas de sol',
        'Lampe frontale et piles',
        'Gourdes ou poche à eau',
        'Pastilles ou filtre à eau',
        'Couteau multifonction',
        'Briquet',
        'Gamelle et couverts',
        'Repas et en-cas pour la marche',
        'Bâtons de marche',
        'Housse de pluie pour le sac',
        'Sacs poubelle',
        'Sifflet',
      ]),
    ],
  },
  {
    key: 'packing-city',
    kind: 'packing',
    tripType: 'city',
    title: 'Valise city-trip',
    description: 'Léger et pratique pour marcher toute la journée.',
    items: [
      ...DOCUMENTS,
      ...of('documents', ['Billets de musées ou de visites réservés']),
      ...of('clothes', [
        ['T-shirts ou hauts', 4, 1, 7],
        ['Pantalons ou jupes', 2, 3, 3],
        'Tenue pour le restaurant',
        ['Sous-vêtements', 5, 1, 8],
        ['Chaussettes', 5, 1, 8],
        'Veste ou imperméable',
        'Chaussures de marche confortables',
        'Pull ou gilet',
        'Pyjama',
      ]),
      ...TOILETRIES,
      ...HEALTH,
      ...of('health', ['Pansements anti-ampoules']),
      ...ELECTRONICS,
      ...of('electronics', ['Adaptateur de prise']),
      ...of('gear', [
        'Sac à dos ou sac bandoulière',
        'Parapluie pliant',
        'Gourde',
        'Lunettes de soleil',
        'Guide ou plan hors ligne',
      ]),
    ],
  },
  {
    key: 'packing-weekend',
    kind: 'packing',
    tripType: 'weekend',
    title: 'Sac week-end',
    description: 'L’essentiel pour deux ou trois jours.',
    items: [
      ...of('documents', ['Carte d’identité', 'Billets (train, avion)', 'Carte bancaire', 'Réservation de l’hébergement']),
      ...of('clothes', [
        ['T-shirts ou hauts', 2, 1, 7],
        'Pantalon',
        ['Sous-vêtements', 3, 1, 8],
        ['Chaussettes', 3, 1, 8],
        'Pull ou veste',
        'Pyjama',
        'Chaussures confortables',
      ]),
      ...TOILETRIES,
      ...of('health', ['Médicaments personnels']),
      ...of('electronics', ['Téléphone', 'Chargeur de téléphone', 'Écouteurs']),
      ...of('gear', ['Gourde', 'Lunettes de soleil', 'Livre ou liseuse']),
    ],
  },
  {
    key: 'packing-essentials',
    kind: 'packing',
    tripType: null,
    title: 'Les indispensables',
    description: 'La base à ne jamais oublier, quel que soit le voyage.',
    items: [
      ...DOCUMENTS,
      ...of('clothes', [
        ['Hauts', 4, 1, 7],
        ['Bas', 2, 3, 3],
        ['Sous-vêtements', 5, 1, 8],
        ['Chaussettes', 5, 1, 8],
        'Veste',
        'Pyjama',
        'Chaussures confortables',
      ]),
      ...TOILETRIES,
      ...HEALTH,
      ...ELECTRONICS,
      ...of('gear', ['Gourde', 'Lunettes de soleil', 'Sac à dos']),
    ],
  },
  // Bébé, enfant, animal : listes de bon sens, sans marque ni conseil médical. Papiers : rien n'est affirmé
  // (les règles changent selon le pays et le transporteur), ce sont des vérifications à faire.
  {
    key: 'packing-baby',
    kind: 'packing',
    tripType: null,
    companion: 'baby',
    title: 'Valise de bébé',
    description: 'Couches, repas, sommeil, sorties.',
    items: [
      ...of('documents', ['Papiers du bébé (à vérifier selon le pays et la compagnie)', 'Carnet de santé']),
      ...of('clothes', [['Bodys et pyjamas', 8, 1, 10], ['Tenues de rechange', 6, 1, 8], 'Gigoteuse ou turbulette']),
      ...of('toiletries', ['Couches', 'Lingettes ou coton', 'Matelas à langer de voyage']),
      ...of('gear', ['Poussette ou porte-bébé', 'Lit de voyage (si le logement n’en prête pas)', 'Siège auto (si trajets en voiture)']),
      ...of('misc', ['Biberons, lait ou repas habituels', 'Doudou et tétine', 'Quelques jouets']),
    ],
  },
  {
    key: 'packing-child',
    kind: 'packing',
    tripType: null,
    companion: 'child',
    title: 'Valise d’enfant',
    description: 'Vêtements, doudou, de quoi s’occuper.',
    items: [
      ...of('documents', ['Papiers de l’enfant (à vérifier selon le pays et la compagnie)', 'Carnet de santé']),
      ...of('clothes', [['T-shirts', 6, 1, 8], ['Sous-vêtements et chaussettes', 7, 1, 10], ['Pantalons ou shorts', 3, 3, 4], 'Pyjama', 'Pull ou gilet']),
      ...of('toiletries', ['Brosse à dents et dentifrice']),
      ...of('gear', ['Siège auto ou rehausseur (si trajets en voiture)', 'Gourde']),
      ...of('misc', ['Doudou', 'Livres, jeux et crayons pour le trajet', 'Encas']),
    ],
  },
  {
    key: 'packing-pet',
    kind: 'packing',
    tripType: null,
    companion: 'pet',
    title: 'Animal de compagnie',
    description: 'Papiers, repas, promenade, couchage.',
    items: [
      ...of('documents', [
        'Papiers de l’animal : passeport, vaccins, puce (règles à vérifier selon le pays et le transporteur)',
        'Accord du logement pour l’animal',
        'Coordonnées de son vétérinaire',
      ]),
      ...of('health', ['Ses traitements habituels, s’il en a']),
      ...of('gear', ['Laisse et collier ou harnais', 'Médaille avec votre numéro', 'Caisse ou sac de transport', 'Gamelles (eau et nourriture)', 'Couchage ou couverture']),
      ...of('misc', ['Nourriture habituelle pour la durée du séjour', 'Sacs à déjections ou litière', 'Jouet']),
    ],
  },
  {
    key: 'packing-group',
    kind: 'packing',
    tripType: null,
    audience: 'group',
    title: 'Matériel commun',
    description: 'À partager dans le groupe : qui apporte quoi ?',
    items: [
      { label: 'Trousse de secours du groupe', category: 'health', perPeople: 6 },
      { label: 'Multiprises', category: 'electronics', perPeople: 4 },
      { label: 'Enceinte', category: 'electronics', quantity: 1 },
      { label: 'Jeux de cartes ou jeux de société', category: 'misc', quantity: 1 },
      { label: 'Sacs poubelle', category: 'misc', quantity: 1 },
      { label: 'Torchons et liquide vaisselle', category: 'misc', quantity: 1 },
    ],
  },
  {
    key: 'todo-preparation',
    kind: 'todo',
    tripType: null,
    title: 'Préparatifs avant le départ',
    description: 'À faire dans les semaines qui précèdent.',
    items: of('tasks', [
      'Vérifier la validité du passeport ou de la carte d’identité',
      'Vérifier si un visa ou une autorisation est nécessaire',
      'Réserver les transports',
      'Réserver l’hébergement',
      'Souscrire ou vérifier l’assurance voyage',
      'Demander la carte européenne d’assurance maladie',
      'Prévenir la banque du voyage à l’étranger',
      'Vérifier le forfait téléphonique à l’étranger',
      'Réserver le trajet vers l’aéroport ou la gare',
      'Télécharger les cartes hors ligne',
      'Télécharger billets et réservations dans l’app',
      'Faire garder les animaux et arroser les plantes',
      'Faire l’enregistrement en ligne',
      'Préparer une copie des papiers importants',
      'Partager l’itinéraire avec un proche',
    ]),
  },
  {
    key: 'todo-departure',
    kind: 'todo',
    tripType: null,
    title: 'Jour du départ',
    description: 'Les derniers gestes avant de fermer la porte.',
    items: of('tasks', [
      'Vider le réfrigérateur et sortir les poubelles',
      'Fermer les fenêtres et les volets',
      'Débrancher les appareils inutiles',
      'Régler le chauffage',
      'Charger le téléphone et la batterie externe',
      'Vérifier papiers, billets et carte bancaire',
      'Prendre les clés',
      'Vérifier l’heure et le quai ou le terminal de départ',
      'Fermer la porte à clé',
    ]),
  },
];

export function getTemplate(key: string): ChecklistTemplate | undefined {
  return CHECKLIST_TEMPLATES.find((template) => template.key === key);
}

/**
 * Modèles à proposer pour un type de liste : d'abord ceux du type de voyage,
 * puis les génériques, puis les autres (on peut partir au ski avec la liste plage).
 */
export function templatesFor(
  kind: ChecklistKind,
  tripType: TripType | null,
  /** Bébé, enfant, animal du voyage : leurs valises ne sont proposées qu'à qui en a parlé, juste après le modèle conseillé. */
  companions: readonly NonNullable<ChecklistTemplate['companion']>[] = [],
): ChecklistTemplate[] {
  const rank = (template: ChecklistTemplate): number =>
    template.companion ? 0.5 : template.tripType !== null && template.tripType === tripType ? 0 : template.tripType === null ? 1 : 2;
  return CHECKLIST_TEMPLATES.filter((template) => template.kind === kind && (!template.companion || companions.includes(template.companion)))
    .map((template, index) => ({ template, index }))
    .sort((a, b) => rank(a.template) - rank(b.template) || a.index - b.index)
    .map((entry) => entry.template);
}
