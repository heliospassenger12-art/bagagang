import { useState } from 'react';

import { useRows } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { session } from '@/data/session';
import { budgetShared, myBudgetOf } from '@/domain/budget';
import { GROUP, PRIVATE } from '@/domain/permissions';
import { errorMessage } from '@/features/common/errorMessage';
import { ForWhomSheet, useTogether } from '@/features/common/SaveFor';
import { useMyProfile } from '@/features/profile/useMyProfile';
import { t } from '@/i18n';
import { setMyInterestsShare } from '@/services/discover';
import { haptics } from '@/services/haptics';
import { useToast } from '@/ui';

const ASKED = 'wishes-for';

/**
 * Qui voit mes envies ? À plusieurs, la PREMIÈRE envie d'un voyage pose la question, une seule fois : « Juste moi » ou « Tout le gang ».
 * Ensuite, chaque cœur dit seulement qui la voit. Poser `sheet` dans l'écran.
 */
export function useWishShare(ctx: TripContext) {
  const { tripId, trip, me } = ctx;
  const toast = useToast();
  const together = useTogether(trip, me.id);
  const row = useRows('tripInterests', (item) => item.tripId === tripId && item.ownerId === me.id, [tripId, me.id])[0];
  const profile = useMyProfile(me.id);
  const [asking, setAsking] = useState(false);
  const isPrivate = (row?.visibility ?? 'private') === 'private';

  /** Partage MES goûts et envies avec le gang, ou les reprend, et dit ce qu'il voit : jamais le budget, qui se montre à part. */
  const share = async (group: boolean) => {
    // Réglé : un cœur ne le demandera plus pour ce voyage.
    session.dismissStep(tripId, ASKED);
    const budget = myBudgetOf(row, profile, tripId);
    try {
      const saved = await setMyInterestsShare(tripId, group ? GROUP : PRIVATE, me.id);
      haptics.light();
      if (group) toast.show(t(budget && !budgetShared(saved) ? 'wishes.sharedNotBudget' : 'wishes.shared'), { icon: 'people' });
      else toast.show(t('wishes.keptPrivate'), { icon: 'lock-closed' });
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };

  /** À lancer après chaque envie ajoutée. `said` : ce qui se dit à la place de « Dans vos envies… » ; `null` : rien. */
  const wished = (said?: string | null) => {
    // Lu au moment du geste : la réponse a pu être donnée depuis le dernier affichage.
    if (together && isPrivate && !session.get().dismissedStepsByTrip?.[tripId]?.includes(ASKED)) {
      session.dismissStep(tripId, ASKED);
      setAsking(true);
      return;
    }
    if (said === null) return;
    toast.show(said ?? t(!together ? 'wishes.wished' : isPrivate ? 'wishes.wishedMine' : 'wishes.wishedGang'), { tone: 'success', icon: 'heart' });
  };

  const sheet = (
    <ForWhomSheet
      visible={asking}
      title={t('wishes.keepFor')}
      onClose={() => setAsking(false)}
      onAnswer={(answer) => (answer.visibility === 'private' ? toast.show(t('wishes.keptPrivate'), { icon: 'lock-closed' }) : void share(true))}
    />
  );
  return { together, isPrivate, share, wished, sheet };
}
