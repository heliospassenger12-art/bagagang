describe('écran d’ouverture', () => {
  const load = () => {
    jest.resetModules();
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('./opening') as typeof import('./opening');
  };

  it('le carrousel, une seule fois par lancement', () => {
    const opening = load();
    opening.noteOpening('/', true);
    expect(opening.isOpening()).toBe(true);
    opening.endOpening();
    opening.noteOpening('/', true);
    expect(opening.isOpening()).toBe(false);
  });

  it('pas pour un lien vers un voyage, ni à la toute première ouverture', () => {
    const link = load();
    link.noteOpening('/trip/abc', true);
    link.noteOpening('/', true);
    expect(link.isOpening()).toBe(false);
    const first = load();
    first.noteOpening('/', false);
    first.noteOpening('/', true);
    expect(first.isOpening()).toBe(false);
  });
});
