import { useRef } from 'react';
import { View } from 'react-native';
import type { KeyboardAwareScrollViewRef } from 'react-native-keyboard-controller';

import type { TripContext } from '@/data/hooks';
import { t } from '@/i18n';
import { useParty } from '@/services/companions';
import { Button, useTheme } from '@/ui';

import { CompanionCounters } from './CompanionCounters';
import { StepScreen } from './StepScreen';
import { TravelersStage } from './TravelersStage';

export interface WhoStepProps {
  ctx: TripContext;
  caption: string;
  onBack: () => void;
  /** `solo` : la personne a dit partir seule (« Passer » ne le dit pas). */
  onNext: (solo: boolean) => void;
}

/**
 * Question 2, « Qui vient ? » : on compte (adultes, enfants, animaux), chacun apparaît dessiné. Tout est enregistré AU
 * FUR ET À MESURE : revenir, passer ou fermer l'app ne perd rien. Ni prénoms ni invitation ici : on invite à la fin,
 * quand le voyage est prêt (demande du propriétaire, 24/12).
 */
export function WhoStep({ ctx, caption, onBack, onNext }: WhoStepProps) {
  const { spacing } = useTheme();
  const scroller = useRef<KeyboardAwareScrollViewRef>(null);
  const alone = useParty(ctx.trip, ctx.me.id).total < 2;
  return (
    <StepScreen
      step={2}
      title={t('trip.start.whoTitle')}
      caption={caption}
      onBack={onBack}
      onSkip={alone ? () => onNext(false) : undefined}
      scrollRef={scroller}
      testID="trip-start-who"
      pinned={<TravelersStage ctx={ctx} />}
      footer={<Button title={t(alone ? 'trip.start.solo' : 'trip.start.next')} variant="accent" onPress={() => onNext(alone)} size="lg" fullWidth testID="trip-start-next" />}>
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md }}>
        <CompanionCounters trip={ctx.trip} meId={ctx.me.id} scroller={scroller} />
      </View>
    </StepScreen>
  );
}
