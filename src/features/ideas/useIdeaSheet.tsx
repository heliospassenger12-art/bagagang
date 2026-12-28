import { router } from 'expo-router';
import { useRef, useState, type ReactElement } from 'react';

import type { Idea } from '@/domain/ideas';

import { IdeaSheet } from './IdeaSheet';
import { newTripPath } from './ideaPaths';

type Shown = Pick<Idea, 'place' | 'country' | 'town'>;

/** La fiche d'un lieu, commune à toutes les pages d'idées : `open(lieu)`, et l'élément à poser dans l'écran. */
export function useIdeaSheet(): { open: (idea: Shown) => void; sheet: ReactElement } {
  const [idea, setIdea] = useState<Shown | null>(null);
  const [visible, setVisible] = useState(false);
  const wantsTrip = useRef(false);
  const open = (next: Shown) => {
    setIdea(next);
    setVisible(true);
  };
  const sheet = (
    <IdeaSheet
      idea={idea}
      visible={visible}
      onClose={() => setVisible(false)}
      // Le nouveau voyage s'ouvre une fois la feuille vraiment fermée : sinon elle resterait par-dessus sur iPhone.
      onClosed={() => {
        if (!wantsTrip.current || !idea) return;
        wantsTrip.current = false;
        router.push(newTripPath(idea.town, idea.country));
      }}
      onCreateTrip={() => {
        wantsTrip.current = true;
        setVisible(false);
      }}
    />
  );
  return { open, sheet };
}
