import { useEffect, useMemo, useState } from 'react';

import type { ID } from '@/domain/types';
import { useWatching } from '@/features/live/useLiveTransit';
import { markMessagesRead } from '@/services/chat';

import { unseenIds, type ChatRow } from './chatModel';
import { createChatReader, type ChatReader, type ReaderPill } from './chatReader';

export interface Reading extends Pick<ChatReader, 'attach' | 'listProps' | 'press' | 'goDown'> {
  /** Le bouton « 2 nouveaux » à montrer. */
  pill: ReaderPill | null;
}

/**
 * Suit la lecture de la discussion : un message n'est marqué « lu » que s'il a été vu à l'écran (`chatReader.ts`).
 * `covered` : quelque chose est ouvert par-dessus la liste.
 */
export function useReading(tripId: ID, meId: ID, rows: readonly ChatRow[], covered: boolean): Reading {
  const { looking } = useWatching();
  const [pill, setPill] = useState<ReaderPill | null>(null);
  const [reader] = useState(() => createChatReader(setPill));
  const unseen = useMemo(() => unseenIds(rows, meId), [rows, meId]);
  useEffect(() => {
    const mark = (ids: ID[]) => void markMessagesRead(tripId, ids, meId).catch(() => undefined);
    reader.update({ rows, unseen, looking: looking && !covered, mark });
  }, [reader, rows, unseen, looking, covered, tripId, meId]);
  useEffect(() => () => reader.dispose(), [reader]);
  const { attach, listProps, press, goDown } = reader;
  return { pill, attach, listProps, press, goDown };
}
