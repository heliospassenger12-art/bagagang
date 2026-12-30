import { BackStack } from './backStack';

/** Un navigateur de papier : des pages, une position, et des changements qui arrivent plus tard. */
function browser(pages: string[]) {
  let at = pages.length - 1;
  let clock = 0;
  const queue: number[] = [];
  const seen: string[] = [];
  const late: (() => void)[] = [];
  const stack = new BackStack({ go: (delta) => void queue.push(delta), here: () => pages[at] ?? null }, () => clock, (run) => void late.push(run));
  const settle = () => {
    while (queue.length) {
      const next = at + (queue.shift() ?? 0);
      if (next < 0 || next >= pages.length) continue;
      at = next;
      clock += 5;
      if (!stack.moved()) seen.push(pages[at]);
    }
  };
  return {
    stack,
    page: () => pages[at],
    /** Ce que le routeur a vu passer. */
    seen,
    back: (steps = 1) => {
      queue.push(-steps);
      settle();
    },
    appGoes: (delta: number) => {
      stack.own();
      queue.push(delta);
      settle();
    },
    wait: (ms: number) => {
      clock += ms;
      late.splice(0).forEach((run) => run());
    },
  };
}

describe('retour du navigateur avec une fenêtre ouverte', () => {
  it('ferme la fenêtre et reste sur la page ; le retour suivant quitte la page', () => {
    const { stack, back, page, seen, wait } = browser(['accueil', 'voyage', 'programme']);
    let closed = 0;
    const forget = stack.add(() => {
      closed += 1;
      forget();
    });
    back();
    expect([closed, page(), seen]).toEqual([1, 'programme', []]);
    wait(1000);
    back();
    expect([closed, page(), seen]).toEqual([1, 'voyage', ['voyage']]);
  });

  it('deux fenêtres l’une sur l’autre : la dernière ouverte d’abord', () => {
    const { stack, back, wait, page } = browser(['accueil', 'voyage']);
    const closed: string[] = [];
    const first = stack.add(() => void (closed.push('dessous'), first()));
    const second = stack.add(() => void (closed.push('dessus'), second()));
    back();
    wait(1000);
    back();
    expect(closed).toEqual(['dessus', 'dessous']);
    expect(page()).toBe('voyage');
  });

  it('l’app recule d’elle-même (enregistré, supprimé) : rien n’est retenu', () => {
    const { stack, appGoes, page, seen } = browser(['accueil', 'voyage', 'étape']);
    let closed = 0;
    stack.add(() => (closed += 1));
    appGoes(-1);
    expect([closed, page(), seen]).toEqual([0, 'voyage', ['voyage']]);
  });

  it('plusieurs pages d’un coup : on revient exactement à la page de la fenêtre', () => {
    const { stack, back, page, seen } = browser(['a', 'b', 'c', 'd']);
    let closed = 0;
    stack.add(() => (closed += 1));
    back(3);
    expect([closed, page(), seen]).toEqual([1, 'd', []]);
  });

  it('la fenêtre se ferme une fois revenu sur sa page, jamais avant ; et quand même si le navigateur ne répond pas', () => {
    const { stack, back, page } = browser(['a', 'b']);
    let where = '';
    stack.add(() => (where = page()));
    back();
    expect(where).toBe('b');

    const late: (() => void)[] = [];
    let here = 'a';
    const deaf = new BackStack({ go: () => undefined, here: () => here }, () => 0, (run) => void late.push(run));
    here = 'b';
    let closed = 0;
    deaf.add(() => (closed += 1));
    here = 'a';
    expect(deaf.moved()).toBe(true);
    expect(closed).toBe(0);
    late.forEach((run) => run());
    expect(closed).toBe(1);
  });

  it('sans fenêtre ouverte, le routeur voit tout', () => {
    const { back, seen } = browser(['a', 'b']);
    back();
    expect(seen).toEqual(['a']);
  });
});
