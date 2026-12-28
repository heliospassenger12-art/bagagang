/**
 * L'app choisit son premier écran une seule fois par lancement : les voyages dès qu'il y en a un en cours ou à venir, sinon le carrousel (`OpeningGate`).
 * Un lien vers un écran précis, ou la toute première ouverture, ne passe pas par là.
 */
let pending: boolean | null = null;

/** Au premier affichage de l'app : d'où part-on ? Les appels suivants ne changent rien. */
export function noteOpening(pathname: string, onboardingDone: boolean): void {
  pending ??= onboardingDone && (pathname === '/' || pathname === '/start');
}

/** Vrai tant que l'ouverture n'a pas encore choisi son écran. */
export const isOpening = () => pending === true;

/** L'écran d'ouverture est affiché : ensuite, l'accueil reste l'accueil. */
export function endOpening(): void {
  pending = false;
}
