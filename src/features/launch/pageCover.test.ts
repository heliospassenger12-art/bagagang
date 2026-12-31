import { uncover } from './pageCover.web';

/** Une page en trompe-l'œil : son texte, ce qui la recouvre, et une horloge qu'on avance image par image. */
function fakePage({ script }: { script: boolean }) {
  const frames: (() => void)[] = [];
  const cover = { remove: jest.fn() };
  const ready = jest.fn((done: () => void) => done());
  const root = { textContent: '' };
  let now = 0;
  Object.assign(globalThis, {
    document: { getElementById: (id: string) => (id === 'root' ? root : id === 'ouverture' ? cover : null) },
    window: script ? { bagagangOuverture: { ready } } : {},
    requestAnimationFrame: (look: () => void) => frames.push(look),
    cancelAnimationFrame: () => frames.splice(0),
  });
  jest.spyOn(performance, 'now').mockImplementation(() => now);
  const wait = (ms: number) => {
    now += ms;
    frames.splice(0).forEach((look) => look());
  };
  return { root, cover, ready, wait };
}

describe('uncover', () => {
  const kept = { document: globalThis.document, window: globalThis.window, requestAnimationFrame: globalThis.requestAnimationFrame, cancelAnimationFrame: globalThis.cancelAnimationFrame };
  afterEach(() => {
    Object.assign(globalThis, kept);
    jest.restoreAllMocks();
  });

  it("attend que le premier écran ait écrit quelque chose, puis laisse la page finir son film", () => {
    const { root, ready, wait } = fakePage({ script: true });
    const done = jest.fn();
    uncover(done);
    wait(500);
    expect(ready).not.toHaveBeenCalled();
    root.textContent = 'Comment vous appelez-vous ?';
    wait(16);
    expect(ready).toHaveBeenCalledTimes(1);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it("n'attend pas plus de quatre secondes un écran sans texte", () => {
    const { ready, wait } = fakePage({ script: true });
    uncover();
    wait(3900);
    expect(ready).not.toHaveBeenCalled();
    wait(200);
    expect(ready).toHaveBeenCalledTimes(1);
  });

  it("ne laisse jamais le logo devant l'app si le script de l'ouverture n'est pas arrivé", () => {
    const { root, cover } = fakePage({ script: false });
    root.textContent = 'Accueil';
    const done = jest.fn();
    uncover(done);
    expect(cover.remove).toHaveBeenCalledTimes(1);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it("s'arrête d'attendre quand l'écran est remplacé", () => {
    const { root, ready, wait } = fakePage({ script: true });
    const stop = uncover();
    stop();
    root.textContent = 'Accueil';
    wait(16);
    expect(ready).not.toHaveBeenCalled();
  });
});
