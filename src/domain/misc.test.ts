/** Tests des petites briques métier : avatars, listes, rappels, partage social, chat, billets. */
import {
  QUICK_REACTIONS,
  groupMessagesByDay,
  isGroupedWithPrevious,
  messagePreview,
  pickSimulatedReply,
  toggleReaction,
  unreadCount,
} from './chat';
import { CATEGORY_ORDER, CHECKLIST_TEMPLATES, getTemplate, templatesFor } from './checklistTemplates';
import { buildItemsFromTemplate, computeProgress, groupByCategory, nextSortIndex, toggleItemPatch } from './checklists';
import { defaultReminders, formatOffset, reminderFireDate, upcomingReminders } from './reminders';
import {
  MAX_CAROUSEL,
  SOCIAL_FORMATS,
  buildCaption,
  buildHashtags,
  computeCenterCrop,
  getSocialFormat,
  hashtagify,
} from './social';
import { makeEvent, makeItem, makeMessage, makeTrip } from './testing';
import { bcbpDate, guessTicketType, parseBCBP, suggestTicketTitle, ticketTypeToPlanType } from './tickets';
import type { PlanEventType, TicketType } from './types';
import { AVATAR_COLORS, SIMULATED_TRAVELERS, initials, pickAvatarColor } from './users';

describe('users', () => {
  it('calcule les initiales', () => {
    expect(initials('Jean-Marc Dupont')).toBe('JD');
    expect(initials('Léa')).toBe('LÉ');
    expect(initials('  malik   ben  ')).toBe('MB');
    expect(initials('')).toBe('?');
    expect(initials('😀 Zoé')).toBe('😀Z');
  });

  it('fait tourner les couleurs d’avatar', () => {
    expect(pickAvatarColor(0)).toBe(AVATAR_COLORS[0]);
    expect(pickAvatarColor(AVATAR_COLORS.length)).toBe(AVATAR_COLORS[0]);
    expect(pickAvatarColor(-1)).toBe(AVATAR_COLORS[1]);
    expect(pickAvatarColor(Number.NaN)).toBe(AVATAR_COLORS[0]);
  });

  it('fournit trois faux voyageurs', () => {
    expect(SIMULATED_TRAVELERS.map((traveler) => traveler.name)).toEqual(['Léa', 'Malik', 'Chloé']);
  });
});

describe('modèles de listes', () => {
  it('a des clés uniques et des catégories connues', () => {
    const keys = CHECKLIST_TEMPLATES.map((template) => template.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const template of CHECKLIST_TEMPLATES) {
      // Seule la valise d'un animal « autre » est vide : à vous de la remplir.
      if (template.key === 'packing-other') expect(template.items).toEqual([]);
      else expect(template.items.length).toBeGreaterThan(5);
      for (const item of template.items) {
        expect(CATEGORY_ORDER).toContain(item.category);
        expect(item.label.trim()).not.toBe('');
      }
    }
  });

  it('n’a pas deux fois la même ligne dans un modèle', () => {
    for (const template of CHECKLIST_TEMPLATES) {
      const labels = template.items.map((item) => item.label);
      expect(new Set(labels).size).toBe(labels.length);
    }
  });

  it('couvre plage, ski, city-trip et week-end', () => {
    for (const key of ['packing-beach', 'packing-ski', 'packing-city', 'packing-weekend']) {
      expect(getTemplate(key)?.kind).toBe('packing');
    }
    expect(getTemplate('inconnu')).toBeUndefined();
  });

  it('propose d’abord le modèle du type de voyage, puis les génériques', () => {
    const forSki = templatesFor('packing', 'ski').map((template) => template.key);
    expect(forSki[0]).toBe('packing-ski');
    expect(forSki.slice(1, 4)).toEqual(['packing-skitour', 'packing-nordic', 'packing-essentials']);
    expect(forSki).toHaveLength(14);
    expect(templatesFor('packing', 'other')[0].key).toBe('packing-essentials');
    expect(templatesFor('todo', 'beach').map((template) => template.key).slice(0, 2)).toEqual(['todo-preparation', 'todo-departure']);
    expect(templatesFor('todo', 'trek')[0].key).toBe('todo-trek');
  });

  it('les to-do ne contiennent que des tâches', () => {
    for (const template of templatesFor('todo', null)) {
      expect(template.items.every((item) => item.category === 'tasks')).toBe(true);
    }
  });
});

describe('checklists', () => {
  it('calcule la progression', () => {
    expect(computeProgress([])).toEqual({ done: 0, total: 0, ratio: 0 });
    const items = [makeItem({ done: true }), makeItem(), makeItem({ done: true }), makeItem()];
    expect(computeProgress(items)).toEqual({ done: 2, total: 4, ratio: 0.5 });
  });

  it('coche avec le nom et l’heure, décoche en effaçant', () => {
    const now = '2027-05-10T18:00:00.000Z';
    expect(toggleItemPatch({ done: false }, 'lea', now)).toEqual({ done: true, doneBy: 'lea', doneAt: now });
    expect(toggleItemPatch({ done: true }, 'lea', now)).toEqual({ done: false, doneBy: null, doneAt: null });
  });

  it('regroupe par catégorie dans l’ordre habituel et trie par position', () => {
    const items = [
      makeItem({ label: 'Chargeur', category: 'electronics', sortIndex: 0 }),
      makeItem({ label: 'T-shirts', category: 'clothes', sortIndex: 2 }),
      makeItem({ label: 'Pull', category: 'clothes', sortIndex: 1, done: true }),
      makeItem({ label: 'Passeport', category: 'documents', sortIndex: 5 }),
    ];
    const groups = groupByCategory(items, { hideDone: false });
    expect(groups.map((group) => group.category)).toEqual(['documents', 'clothes', 'electronics']);
    expect(groups[1].items.map((item) => item.label)).toEqual(['Pull', 'T-shirts']);
    expect(groups[1]).toMatchObject({ done: 1, total: 2 });
  });

  it('masque les lignes effectuées sans fausser les compteurs', () => {
    const items = [
      makeItem({ category: 'clothes', done: true }),
      makeItem({ category: 'clothes' }),
      makeItem({ category: 'health', done: true }),
    ];
    const groups = groupByCategory(items, { hideDone: true });
    expect(groups.map((group) => group.category)).toEqual(['clothes', 'health']);
    expect(groups[0].items).toHaveLength(1);
    expect(groups[0]).toMatchObject({ done: 1, total: 2 });
    // Catégorie entièrement cochée : toujours présente (compteur visible), mais sans ligne.
    expect(groups[1].items).toHaveLength(0);
  });

  it('place une nouvelle ligne en dernier', () => {
    expect(nextSortIndex([])).toBe(0);
    expect(nextSortIndex([{ sortIndex: 3 }, { sortIndex: 7 }, { sortIndex: 1 }])).toBe(8);
  });

  it('crée les lignes d’un modèle', () => {
    const template = getTemplate('packing-beach')!;
    let n = 0;
    const items = buildItemsFromTemplate(template, { checklistId: 'list-9', tripId: 'trip-1', addedBy: 'me' }, () => {
      n += 1;
      return { id: `i${n}`, createdAt: 'now', updatedAt: 'now' };
    });
    expect(items).toHaveLength(template.items.length);
    expect(new Set(items.map((item) => item.id)).size).toBe(items.length);
    expect(items.every((item) => !item.done && item.checklistId === 'list-9' && item.addedBy === 'me')).toBe(true);
    expect(items.map((item) => item.sortIndex)).toEqual(items.map((_, index) => index));
    expect(items.find((item) => item.label === 'Maillots de bain')?.quantity).toBe(2);
    expect(items.find((item) => item.label === 'Crème solaire')?.quantity).toBe(1);
  });
});

describe('rappels', () => {
  it('propose des rappels pour chaque type d’événement', () => {
    const types: PlanEventType[] = ['flight', 'train', 'bus', 'car', 'boat', 'lodging', 'activity', 'other'];
    for (const type of types) {
      const presets = defaultReminders(type);
      expect(presets.length).toBeGreaterThan(0);
      expect(presets.every((preset) => preset.offsetMinutes > 0 && preset.label !== '')).toBe(true);
    }
    expect(defaultReminders('flight').map((preset) => preset.offsetMinutes)).toEqual([1440, 180, 45]);
  });

  it('renvoie une copie (modifier le résultat ne change pas les réglages)', () => {
    defaultReminders('train')[0].offsetMinutes = 1;
    expect(defaultReminders('train')[0].offsetMinutes).toBe(60);
  });

  it('écrit les délais en clair', () => {
    expect(formatOffset(0)).toBe('À l’heure');
    expect(formatOffset(45)).toBe('45 min avant');
    expect(formatOffset(60)).toBe('1 h avant');
    expect(formatOffset(90)).toBe('1 h 30 avant');
    expect(formatOffset(180)).toBe('3 h avant');
    expect(formatOffset(1440)).toBe('1 j avant');
    expect(formatOffset(2880)).toBe('2 j avant');
  });

  it('calcule l’instant de la notification', () => {
    expect(reminderFireDate('2027-05-12T06:30:00.000Z', 45).toISOString()).toBe('2027-05-12T05:45:00.000Z');
  });

  it('liste les rappels à venir, du plus proche au plus lointain, avec l’heure locale de l’événement', () => {
    const event = makeEvent({
      reminders: [
        { id: 'r-boarding', offsetMinutes: 45, label: 'Embarquement' },
        { id: 'r-checkin', offsetMinutes: 1440, label: 'Enregistrement en ligne' },
        { id: 'r-leave', offsetMinutes: 180, label: 'Départ pour l’aéroport' },
      ],
    });
    const now = new Date('2027-05-11T12:00:00.000Z'); // le rappel de la veille (06:30) est déjà passé
    const reminders = upcomingReminders([event], now, true);
    expect(reminders.map((reminder) => reminder.key)).toEqual(['event-1:r-leave', 'event-1:r-boarding']);
    expect(reminders[0].fireAt.toISOString()).toBe('2027-05-12T03:30:00.000Z');
    expect(reminders[0].title).toBe('Départ pour l’aéroport');
    // 06:30 UTC = 08:30 à Paris en mai.
    expect(reminders[0].body).toBe('Vol Paris → Rome — mer. 12 mai · 08:30 · Paris CDG');
    // Discret : le titre dit quoi faire, le reste ne se lit pas sur l'écran verrouillé.
    const discreet = upcomingReminders([event], now, false);
    expect(discreet.map(({ title, body }) => ({ title, body }))).toEqual([
      { title: 'Départ pour l’aéroport', body: 'Ouvrez BagaGang pour le détail.' },
      { title: 'Embarquement', body: 'Ouvrez BagaGang pour le détail.' },
    ]);
    expect(discreet.map((reminder) => reminder.fireAt)).toEqual(reminders.map((reminder) => reminder.fireAt));
  });

  it('ignore les rappels passés et les dates illisibles', () => {
    const past = makeEvent({ id: 'old', startsAt: '2020-01-01T10:00:00.000Z', reminders: [{ id: 'r', offsetMinutes: 30, label: 'x' }] });
    const broken = makeEvent({ id: 'bad', startsAt: 'pas une date', reminders: [{ id: 'r', offsetMinutes: 30, label: 'x' }] });
    expect(upcomingReminders([past, broken], new Date('2027-01-01T00:00:00.000Z'), true)).toEqual([]);
  });
});

describe('partage social', () => {
  it('propose original, 1:1, 4:5 et 9:16', () => {
    expect(SOCIAL_FORMATS.map((format) => format.id)).toEqual(['original', '1:1', '4:5', '9:16']);
    expect(getSocialFormat('9:16')).toMatchObject({ width: 1080, height: 1920 });
    expect(getSocialFormat('original').ratio).toBeNull();
    for (const format of SOCIAL_FORMATS) {
      if (format.ratio !== null) expect(format.width! / format.height!).toBeCloseTo(format.ratio, 5);
    }
    expect(MAX_CAROUSEL).toBe(10);
  });

  it('recadre au centre une photo paysage en carré', () => {
    expect(computeCenterCrop(4000, 3000, 1)).toEqual({ originX: 500, originY: 0, width: 3000, height: 3000 });
  });

  it('recadre au centre une photo portrait en 9:16 et en 4:5', () => {
    expect(computeCenterCrop(3000, 4000, 9 / 16)).toEqual({ originX: 375, originY: 0, width: 2250, height: 4000 });
    expect(computeCenterCrop(3000, 4000, 4 / 5)).toEqual({ originX: 0, originY: 125, width: 3000, height: 3750 });
  });

  it('ne recadre pas une image déjà au bon format', () => {
    expect(computeCenterCrop(1080, 1920, 9 / 16)).toEqual({ originX: 0, originY: 0, width: 1080, height: 1920 });
  });

  it('ne sort jamais de l’image, quelles que soient les dimensions', () => {
    for (const [width, height] of [[1, 1], [1, 5000], [5000, 1], [1179, 2556], [4032, 3024], [333, 777]]) {
      for (const ratio of [1, 4 / 5, 9 / 16]) {
        const crop = computeCenterCrop(width, height, ratio);
        expect(crop.width).toBeGreaterThanOrEqual(1);
        expect(crop.height).toBeGreaterThanOrEqual(1);
        expect(crop.originX).toBeGreaterThanOrEqual(0);
        expect(crop.originY).toBeGreaterThanOrEqual(0);
        expect(crop.originX + crop.width).toBeLessThanOrEqual(width);
        expect(crop.originY + crop.height).toBeLessThanOrEqual(height);
      }
    }
  });

  it('renvoie l’image entière pour un format invalide', () => {
    expect(computeCenterCrop(800, 600, 0)).toEqual({ originX: 0, originY: 0, width: 800, height: 600 });
  });

  it('fabrique des hashtags propres', () => {
    expect(hashtagify('Rome')).toBe('#Rome');
    expect(hashtagify('Côte d’Azur')).toBe('#CoteDAzur');
    expect(hashtagify('new york')).toBe('#NewYork');
    expect(hashtagify('São Paulo, Brésil')).toBe('#SaoPauloBresil');
    expect(hashtagify(' !!! ')).toBe('');
  });

  it('propose des hashtags sans doublon', () => {
    const trip = makeTrip({ destination: 'Rome', type: 'city' });
    expect(buildHashtags(trip)).toEqual(['#Rome', '#CityTrip', '#Voyage', '#BagaGang']);
    expect(buildHashtags(trip, 'Rome')).toEqual(['#Rome', '#CityTrip', '#Voyage', '#BagaGang']);
    expect(buildHashtags(trip, 'Colisée')).toEqual(['#Rome', '#Colisee', '#CityTrip', '#Voyage', '#BagaGang']);
    expect(buildHashtags(trip, 'Jour 1')).toEqual(['#Rome', '#CityTrip', '#Voyage', '#BagaGang']);
    expect(buildHashtags(makeTrip({ destination: 'Lisbonne', type: 'other' }))).toEqual(['#Lisbonne', '#Voyage', '#BagaGang']);
    expect(buildHashtags(makeTrip({ destination: 'Sagres (Faro) (2 nuits) → Lagos, Portugal', type: 'other' }))[0]).toBe('#Sagres');
  });

  it('pré-remplit une légende avec lieu, dates, album et hashtags', () => {
    const caption = buildCaption({ trip: makeTrip(), albumName: 'Colisée' });
    expect(caption).toBe('📍 Rome · 12–15 mai 2027\nColisée\n\n#Rome #Colisee #CityTrip #Voyage #BagaGang');
    expect(buildCaption({ trip: makeTrip() })).toBe('📍 Rome · 12–15 mai 2027\n\n#Rome #CityTrip #Voyage #BagaGang');
  });
});

describe('chat', () => {
  it('ajoute puis retire une réaction sans modifier l’objet d’origine', () => {
    const start = { '👍': ['lea'] };
    const added = toggleReaction(start, '👍', 'me');
    expect(added).toEqual({ '👍': ['lea', 'me'] });
    expect(start).toEqual({ '👍': ['lea'] });
    const other = toggleReaction(added, '❤️', 'me');
    expect(other).toEqual({ '👍': ['lea', 'me'], '❤️': ['me'] });
    const removed = toggleReaction(toggleReaction(other, '❤️', 'me'), '👍', 'lea');
    expect(removed).toEqual({ '👍': ['me'] });
    expect(QUICK_REACTIONS).toHaveLength(6);
  });

  it('compte les non-lus des autres seulement', () => {
    const messages = [
      makeMessage({ senderId: 'lea' }),
      makeMessage({ senderId: 'lea', readBy: ['me'] }),
      makeMessage({ senderId: 'me' }),
      makeMessage({ senderId: 'malik', kind: 'system' }),
      makeMessage({ senderId: 'malik' }),
    ];
    expect(unreadCount(messages, 'me')).toBe(2);
    expect(unreadCount(messages, 'lea')).toBe(2);
  });

  it('regroupe les messages par jour dans le fuseau demandé', () => {
    const messages = [
      makeMessage({ id: 'c', createdAt: '2027-05-12T22:30:00.000Z' }), // 00:30 le 13 à Paris
      makeMessage({ id: 'a', createdAt: '2027-05-12T08:00:00.000Z' }),
      makeMessage({ id: 'b', createdAt: '2027-05-12T09:00:00.000Z' }),
    ];
    const groups = groupMessagesByDay(messages, 'Europe/Paris');
    expect(groups.map((group) => group.day)).toEqual(['2027-05-12', '2027-05-13']);
    expect(groups[0].items.map((message) => message.id)).toEqual(['a', 'b']);
    expect(groupMessagesByDay(messages, 'UTC')).toHaveLength(1);
  });

  it('résume un message pour un aperçu', () => {
    expect(messagePreview(makeMessage({ text: '  On mange où ?  ' }), 'Léa')).toBe('Léa : On mange où ?');
    expect(messagePreview(makeMessage({ kind: 'photo', text: '' }), 'Léa')).toBe('Léa : 📷 Photo');
    expect(messagePreview(makeMessage({ kind: 'video', text: 'Regardez !' }), 'Léa')).toBe('Léa : 🎬 Vidéo · Regardez !');
    expect(
      messagePreview(makeMessage({ kind: 'attachment', text: '', attachment: { type: 'expense', refId: 'e1' } }), 'Malik'),
    ).toBe('Malik : 💶 Dépense');
    const from = { name: 'Paris', latitude: 48.86, longitude: 2.35, timezone: 'Europe/Paris' };
    const journey = { vehicle: 'train' as const, from, to: { ...from, name: 'Lyon', latitude: 45.76 }, departsAt: '2027-05-12T08:00:00.000Z', arrivesAt: '2027-05-12T10:00:00.000Z' };
    expect(
      messagePreview(makeMessage({ kind: 'attachment', text: '🚆 Paris → Lyon · mer. 12 mai · 10:00', attachment: { type: 'journey', refId: 'j1', journey } }), 'Malik'),
    ).toBe('Malik : 🚆 Paris → Lyon');
    expect(messagePreview(makeMessage({ kind: 'system', text: 'Léa a rejoint le voyage' }), 'Léa')).toBe(
      'Léa a rejoint le voyage',
    );
  });

  it('colle les messages rapprochés du même auteur', () => {
    const first = makeMessage({ senderId: 'lea', createdAt: '2027-05-12T08:00:00.000Z' });
    const soon = makeMessage({ senderId: 'lea', createdAt: '2027-05-12T08:03:00.000Z' });
    const late = makeMessage({ senderId: 'lea', createdAt: '2027-05-12T08:10:00.000Z' });
    const other = makeMessage({ senderId: 'me', createdAt: '2027-05-12T08:01:00.000Z' });
    expect(isGroupedWithPrevious(first, soon)).toBe(true);
    expect(isGroupedWithPrevious(first, late)).toBe(false);
    expect(isGroupedWithPrevious(first, other)).toBe(false);
    expect(isGroupedWithPrevious(undefined, first)).toBe(false);
    expect(isGroupedWithPrevious(makeMessage({ kind: 'system', senderId: 'lea' }), soon)).toBe(false);
  });

  it('choisit une réponse simulée de façon reproductible', () => {
    expect(pickSimulatedReply(3)).toBe(pickSimulatedReply(3));
    expect(typeof pickSimulatedReply(-7.5)).toBe('string');
    expect(typeof pickSimulatedReply(Number.NaN)).toBe('string');
  });
});

describe('billets', () => {
  // Exemple officiel de la norme IATA (résolution 792).
  const SAMPLE = 'M1DESMARAIS/LUC       EABC123 YULFRAAC 0834 326J001A0025 100';

  it('lit une carte d’embarquement', () => {
    expect(parseBCBP(SAMPLE)).toEqual({
      passengerName: 'Luc Desmarais',
      pnr: 'ABC123',
      from: 'YUL',
      to: 'FRA',
      carrier: 'AC',
      flightNumber: 'AC834',
      dayOfYear: 326,
      seat: '1A',
      compartment: 'J',
    });
  });

  /** Fabrique un code-barres de test en respectant les positions fixes de la norme. */
  const boardingPass = (name: string) =>
    `M1${name.padEnd(20).slice(0, 20)}E${'ABC123'.padEnd(7)}CDGFCO${'AF'.padEnd(3)}${'1204'.padEnd(5)}132Y012C0042 100`;

  it('gère les noms composés et les prénoms absents', () => {
    const composed = boardingPass('DUPONT-MARTIN/JEAN P');
    expect(parseBCBP(composed)?.passengerName).toBe('Jean P Dupont-Martin');
    expect(parseBCBP(composed)).toMatchObject({ from: 'CDG', to: 'FCO', flightNumber: 'AF1204', seat: '12C' });
    expect(parseBCBP(boardingPass('DUPONT'))?.passengerName).toBe('Dupont');
    expect(parseBCBP(boardingPass("D'ARTAGNAN/CHARLES"))?.passengerName).toBe("Charles D'Artagnan");
  });

  it('refuse ce qui n’est pas une carte d’embarquement', () => {
    expect(parseBCBP('')).toBeNull();
    expect(parseBCBP('https://exemple.fr/billet/123456789012345678901234567890123456789012345')).toBeNull();
    expect(parseBCBP(SAMPLE.slice(0, 40))).toBeNull();
    expect(parseBCBP(SAMPLE.replace('YULFRA', 'Y1LFRA'))).toBeNull();
    expect(parseBCBP(SAMPLE.replace(' 326J', ' 999J'))).toBeNull();
    expect(parseBCBP(`X${SAMPLE.slice(1)}`)).toBeNull();
  });

  it('retrouve la date du vol à partir du jour de l’année', () => {
    // Jour 132 = 12 mai (année non bissextile).
    expect(bcbpDate(132, new Date(2027, 3, 1))).toBe('2027-05-12');
    // Billet de janvier scanné en décembre : c'est pour l'an prochain.
    expect(bcbpDate(10, new Date(2026, 11, 13))).toBe('2027-01-10');
    // Vol d'hier : reste cette année.
    expect(bcbpDate(132, new Date(2027, 4, 13))).toBe('2027-05-12');
  });

  it('devine le type de billet d’après le nom du fichier', () => {
    const cases: [string, TicketType][] = [
      ['Boarding pass AF1204.pdf', 'flight'],
      ['carte_embarquement_easyjet.pdf', 'flight'],
      ['Billet SNCF Paris-Lyon.pdf', 'train'],
      ['e-billet OUIGO.pdf', 'train'],
      ['FlixBus_reservation.pdf', 'bus'],
      ['Traversée Corsica Ferries.pdf', 'boat'],
      ['Confirmation Booking hôtel Roma.pdf', 'hotel'],
      ['Billets concert Coldplay.pdf', 'concert'],
      ['Musée du Vatican.png', 'concert'],
      ['scan_0042.jpg', 'other'],
    ];
    for (const [name, type] of cases) {
      expect([name, guessTicketType(name)]).toEqual([name, type]);
    }
  });

  it('ne confond pas un mot qui contient « ter » ou « vol » avec un train ou un vol', () => {
    expect(guessTicketType('Assurance volontaire.pdf')).toBe('other');
    expect(guessTicketType('Master class.pdf')).toBe('other');
  });

  it('fait correspondre billet et événement du planning', () => {
    expect(ticketTypeToPlanType('flight')).toBe('flight');
    expect(ticketTypeToPlanType('hotel')).toBe('lodging');
    expect(ticketTypeToPlanType('concert')).toBe('activity');
    expect(ticketTypeToPlanType('other')).toBe('other');
  });

  it('propose un titre', () => {
    expect(suggestTicketTitle('flight', { reference: 'AC834', from: 'YUL', to: 'FRA' })).toBe('Vol AC834 YUL → FRA');
    expect(suggestTicketTitle('train', { from: 'Paris', to: 'Lyon' })).toBe('Train Paris → Lyon');
    expect(suggestTicketTitle('train', { to: 'Lyon' })).toBe('Train → Lyon');
    expect(suggestTicketTitle('hotel')).toBe('Hôtel');
  });
});
