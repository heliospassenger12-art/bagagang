import { makeMessage } from '@/domain/testing';
import type { ChatMessage, ID } from '@/domain/types';

import { buildChatRows, unseenIds } from './chatModel';
import { createChatReader, MAX_LATE, type ReaderPill } from './chatReader';

const ME = 'me';
/** Une ligne fait 50 px, l'écran en montre huit. */
const LINE = 50;
const SCREEN = 400;

let clock = 0;
/** `count` messages de Léa, du plus ancien au plus récent (`read` : déjà lus). */
function said(count: number, read: boolean, name = read ? 'vu' : 'neuf'): ChatMessage[] {
  return Array.from({ length: count }, (_, index) => {
    clock += 1000;
    return makeMessage({ id: `${name}${index + 1}`, senderId: 'lea', createdAt: new Date(Date.UTC(2026, 11, 20, 8) + clock).toISOString(), readBy: read ? ['lea', ME] : ['lea'] });
  });
}

/** Une fausse liste, qui bouge et raconte ce qu'elle montre comme la vraie. */
function phone(first: ChatMessage[], looking = true) {
  let messages = first;
  let offset = 0;
  let measured = Infinity;
  const read: ID[] = [];
  const view = { pill: null as ReaderPill | null };
  const reader = createChatReader((next) => {
    view.pill = next;
  });
  const rows = () => buildChatRows(messages, 'UTC');
  const tell = () =>
    reader.listProps.onViewableItemsChanged({
      viewableItems: rows().filter((_, index) => index * LINE >= offset && (index + 1) * LINE <= offset + SCREEN),
    });
  const put = (next: number) => {
    offset = Math.min(Math.max(0, next), Math.max(0, rows().length * LINE - SCREEN));
    reader.listProps.onScroll({ nativeEvent: { contentOffset: { y: offset } } });
    tell();
  };
  /** Défilement animé, ou du doigt : l'écran passe par tout ce qu'il y a entre les deux. */
  const glide = (next: number) => {
    const from = offset;
    for (let step = 1; step <= 40; step += 1) put(from + ((next - from) * step) / 40);
  };
  const update = () => {
    const now = rows();
    reader.update({
      rows: now,
      unseen: unseenIds(now, ME),
      looking,
      mark: (ids) => {
        read.push(...ids);
        messages = messages.map((message) => (ids.includes(message.id) ? { ...message, readBy: [...message.readBy, ME] } : message));
        update();
      },
    });
  };
  reader.attach({
    scrollToOffset: ({ offset: next, animated }) => (animated ? glide(next) : put(next)),
    scrollToIndex: ({ index, viewPosition, animated }) => {
      if (index > measured) {
        measured += 30;
        reader.listProps.onScrollToIndexFailed({ index, averageItemLength: 40 });
        return;
      }
      const next = index * LINE - viewPosition * (SCREEN - LINE);
      if (animated) glide(next);
      else put(next);
    },
  });
  update();
  tell();
  jest.advanceTimersByTime(1000);
  return {
    reader,
    view,
    read,
    onScreen: () => rows().filter((_, index) => index * LINE >= offset && (index + 1) * LINE <= offset + SCREEN).map((row) => row.key),
    unseen: () => unseenIds(rows(), ME),
    drag: (to: number) => {
      glide(to);
      jest.advanceTimersByTime(1000);
    },
    press: () => {
      reader.press();
      jest.advanceTimersByTime(1000);
    },
    receive: (more: ChatMessage[]) => {
      messages = [...messages, ...more];
      update();
      tell();
      jest.advanceTimersByTime(1000);
    },
    look: (next: boolean) => {
      looking = next;
      update();
      jest.advanceTimersByTime(1000);
    },
    onlyMeasured: (count: number) => {
      measured = count;
    },
  };
}

beforeEach(() => {
  clock = 0;
  jest.useFakeTimers({ now: new Date('2026-12-20T10:00:00.000Z') });
});
afterEach(() => jest.useRealTimers());

describe('un message n’est « lu » que s’il a été vu à l’écran', () => {
  it('discussion ouverte en bas : ce qui arrive est lu, sans bouton', () => {
    const one = phone(said(30, true));
    expect(one.view.pill).toBeNull();
    one.receive(said(2, false));
    expect(one.read).toEqual(['neuf2', 'neuf1']);
    expect(one.view.pill).toBeNull();
  });

  it('on relit plus haut : rien n’est lu, le bouton le dit ; il descend, et alors seulement ils sont lus', () => {
    const one = phone(said(60, true));
    one.drag(1500);
    expect(one.view.pill).toEqual({ count: 0, side: 'below' });
    one.receive(said(2, false));
    expect(one.read).toEqual([]);
    expect(one.unseen()).toHaveLength(2);
    expect(one.view.pill).toEqual({ count: 2, side: 'below' });
    one.press();
    expect(one.onScreen()).toEqual(expect.arrayContaining(['neuf1', 'neuf2']));
    expect(one.unseen()).toEqual([]);
    expect(one.view.pill).toBeNull();
  });

  it('juste au-dessus du bas : le message caché sous la barre de saisie n’est pas lu', () => {
    const one = phone(said(30, true));
    one.drag(100);
    one.receive(said(1, false));
    expect(one.read).toEqual([]);
    expect(one.view.pill).toEqual({ count: 1, side: 'below' });
  });

  it('un autre onglet, ou l’app fermée : rien n’est lu', () => {
    const one = phone(said(30, true), false);
    one.receive(said(3, false));
    expect(one.read).toEqual([]);
    one.look(true);
    expect(one.read).toHaveLength(3);
  });

  it('ce qui était à l’écran en partant a été vu', () => {
    const one = phone(said(30, true));
    one.drag(1100);
    one.receive(said(4, false));
    one.reader.press();
    jest.advanceTimersByTime(210);
    one.look(false);
    expect(one.unseen()).toEqual([]);
  });
});

describe('ouvrir la discussion', () => {
  it('sur le premier message pas encore vu, en haut de l’écran ; la suite attend, sans défiler toute seule', () => {
    const one = phone([...said(30, true), ...said(20, false)]);
    expect(one.onScreen()[7]).toBe('neuf1');
    expect(one.unseen()).toHaveLength(12);
    expect(one.view.pill).toEqual({ count: 12, side: 'below' });
    jest.advanceTimersByTime(60_000);
    expect(one.unseen()).toHaveLength(12);
  });

  it('le bouton mène alors tout en bas ; ce qu’il a survolé reste à voir, et il y ramène', () => {
    const one = phone([...said(30, true), ...said(20, false)]);
    one.press();
    expect(one.onScreen()[0]).toBe('neuf20');
    expect(one.unseen()).toHaveLength(4);
    expect(one.view.pill).toEqual({ count: 4, side: 'above' });
    one.press();
    expect(one.unseen()).toEqual([]);
    expect(one.view.pill).toBeNull();
  });

  it('remonté aux messages survolés, le bouton les fait lire à la suite au lieu de retourner en bas sans les montrer', () => {
    const one = phone([...said(30, true), ...said(30, false)]);
    one.press();
    expect(one.view.pill).toEqual({ count: 14, side: 'above' });
    one.press();
    expect(one.view.pill).toEqual({ count: 6, side: 'below' });
    one.press();
    expect(one.onScreen()).toEqual(expect.arrayContaining(['neuf17', 'neuf22']));
    expect(one.unseen()).toEqual([]);
    expect(one.view.pill).toBeNull();
  });

  it('faire défiler du doigt : tout ce qui passe à l’écran est lu', () => {
    const one = phone([...said(30, true), ...said(20, false)]);
    one.drag(0);
    expect(one.unseen()).toEqual([]);
    expect(one.view.pill).toBeNull();
  });

  it('laissée au milieu puis rouverte plus tard : on se place sur le premier nouveau', () => {
    const one = phone(said(60, true));
    one.drag(1500);
    one.look(false);
    jest.advanceTimersByTime(3_600_000);
    one.receive(said(12, false));
    one.look(true);
    expect(one.onScreen()[7]).toBe('neuf1');
    expect(one.view.pill).toEqual({ count: 4, side: 'below' });
  });

  it('partie un instant en pleine relecture : elle garde sa place, le bouton dit ce qui est arrivé', () => {
    const one = phone(said(60, true));
    one.drag(1500);
    const place = one.onScreen();
    one.look(false);
    one.look(true);
    expect(one.onScreen()).toEqual(place);
    one.receive(said(3, false));
    expect(one.view.pill).toEqual({ count: 3, side: 'below' });
  });

  it('les messages arrivés du serveur juste après débordent l’écran : on remonte au premier, une seule fois', () => {
    const one = phone(said(30, true));
    one.receive(said(12, false));
    expect(one.onScreen()[7]).toBe('neuf1');
    expect(one.unseen()).toHaveLength(4);
  });

  it('mais pas si l’on a déjà touché à la liste, ni longtemps après', () => {
    const touched = phone(said(30, true));
    touched.drag(300);
    touched.drag(0);
    touched.receive(said(12, false));
    expect(touched.onScreen()[0]).toBe('neuf12');
    expect(touched.view.pill).toEqual({ count: 4, side: 'above' });

    const later = phone(said(30, true));
    jest.advanceTimersByTime(20_000);
    later.receive(said(12, false));
    expect(later.onScreen()[0]).toBe('neuf12');
    expect(later.view.pill).toEqual({ count: 4, side: 'above' });
  });

  it('un très long retard : les plus vieux ne comptent plus comme nouveaux', () => {
    const one = phone(said(200, false));
    expect(one.unseen()).toHaveLength(MAX_LATE - 8);
    expect(one.view.pill).toEqual({ count: MAX_LATE - 8, side: 'below' });
  });

  it('message trop loin pour être déjà mesuré : on s’en approche, puis on y arrive', () => {
    const one = phone(said(60, true));
    one.drag(1500);
    one.look(false);
    jest.advanceTimersByTime(3_600_000);
    one.receive(said(40, false));
    one.onlyMeasured(20);
    one.look(true);
    expect(one.onScreen()[7]).toBe('neuf1');
  });
});

it('envoyer un message en relisant plus haut : on descend, sans faire passer pour lus ceux qu’on survole', () => {
  const one = phone(said(60, true));
  one.drag(2500);
  one.receive(said(15, false));
  one.reader.goDown();
  jest.advanceTimersByTime(1000);
  expect(one.unseen()).toHaveLength(7);
  expect(one.view.pill).toEqual({ count: 7, side: 'above' });
});

it('écran refermé : plus rien ne se passe ensuite', () => {
  const one = phone(said(30, true));
  one.reader.dispose();
  expect(jest.getTimerCount()).toBe(0);
});
