import { useState } from 'react';
import { View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import type { ID } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t, tn } from '@/i18n';
import { namePeople, useMissingAdults } from '@/services/accountPeople';
import { haptics } from '@/services/haptics';
import { Button, Card, Text, TextField, useTheme, useToast } from '@/ui';

/** Autant de cases d'un coup ; au-delà, les suivantes viennent après. */
const AT_ONCE = 6;

/**
 * « Vous êtes 4, les comptes n'en connaissent qu'un » : un prénom pour chaque adulte annoncé dans « Qui vient ? », sans qu'il ait l'app ni
 * un compte. Rien quand tout le monde est là : la carte ne sert qu'à ne jamais partager une dépense avec soi seul sans le dire.
 */
export function MissingPeople({ ctx, onAdded }: { ctx: TripContext; onAdded?: (ids: ID[]) => void }) {
  const { trip, tripId, me } = ctx;
  const { spacing } = useTheme();
  const toast = useToast();
  const missing = useMissingAdults(trip, me.id);
  const [names, setNames] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  if (missing === 0) return null;

  const boxes = Math.min(missing, AT_ONCE);
  const given = names.slice(0, boxes).map((name) => name.trim()).filter(Boolean);
  const save = async () => {
    setBusy(true);
    try {
      const { added, shared } = await namePeople(tripId, given, me.id);
      setNames([]);
      haptics.success();
      toast.show(shared > 0 ? tn('expenses.missing.shared', shared) : t('expenses.missing.done'), { tone: 'success' });
      onAdded?.(added);
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card testID="missing-people">
      <View style={{ gap: spacing.md }}>
        <View style={{ gap: spacing.xs }}>
          <Text variant="headline" accessibilityRole="header">
            {tn('expenses.missing.title', missing)}
          </Text>
          <Text variant="footnote" tone="secondary">
            {t('expenses.missing.hint')}
          </Text>
        </View>
        {Array.from({ length: boxes }, (_, index) => (
          <TextField
            key={index}
            label={t('expenses.missing.label', { number: index + 1 })}
            value={names[index] ?? ''}
            onChangeText={(text) => setNames((current) => Array.from({ length: boxes }, (_unused, place) => (place === index ? text : (current[place] ?? ''))))}
            placeholder={t('expenses.missing.placeholder')}
            maxLength={40}
            autoCapitalize="words"
            testID={`missing-name-${index}`}
          />
        ))}
        <Button title={t('expenses.missing.save')} icon="people" onPress={() => void save()} disabled={given.length === 0} loading={busy} fullWidth testID="missing-save" />
      </View>
    </Card>
  );
}
