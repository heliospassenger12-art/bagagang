import type { Href } from 'expo-router';
import { View } from 'react-native';

import { useSession } from '@/data/session';
import { useSyncState } from '@/data/syncState';
import type { User } from '@/domain/types';
import { t, tn } from '@/i18n';
import { useProfileAlerts } from '@/features/account/useProfileAlerts';
import { AvatarBanner } from '@/features/avatar/AvatarBanner';
import { isAccountAvailable } from '@/services/account';
import { AlertDot, Avatar, Card, Divider, Icon, ListRow, useTheme } from '@/ui';

export interface AccountMenuProps {
  me: User;
  /** Voyage affiché, s'il y en a un : « Mes goûts » ouvre alors ceux de ce voyage. */
  tripId: string;
  /** Demande d'ouvrir une page (la feuille se ferme d'abord). */
  onOpen: (href: Href) => void;
  /** Demande d'ouvrir le code de secours (la feuille se ferme d'abord). */
  onRecovery: () => void;
}

/**
 * « Mon compte » (toucher son avatar en haut à droite) : tout ce qu'on a donné à l'app,
 * au même endroit — avatar, infos, goûts, papiers, réglages.
 */
export function AccountMenu({ me, tripId, onOpen, onRecovery }: AccountMenuProps) {
  const { spacing } = useTheme();
  const paperCount = useSession((state) => state.papersByUser?.[me.id]?.length ?? 0);
  const fullName = [me.name, me.lastName].filter(Boolean).join(' ');
  const signedInEmail = useSyncState((state) => (state.accountUserId ? state.accountEmail : null));
  const online = isAccountAvailable();
  const alerts = useProfileAlerts();
  const hasCode = useSyncState((state) => state.accountUserId !== null && (state.keyringLocked || state.recoveryCode !== null));

  return (
    <View style={{ gap: spacing.lg, paddingBottom: spacing.md }} testID="account-menu">
      <AvatarBanner me={me} onPress={() => onOpen('/avatar')} testID="account-avatar" />
      <Card padding="none">
        {online ? (
          <>
            {/* Connexion (code reçu par e-mail) : pour partager ses voyages entre téléphones. */}
            <ListRow
              title={signedInEmail ? t('trip.account.online') : t('trip.account.signIn')}
              subtitle={signedInEmail ?? t('trip.account.signInHint')}
              left={<Icon name={signedInEmail ? 'cloud-done-outline' : 'cloud-outline'} tone="primary" />}
              onPress={() => onOpen('/account')}
              chevron
              testID="account-sign-in"
            />
            <Divider inset={56} />
          </>
        ) : null}
        <ListRow
          title={fullName}
          subtitle={t(alerts.email ? 'trip.account.emailTodo' : 'trip.account.infoHint')}
          left={<Avatar name={me.name} color={me.color} avatar={me.avatar} size={36} />}
          onPress={() => onOpen('/profile')}
          right={alerts.email ? <AlertDot testID="alert-email" /> : undefined}
          accessibilityLabel={`${t('trip.account.info')}, ${fullName}${alerts.email ? `, ${t('trip.account.emailTodo')}` : ''}`}
          chevron
          testID="account-info"
        />
        <Divider inset={56} />
        {hasCode ? (
          <>
            <ListRow
              title={t('account.recovery.title')}
              subtitle={t(alerts.recovery ? 'account.recovery.menuTodo' : 'account.recovery.rowHint')}
              left={<Icon name="key-outline" tone="primary" />}
              right={alerts.recovery ? <AlertDot testID="alert-recovery" /> : undefined}
              onPress={onRecovery}
              chevron
              testID="account-recovery"
            />
            <Divider inset={56} />
          </>
        ) : null}
        <ListRow
          title={t('trip.account.tastes')}
          subtitle={tripId ? t('trip.account.tastesTrip') : t('trip.account.tastesAll')}
          left={<Icon name="heart" tone="primary" />}
          onPress={() => onOpen(tripId ? `/trip/${tripId}/discover/interests` : '/tastes')}
          chevron
          testID="account-tastes"
        />
        <Divider inset={56} />
        <ListRow
          title={t('trip.account.papers')}
          subtitle={paperCount > 0 ? tn('trip.account.papersCount', paperCount) : t('trip.account.papersNone')}
          left={<Icon name="id-card" tone="primary" />}
          onPress={() => onOpen('/papers')}
          chevron
          testID="account-papers"
        />
        <Divider inset={56} />
        <ListRow
          title={t('onboarding.tour.entry')}
          subtitle={t('onboarding.tour.entryHint')}
          left={<Icon name="play-circle-outline" tone="primary" />}
          onPress={() => onOpen('/tutorial')}
          chevron
          testID="account-tutorial"
        />
        <Divider inset={56} />
        <ListRow
          title={t('feedback.entry')}
          left={<Icon name="chatbubble-ellipses-outline" tone="primary" />}
          onPress={() => onOpen('/feedback')}
          accessibilityLabel={t('feedback.entryA11y')}
          chevron
          testID="open-feedback"
        />
        <Divider inset={56} />
        <ListRow
          title={t('trip.account.settings')}
          left={<Icon name="settings-outline" tone="secondary" />}
          onPress={() => onOpen('/settings')}
          chevron
          testID="account-settings"
        />
      </Card>
    </View>
  );
}
