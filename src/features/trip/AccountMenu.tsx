import type { Href } from 'expo-router';
import { View } from 'react-native';

import { useSession } from '@/data/session';
import type { User } from '@/domain/types';
import { t, tn } from '@/i18n';
import { Avatar, Card, Divider, Icon, ListRow, useTheme } from '@/ui';

import { IdentitySwitcher } from './IdentitySwitcher';

export interface AccountMenuProps {
  me: User;
  /** Voyage affiché, s'il y en a un : « Mes goûts » ouvre alors ceux de ce voyage. */
  tripId: string;
  /** Participants proposés dans « Je suis… ». */
  members: readonly User[];
  /** Demande d'ouvrir une page (la feuille se ferme d'abord). */
  onOpen: (href: Href) => void;
  /** Appelé après un changement d'identité. */
  onChanged: () => void;
}

/**
 * « Mon compte » (toucher son avatar en haut à droite) : tout ce qu'on a donné à l'app,
 * au même endroit — infos, goûts, papiers, réglages — puis « Je suis… » pour les essais.
 */
export function AccountMenu({ me, tripId, members, onOpen, onChanged }: AccountMenuProps) {
  const { spacing } = useTheme();
  const paperCount = useSession((state) => state.papersByUser?.[me.id]?.length ?? 0);
  const fullName = [me.name, me.lastName].filter(Boolean).join(' ');

  return (
    <View style={{ gap: spacing.lg, paddingBottom: spacing.md }} testID="account-menu">
      <Card padding="none">
        <ListRow
          title={fullName}
          subtitle={t('trip.account.infoHint')}
          left={<Avatar name={me.name} color={me.color} size={36} />}
          onPress={() => onOpen('/profile')}
          accessibilityLabel={`${t('trip.account.info')}, ${fullName}`}
          chevron
          testID="account-info"
        />
        <Divider inset={56} />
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
          title={t('trip.account.settings')}
          left={<Icon name="settings-outline" tone="secondary" />}
          onPress={() => onOpen('/settings')}
          chevron
          testID="account-settings"
        />
      </Card>
      <IdentitySwitcher members={members} onChanged={onChanged} testID="identity-switcher-sheet" />
    </View>
  );
}
