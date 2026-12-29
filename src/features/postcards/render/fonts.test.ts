/**
 * Chargement des polices des cartes : un seul chargement pour toute l'app, un délai d'attente,
 * et une nouvelle tentative possible après un échec (ex. Expo Go sans réseau).
 */
import { createBlankDesign, POSTCARD_FONT_IDS, POSTCARD_LIMITS, type PostcardDesign } from '@/domain/postcards';

const mockLoadAsync = jest.fn<Promise<void>, [unknown]>();
let mockLoaded = false;
jest.mock('expo-font', () => ({
  loadAsync: (map: unknown) => mockLoadAsync(map),
  isLoaded: () => mockLoaded,
}));

type FontsModule = typeof import('./fonts');

/** Module neuf à chaque test : son état (chargé, en cours, échec) repart de zéro. */
function freshFonts(): FontsModule {
  let loaded: FontsModule | undefined;
  jest.isolateModules(() => {
    loaded = jest.requireActual<FontsModule>('./fonts');
  });
  if (!loaded) throw new Error('module des polices introuvable');
  return loaded;
}

/** Promesse que le test résout lui-même. */
function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((ok) => {
    resolve = ok;
  });
  return { promise, resolve };
}

async function flush() {
  await Promise.resolve();
  await Promise.resolve();
}

beforeEach(() => {
  jest.useFakeTimers();
  mockLoadAsync.mockReset();
  mockLoaded = false;
});

afterEach(() => {
  jest.useRealTimers();
});

describe('polices des cartes postales', () => {
  it('chargement trop long : « échec » au bout du délai, puis « prêt » si elles finissent par arriver', async () => {
    const fonts = freshFonts();
    const load = deferred();
    mockLoadAsync.mockReturnValue(load.promise);
    const seen: string[] = [];
    fonts.subscribePostcardFonts(() => seen.push(fonts.getPostcardFontsState()));

    fonts.loadPostcardFonts();
    expect(fonts.getPostcardFontsState()).toBe('loading');
    expect(mockLoadAsync).toHaveBeenCalledTimes(1);
    // Un second appel pendant le chargement ne relance rien.
    fonts.loadPostcardFonts();
    expect(mockLoadAsync).toHaveBeenCalledTimes(1);

    jest.advanceTimersByTime(fonts.POSTCARD_FONTS_WAIT_MS);
    expect(fonts.getPostcardFontsState()).toBe('failed');

    load.resolve();
    await flush();
    expect(fonts.getPostcardFontsState()).toBe('ready');
    expect(seen).toEqual(['failed', 'ready']);
  });

  it('erreur de chargement : « échec », et une nouvelle demande relance le chargement', async () => {
    const fonts = freshFonts();
    mockLoadAsync.mockReturnValueOnce(Promise.reject(new Error('could not connect')));
    fonts.loadPostcardFonts();
    await flush();
    expect(fonts.getPostcardFontsState()).toBe('failed');

    // Le réseau revient : on retente, et cette fois les polices arrivent.
    mockLoadAsync.mockReturnValueOnce(Promise.resolve());
    fonts.loadPostcardFonts();
    expect(fonts.getPostcardFontsState()).toBe('loading');
    await flush();
    expect(fonts.getPostcardFontsState()).toBe('ready');
    expect(mockLoadAsync).toHaveBeenCalledTimes(2);

    // Prêtes : plus aucun chargement.
    fonts.loadPostcardFonts();
    expect(mockLoadAsync).toHaveBeenCalledTimes(2);
  });

  it('une erreur levée tout de suite par le chargeur donne « échec », sans planter', async () => {
    const fonts = freshFonts();
    mockLoadAsync.mockImplementationOnce(() => {
      throw new Error('module absent');
    });
    expect(() => fonts.loadPostcardFonts()).not.toThrow();
    await flush();
    expect(fonts.getPostcardFontsState()).toBe('failed');
  });

  it('polices déjà en mémoire (app rechargée) : prêtes tout de suite, sans chargement', () => {
    mockLoaded = true;
    const fonts = freshFonts();
    expect(fonts.getPostcardFontsState()).toBe('ready');
    fonts.loadPostcardFonts();
    expect(mockLoadAsync).not.toHaveBeenCalled();
  });
});

describe('taille de l’écriture au verso', () => {
  const { writingSize } = freshFonts();
  const card = (back: Partial<PostcardDesign['back']>, orientation: PostcardDesign['orientation'] = 'landscape') => {
    const blank = createBlankDesign(orientation);
    return { ...blank, back: { ...blank.back, size: 0.058, closing: 'Bises,', signatureText: 'Camille', ...back } };
  };
  const long = 'Chère Mamie, il fait un temps magnifique. '.repeat(20).slice(0, POSTCARD_LIMITS.messageLength);

  it('garde la taille choisie pour un message court, ou sans message', () => {
    expect(writingSize(card({ message: 'Bons baisers de Rome !' }))).toBe(0.058);
    expect(writingSize(card({ message: '' }))).toBe(0.058);
  });

  it.each(POSTCARD_FONT_IDS)('réduit l’écriture %s quand le message est long, sans jamais la rendre illisible', (font) => {
    for (const orientation of ['landscape', 'portrait'] as const) {
      const middle = writingSize(card({ font, message: long.slice(0, 300) }, orientation));
      const most = writingSize(card({ font, message: long }, orientation));
      expect(middle).toBeLessThan(0.058);
      expect(most).toBeLessThan(middle);
      expect(most).toBeGreaterThanOrEqual(0.022);
    }
  });

  it('compte les retours à la ligne et la place de la formule et de la signature', () => {
    const lines = 'Oui\n'.repeat(12);
    expect(writingSize(card({ message: lines }))).toBeLessThan(writingSize(card({ message: 'Oui '.repeat(12) })));
    expect(writingSize(card({ message: lines }))).toBeLessThan(writingSize(card({ message: lines, closing: '', signatureText: '' })));
  });
});
