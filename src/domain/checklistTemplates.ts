/**
 * Modèles de listes selon le type de voyage. Ce sont des contenus de départ :
 * une fois la liste créée, l'utilisateur ajoute, retire et renomme librement.
 */
import type { Kid, Pet } from './companions';
import type { PackingNeed } from './packingNeeds';
import { TRAIL_TEMPLATES } from './trailTemplates';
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
  /** Valise d'un compagnon : à multiplier par leur nombre (bébés, chiens…). Absent : une seule suffit. */
  each?: true;
  /** Matériel commun : une pièce pour `perPeople` personnes du voyage. */
  perPeople?: number;
  /** Ligne gardée si le voyage demande AU MOINS une de ces choses (`packingNeeds.ts`) ; dans le doute, elle reste. */
  when?: readonly PackingNeed[];
}

/** `reduced` : personne à mobilité réduite (PMR), de tout âge. `pet` : « Animal » coché dans une ancienne version, sans dire lequel (voir `CompanionCounts.unknownPet`). */
export type TemplateCompanion = Kid | Pet | 'pet' | 'reduced';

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
   * Valise d'un compagnon de voyage (bébé, enfant, adolescent, animal) : proposée seulement à qui a dit voyager avec lui
   * (`templatesFor`). Quantités selon la durée, sans les ajouts « saison » et « activités » d'un adulte.
   */
  companion?: TemplateCompanion;
  /** Liste complète (rando, ski de randonnée) : quantités selon la durée, mais aucun ajout de saison ni d'activité. */
  asIs?: true;
  items: TemplateItem[];
}

/** Marque des lignes « une par compagnon ». */
const each = (items: TemplateItem[]): TemplateItem[] => items.map((item) => ({ ...item, each: true }));

/** Marque des lignes qui dépendent du voyage. */
const when = (needs: PackingNeed | PackingNeed[], items: TemplateItem[]): TemplateItem[] => items.map((item) => ({ ...item, when: [needs].flat() }));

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

// Listes courtes (retour des testeurs, 30/12 : « j'attendais une vingtaine de lignes ») : ce qui se prend ensemble tient sur une ligne.
const DOCUMENTS = [
  ...of('documents', ['Carte d’identité ou passeport']),
  ...when('tickets', of('documents', ['Billets (avion, train)'])),
  ...when('booking', of('documents', ['Réservation de l’hébergement'])),
  ...of('documents', ['Carte bancaire et un peu d’espèces']),
  ...when('healthCard', of('documents', ['Carte européenne d’assurance maladie'])),
];

const TOILETRIES = when('night', of('toiletries', ['Brosse à dents et dentifrice', 'Shampoing, gel douche et déodorant', 'Brosse ou peigne, rasoir']));

const PYJAMAS = when('night', of('clothes', ['Pyjama']));

const ELECTRONICS = [...of('electronics', ['Téléphone et chargeur', 'Batterie externe', 'Écouteurs']), ...when('adapter', of('electronics', ['Adaptateur de prise']))];

const HEALTH = of('health', ['Médicaments personnels', 'Pansements et antidouleur']);

const SUNNY_GEAR = when('sun', of('gear', ['Gourde', 'Lunettes de soleil']));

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
      ...when('mosquitoes', of('health', ['Anti-moustiques'])),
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
      ...of('documents', ['Carte d’identité', 'Carte bancaire et un peu d’espèces']),
      ...when('healthCard', of('documents', ['Carte européenne d’assurance maladie'])),
      ...of('documents', ['Carte papier ou carte hors ligne téléchargée']),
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
      ...of('clothes', [
        ['T-shirts ou hauts', 4, 1, 7],
        ['Pantalons ou jupes', 2, 3, 3],
        ['Sous-vêtements', 5, 1, 8],
        ['Chaussettes', 5, 1, 8],
        'Pull ou gilet',
        'Veste ou imperméable',
        'Chaussures de marche confortables',
      ]),
      ...PYJAMAS,
      ...TOILETRIES,
      ...HEALTH,
      ...ELECTRONICS,
      ...of('gear', ['Sac à dos ou sac bandoulière', 'Parapluie pliant']),
      ...SUNNY_GEAR,
    ],
  },
  {
    key: 'packing-weekend',
    kind: 'packing',
    tripType: 'weekend',
    title: 'Sac week-end',
    description: 'L’essentiel pour deux ou trois jours.',
    items: [
      ...DOCUMENTS,
      ...of('clothes', [
        ['T-shirts ou hauts', 2, 1, 7],
        'Pantalon',
        ['Sous-vêtements', 3, 1, 8],
        ['Chaussettes', 3, 1, 8],
        'Pull ou veste',
        'Chaussures confortables',
      ]),
      ...PYJAMAS,
      ...TOILETRIES,
      ...of('health', ['Médicaments personnels']),
      ...of('electronics', ['Téléphone et chargeur', 'Écouteurs']),
      ...when('adapter', of('electronics', ['Adaptateur de prise'])),
      ...SUNNY_GEAR,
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
        'Chaussures confortables',
      ]),
      ...PYJAMAS,
      ...TOILETRIES,
      ...HEALTH,
      ...ELECTRONICS,
      ...of('gear', ['Sac à dos']),
      ...SUNNY_GEAR,
    ],
  },
  // Enfants et animaux : listes de bon sens, sans marque ni conseil médical. Papiers : rien n'est affirmé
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
      ...each(of('clothes', [['Bodys et pyjamas', 8, 1, 10], ['Tenues de rechange', 6, 1, 8], 'Gigoteuse ou turbulette'])),
      ...each(of('toiletries', [['Paquets de couches', 2, 5, 4]])),
      ...of('toiletries', ['Lingettes ou coton', 'Matelas à langer de voyage']),
      ...of('health', ['Thermomètre et médicaments habituels']),
      ...each(of('gear', ['Poussette ou porte-bébé', 'Lit de voyage (si le logement n’en prête pas)', 'Siège auto (si trajets en voiture)'])),
      ...each(of('misc', ['Doudou et tétine'])),
      ...of('misc', ['Biberons, lait ou repas habituels', 'Quelques jouets']),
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
      ...each(of('clothes', [['T-shirts', 6, 1, 8], ['Sous-vêtements et chaussettes', 7, 1, 10], ['Pantalons ou shorts', 3, 3, 4], 'Pyjama', 'Pull ou gilet'])),
      ...each(of('toiletries', ['Brosse à dents'])),
      ...of('toiletries', ['Dentifrice']),
      ...of('health', ['Thermomètre et médicaments habituels']),
      ...each(of('gear', ['Siège auto ou rehausseur (si trajets en voiture)', 'Gourde'])),
      ...each(of('misc', ['Doudou'])),
      ...of('misc', ['Livres, jeux et crayons pour le trajet', 'Encas']),
    ],
  },
  {
    key: 'packing-teen',
    kind: 'packing',
    tripType: null,
    companion: 'teen',
    title: 'Valise d’ado',
    description: 'Vêtements, toilette, chargeur, écouteurs.',
    items: [
      ...of('documents', ['Papiers de l’ado (à vérifier selon le pays et la compagnie)']),
      ...each(of('clothes', [['T-shirts', 6, 1, 8], ['Sous-vêtements et chaussettes', 7, 1, 10], ['Pantalons ou shorts', 3, 3, 4], 'Pull ou sweat', 'Pyjama', 'Baskets'])),
      ...each(of('toiletries', ['Trousse de toilette'])),
      ...each(of('electronics', ['Téléphone et chargeur', 'Écouteurs'])),
      ...each(of('gear', ['Gourde'])),
      ...of('misc', ['Livre ou jeu pour le trajet', 'Encas']),
    ],
  },
  {
    key: 'packing-reduced',
    kind: 'packing',
    tripType: null,
    companion: 'reduced',
    title: 'Mobilité : matériel et papiers',
    description: 'Aides, papiers, traitements, assistance.',
    items: [
      ...each(of('documents', ['Carte mobilité inclusion (CMI) ou carte équivalente'])),
      ...of('documents', ['Ordonnances en cours']),
      ...when('tickets', of('documents', ['Confirmation de l’assistance réservée (gare, aéroport, port)', 'Fiche du fauteuil : dimensions, poids, type de batterie'])),
      ...of('health', ['Traitements habituels, gardés avec soi']),
      ...each(of('gear', ['Aide habituelle : fauteuil, canne, béquilles ou déambulateur', 'Coussin ou protections habituels'])),
      ...of('gear', ['De quoi réparer le fauteuil : outils, pompe, chambre à air', 'Étiquette avec votre numéro sur chaque matériel']),
      ...of('electronics', ['Chargeur du fauteuil ou du scooter (si électrique)']),
      ...each(of('misc', ['Protection contre la pluie'])),
    ],
  },
  {
    key: 'packing-dog',
    kind: 'packing',
    tripType: null,
    companion: 'dog',
    title: 'Valise du chien',
    description: 'Papiers, repas, balades, couchage.',
    items: [
      ...of('documents', [
        'Papiers du chien : passeport, vaccins, puce (règles à vérifier selon le pays et le transporteur)',
        'Accord du logement pour le chien',
        'Coordonnées du vétérinaire',
      ]),
      ...when('tickets', of('documents', ['Son billet, sa muselière ou son sac de transport (à voir avec le transporteur)'])),
      ...of('health', ['Traitements habituels, s’il y en a']),
      ...each(of('gear', ['Laisse', 'Collier ou harnais', 'Médaille avec votre numéro', 'Gamelle', 'Panier ou couverture'])),
      ...of('misc', ['Croquettes ou pâtée pour le séjour', 'Sacs à déjections', 'Serviette pour les pattes']),
      ...each(of('misc', ['Jouet à mordiller'])),
    ],
  },
  {
    key: 'packing-cat',
    kind: 'packing',
    tripType: null,
    companion: 'cat',
    title: 'Valise du chat',
    description: 'Papiers, transport, litière, repas.',
    items: [
      ...of('documents', [
        'Papiers du chat : passeport, vaccins, puce (règles à vérifier selon le pays et le transporteur)',
        'Accord du logement pour le chat',
        'Coordonnées du vétérinaire',
      ]),
      ...of('health', ['Traitements habituels, s’il y en a']),
      ...each(of('gear', ['Caisse de transport', 'Collier avec votre numéro', 'Gamelle'])),
      ...of('gear', ['Bac à litière et pelle', 'Griffoir de voyage']),
      ...of('misc', ['Litière', 'Croquettes ou pâtée pour le séjour', 'Couverture qui sent la maison']),
      ...each(of('misc', ['Jouet'])),
    ],
  },
  {
    key: 'packing-rabbit',
    kind: 'packing',
    tripType: null,
    companion: 'rabbit',
    title: 'Valise du lapin',
    description: 'Papiers, transport, foin, litière.',
    items: [
      ...of('documents', ['Papiers du lapin (règles à vérifier selon le pays et le transporteur)', 'Accord du logement pour le lapin', 'Coordonnées du vétérinaire']),
      ...of('health', ['Traitements habituels, s’il y en a']),
      ...each(of('gear', ['Caisse de transport', 'Gamelle et biberon d’eau'])),
      ...of('gear', ['Enclos pliable', 'Bac à litière']),
      ...of('misc', ['Foin pour le séjour', 'Granulés habituels', 'Litière', 'Couverture qui sent la maison']),
      ...each(of('misc', ['Jouet à ronger'])),
    ],
  },
  {
    key: 'packing-rodent',
    kind: 'packing',
    tripType: null,
    companion: 'rodent',
    title: 'Valise du petit rongeur',
    description: 'Papiers, cage, repas, cachette.',
    items: [
      ...of('documents', ['Papiers de l’animal (règles à vérifier selon le pays et le transporteur)', 'Accord du logement pour l’animal', 'Coordonnées du vétérinaire']),
      ...of('health', ['Traitements habituels, s’il y en a']),
      ...of('gear', ['Cage de transport', 'Biberon d’eau', 'Gamelle', 'Tissu léger pour couvrir la cage']),
      ...each(of('gear', ['Cachette ou petite maison'])),
      ...of('misc', ['Repas habituels pour le séjour', 'Foin', 'Litière']),
      ...each(of('misc', ['Jouet à ronger'])),
    ],
  },
  {
    key: 'packing-bird',
    kind: 'packing',
    tripType: null,
    companion: 'bird',
    title: 'Valise de l’oiseau',
    description: 'Papiers, cage, graines, perchoir.',
    items: [
      ...of('documents', ['Papiers de l’oiseau (règles à vérifier selon le pays et le transporteur)', 'Accord du logement pour l’oiseau', 'Coordonnées du vétérinaire']),
      ...of('health', ['Traitements habituels, s’il y en a']),
      ...of('gear', ['Cage de transport', 'Tissu léger pour couvrir la cage', 'Mangeoire et abreuvoir']),
      ...each(of('gear', ['Perchoir'])),
      ...of('misc', ['Graines habituelles pour le séjour', 'Papier pour le fond de cage']),
      ...each(of('misc', ['Jouet'])),
    ],
  },
  // « Autre » animal : on ne sait rien de lui, on n'invente rien. L'écran met son nom dans le titre.
  {
    key: 'packing-other',
    kind: 'packing',
    tripType: null,
    companion: 'other',
    title: 'Valise de votre animal',
    description: 'Vide : à vous de la remplir.',
    items: [],
  },
  // Gardé pour qui avait coché « Animal » sans dire lequel.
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
    items: [
      ...when('abroad', of('tasks', ['Vérifier la validité du passeport ou de la carte d’identité', 'Vérifier si un visa ou une autorisation est nécessaire'])),
      ...when('tickets', of('tasks', ['Réserver les transports'])),
      ...when('booking', of('tasks', ['Réserver l’hébergement'])),
      ...when('abroad', of('tasks', ['Souscrire ou vérifier l’assurance voyage'])),
      ...when('healthCard', of('tasks', ['Demander la carte européenne d’assurance maladie'])),
      ...when('abroad', of('tasks', ['Prévenir la banque du voyage à l’étranger', 'Vérifier le forfait téléphonique à l’étranger'])),
      ...when('tickets', of('tasks', ['Réserver le trajet vers l’aéroport ou la gare'])),
      ...of('tasks', ['Télécharger les cartes hors ligne']),
      ...when(['tickets', 'booking'], of('tasks', ['Télécharger billets et réservations dans l’app'])),
      ...of('tasks', ['Faire garder les animaux et arroser les plantes']),
      ...when('tickets', of('tasks', ['Faire l’enregistrement en ligne'])),
      ...when('abroad', of('tasks', ['Préparer une copie des papiers importants'])),
      ...of('tasks', ['Partager l’itinéraire avec un proche']),
    ],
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
  ...TRAIL_TEMPLATES,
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
  /** Enfants et animaux du voyage : leurs valises ne sont proposées qu'à qui en a parlé, juste après le modèle conseillé. */
  companions: readonly TemplateCompanion[] = [],
): ChecklistTemplate[] {
  const rank = (template: ChecklistTemplate): number =>
    template.companion ? 0.5 : template.tripType !== null && template.tripType === tripType ? 0 : template.tripType === null ? 1 : 2;
  return CHECKLIST_TEMPLATES.filter((template) => template.kind === kind && (!template.companion || companions.includes(template.companion)))
    .map((template, index) => ({ template, index }))
    .sort((a, b) => rank(a.template) - rank(b.template) || a.index - b.index)
    .map((entry) => entry.template);
}
