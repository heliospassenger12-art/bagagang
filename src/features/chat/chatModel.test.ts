import { readPlace } from '@/domain/sharedPlace';
import type { ChatMessage } from '@/domain/types';

import {
  DOUBLE_TAP_EMOJI,
  isDoubleTap,
  shouldAddHeart,
  attachmentPath,
  buildChatRows,
  formatDuration,
  mediaBox,
  quoteSnippet,
  reactionEntries,
  readersOf,
  receiptState,
  unseenIds,
} from './chatModel';

function message(patch: Partial<ChatMessage>): ChatMessage {
  return {
    id: 'm1',
    createdAt: '2026-12-13T10:00:00.000Z',
    updatedAt: '2026-12-13T10:00:00.000Z',
    tripId: 't1',
    senderId: 'camille',
    kind: 'text',
    text: 'Bonjour',
    mediaFile: null,
    mediaThumbnailFile: null,
    mediaWidth: null,
    mediaHeight: null,
    durationMs: null,
    replyToId: null,
    reactions: {},
    readBy: ['camille'],
    status: 'sent',
    attachment: null,
    ...patch,
  };
}

describe('buildChatRows', () => {
  it('rend les lignes de la plus récente à la plus ancienne, le jour après ses messages', () => {
    const rows = buildChatRows(
      [
        message({ id: 'b', createdAt: '2026-12-13T10:02:00.000Z' }),
        message({ id: 'a', createdAt: '2026-12-12T09:00:00.000Z', senderId: 'lea' }),
        message({ id: 'c', createdAt: '2026-12-13T10:30:00.000Z' }),
      ],
      'Europe/Paris',
    );
    expect(rows.map((row) => row.key)).toEqual(['c', 'b', 'day-2026-12-13', 'a', 'day-2026-12-12']);
  });

  it('regroupe deux messages rapprochés du même auteur, pas au-delà de 5 minutes ni entre deux jours', () => {
    const rows = buildChatRows(
      [
        message({ id: 'a', createdAt: '2026-12-13T10:00:00.000Z' }),
        message({ id: 'b', createdAt: '2026-12-13T10:02:00.000Z' }),
        message({ id: 'c', createdAt: '2026-12-13T10:30:00.000Z' }),
        message({ id: 'd', createdAt: '2026-12-13T10:31:00.000Z', senderId: 'lea' }),
      ],
      'Europe/Paris',
    );
    const grouped = Object.fromEntries(
      rows.flatMap((row) => (row.type === 'message' ? [[row.key, row.grouped]] : [])),
    );
    expect(grouped).toEqual({ a: false, b: true, c: false, d: false });
  });

  it('renvoie une liste vide sans message', () => {
    expect(buildChatRows([], 'Europe/Paris')).toEqual([]);
  });
});

describe('unseenIds', () => {
  it('les messages des autres pas encore vus, du plus récent au plus ancien ; ni les siens, ni les annonces de l’app', () => {
    const rows = buildChatRows([
      message({ id: 'a', createdAt: '2026-12-12T09:00:00.000Z', senderId: 'lea', readBy: ['lea'] }),
      message({ id: 'b', createdAt: '2026-12-13T09:00:00.000Z', senderId: 'lea', readBy: ['lea', 'camille'] }),
      message({ id: 'c', createdAt: '2026-12-13T09:01:00.000Z' }),
      message({ id: 'd', createdAt: '2026-12-13T09:02:00.000Z', senderId: 'lea', kind: 'system' }),
      message({ id: 'e', createdAt: '2026-12-13T09:03:00.000Z', senderId: 'malik', readBy: ['malik'] }),
    ]);
    expect(unseenIds(rows, 'camille')).toEqual(['e', 'a']);
  });
});

describe('receiptState / readersOf', () => {
  const members = ['camille', 'lea', 'malik'];

  it('reste en attente tant que le message n’est pas parti', () => {
    expect(receiptState(message({ status: 'pending' }), members)).toBe('pending');
    expect(receiptState(message({ status: 'failed' }), members)).toBe('pending');
    // Rangé comme « envoyé », mais il attend encore le réseau sur ce téléphone.
    expect(receiptState(message({}), members, true)).toBe('pending');
  });

  it('passe à « lu » seulement quand TOUS les autres participants ont lu', () => {
    expect(receiptState(message({ readBy: ['camille', 'lea'] }), members)).toBe('sent');
    expect(receiptState(message({ readBy: ['camille', 'lea', 'malik'] }), members)).toBe('read');
  });

  it('ne compte pas un ancien participant, et reste « envoyé » si on est seul', () => {
    expect(receiptState(message({ readBy: ['camille', 'lea', 'malik'] }), ['camille', 'lea', 'malik', 'chloe'])).toBe(
      'sent',
    );
    expect(receiptState(message({}), ['camille'])).toBe('sent');
  });

  it('liste les lecteurs sans l’auteur, dans l’ordre des participants', () => {
    expect(readersOf(message({ readBy: ['malik', 'camille', 'lea', 'parti'] }), members)).toEqual(['lea', 'malik']);
  });
});

describe('reactionEntries', () => {
  it('compte, repère mes réactions et garde l’ordre des émojis rapides', () => {
    const entries = reactionEntries({ '🎉': ['lea'], '❤️': ['camille', 'lea'], '👍': ['malik'], '😢': [] }, 'camille');
    expect(entries).toEqual([
      { emoji: '👍', count: 1, mine: false },
      { emoji: '❤️', count: 2, mine: true },
      { emoji: '🎉', count: 1, mine: false },
    ]);
  });
});

describe('quoteSnippet', () => {
  it('donne le texte sans le nom de l’auteur', () => {
    expect(quoteSnippet(message({ text: ' On se retrouve où ? ' }))).toBe('On se retrouve où ?');
    expect(quoteSnippet(message({ kind: 'photo', text: 'Le Colisée' }))).toBe('📷 Photo · Le Colisée');
    expect(quoteSnippet(message({ kind: 'system', text: 'Léa a rejoint le voyage' }))).toBe('Léa a rejoint le voyage');
  });
});

describe('mediaBox', () => {
  it('garde les proportions sans dépasser la largeur ni la hauteur', () => {
    expect(mediaBox(4000, 3000, 260, 320)).toEqual({ width: 260, height: 195 });
    expect(mediaBox(3000, 4000, 260, 320)).toEqual({ width: 240, height: 320 });
  });

  it('affiche un carré quand les dimensions sont inconnues', () => {
    expect(mediaBox(null, null, 260, 320)).toEqual({ width: 260, height: 260 });
    expect(mediaBox(0, 100, 260, 320)).toEqual({ width: 260, height: 260 });
  });

  it('garde une taille touchable pour un panorama ou une image minuscule', () => {
    expect(mediaBox(4000, 400, 260, 320)).toEqual({ width: 260, height: 120 });
    expect(mediaBox(40, 40, 260, 320)).toEqual({ width: 260, height: 260 });
  });
});

describe('formatDuration', () => {
  it('formate minutes et secondes', () => {
    expect(formatDuration(7_400)).toBe('0:07');
    expect(formatDuration(65_000)).toBe('1:05');
    expect(formatDuration(3_723_000)).toBe('1:02:03');
  });

  it('renvoie une chaîne vide si la durée est inconnue', () => {
    expect(formatDuration(null)).toBe('');
    expect(formatDuration(Number.NaN)).toBe('');
  });
});

describe('attachmentPath', () => {
  it('mène à l’écran de détail de chaque type d’élément', () => {
    expect(attachmentPath('t1', { type: 'expense', refId: 'e1' })).toBe('/trip/t1/expense/e1');
    expect(attachmentPath('t1', { type: 'checklist', refId: 'c1' })).toBe('/trip/t1/list/c1');
    expect(attachmentPath('t1', { type: 'album', refId: 'a1' })).toBe('/trip/t1/album/a1');
    expect(attachmentPath('t1', { type: 'ticket', refId: 'k1' })).toBe('/trip/t1/tickets/k1');
    expect(attachmentPath('t1', { type: 'planEvent', refId: 'p1' })).toBe('/trip/t1/planning/p1');
    const from = { name: 'Paris', latitude: 48.86, longitude: 2.35, timezone: 'Europe/Paris' };
    const journey = { vehicle: 'train' as const, from, to: { ...from, name: 'Lyon', latitude: 45.76 }, departsAt: '2027-05-12T08:00:00.000Z', arrivesAt: '2027-05-12T10:00:00.000Z' };
    expect(attachmentPath('t1', { type: 'journey', refId: 'p1', journey })).toBe('/trip/t1/journey');
    const place = readPlace({ id: 'osm:node/42', name: 'Lac', kind: 'park', latitude: 45, longitude: 6 })!;
    expect(attachmentPath('t1', { type: 'place', refId: place.id, place })).toBe('/trip/t1/discover/place/osm%3Anode%2F42');
  });
});

describe('double tap = cœur', () => {
  const base = { reactions: {} as Record<string, string[]>, status: 'sent' as const };

  it('deux touches à moins de 300 ms font un double tap, pas plus lentes ni la première seule', () => {
    expect(isDoubleTap(null, 1000)).toBe(false);
    expect(isDoubleTap(1000, 1250)).toBe(true);
    expect(isDoubleTap(1000, 1400)).toBe(false);
  });

  it('ajoute un cœur, ne le retire jamais, rien sur un message pas encore envoyé', () => {
    expect(shouldAddHeart(base, 'me')).toBe(true);
    expect(shouldAddHeart({ ...base, reactions: { [DOUBLE_TAP_EMOJI]: ['other'] } }, 'me')).toBe(true);
    expect(shouldAddHeart({ ...base, reactions: { [DOUBLE_TAP_EMOJI]: ['me'] } }, 'me')).toBe(false);
    expect(shouldAddHeart({ ...base, status: 'pending' }, 'me')).toBe(false);
    expect(shouldAddHeart({ ...base, status: 'failed' }, 'me')).toBe(false);
  });
});
