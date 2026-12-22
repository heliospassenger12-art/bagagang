import { useSession } from '@/data/session';
import { t, tn } from '@/i18n';
import { setSimulatedOffline } from '@/services/chat';
import { SwitchRow, useToast } from '@/ui';

/** Réglages › Démonstration : simule une coupure de réseau dans le chat (les messages attendent, puis partent). */
export function OfflineDemoSetting() {
  const toast = useToast();
  const offline = useSession((state) => state.simulateOffline);
  const change = async (value: boolean) => {
    const sent = await setSimulatedOffline(value).catch(() => 0);
    if (sent > 0) toast.show(tn('chat.flushed', sent), { tone: 'success' });
  };
  return (
    <SwitchRow
      label={t('settings.demo.offline')}
      description={t('settings.demo.offlineHint')}
      icon="cloud-offline-outline"
      value={offline}
      onValueChange={(value) => void change(value)}
      testID="chat-offline-switch"
    />
  );
}
