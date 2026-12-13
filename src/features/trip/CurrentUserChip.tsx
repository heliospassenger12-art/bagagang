import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTable } from '@/data/db';
import { useCurrentUser, useIsImpersonating, useTripIdParam, useTripMembers } from '@/data/hooks';
import type { User } from '@/domain/types';
import { t } from '@/i18n';
import { Avatar, Icon, PressableScale, Sheet, useTheme } from '@/ui';

import { IdentitySwitcher } from './IdentitySwitcher';

export interface CurrentUserChipProps {
  /**
   * Participants proposés dans le sélecteur. Par défaut : ceux du voyage de la
   * route courante (`/trip/[tripId]/…`), ou tous les utilisateurs connus hors d'un voyage.
   */
  members?: readonly User[];
  /** Diamètre de l'avatar (par défaut 36). */
  size?: number;
  testID?: string;
}

/**
 * Version compacte du sélecteur « Je suis… », à placer à droite d'un
 * `ScreenHeader` : l'avatar de l'identité affichée ; le toucher ouvre le
 * sélecteur dans une feuille. Un petit œil signale le mode simulation.
 */
export function CurrentUserChip({ members, size = 36, testID = 'current-user-chip' }: CurrentUserChipProps) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const current = useCurrentUser();
  const impersonating = useIsImpersonating();
  const tripMembers = useTripMembers(useTripIdParam());
  const allUsers = useTable('users');
  const { colors } = theme;

  if (!current) return null;

  const fallback =
    tripMembers.length > 0
      ? tripMembers
      : Object.values(allUsers).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const choices = members ?? fallback;

  return (
    <>
      <PressableScale
        onPress={() => setOpen(true)}
        haptic="light"
        accessibilityRole="button"
        accessibilityLabel={t('trip.identity.openSwitcher', { name: current.name })}
        testID={testID}
        style={styles.button}>
        <Avatar
          name={current.name}
          color={current.color}
          size={size}
          ring={impersonating}
          ringColor={impersonating ? colors.warning : undefined}
        />
        {impersonating ? (
          <View style={[styles.eye, { backgroundColor: colors.warning, borderColor: colors.background }]}>
            <Icon name="eye" size={10} color={colors.onWarning} />
          </View>
        ) : null}
      </PressableScale>
      {/* La feuille reste montée et on pilote `visible` : c'est ce qui permet son animation de fermeture. */}
      <Sheet visible={open} onClose={() => setOpen(false)} title={t('trip.identity.title')} scroll>
        <IdentitySwitcher members={choices} title={null} onChanged={() => setOpen(false)} testID="identity-switcher-sheet" />
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  // Zone tactile d'au moins 44 pt même si l'avatar est plus petit.
  button: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  eye: {
    position: 'absolute',
    right: 0,
    bottom: 2,
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
