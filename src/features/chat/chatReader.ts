/**
 * Ce qui a VRAIMENT été vu de la discussion. Un message n'est « lu » que s'il est passé à l'écran, la discussion ouverte devant
 * soi : pas parce qu'elle était ouverte plus haut, ni parce que l'app l'a survolé en descendant toute seule. Décide aussi du
 * bouton « 2 nouveaux » et du message montré en ouvrant la discussion.
 *
 * Sans React : l'écran lui raconte la liste (`useReading.ts`), il répond. Testé dans `chatReader.test.ts`.
 */
import type { ID } from '@/domain/types';

import type { ChatRow } from './chatModel';

/** La liste « inversée » : la ligne 0 est tout en bas ; `viewPosition` 1 pose une ligne tout en haut de l'écran. */
export interface ReaderList {
  scrollToIndex(params: { index: number; viewPosition: number; animated: boolean }): void;
  scrollToOffset(params: { offset: number; animated: boolean }): void;
}

export interface ReaderState {
  rows: readonly ChatRow[];
  /** Messages des autres pas encore vus, du plus récent au plus ancien, comme les lignes (`unseenIds`). */
  unseen: readonly ID[];
  /** La discussion est devant la personne : onglet ouvert, app au premier plan, rien par-dessus. */
  looking: boolean;
  /** Reçoit les messages qui viennent d'être vus. */
  mark: (ids: ID[]) => void;
}

/** Le bouton qui flotte : combien de messages pas encore vus, et de quel côté. `count` 0 : seulement « tout en bas ». */
export interface ReaderPill {
  count: number;
  side: 'above' | 'below';
}

/** On fait le point au plus cinq fois par seconde ; un défilement est fini quand plus rien ne bouge pendant ce temps. */
const CALM_MS = 200;
/** Le temps que la liste se mesure, à l'ouverture. */
const MEASURE_MS = 40;
/** Juste après l'ouverture, des messages arrivent encore du serveur : on se place aussi sur le premier de ceux-là. */
const ARRIVAL_MS = 10_000;
/** Parti un instant en pleine relecture (une photo, une carte) : on retrouve sa place, le bouton dit ce qui est arrivé. */
const KEEP_PLACE_MS = 2 * 60_000;
/** Remonté plus haut que cela, le bouton qui redescend apparaît. */
const FAR_PX = 600;
/** Un retard plus long ne se rattrape pas message par message : les plus vieux ne comptent plus comme nouveaux. */
export const MAX_LATE = 50;
const MAX_TRIES = 12;

export function createChatReader(show: (pill: ReaderPill | null) => void) {
  let state: ReaderState = { rows: [], unseen: [], looking: false, mark: () => undefined };
  let list: ReaderList | null = null;
  /** À l'écran en ce moment. */
  let visible = new Set<string>();
  /** Passé à l'écran depuis le dernier point. */
  const seen = new Set<string>();
  /** Déjà dits « lus », en attendant que la liste le sache. */
  const marked = new Set<ID>();
  let pill: ReaderPill | null = null;
  let offset = 0;
  /** L'app fait défiler la liste elle-même : ce qu'elle survole n'est pas lu. */
  let jump: { id: ID | null; tries: number } | null = null;
  let movedAt = 0;
  /** `now` : on vient d'ouvrir ; `soon` : des messages peuvent encore arriver. */
  let arriving: 'now' | 'soon' | null = null;
  let arrivedAt = 0;
  let leftAt = 0;
  let calm: ReturnType<typeof setTimeout> | null = null;
  let measure: ReturnType<typeof setTimeout> | null = null;

  /** Le premier à lire : le plus ANCIEN des messages pas encore vus, sans remonter plus loin que `MAX_LATE`. */
  const oldest = (ids: readonly ID[]): ID | undefined => ids[Math.min(ids.length, MAX_LATE) - 1];
  const missed = (): ID[] => state.unseen.slice(0, MAX_LATE).filter((id) => !visible.has(id) && !marked.has(id));

  const sideOf = (id: ID): ReaderPill['side'] => {
    for (const row of state.rows) {
      if (row.key === id) return 'below';
      if (visible.has(row.key)) return 'above';
    }
    return 'below';
  };

  /** Ce message suit juste ce qu'on lit : on est déjà au bon endroit. */
  const isNext = (id: ID): boolean => {
    const index = state.rows.findIndex((row) => row.key === id);
    const before = state.rows.slice(index + 1).find((row) => row.type === 'message');
    return !!before && visible.has(before.key);
  };

  const startJump = (id: ID | null, tries = 0): void => {
    jump = { id, tries };
    movedAt = Date.now();
    wake();
  };

  const goTo = (id: ID, animated: boolean, tries = 0): void => {
    const index = state.rows.findIndex((row) => row.key === id);
    if (index < 0 || !list) return;
    startJump(id, tries);
    list.scrollToIndex({ index, viewPosition: 1, animated });
  };

  const goDown = (): void => {
    startJump(null);
    // Liste inversée : la position 0 est le bas, là où arrivent les nouveaux messages.
    list?.scrollToOffset({ offset: 0, animated: true });
  };

  /** On ouvre sur le premier message pas encore vu, en haut de l'écran ; s'ils tiennent tous, on est simplement en bas. */
  const land = (): void => {
    if (!arriving || !state.looking || visible.size === 0) return;
    if (Date.now() - arrivedAt > ARRIVAL_MS) {
      arriving = null;
      return;
    }
    const opening = arriving === 'now';
    arriving = 'soon';
    const first = oldest(state.unseen);
    if (!first || visible.has(first) || (!opening && sideOf(first) === 'below')) return;
    arriving = null;
    goTo(first, false);
  };

  const flush = (): void => {
    const ids = state.unseen.filter((id, index) => (index >= MAX_LATE || seen.has(id)) && !marked.has(id));
    seen.clear();
    if (ids.length === 0) return;
    ids.forEach((id) => marked.add(id));
    state.mark(ids);
  };

  const report = (): void => {
    if (visible.size === 0 && state.rows.length > 0) return;
    const ids = missed();
    const first = oldest(ids);
    const next: ReaderPill | null = first ? { count: ids.length, side: sideOf(first) } : offset > FAR_PX ? { count: 0, side: 'below' } : null;
    if (next?.count === pill?.count && next?.side === pill?.side) return;
    pill = next;
    show(next);
  };

  /** Faire le point : ce qui vient d'être vu, ce qui reste à voir. */
  const settle = (): void => {
    calm = null;
    if (jump) {
      if (Date.now() - movedAt < CALM_MS) {
        wake();
        return;
      }
      jump = null;
    }
    if (state.looking) {
      land();
      if (!jump) visible.forEach((key) => seen.add(key));
      flush();
    }
    report();
  };

  function wake(): void {
    calm ??= setTimeout(settle, CALM_MS);
  }

  return {
    /** Référence à donner à la liste. */
    attach(next: ReaderList | null): void {
      list = next;
      if (next) return;
      visible = new Set();
      offset = 0;
    },

    /** À donner à la liste : toujours les mêmes objets, elle refuse qu'ils changent. */
    listProps: {
      /** Vu : le message entier à l'écran ou, s'il est très grand, un bon tiers de l'écran. */
      viewabilityConfig: { viewAreaCoveragePercentThreshold: 30 },
      onViewableItemsChanged({ viewableItems }: { viewableItems: readonly { key: string }[] }): void {
        visible = new Set(viewableItems.map((item) => item.key));
        // En arrivant, on se place d'abord : ce qu'on aperçoit avant n'est pas lu.
        if (arriving) {
          measure ??= setTimeout(() => {
            measure = null;
            land();
          }, MEASURE_MS);
        } else if (state.looking && !jump) {
          visible.forEach((key) => seen.add(key));
        }
        wake();
      },
      onScroll({ nativeEvent }: { nativeEvent: { contentOffset: { y: number } } }): void {
        const { y } = nativeEvent.contentOffset;
        if (jump) movedAt = Date.now();
        else if (Math.abs(y - offset) > 4) arriving = null;
        if (y > FAR_PX !== offset > FAR_PX) wake();
        offset = y;
      },
      /** Trop loin pour être déjà mesuré : on s'en approche, puis on recommence. */
      onScrollToIndexFailed({ index, averageItemLength }: { index: number; averageItemLength: number }): void {
        list?.scrollToOffset({ offset: index * averageItemLength, animated: false });
        const target = jump;
        if (!target?.id || target.tries >= MAX_TRIES) return;
        setTimeout(() => {
          if (jump === target && target.id) goTo(target.id, false, target.tries + 1);
        }, MEASURE_MS * 2);
      },
    },

    update(next: ReaderState): void {
      const before = state.looking;
      if (before && !next.looking) {
        flush();
        leftAt = Date.now();
      }
      state = next;
      marked.forEach((id) => {
        if (!next.unseen.includes(id)) marked.delete(id);
      });
      if (!before && next.looking) {
        arrivedAt = Date.now();
        arriving = offset > FAR_PX && arrivedAt - leftAt < KEEP_PLACE_MS ? null : 'now';
        land();
      }
      wake();
    },

    /**
     * Le bouton : au premier message pas encore vu. Tout en bas s'il n'y en a pas, ou s'ils suivent juste ce qu'on lit et vont
     * jusqu'au dernier : on voit alors les plus récents (sinon, en bas, on n'en verrait aucun).
     */
    press(): void {
      const ids = missed();
      const first = oldest(ids);
      const last = state.rows.find((row) => row.type === 'message');
      if (!first || (isNext(first) && ids[0] === last?.key)) goDown();
      else goTo(first, true);
    },

    /** Après un envoi : on descend voir son message, sans faire passer pour lus ceux qu'on survole. */
    goDown,

    dispose(): void {
      if (state.looking) flush();
      if (calm) clearTimeout(calm);
      if (measure) clearTimeout(measure);
      calm = null;
      measure = null;
      jump = null;
    },
  };
}

export type ChatReader = ReturnType<typeof createChatReader>;
