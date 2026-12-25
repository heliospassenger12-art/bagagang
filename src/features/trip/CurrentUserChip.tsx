import { router, type Href } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTable } from '@/data/db';
import { useCurrentUser, useIsImpersonating, useTripIdParam, useTripMembers } from '@/data/hooks';
import type { User } from '@/domain/types';
import { RecoverySheet } from '@/features/account/RecoverySheet';
import { useProfileAlerts } from '@/features/account/useProfileAlerts';
import { t } from '@/i18n';
import { AlertDot, Avatar, Icon, PressableScale, Sheet, useTheme } from '@/ui';

import { AccountMenu } from './AccountMenu';

export interface CurrentUserChipProps {
  /**
   * Participants proposés dans le sélecteur. Par défaut : ceux du voyage de la
   * route courante (`/trip/[tripId]/…`), ou tous les utilisateurs connus hors d'un voyage.
   */
  members?: readonly User[];
  /** Diamètre de l'avatar (par défaut 36). */
  size?: number;
  /** Cercle autour de l'avatar, pour le détacher d'un fond coloré (accueil). */
  ringColor?: string;
  /** Cache le globe (raccourci vers la Terre en 3D). */
  hideNearby?: boolean;
  testID?: string;
}

/**
 * Avatar de l'identité affichée, à droite d'un `ScreenHeader` : le toucher ouvre
 * « Mon compte » (infos, code de secours, goûts, papiers, réglages, puis le sélecteur « Je suis… »). Un petit œil signale
 * le mode simulation ; une pastille rouge, un code de secours à noter ou un e-mail à ajouter.
 */
export function CurrentUserChip({ members, size = 36, ringColor, hideNearby = false, testID = 'current-user-chip' }: CurrentUserChipProps) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const recoveryPending = useRef(false);
  const alerts = useProfileAlerts();
  const current = useCurrentUser();
  const impersonating = useIsImpersonating();
  const tripId = useTripIdParam();
  const tripMembers = useTripMembers(tripId);
  // Page demandée dans le menu : ouverte une fois la feuille fermée.
  const pending = useRef<Href | null>(null);
  const allUsers = useTable('users');
  const { colors } = theme;

  if (!current) return null;

  const fallback =
    tripMembers.length > 0
      ? tripMembers
      : Object.values(allUsers).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const choices = members ?? fallback;

  return (
    <View style={styles.row}>
      {/* Dans un voyage : le globe ouvre la Terre en 3D (« Où partir ? »). */}
      {tripId && !hideNearby ? (
        <PressableScale
          onPress={() => router.push('/globe')}
          haptic="light"
          accessibilityRole="button"
          accessibilityLabel={t('trip.nearby.open')}
          testID="nearby-globe"
          style={styles.button}>
          <Icon name="earth" size={26} color={ringColor ?? colors.primary} />
        </PressableScale>
      ) : null}
      <PressableScale
        onPress={() => setOpen(true)}
        haptic="light"
        accessibilityRole="button"
        accessibilityLabel={`${t('trip.identity.openSwitcher', { name: current.name })}${alerts.any ? ` ${t('trip.account.todoA11y')}` : ''}`}
        testID={testID}
        style={styles.button}>
        <Avatar
          name={current.name}
          color={current.color}
          size={size}
          ring={impersonating || ringColor !== undefined}
          ringColor={impersonating ? colors.warning : ringColor}
        />
        {impersonating ? (
          <View style={[styles.eye, { backgroundColor: colors.warning, borderColor: colors.background }]}>
            <Icon name="eye" size={10} color={colors.onWarning} />
          </View>
        ) : null}
        {alerts.any ? <AlertDot size={15} borderColor={ringColor ?? colors.background} style={styles.dot} testID="profile-alert" /> : null}
      </PressableScale>
      {/* La feuille reste montée et on pilote `visible` : c'est ce qui permet son animation de fermeture. */}
      <Sheet
        visible={open}
        onClose={() => setOpen(false)}
        title={t('trip.account.title')}
        scroll
        onClosed={() => {
          const href = pending.current;
          pending.current = null;
          if (href) router.push(href);
          if (recoveryPending.current) setRecoveryOpen(true);
          recoveryPending.current = false;
        }}>
        <AccountMenu
          me={current}
          tripId={tripId}
          members={choices}
          onOpen={(href) => {
            pending.current = href;
            setOpen(false);
          }}
          onRecovery={() => {
            recoveryPending.current = true;
            setOpen(false);
          }}
          onChanged={() => setOpen(false)}
        />
      </Sheet>
      <RecoverySheet visible={recoveryOpen} onClose={() => setRecoveryOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  // Zone tactile d'au moins 44 pt même si l'avatar est plus petit.
  button: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', right: 1, top: 1 },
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
