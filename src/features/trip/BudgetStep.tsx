import { useRef } from 'react';
import { View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import type { TripBudget } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { BudgetEditor } from '@/features/discover/BudgetEditor';
import { t } from '@/i18n';
import { setMyBudget } from '@/services/discover';
import { Button, useTheme, useToast } from '@/ui';

import { StepScreen } from './StepScreen';

export interface BudgetStepProps {
  ctx: TripContext;
  caption: string;
  onBack: () => void;
  onNext: () => void;
}

/** Question 3, « Quel budget ? ». Le réglage est gardé en quittant l'écran, quel que soit le bouton. */
export function BudgetStep({ ctx, caption, onBack, onNext }: BudgetStepProps) {
  const { spacing } = useTheme();
  const toast = useToast();
  const draft = useRef<TripBudget | null>(null);
  const leaving = useRef(false);

  const leave = async (go: () => void) => {
    if (leaving.current) return;
    leaving.current = true;
    const budget = draft.current;
    if (budget) {
      try {
        await setMyBudget(ctx.tripId, budget, ctx.me.id);
      } catch (error) {
        // On continue quand même : le budget se règle aussi dans « Mes goûts ».
        toast.show(errorMessage(error, { invalid: t('budget.invalid') }), { tone: 'danger' });
      }
    }
    go();
  };

  return (
    <StepScreen
      step={3}
      title={t('trip.start.budgetTitle')}
      caption={caption}
      onBack={() => void leave(onBack)}
      onSkip={() => void leave(onNext)}
      testID="trip-start-budget"
      footer={<Button title={t('trip.start.finish')} variant="accent" onPress={() => void leave(onNext)} size="lg" fullWidth testID="trip-start-finish" />}>
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.xl }}>
        <BudgetEditor ctx={ctx} onDraft={(budget) => (draft.current = budget)} />
      </View>
    </StepScreen>
  );
}
