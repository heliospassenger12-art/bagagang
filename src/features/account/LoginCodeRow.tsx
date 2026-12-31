import { router } from 'expo-router';
import { useEffect, useState } from 'react';

import { useSyncState } from '@/data/syncState';
import { loginCodeTimeLeft } from '@/domain/loginCode';
import { t } from '@/i18n';
import { Card, Icon, ListRow } from '@/ui';

/**
 * « Votre code est arrivé ? » : aller lire l'e-mail fait quitter l'appli, et l'iPhone la rouvre souvent sur l'accueil.
 * La ligne ramène au code tant qu'il marche encore, puis disparaît.
 */
export function LoginCodeRow() {
  const pending = useSyncState((state) => (state.accountUserId ? null : state.pendingLogin));
  if (!pending) return null;
  return <Waiting key={pending.at} pending={pending} />;
}

function Waiting({ pending }: { pending: { email: string; at: string } }) {
  const invite = useSyncState((state) => state.pendingInviteCode);
  const [left] = useState(() => loginCodeTimeLeft(pending, Date.now()));
  const [over, setOver] = useState(left === 0);
  useEffect(() => {
    if (left === 0) return;
    const timer = setTimeout(() => setOver(true), left);
    return () => clearTimeout(timer);
  }, [left]);
  if (over) return null;
  return (
    <Card padding="none">
      <ListRow
        title={t('account.codeWaiting')}
        subtitle={t('account.codeWaitingHint')}
        left={<Icon name="mail-unread-outline" tone="primary" />}
        // Invité par un ami : la page qui dit qui invite demande le code, elle aussi.
        onPress={() => router.push(invite ? { pathname: '/join', params: { code: invite } } : '/account')}
        chevron
        testID="open-login-code"
      />
    </Card>
  );
}
