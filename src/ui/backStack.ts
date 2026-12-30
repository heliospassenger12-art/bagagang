/**
 * Site : le geste « retour » du téléphone referme d'abord la fenêtre ouverte (feuille, carte en grand, photo), sans
 * quitter la page. Le navigateur, lui, ne connaît que les pages : il recule, on le ramène où il était, PUIS on ferme (fermer
 * peut changer l'adresse : elle s'écrirait sur la page d'avant).
 * Logique pure, essayée sans navigateur ; branchée une seule fois par `useBackCloses.web.ts`.
 */
export interface BackHistory {
  go: (delta: number) => void;
  /** Repère de la page affichée (posé par le routeur). */
  here: () => string | null;
}

interface Open {
  close: () => void;
  at: string | null;
}

/** Le navigateur répond en quelques millisecondes ; passé ce délai, il ne répondra plus. */
const PATIENCE = 400;
/** Retour de plusieurs pages d'un coup (liste d'historique) : on remonte pas à pas, jamais sans fin. */
const MAX_STEPS = 20;

export class BackStack {
  private readonly open: Open[] = [];
  /** L'app elle-même change de page : ce retour-là ne ferme rien. */
  private ownUntil = 0;
  private undo: { to: string | null; steps: number; done: () => void } | null = null;

  constructor(
    private readonly history: BackHistory,
    private readonly now: () => number = Date.now,
    private readonly later: (run: () => void, ms: number) => void = (run, ms) => void setTimeout(run, ms),
  ) {}

  /** Une fenêtre s'ouvre ; la fonction rendue est à appeler quand elle se ferme. */
  add(close: () => void): () => void {
    const entry: Open = { close, at: this.history.here() };
    this.open.push(entry);
    return () => {
      const index = this.open.indexOf(entry);
      if (index >= 0) this.open.splice(index, 1);
    };
  }

  /** L'app recule d'elle-même (`router.back()`). */
  own() {
    this.ownUntil = this.now() + PATIENCE;
  }

  /** Le navigateur a changé de page. `true` : c'est pour nous, le routeur ne doit pas le voir. */
  moved(): boolean {
    if (this.undo) {
      if (this.undo.to !== null && this.history.here() !== this.undo.to && this.undo.steps < MAX_STEPS) {
        this.undo.steps += 1;
        this.history.go(1);
      } else this.settle();
      return true;
    }
    if (this.now() < this.ownUntil) {
      this.ownUntil = 0;
      return false;
    }
    const top = this.open[this.open.length - 1];
    // Même page qu'à l'ouverture : un lien interne, pas un retour.
    if (!top || this.history.here() === top.at) return false;
    const undo = { to: top.at, steps: 1, done: top.close };
    this.undo = undo;
    this.history.go(1);
    this.later(() => {
      if (this.undo === undo) this.settle();
    }, PATIENCE);
    return true;
  }

  private settle() {
    const { undo } = this;
    this.undo = null;
    undo?.done();
  }
}
