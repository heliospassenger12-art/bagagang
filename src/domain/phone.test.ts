import {
  canSeePhone,
  checkPhone,
  cleanPhoneInput,
  faceTimeAudioUrl,
  faceTimeVideoUrl,
  formatPhone,
  isInternationalPhone,
  isStoredPhone,
  normalizePhone,
  placePhones,
  smsUrl,
  telUrl,
  whatsAppUrl,
} from './phone';

/** Les espaces insécables de l'affichage sont remplacés par des espaces simples pour comparer. */
function plain(text: string): string {
  return text.replace(/ /g, ' ');
}

/** Même règle que la contrainte de la colonne `users.phone` (supabase/schema.sql). */
const SQL_RULE = /^\+?[0-9]{6,15}$/;

describe('nettoyage d’un numéro saisi', () => {
  it('ne garde que les chiffres et le « + » de tête', () => {
    expect(cleanPhoneInput(' +33 6.12-34 56 78 ')).toBe('+33612345678');
    expect(cleanPhoneInput('(415) 555-2671')).toBe('4155552671');
    expect(cleanPhoneInput('06+12')).toBe('0612');
    expect(cleanPhoneInput('')).toBe('');
  });

  it('comprend le préfixe international « 00 »', () => {
    expect(cleanPhoneInput('0033 6 12 34 56 78')).toBe('+33612345678');
    expect(cleanPhoneInput('00 39 333 123 4567')).toBe('+393331234567');
  });

  it('retire le « (0) » et le zéro de trop après +33', () => {
    expect(cleanPhoneInput('+33 (0)6 12 34 56 78')).toBe('+33612345678');
    expect(cleanPhoneInput('+33 06 12 34 56 78')).toBe('+33612345678');
    // Un vrai zéro ailleurs dans le numéro n'est pas touché.
    expect(cleanPhoneInput('+39 06 1234 5678')).toBe('+390612345678');
  });

  it('ne plante pas sur une valeur inattendue', () => {
    expect(cleanPhoneInput(undefined as unknown as string)).toBe('');
  });
});

describe('validation et mise au format international', () => {
  it('convertit un numéro français commençant par 0 en +33', () => {
    expect(checkPhone('06 12 34 56 78')).toEqual({
      ok: true,
      phone: '+33612345678',
      international: true,
      assumedFrench: true,
    });
    expect(normalizePhone('01.23.45.67.89')).toBe('+33123456789');
  });

  it('garde un numéro déjà international', () => {
    expect(checkPhone('+1 (415) 555-2671')).toEqual({
      ok: true,
      phone: '+14155552671',
      international: true,
      assumedFrench: false,
    });
  });

  it('garde tel quel un numéro sans indicatif qui n’a pas la forme française', () => {
    const check = checkPhone('333 123 4567');
    expect(check).toEqual({ ok: true, phone: '3331234567', international: false, assumedFrench: false });
    // Dix chiffres commençant par « 00… » ou « 0 0 » : pas un numéro français.
    expect(normalizePhone('0012345678')).toBe('+12345678');
  });

  it('refuse un numéro vide, trop court ou trop long', () => {
    expect(checkPhone('   ')).toEqual({ ok: false, problem: 'empty' });
    expect(checkPhone('abc')).toEqual({ ok: false, problem: 'empty' });
    expect(checkPhone('+')).toEqual({ ok: false, problem: 'empty' });
    expect(checkPhone('12345')).toEqual({ ok: false, problem: 'too-short' });
    expect(checkPhone('+1234567890123456')).toEqual({ ok: false, problem: 'too-long' });
    expect(normalizePhone('12345')).toBeNull();
  });

  it('accepte les bornes : 6 et 15 chiffres', () => {
    expect(normalizePhone('123456')).toBe('123456');
    expect(normalizePhone('+123456789012345')).toBe('+123456789012345');
  });

  it('rend toujours une valeur acceptée par la base', () => {
    const inputs = ['06 12 34 56 78', '+44 20 7946 0958', '0033612345678', '(415) 555-2671', '+33 (0)1 23 45 67 89'];
    for (const input of inputs) {
      const phone = normalizePhone(input);
      expect(phone).not.toBeNull();
      expect(phone).toMatch(SQL_RULE);
      // Enregistrer deux fois ne change rien.
      expect(normalizePhone(phone ?? '')).toBe(phone);
    }
  });

  it('reconnaît une valeur déjà enregistrée', () => {
    expect(isStoredPhone('+33612345678')).toBe(true);
    expect(isStoredPhone('06 12 34 56 78')).toBe(false);
    expect(isStoredPhone(null)).toBe(false);
    expect(isInternationalPhone('+33612345678')).toBe(true);
    expect(isInternationalPhone('3331234567')).toBe(false);
  });
});

describe('affichage lisible', () => {
  it('écrit un numéro français comme on le dicte', () => {
    expect(plain(formatPhone('+33612345678'))).toBe('+33 6 12 34 56 78');
  });

  it('découpe les autres pays par paquets', () => {
    expect(plain(formatPhone('+14155552671'))).toBe('+1 415 555 2671');
    expect(plain(formatPhone('+393331234567'))).toBe('+39 333 123 4567');
    expect(plain(formatPhone('+351912345678'))).toBe('+351 912 345 678');
    expect(plain(formatPhone('3331234567'))).toBe('333 123 4567');
  });

  it('ne se coupe pas en fin de ligne et ne plante jamais', () => {
    expect(formatPhone('+33612345678')).not.toContain(' ');
    expect(formatPhone(null)).toBe('');
    expect(formatPhone(undefined)).toBe('');
    expect(formatPhone('pas un numéro')).toBe('pas un numéro');
  });
});

describe('liens d’appel', () => {
  const phone = '+33612345678';

  it('fabrique les liens Téléphone, FaceTime, WhatsApp et Messages', () => {
    expect(telUrl(phone)).toBe('tel:+33612345678');
    expect(faceTimeVideoUrl(phone)).toBe('facetime://+33612345678');
    expect(faceTimeAudioUrl(phone)).toBe('facetime-audio://+33612345678');
    expect(whatsAppUrl(phone)).toBe('https://wa.me/33612345678');
    expect(smsUrl(phone)).toBe('sms:+33612345678');
  });

  it('WhatsApp exige un indicatif de pays', () => {
    expect(whatsAppUrl('3331234567')).toBeNull();
    expect(telUrl('3331234567')).toBe('tel:3331234567');
  });

  it('ne fabrique aucun lien à partir d’une valeur douteuse', () => {
    for (const bad of ['', '06 12 34 56 78', '+33612345678?x=1', 'tel:+33612345678', '12345']) {
      expect(telUrl(bad)).toBeNull();
      expect(faceTimeVideoUrl(bad)).toBeNull();
      expect(faceTimeAudioUrl(bad)).toBeNull();
      expect(whatsAppUrl(bad)).toBeNull();
      expect(smsUrl(bad)).toBeNull();
    }
  });
});

describe('qui voit un numéro', () => {
  const trips = [{ memberIds: ['me', 'lea'] }, { memberIds: ['lea', 'malik'] }];

  it('le titulaire voit toujours le sien', () => {
    expect(canSeePhone('me', 'me', [])).toBe(true);
  });

  it('une personne qui partage un voyage le voit', () => {
    expect(canSeePhone('lea', 'me', trips)).toBe(true);
    expect(canSeePhone('lea', 'malik', trips)).toBe(true);
  });

  it('les autres ne le voient pas', () => {
    expect(canSeePhone('malik', 'me', trips)).toBe(false);
    expect(canSeePhone('me', 'intrus', trips)).toBe(false);
    expect(canSeePhone('me', null, trips)).toBe(false);
  });
});

describe('placePhones', () => {
  it('un lieu de France comme on le compose, l’étranger avec son indicatif', () => {
    expect(placePhones('+33 4 78 38 30 15').replace(/\u00A0/g, ' ')).toBe('04 78 38 30 15');
    expect(placePhones('+33478383015;+33 4 78 38 30 15').replace(/\u00A0/g, ' ')).toBe('04 78 38 30 15');
    expect(placePhones('+39 06 1234 5678')).toMatch(/^\+39/);
  });
  it('ne montre pas un second numéro coupé, laisse ce qu’il ne comprend pas', () => {
    expect(placePhones('+33 3 88 32 84 15;+33 3 88 32 8').replace(/\u00A0/g, ' ')).toBe('03 88 32 84 15');
    expect(placePhones('sur place')).toBe('sur place');
  });
});
