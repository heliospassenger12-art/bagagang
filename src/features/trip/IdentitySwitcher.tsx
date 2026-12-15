import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useSession } from '@/data/session';
import type { User } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { setCurrentUser } from '@/services/users';
import { a11yState, Avatar, InfoButton, PressableScale, Text, hairline, useTheme, useToast } from '@/ui';

import { SimulationBanner } from './SimulationBanner';

export interface IdentitySwitcherProps {
  /** Participants proposés, en général ceux du voyage affiché. */
  members: readonly User[];
  /** Titre du bloc. Par défaut « Je suis… ». Passer `null` pour ne pas l'afficher (ex. dans une feuille déjà titrée). */
  title?: string | null;
  /** Affiche la phrase d'explication sous le titre (par défaut `true`). */
  showHint?: boolean;
  /** Affiche le bandeau « Mode simulation » quand on n'est pas soi-même (par défaut `true`). */
  showBanner?: boolean;
  /** Appelé après un changement d'identité réussi (ex. pour fermer la feuille qui contient le sélecteur). */
  onChanged?: (user: User) => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Sélecteur « Je suis… » : une pastille par participant. En toucher une
 * affiche toute l'app comme la voit cette personne (ses éléments privés, ce
 * qui est partagé avec elle). C'est l'outil qui permet de tester le modèle
 * privé / partagé sans avoir plusieurs téléphones.
 */
export function IdentitySwitcher({
  members,
  title,
  showHint = true,
  showBanner = true,
  onChanged,
  style,
  testID = 'identity-switcher',
}: IdentitySwitcherProps) {
  const theme = useTheme();
  const toast = useToast();
  const currentUserId = useSession((state) => state.currentUserId);
  const deviceUserId = useSession((state) => state.deviceUserId);
  const { colors, spacing, radius } = theme;
  const heading = title === undefined ? t('trip.identity.title') : title;

  const choose = async (user: User) => {
    if (user.id === currentUserId) return;
    try {
      await setCurrentUser(user.id);
      haptics.selection();
      toast.show(
        user.id === deviceUserId ? t('trip.identity.backToMeToast') : t('trip.identity.nowViewingAs', { name: user.name }),
        { icon: 'eye-outline' },
      );
      onChanged?.(user);
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };

  return (
    <View style={[{ gap: spacing.sm }, style]} testID={testID}>
      {heading ? (
        <View style={styles.headingRow}>
          <Text variant="headline" accessibilityRole="header" style={styles.chipLabel}>
            {heading}
          </Text>
          {/* L'explication reste à un toucher, derrière le « i ». */}
          {showHint ? <InfoButton title={heading} lines={[t('trip.identity.hint')]} testID={`${testID}-info`} /> : null}
        </View>
      ) : null}
      {members.length === 0 ? (
        <Text variant="callout" tone="secondary">
          {t('trip.identity.empty')}
        </Text>
      ) : (
        <View style={[styles.chips, { gap: spacing.sm }]} accessibilityRole="radiogroup">
          {members.map((user) => {
            const selected = user.id === currentUserId;
            const label = user.id === deviceUserId ? t('trip.identity.meSuffix', { name: user.name }) : user.name;
            return (
              <PressableScale
                key={user.id}
                onPress={() => void choose(user)}
                accessibilityRole="radio"
                accessibilityLabel={t('trip.identity.chipLabel', { name: label })}
                {...a11yState({ checked: selected })}
                testID={`identity-${user.name}`}
                style={[
                  styles.chip,
                  {
                    borderRadius: radius.pill,
                    gap: spacing.sm,
                    paddingRight: spacing.md,
                    backgroundColor: selected ? colors.primarySoft : colors.surface,
                    borderColor: selected ? colors.primary : colors.border,
                    borderWidth: selected ? 2 : hairline,
                  },
                ]}>
                <Avatar name={user.name} color={user.color} size={32} />
                <Text
                  variant="subhead"
                  weight={selected ? 'semibold' : 'medium'}
                  tone={selected ? 'primary' : 'default'}
                  numberOfLines={1}
                  style={styles.chipLabel}>
                  {label}
                </Text>
              </PressableScale>
            );
          })}
        </View>
      )}
      {showBanner ? <SimulationBanner /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  // Hauteur de 44 pt : zone tactile confortable (recommandation Apple).
  chip: { flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingLeft: 5, maxWidth: '100%' },
  chipLabel: { flexShrink: 1 },
  headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
