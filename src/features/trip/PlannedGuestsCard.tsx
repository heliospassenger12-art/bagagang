import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { MAX_PLANNED_GUESTS, plannedGuestsOf } from '@/domain/plannedGuests';
import { errorMessage } from '@/features/common/errorMessage';
import { t, tn } from '@/i18n';
import { useMissingAdults } from '@/services/accountPeople';
import { haptics } from '@/services/haptics';
import { setPlannedGuests } from '@/services/trips';
import { Button, Card, Chip, Icon, InfoButton, Text, TextField, useTheme, useToast } from '@/ui';

/**
 * « Personnes prévues » : le créateur donne le prénom (ou le surnom) de ceux qui viendront sans être
 * encore dans l'app. Ils comptent dans le budget estimé et le matériel commun ; en rejoignant, chacun
 * dit « C'est moi » et garde le nom qu'il veut. Les autres participants voient la liste sans la changer.
 */
export function PlannedGuestsCard({ ctx }: { ctx: TripContext }) {
  const { trip, tripId, me } = ctx;
  const { spacing } = useTheme();
  const toast = useToast();
  const guests = plannedGuestsOf(trip);
  const canEdit = trip.createdBy === me.id;
  const missing = useMissingAdults(trip, me.id);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);

  if (!canEdit && guests.length === 0) return null;

  const save = async (names: string[]) => {
    if (busy) return;
    setBusy(true);
    try {
      await setPlannedGuests(tripId, names, me.id);
      haptics.selection();
    } catch (error) {
      toast.show(errorMessage(error, { invalid: t('trip.planned.inExpenses') }), { tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  // On peut coller plusieurs prénoms d'un coup : « Léa, Malik, Zoé ».
  const add = async () => {
    const names = draft.split(/[,;\n]/).map((name) => name.trim()).filter(Boolean);
    if (names.length === 0) return;
    await save([...guests.map((guest) => guest.name), ...names]);
    setDraft('');
  };

  const total = trip.memberIds.length + guests.length;

  return (
    <Card testID="planned-guests">
      <View style={{ gap: spacing.sm }}>
        <View style={[styles.row, { gap: spacing.sm }]}>
          <Icon name="people-circle-outline" tone="primary" />
          <Text variant="headline" style={styles.flex} accessibilityRole="header">
            {t('trip.planned.title')}
          </Text>
          <InfoButton title={t('trip.planned.title')} lines={[t('trip.planned.info')]} testID="planned-guests-info" />
        </View>
        <Text variant="footnote" tone="secondary">
          {canEdit ? t('trip.planned.hint') : t('trip.planned.readOnly')}
        </Text>
        {guests.length > 0 ? (
          <View style={[styles.wrap, { gap: spacing.sm }]}>
            {guests.map((guest) => (
              <Chip
                key={guest.id}
                label={guest.name}
                icon={canEdit ? 'close' : 'person-outline'}
                onPress={
                  canEdit
                    ? () => void save(guests.filter((other) => other.id !== guest.id).map((other) => other.name))
                    : undefined
                }
                accessibilityLabel={canEdit ? t('trip.planned.removeA11y', { name: guest.name }) : guest.name}
                testID={`planned-guest-${guest.name}`}
              />
            ))}
          </View>
        ) : null}
        {canEdit && guests.length < MAX_PLANNED_GUESTS ? (
          <View style={[styles.row, { gap: spacing.sm }]}>
            <View style={styles.flex}>
              <TextField
                label={t('trip.planned.addLabel')}
                placeholder={t('trip.planned.placeholder')}
                value={draft}
                onChangeText={setDraft}
                maxLength={400}
                returnKeyType="done"
                onSubmitEditing={() => void add()}
                testID="planned-guest-input"
              />
            </View>
            <Button
              title={t('trip.planned.add')}
              variant="tonal"
              onPress={() => void add()}
              disabled={draft.trim().length === 0}
              loading={busy}
              style={styles.addButton}
              testID="planned-guest-add"
            />
          </View>
        ) : null}
        <Text variant="caption" tone="tertiary" testID="planned-guests-total">
          {missing > 0 ? tn('trip.planned.missing', missing) : tn('trip.planned.total', total)}
        </Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  flex: { flex: 1 },
  addButton: { alignSelf: 'flex-end' },
});
