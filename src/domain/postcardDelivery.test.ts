import {
  COMBINED_GAP_PX,
  MESSAGE_NOTE_LENGTH,
  RECIPIENT_NAME_LENGTH,
  SENDS_KEPT,
  appendSend,
  captureSettleMs,
  cleanMessageNote,
  cleanRecipientName,
  cleanRecipientNumber,
  combinedLayout,
  deliveredCount,
  expectedImageSize,
  isSendChannel,
  needsResize,
  postcardFileBaseName,
  postcardRenderFonts,
  recipientFirstName,
  sortedSends,
} from './postcardDelivery';
import { createBlankDesign, defaultStickerLayer, defaultTextLayer, type PostcardDesign } from './postcards';
import { buildTemplateDesign, POSTCARD_TEMPLATE_IDS } from './postcardTemplates';
import type { PostcardSend } from './types';

function send(id: string, sentAt: string, overrides: Partial<PostcardSend> = {}): PostcardSend {
  return { id, recipientName: 'Mamie', channel: 'message', sentAt, ...overrides };
}

describe('images finales', () => {
  it('donne la taille d’impression A6 à 300 points par pouce pour une face', () => {
    expect(expectedImageSize('front', 'landscape')).toEqual({ width: 1748, height: 1240 });
    expect(expectedImageSize('back', 'landscape')).toEqual({ width: 1748, height: 1240 });
    expect(expectedImageSize('front', 'portrait')).toEqual({ width: 1240, height: 1748 });
  });

  it('empile recto et verso d’une carte en paysage sur une seule image', () => {
    const layout = combinedLayout('landscape');
    expect(layout.direction).toBe('column');
    expect(layout.card).toEqual({ width: 1748, height: 1240 });
    expect(layout.width).toBe(1748 + COMBINED_GAP_PX * 2);
    expect(layout.height).toBe(1240 * 2 + COMBINED_GAP_PX * 3);
    expect(expectedImageSize('both', 'landscape')).toEqual({ width: layout.width, height: layout.height });
  });

  it('pose recto et verso d’une carte en portrait côte à côte', () => {
    const layout = combinedLayout('portrait');
    expect(layout.direction).toBe('row');
    expect(layout.card).toEqual({ width: 1240, height: 1748 });
    expect(layout.width).toBe(1240 * 2 + COMBINED_GAP_PX * 3);
    expect(layout.height).toBe(1748 + COMBINED_GAP_PX * 2);
  });

  it('ne demande un redimensionnement que si la taille diffère de plus d’un pixel', () => {
    const expected = { width: 1748, height: 1240 };
    expect(needsResize({ width: 1748, height: 1240 }, expected)).toBe(false);
    expect(needsResize({ width: 1749, height: 1239 }, expected)).toBe(false);
    expect(needsResize({ width: 5244, height: 3720 }, expected)).toBe(true);
    expect(needsResize({ width: 1746, height: 1240 }, expected)).toBe(true);
    // Taille illisible : on ne tente rien.
    expect(needsResize({ width: 0, height: 0 }, expected)).toBe(false);
  });

  it('attend plus longtemps quand la carte a plus de photos, sans dépasser un plafond', () => {
    expect(captureSettleMs(0)).toBe(600);
    expect(captureSettleMs(2)).toBe(1200);
    expect(captureSettleMs(50)).toBe(2400);
    expect(captureSettleMs(Number.NaN)).toBe(600);
    expect(captureSettleMs(-3)).toBe(600);
  });
});

describe('polices à attendre avant d’enregistrer les images', () => {
  /** Carte sans aucun texte : ni message, ni cachet, ni timbre écrit. */
  function silentDesign(): PostcardDesign {
    const design = createBlankDesign();
    design.back.postmark.enabled = false;
    return design;
  }

  it('une carte sans texte, ou écrite dans la police du téléphone, n’attend aucune police', () => {
    expect(postcardRenderFonts(createBlankDesign())).toEqual([]);
    const design = silentDesign();
    design.front.layers = [{ ...defaultTextLayer('t1'), text: 'Bons baisers', font: 'system' }];
    design.back.font = 'system';
    design.back.message = 'Il fait beau.';
    expect(postcardRenderFonts(design)).toEqual([]);
  });

  it('recto : la police de chaque calque texte ÉCRIT, et celle des autocollants à texte', () => {
    const design = silentDesign();
    design.front.layers = [
      { ...defaultTextLayer('t1'), text: 'Roma', font: 'pacifico' },
      // Calque vide : rien n'est écrit, sa police ne compte pas.
      { ...defaultTextLayer('t2'), text: '   ', font: 'marker' },
      { ...defaultStickerLayer('s1'), art: 'seal', text: 'Roma', subtext: '12 mai' },
      // Un cœur ne porte pas de texte, même si un vieux texte traîne.
      { ...defaultStickerLayer('s2'), art: 'heart', text: 'oublié' },
      { ...defaultStickerLayer('s3'), art: 'bubble', text: 'Ciao' },
    ];
    expect(postcardRenderFonts(design)).toEqual(['caveat', 'pacifico', 'bebas', 'elite']);
  });

  it('verso : police du message (dès qu’un texte est écrit) et décors (timbre, cachet, « PAR AVION »)', () => {
    const design = silentDesign();
    design.back.font = 'dancing';
    expect(postcardRenderFonts(design)).toEqual([]);
    design.back.recipient = { name: '', lines: ['', '12 rue des Lilas'] };
    expect(postcardRenderFonts(design)).toEqual(['dancing']);
    design.back.airmail = true;
    expect(postcardRenderFonts(design)).toEqual(['bebas', 'dancing']);

    const decor = silentDesign();
    decor.back.stamp = { ...decor.back.stamp, label: 'Roma' };
    decor.back.postmark = { ...decor.back.postmark, enabled: true, date: '12.05.27' };
    expect(postcardRenderFonts(decor)).toEqual(['bebas', 'elite']);
    // Sans timbre ni cachet, leurs textes ne sont pas dessinés.
    decor.back.stamp = { ...decor.back.stamp, mode: 'none' };
    decor.back.postmark = { ...decor.back.postmark, enabled: false };
    expect(postcardRenderFonts(decor)).toEqual([]);
  });

  it('un message écrit dans la police par défaut du verso (Caveat) l’attend ; chaque modèle attend des polices', () => {
    const design = createBlankDesign();
    design.back.message = 'Coucou de Rome !';
    expect(postcardRenderFonts(design)).toContain('caveat');
    const ctx = {
      destination: 'Rome',
      dateLabel: 'mai 2027',
      dayLabel: '12.05.2027',
      name: 'Léa',
      lead: 'Bons baisers de',
      greeting: 'Bons baisers de Rome',
      closing: 'Je vous embrasse,',
      stampValue: 'Lettre verte',
    };
    for (const id of POSTCARD_TEMPLATE_IDS) {
      const fonts = postcardRenderFonts(buildTemplateDesign(id, ctx));
      expect(`${id}:${fonts.length > 0}`).toBe(`${id}:true`);
      expect(fonts).not.toContain('system');
    }
  });
});

describe('noms de fichiers', () => {
  it('compose un nom lisible sans caractère interdit', () => {
    expect(postcardFileBaseName('Carte postale', 'Bons baisers de Rome', 'recto')).toBe(
      'Carte postale - Bons baisers de Rome - recto',
    );
    expect(postcardFileBaseName('Carte postale', 'Rome / Naples : été "2027"?')).toBe('Carte postale - Rome Naples été 2027');
  });

  it('coupe un titre trop long et survit à un titre vide', () => {
    const name = postcardFileBaseName('Carte', 'a'.repeat(200));
    expect(name.length).toBeLessThanOrEqual('Carte - '.length + 60);
    expect(postcardFileBaseName('', '   ')).toBe('carte');
    expect(postcardFileBaseName('Carte postale', '')).toBe('Carte postale');
  });
});

describe('numéro du destinataire', () => {
  it('ne garde que les chiffres et le « + » de tête', () => {
    expect(cleanRecipientNumber('06 12 34 56 78')).toBe('0612345678');
    expect(cleanRecipientNumber('+33 6 12 34 56 78')).toBe('+33612345678');
    expect(cleanRecipientNumber('(415) 555-2671')).toBe('4155552671');
    expect(cleanRecipientNumber('06.12.34.56.78')).toBe('0612345678');
  });

  it('comprend « 00 » et « (0) » sans deviner d’indicatif', () => {
    expect(cleanRecipientNumber('0033 6 12 34 56 78')).toBe('+33612345678');
    expect(cleanRecipientNumber('+33 (0)6 12 34 56 78')).toBe('+33612345678');
    // Un numéro local reste local : c’est l’app Messages qui le compose.
    expect(cleanRecipientNumber('0470 12 34 56')).toBe('0470123456');
  });

  it('refuse ce qui n’est pas un numéro plausible', () => {
    expect(cleanRecipientNumber('')).toBeNull();
    expect(cleanRecipientNumber('12345')).toBeNull();
    expect(cleanRecipientNumber('1234567890123456')).toBeNull();
    expect(cleanRecipientNumber('mamie@exemple.fr')).toBeNull();
    expect(cleanRecipientNumber('06 12 34 56 78 poste 3')).toBeNull();
    expect(cleanRecipientNumber(undefined as unknown as string)).toBeNull();
  });
});

describe('prénom du destinataire', () => {
  it('nettoie les espaces et limite la longueur', () => {
    expect(cleanRecipientName('  Mamie   Jeanne ')).toBe('Mamie Jeanne');
    expect(cleanRecipientName('x'.repeat(80)).length).toBe(RECIPIENT_NAME_LENGTH);
    expect(cleanRecipientName(null as unknown as string)).toBe('');
  });

  it('ne laisse jamais passer un numéro de téléphone', () => {
    expect(cleanRecipientName('+33 6 12 34 56 78')).toBe('');
    expect(cleanRecipientName('06.12.34.56.78')).toBe('');
    expect(cleanRecipientName('Mamie 06 12 34 56 78')).toBe('Mamie');
    expect(cleanRecipientName('Jeanne (0612345678)')).toBe('Jeanne');
    expect(cleanRecipientName('Jeanne [+33 6 12 34 56 78] Dupont')).toBe('Jeanne Dupont');
    // Un chiffre isolé n’est pas un numéro.
    expect(cleanRecipientName('Louis 2')).toBe('Louis 2');
  });

  it('propose le premier mot du nom d’un contact', () => {
    expect(recipientFirstName('Jeanne Dupont')).toBe('Jeanne');
    expect(recipientFirstName('Mamie')).toBe('Mamie');
    expect(recipientFirstName('  ')).toBe('');
    // Une initiale seule ne dit rien : on garde le nom entier.
    expect(recipientFirstName('M. Dupont')).toBe('M. Dupont');
    expect(recipientFirstName('+33 6 12 34 56 78')).toBe('');
  });
});

describe('petit mot d’accompagnement', () => {
  it('garde les retours à la ligne et coupe ce qui dépasse', () => {
    expect(cleanMessageNote('  Coucou !\r\nÀ bientôt  ')).toBe('Coucou !\nÀ bientôt');
    expect(cleanMessageNote('a'.repeat(1000)).length).toBe(MESSAGE_NOTE_LENGTH);
    expect(cleanMessageNote(42 as unknown as string)).toBe('');
  });
});

describe('historique des envois', () => {
  it('reconnaît les moyens d’envoi', () => {
    expect(isSendChannel('message')).toBe(true);
    expect(isSendChannel('print')).toBe(true);
    expect(isSendChannel('pigeon')).toBe(false);
    expect(isSendChannel(undefined)).toBe(false);
  });

  it('trie du plus récent au plus ancien et écarte les lignes abîmées', () => {
    const sends = [
      send('a', '2027-05-12T10:00:00.000Z'),
      send('b', '2027-05-14T10:00:00.000Z'),
      { id: 'x', recipientName: 'Abîmée', channel: 'pigeon', sentAt: '2027-05-15T10:00:00.000Z' } as unknown as PostcardSend,
      send('c', '2027-05-13T10:00:00.000Z'),
    ];
    expect(sortedSends(sends).map((item) => item.id)).toEqual(['b', 'c', 'a']);
    expect(sortedSends(null)).toEqual([]);
    expect(sortedSends('rien' as unknown as PostcardSend[])).toEqual([]);
  });

  it('ajoute un envoi sans toucher à la liste d’origine', () => {
    const before = [send('a', '2027-05-12T10:00:00.000Z')];
    const after = appendSend(before, send('b', '2027-05-13T10:00:00.000Z'));
    expect(before).toHaveLength(1);
    expect(after.map((item) => item.id)).toEqual(['a', 'b']);
    expect(appendSend(undefined, send('z', '2027-05-13T10:00:00.000Z'))).toHaveLength(1);
  });

  it('garde l’ordre d’ajout quand deux envois sont notés au même instant', () => {
    const instant = '2027-05-13T10:00:00.000Z';
    // Les identifiants sont tirés au hasard : ils ne doivent jamais décider de l'ordre.
    let sends = appendSend([], send('zz', instant));
    sends = appendSend(sends, send('aa', instant));
    sends = appendSend(sends, send('mm', instant));
    expect(sends.map((item) => item.id)).toEqual(['zz', 'aa', 'mm']);
    expect(sortedSends(sends).map((item) => item.id)).toEqual(['mm', 'aa', 'zz']);
  });

  it('oublie les envois les plus anciens au-delà de la limite', () => {
    let sends: PostcardSend[] = [];
    for (let index = 0; index < SENDS_KEPT + 5; index += 1) {
      sends = appendSend(sends, send(`s${index}`, new Date(Date.UTC(2027, 0, 1, 0, index)).toISOString()));
    }
    expect(sends).toHaveLength(SENDS_KEPT);
    expect(sends[0].id).toBe('s5');
    expect(sends[sends.length - 1].id).toBe(`s${SENDS_KEPT + 4}`);
  });

  it('compte les personnes servies, pas les impressions ni les enregistrements', () => {
    const sends = [
      send('a', '2027-05-12T10:00:00.000Z'),
      send('b', '2027-05-12T11:00:00.000Z', { channel: 'share' }),
      send('c', '2027-05-12T12:00:00.000Z', { channel: 'print', recipientName: '' }),
      send('d', '2027-05-12T13:00:00.000Z', { channel: 'photos', recipientName: '' }),
    ];
    expect(deliveredCount(sends)).toBe(2);
    expect(deliveredCount([])).toBe(0);
  });
});
