import { StyleSheet, View } from 'react-native';

import type { TripMobility } from '@/domain/types';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { a11yState, Icon, PressableScale, Text, useTheme, type IconName } from '@/ui';

export interface MobilityFieldProps {
  value: TripMobility;
  onChange: (value: TripMobility) => void;
  /** Vrai quand l'identité affichée n'a pas créé le voyage : le choix est seulement affiché. */
  locked?: boolean;
  /** Prénom du créateur (pour expliquer pourquoi le choix est verrouillé). */
  creatorName?: string;
}

const CHOICES: { value: TripMobility; icon: IconName; title: 'transport.mobility.ideas' | 'transport.mobility.own'; hint: 'transport.mobility.ideasHint' | 'transport.mobility.ownHint' }[] = [
  { value: 'ideas', icon: 'navigate-outline', title: 'transport.mobility.ideas', hint: 'transport.mobility.ideasHint' },
  { value: 'own', icon: 'car-outline', title: 'transport.mobility.own', hint: 'transport.mobility.ownHint' },
];

/**
 * « Comment vous déplacez-vous ? » dans le formulaire du voyage : idées sur place (par défaut)
 * ou propre véhicule (l'app ne propose alors plus aucun transport). Seul le créateur choisit.
 */
export function MobilityField({ value, onChange, locked = false, creatorName }: MobilityFieldProps) {
  const { colors, spacing, radius } = useTheme();
  return (
    <View style={{ gap: spacing.xs + 2 }} testID="trip-mobility">
      <Text variant="subhead" weight="medium" tone="secondary">
        {t('transport.mobility.label')}
      </Text>
      <View style={{ gap: spacing.sm }} accessibilityRole="radiogroup">
        {CHOICES.map((choice) => {
          const selected = value === choice.value;
          return (
            <PressableScale
              key={choice.value}
              onPress={() => {
                if (locked || selected) return;
                haptics.selection();
                onChange(choice.value);
              }}
              disabled={locked && !selected}
              disabledOpacity={0.55}
              accessibilityRole="radio"
              {...a11yState({ checked: selected, disabled: locked })}
              accessibilityLabel={`${t(choice.title)}. ${t(choice.hint)}`}
              style={[
                styles.choice,
                {
                  gap: spacing.md,
                  padding: spacing.md,
                  borderRadius: radius.md,
                  borderWidth: selected ? 2 : 1,
                  borderColor: selected ? colors.primary : colors.border,
                  backgroundColor: selected ? colors.primarySoft : colors.surface,
                },
              ]}
              testID={`trip-mobility-${choice.value}`}>
              <Icon name={choice.icon} size={22} tone={selected ? 'primary' : 'secondary'} />
              <View style={styles.flex}>
                <Text variant="callout" weight="semibold">
                  {t(choice.title)}
                </Text>
                <Text variant="footnote" tone="secondary" style={{ marginTop: 2 }}>
                  {t(choice.hint)}
                </Text>
              </View>
              <Icon name={selected ? 'radio-button-on' : 'radio-button-off'} size={22} tone={selected ? 'primary' : 'tertiary'} />
            </PressableScale>
          );
        })}
      </View>
      {locked ? (
        <View style={[styles.row, { gap: spacing.xs }]}>
          <Icon name="lock-closed-outline" size={14} tone="tertiary" />
          <Text variant="footnote" tone="tertiary" style={styles.flex}>
            {t('transport.mobility.lockedHint', { name: creatorName ?? '?' })}
          </Text>
        </View>
      ) : value === 'own' ? (
        <Text variant="footnote" tone="secondary" testID="trip-mobility-reminder">
          {t('transport.mobility.ownReminder')}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  choice: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
});
