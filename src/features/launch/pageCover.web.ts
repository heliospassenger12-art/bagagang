/**
 * Le site s'ouvre sur un logo puis un film écrits dans la page elle-même (`scripts/web-app.mjs`, `scripts/web-app/ouverture.js`) : ils
 * commencent AVANT l'app, pendant son téléchargement. L'app dit seulement quand elle a quelque chose à montrer dessous.
 */
interface PageOpening {
  ready: (done: () => void) => void;
}

/** Le code du premier écran arrive un peu après l'app : on attend qu'il ait écrit quelque chose, quatre secondes au plus. */
const SCREEN_LIMIT = 4000;

/** Découvre l'app dès que son premier écran est là ; `done` : la place est libre. La fonction rendue arrête d'attendre. */
export function uncover(done: () => void = () => undefined): () => void {
  const root = document.getElementById('root');
  const since = performance.now();
  let frame = 0;
  const look = () => {
    if (!root?.textContent?.trim() && performance.now() - since < SCREEN_LIMIT) {
      frame = requestAnimationFrame(look);
      return;
    }
    const page = (window as { bagagangOuverture?: PageOpening }).bagagangOuverture;
    if (page) {
      page.ready(done);
      return;
    }
    // Site en développement, ou petit fichier de l'ouverture jamais arrivé : le logo ne doit pas rester devant.
    document.getElementById('ouverture')?.remove();
    done();
  };
  look();
  return () => cancelAnimationFrame(frame);
}
