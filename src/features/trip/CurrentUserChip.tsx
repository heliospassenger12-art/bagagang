import { router, type Href } from 'expo-router';
import { useContext, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useCurrentUser, useTripIdParam } from '@/data/hooks';
import { RecoverySheet } from '@/features/account/RecoverySheet';
import { useProfileAlerts } from '@/features/account/useProfileAlerts';
import { t } from '@/i18n';
import { AlertDot, Avatar, IconButton, OnBand, PressableScale, Sheet, useTheme } from '@/ui';

import { AccountMenu } from './AccountMenu';

export interface CurrentUserChipProps {
  /** Diamètre de l'avatar (par défaut 36). */
  size?: number;
  /** Cercle autour de l'avatar, pour le détacher d'un fond coloré (accueil). */
  ringColor?: string;
  /** Posé sur une photo : le globe est blanc sur un rond sombre, comme les boutons voisins. */
  onPhoto?: boolean;
  testID?: string;
}

/**
 * Le globe, puis l'avatar de l'identité affichée, à droite d'un `ScreenHeader` : le toucher ouvre
 * « Mon compte » (infos, code de secours, goûts, papiers, réglages).
 * Une pastille rouge signale un code de secours à noter ou un e-mail à ajouter.
 */
export function CurrentUserChip({ size = 36, ringColor: ring, onPhoto = false, testID = 'current-user-chip' }: CurrentUserChipProps) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const recoveryPending = useRef(false);
  const alerts = useProfileAlerts();
  const current = useCurrentUser();
  const tripId = useTripIdParam();
  // Page demandée dans le menu : ouverte une fois la feuille fermée.
  const pending = useRef<Href | null>(null);
  const { colors } = theme;
  // Sur le bandeau en couleur d'une page : des ronds blancs.
  const onBand = useContext(OnBand);
  const ringColor = ring ?? (onBand ? '#FFFFFF' : undefined);

  if (!current) return null;

  return (
    <View style={[styles.row, { gap: theme.spacing.xs }]}>
      {/* Partout où l'on voit son avatar : le globe ouvre directement la Terre en 3D (demande du propriétaire, 31/12). */}
      <IconButton
        icon="earth"
        onPress={() => router.push('/globe')}
        haptic="light"
        accessibilityLabel={t('trip.nearby.open')}
        tone={onPhoto && !onBand ? 'inverse' : 'primary'}
        filled={!onBand}
        testID="nearby-globe"
      />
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
          avatar={current.avatar}
          size={size}
          ring={ringColor !== undefined}
          ringColor={ringColor}
        />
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
          onOpen={(href) => {
            pending.current = href;
            setOpen(false);
          }}
          onRecovery={() => {
            recoveryPending.current = true;
            setOpen(false);
          }}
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
});
