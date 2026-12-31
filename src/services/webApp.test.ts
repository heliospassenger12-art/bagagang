import { Platform } from 'react-native';

import { dialFromSite, installGuide, isInstalledSite, keepSiteData } from './webApp';

function browser(userAgent: string, more: { standalone?: boolean; maxTouchPoints?: number; matches?: boolean } = {}) {
  const g = globalThis as Record<string, unknown>;
  Object.defineProperty(g, 'navigator', { configurable: true, value: { userAgent, maxTouchPoints: 0, ...more } });
  Object.defineProperty(g, 'window', { configurable: true, value: { matchMedia: () => ({ matches: more.matches ?? false }) } });
}

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15';

describe('site installé sur l’écran d’accueil', () => {
  const os = Platform.OS;
  beforeEach(() => {
    Platform.OS = 'web';
  });
  afterAll(() => {
    Platform.OS = os;
  });

  it('montre le mode d’emploi du bon téléphone, rien sur un ordinateur', () => {
    browser(IPHONE);
    expect(installGuide()).toBe('iphone');
    browser(MAC, { maxTouchPoints: 5 });
    expect(installGuide()).toBe('iphone');
    browser('Mozilla/5.0 (Linux; Android 16) Chrome/140 Mobile');
    expect(installGuide()).toBe('android');
    browser(MAC);
    expect(installGuide()).toBeNull();
  });

  it('demande de garder les voyages, sans jamais déranger ni tomber', async () => {
    const asked = async (agent: string, already: boolean, persist = jest.fn(async () => false)) => {
      browser(agent);
      Object.assign(navigator, { storage: { persisted: async () => already, persist } });
      await keepSiteData();
      return persist.mock.calls.length;
    };
    expect(await asked(IPHONE, false)).toBe(1);
    expect(await asked(IPHONE, true)).toBe(0);
    // Firefox poserait une question à l'écran.
    expect(await asked('Mozilla/5.0 (Android 16; Mobile) Gecko/140.0 Firefox/140.0', false)).toBe(0);
    expect(await asked(IPHONE, false, jest.fn(async () => Promise.reject(new Error('refusé'))))).toBe(1);
    browser(IPHONE);
    await expect(keepSiteData()).resolves.toBeUndefined();
  });

  it('compose un numéro d’urgence sur un téléphone, même installé, pas sur un ordinateur', () => {
    const site = (agent: string, more?: Parameters<typeof browser>[1]) => {
      browser(agent, more);
      const location = { href: 'https://site.test/' };
      Object.assign(window, { location });
      return { dialled: dialFromSite('tel:112'), href: location.href };
    };
    expect(site(IPHONE, { standalone: true })).toEqual({ dialled: true, href: 'tel:112' });
    expect(site(MAC)).toEqual({ dialled: false, href: 'https://site.test/' });
  });

  it('ne propose plus rien une fois installé, ni dans l’app', () => {
    browser(IPHONE, { standalone: true });
    expect(isInstalledSite()).toBe(true);
    expect(installGuide()).toBeNull();
    browser('Android', { matches: true });
    expect(installGuide()).toBeNull();
    browser(IPHONE);
    Platform.OS = 'ios';
    expect(installGuide()).toBeNull();
  });
});
