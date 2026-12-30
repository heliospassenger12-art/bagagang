/**
 * Catégorie d'une dépense devinée d'après son titre : « Taxi de l'aéroport » → Transport, « Resto du
 * port » → Restaurants. Rien de reconnu : pas de catégorie, on n'en invente pas. Le choix de la personne
 * passe toujours avant (voir `ExpenseDraft.category`).
 * Logique PURE, testée dans expenseCategory.test.ts.
 */
import type { ExpenseCategory } from './types';

/** Mots sûrs, sans accent, au singulier (« courses » excepté : une « course » de taxi n'en est pas une). */
const WORDS: Record<ExpenseCategory, string> = {
  food:
    'restaurant resto restau repas dejeuner dej diner souper brunch cafe boisson verre biere apero aperitif cocktail bar pub ' +
    'brasserie bistrot bistro pizzeria pizza burger kebab taco tacos sushi ramen tapas creperie crepe gaufre glace gelato ' +
    'sandwich snack macdo mcdo mcdonald starbucks kfc raclette fondue tartiflette paella gouter dessert trattoria osteria ' +
    'cantine buffet lunch dinner breakfast deliveroo pique',
  groceries:
    'courses supermarche supermarket hypermarche epicerie superette carrefour lidl aldi leclerc auchan monoprix intermarche ' +
    'franprix picard biocoop spar mercadona conad esselunga coop rewe edeka tesco boulangerie pain baguette croissant ' +
    'boucherie fromagerie marché provision ravitaillement',
  transport:
    'taxi uber vtc heetch blablacar train tgv ouigo sncf trainline eurostar thalys intercites avion easyjet ryanair vueling ' +
    'transavia volotea bagage flixbus navette metro tram tramway rer funiculaire telepherique ferry vaporetto parking ' +
    'stationnement horodateur peage autoroute vignette essence gasoil diesel carburant plein voiture scooter trottinette ' +
    'velib navigo transport',
  lodging:
    'hotel airbnb booking abritel auberge hostel motel logement hebergement appartement appart gite chalet camping bungalow ' +
    'refuge riad ryokan chambre nuitee caution loyer menage',
  activities:
    'musee visite excursion expo exposition concert festival theatre cinema cine spectacle opera match zoo aquarium safari ' +
    'plongee snorkeling surf kayak canoe paddle rafting canyoning parapente tyrolienne accrobranche escalade ski raquette ' +
    'luge patinoire bowling karting escape billard karaoke casino discotheque spa massage hammam thermes piscine croisiere ' +
    'balade randonnee rando guide cours atelier degustation chateau monument montgolfiere helicoptere quad equitation golf ' +
    'tennis stade disney disneyland asterix futuroscope',
  shopping:
    'souvenir cadeau vetement habit chaussure shopping librairie livre magnet bijou parfum maillot zara decathlon uniqlo ' +
    'primark fnac ikea',
  other: 'pharmacie medicament medecin sim esim visa assurance pourboire laverie lessive consigne amende timbre',
};

/** Mots à deux sens : ils ne comptent que si aucun mot sûr n'est là (« vol en montgolfière », « bateau »). */
const WEAK_WORDS: Partial<Record<ExpenseCategory, string>> = {
  transport: 'vol bus car bateau velo bolt',
  lodging: 'nuit villa tente',
  activities: 'parc entree tour boite club forfait jeu',
};

function indexOf(words: Partial<Record<ExpenseCategory, string>>): Map<string, ExpenseCategory> {
  const index = new Map<string, ExpenseCategory>();
  for (const [category, list] of Object.entries(words) as [ExpenseCategory, string][]) {
    list.split(' ').forEach((word) => index.set(word, category));
  }
  return index;
}

const SURE = indexOf(WORDS);
const WEAK = indexOf(WEAK_WORDS);

function withoutAccents(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/** Façons d'écrire un même mot : tel quel (« marché » n'est pas « marche »), sans accent, au singulier. */
function formsOf(word: string): string[] {
  const plain = withoutAccents(word);
  const singular = (value: string) => (value.length > 3 ? value.replace(/[sx]$/, '') : value);
  return [word, plain, singular(word), singular(plain)];
}

/** Catégorie devinée, ou `null`. À égalité, le premier mot reconnu l'emporte (« Bar de l'hôtel » → restaurants). */
export function guessExpenseCategory(title: string): ExpenseCategory | null {
  const words = title
    .normalize('NFC')
    .toLocaleLowerCase('fr-FR')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
  // « Uber Eats » livre un repas, pas une personne.
  if (words.some((word, index) => word === 'uber' && /^eats?$/.test(words[index + 1] ?? ''))) return 'food';
  for (const index of [SURE, WEAK]) {
    for (const word of words) {
      const found = formsOf(word).find((form) => index.has(form));
      if (found) return index.get(found) ?? null;
    }
  }
  return null;
}
