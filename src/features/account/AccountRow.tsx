import { router } from 'expo-router';

import { useSyncState } from '@/data/syncState';
import { t } from '@/i18n';
import { isAccountAvailable } from '@/services/account';
import { Card, Divider, Icon, ListRow, SectionHeader, SoonBadge } from '@/ui';

/** Lignes « Compte » des réglages : e-mail connecté (ou invitation à se connecter) et « Donner mon avis ». */
export function AccountRow() {
  const email = useSyncState((state) => (state.accountUserId ? state.accountEmail : null));
  const available = isAccountAvailable();
  return (
    <>
      <SectionHeader title={t('account.rowTitle')} />
      <Card padding="none">
        <ListRow
          title={t('account.title')}
          subtitle={email ?? t('account.rowSignedOut')}
          left={<Icon name={email ? 'cloud-done-outline' : 'cloud-outline'} tone="primary" />}
          right={available ? undefined : <SoonBadge />}
          onPress={() => router.push('/account')}
          accessibilityLabel={`${t('account.title')}, ${email ?? t('account.rowSignedOut')}`}
          chevron
          testID="settings-account"
        />
        <Divider inset={56} />
        <ListRow
          title={t('feedback.entry')}
          left={<Icon name="chatbubble-ellipses-outline" tone="primary" />}
          onPress={() => router.push('/feedback')}
          accessibilityLabel={t('feedback.entryA11y')}
          chevron
          testID="settings-feedback"
        />
      </Card>
    </>
  );
}
