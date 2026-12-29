import { continueAt, inAppBrowser, outsideLink } from './inAppBrowser';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)';
const ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 9; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.0.0 Mobile Safari/537.36';

describe('le mini-navigateur d’une autre appli', () => {
  it('reconnaît l’appli et le téléphone', () => {
    expect(inAppBrowser(`${IPHONE} Mobile/22G86 Instagram 390.0.0.28.85 (iPhone17,1; iOS 18_6; fr_FR)`)).toEqual({ app: 'Instagram', system: 'iphone' });
    expect(inAppBrowser(`${IPHONE} Mobile/22G86 musical_ly_40.1.0 JsSdk/2.0 BytedanceWebview/d8a21c6`)).toEqual({ app: 'TikTok', system: 'iphone' });
    expect(inAppBrowser(`${ANDROID} musical_ly_2024 BytedanceWebview/d8a21c6`)).toEqual({ app: 'TikTok', system: 'android' });
    expect(inAppBrowser(`${IPHONE} Mobile/22G86 [FBAN/MessengerForiOS;FBAV/500.0]`)?.app).toBe('Messenger');
    expect(inAppBrowser(`${ANDROID} [FB_IAB/FB4A;FBAV/500.0;]`)?.app).toBe('Facebook');
  });

  it('laisse tranquilles Safari, Chrome, l’ordinateur et les robots', () => {
    for (const agent of [
      `${IPHONE} Version/18.6 Mobile/15E148 Safari/604.1`,
      `${IPHONE} CriOS/140.0.7339.101 Mobile/15E148 Safari/604.1`,
      ANDROID,
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.6 Safari/605.1.15 Instagram',
      'facebookexternalhit/1.1',
      '',
    ])
      expect(inAppBrowser(agent)).toBeNull();
  });

  it('continue l’invitation reçue, sinon l’accueil : jamais une autre page ni un lien de connexion', () => {
    const home = 'https://exemple.test/app';
    const invite = `${home}/rejoindre/ABCD2345#k=xyz`;
    expect(continueAt(invite, home)).toBe(invite);
    for (const entry of [`${home}/`, `${home}/account#access_token=secret`, `${home}/?retour=/rejoindre/ABCD2345`, `${home}/trip/t1`, ''])
      expect(continueAt(entry, home)).toBe(home);
  });

  it('garde toute l’adresse en sortant, et refuse le reste', () => {
    expect(outsideLink('https://exemple.test/app/rejoindre/ABCD2345#k=xyz', 'iphone')).toBe('x-safari-https://exemple.test/app/rejoindre/ABCD2345#k=xyz');
    expect(outsideLink('https://exemple.test/app/', 'android')).toMatch(/^intent:\/\/exemple\.test\/app\/#Intent;scheme=https;.*;end$/);
    expect(outsideLink('javascript:alert(1)', 'iphone')).toBeNull();
    expect(outsideLink('http://exemple.test', 'android')).toBeNull();
  });
});
