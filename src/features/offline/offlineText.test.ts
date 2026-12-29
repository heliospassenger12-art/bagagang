import type { OfflineCategoryReport, OfflineFileRef } from '@/domain/offline';
import { OFFLINE_CATEGORIES } from '@/domain/offline';
import { t } from '@/i18n';

import { bookletLabels } from './bookletLabels';
import { CATEGORY_TEXT, categoryDetail, checkedWhen, missingFileLabel, NETWORK_NEEDS } from './offlineText';

function category(overrides: Partial<OfflineCategoryReport>): OfflineCategoryReport {
  return {
    id: 'checklists',
    count: 0,
    innerCount: null,
    dataBytes: 0,
    fileCount: 0,
    fileBytes: 0,
    unknownFiles: 0,
    missing: [],
    bytes: 0,
    complete: true,
    ...overrides,
  };
}

describe('textes de l’écran Hors ligne', () => {
  it('chaque rubrique a une icône, un titre et un pluriel qui existent', () => {
    for (const id of OFFLINE_CATEGORIES) {
      const text = CATEGORY_TEXT[id];
      expect(text.icon).toBeTruthy();
      // Une clé absente serait rendue telle quelle par `t()`.
      expect(t(text.title)).not.toBe(text.title);
      expect(categoryDetail(category({ id, count: 1, innerCount: 1, fileCount: 1 }))).not.toContain('offline.');
      expect(categoryDetail(category({ id, count: 3, innerCount: 5, fileCount: 2 }))).not.toContain('offline.');
    }
  });

  it('« Ce qui demande du réseau » cite aussi Plans / Google Maps et le partage vers une autre app', () => {
    const ids = NETWORK_NEEDS.map((need) => need.id);
    expect(ids).toEqual(['map', 'live-transit', 'radar', 'journeys', 'positions', 'geocoding', 'map-apps', 'postcard', 'book-print', 'share-out', 'weather', 'translate', 'entry-docs', 'calls', 'capcut', 'places-search', 'live-search', 'ski-search', 'stay-catalog', 'place-photos', 'transport-apps', 'booking', 'payments']);
    expect(new Set(ids).size).toBe(ids.length);
    for (const need of NETWORK_NEEDS) {
      expect(need.icon).toBeTruthy();
      expect(t(need.title)).not.toBe(need.title);
      expect(t(need.hint)).not.toBe(need.hint);
    }
    const byId = (id: string) => NETWORK_NEEDS.find((need) => need.id === id);
    const mapApps = byId('map-apps');
    expect(mapApps && t(mapApps.title)).toContain('Plans ou Google Maps');
    expect(mapApps && t(mapApps.hint)).toContain('« Y aller »');
    expect(mapApps && t(mapApps.hint)).toContain('téléchargée');
    const shareOut = byId('share-out');
    expect(shareOut && t(shareOut.hint)).toContain('WhatsApp, Mail');
    // Sans réseau, on ne conseille plus de viser un point sur une carte sans fond.
    expect(t('offline.needsNetwork.geocodingHint')).not.toContain('à la main');
    expect(t('offline.needsNetwork.geocodingHint')).toContain('Ma position actuelle');
  });

  it('détaille une rubrique : éléments, détail, fichiers', () => {
    expect(categoryDetail(category({ id: 'checklists', count: 3, innerCount: 24 }))).toBe('3 listes · 24 lignes');
    expect(categoryDetail(category({ id: 'checklists', count: 1, innerCount: 1 }))).toBe('1 liste · 1 ligne');
    expect(categoryDetail(category({ id: 'tickets', count: 2, fileCount: 2 }))).toBe('2 billets · 2 fichiers');
    expect(categoryDetail(category({ id: 'albums', count: 1, innerCount: 12, fileCount: 20 }))).toBe(
      '1 album · 12 photos et vidéos · 20 fichiers',
    );
    expect(categoryDetail(category({ id: 'planning', count: 6, innerCount: 4 }))).toBe('6 étapes · 4 sur la carte');
  });

  it('n’affiche pas un détail à zéro, et dit clairement qu’une rubrique est vide', () => {
    expect(categoryDetail(category({ id: 'planning', count: 2, innerCount: 0 }))).toBe('2 étapes');
    expect(categoryDetail(category({ id: 'chat', count: 0 }))).toBe('Rien pour l’instant');
  });

  it('nomme un fichier manquant sans jamais montrer son chemin', () => {
    const ticket: OfflineFileRef = {
      path: 'tickets/abc/secret-file.pdf',
      category: 'tickets',
      kind: 'ticket-file',
      itemTitle: 'Leonardo Express',
    };
    expect(missingFileLabel(ticket)).toBe('Fichier du billet · Leonardo Express');
    expect(missingFileLabel(ticket)).not.toContain('secret-file');
    const chat: OfflineFileRef = { path: 'chat/x.jpg', category: 'chat', kind: 'chat-photo', itemTitle: '' };
    expect(missingFileLabel(chat)).toBe('Photo envoyée dans le chat');
  });

  it('date du contrôle : « aujourd’hui à … » le jour même, date complète sinon', () => {
    const now = new Date('2027-01-09T15:00:00.000Z');
    expect(checkedWhen('2027-01-09T14:32:00.000Z', now)).toMatch(/^aujourd’hui à \d{1,2}:\d{2}$/);
    const other = checkedWhen('2027-01-02T14:32:00.000Z', now);
    expect(other).not.toContain('aujourd’hui');
    expect(other).toMatch(/2/);
  });
});

describe('textes du carnet de voyage', () => {
  const labels = bookletLabels();

  it('aucun texte vide ni clé non traduite', () => {
    const walk = (node: unknown, path: string) => {
      if (typeof node === 'string') {
        expect(`${path}=${node.trim() === '' ? 'VIDE' : 'ok'}`).toBe(`${path}=ok`);
        expect(node.startsWith('offline.') || node.startsWith('planning.') || node.startsWith('tickets.')).toBe(false);
        return;
      }
      for (const [key, value] of Object.entries(node as Record<string, unknown>)) walk(value, `${path}.${key}`);
    };
    walk(labels, 'labels');
  });

  it('garde les emplacements que le carnet remplit lui-même', () => {
    expect(labels.generatedOn).toContain('{date}');
    expect(labels.durationDays.one).toContain('{count}');
    expect(labels.durationDays.other).toContain('{count}');
    expect(labels.scopeMine).toContain('{name}');
    expect(labels.program.dayNumber).toContain('{number}');
    expect(labels.program.arrival).toContain('{time}');
    expect(labels.program.until).toContain('{time}');
    expect(labels.program.localTime).toContain('{place}');
    expect(labels.lists.progress).toContain('{done}');
    expect(labels.lists.progress).toContain('{total}');
    for (const key of ['{from}', '{amount}', '{to}']) {
      expect(labels.accounts.owes).toContain(key);
      expect(labels.accounts.settlementLine).toContain(key);
    }
  });
});
