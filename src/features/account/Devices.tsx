import { useState } from 'react';
import { View } from 'react-native';

import { useSyncState } from '@/data/syncState';
import { formatDateTime, deviceTimeZone } from '@/domain/dates';
import { deviceLabel, type AccountDevice } from '@/domain/devices';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { myDevices, signOutOthers, trustNewDevices } from '@/services/account';
import { Button, Card, confirm, Icon, ListRow, Sheet, Text, useTheme, useToast } from '@/ui';

const nameOf = (device: AccountDevice) => deviceLabel(device.userAgent) ?? t('account.devices.unknown');
const dateOf = (device: AccountDevice) => formatDateTime(new Date(device.since).toISOString(), deviceTimeZone());

function useSignOutOthers(): { busy: boolean; run: () => Promise<boolean> } {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const run = async () => {
    const sure = await confirm({
      title: t('account.devices.signOutTitle'),
      message: t('account.devices.signOutMessage'),
      confirmLabel: t('account.devices.notMine'),
      destructive: true,
    });
    if (!sure || busy) return false;
    setBusy(true);
    try {
      await signOutOthers();
      toast.show(t('account.devices.signedOut'), { tone: 'success' });
      return true;
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, run };
}

/** Accueil : un appareil inconnu vient de se connecter à mon compte. */
export function NewDeviceCard() {
  const { spacing } = useTheme();
  const signedIn = useSyncState((state) => state.accountUserId !== null);
  const [device] = useSyncState((state) => state.newDevices);
  const { busy, run } = useSignOutOthers();
  if (!signedIn || !device) return null;
  return (
    <Card testID="new-device" style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <Icon name="phone-portrait-outline" tone="warning" />
        <View style={{ flex: 1 }}>
          <Text variant="headline">{t('account.devices.new')}</Text>
          <Text variant="footnote" tone="secondary">
            {t('account.devices.newHint', { device: nameOf(device), date: dateOf(device) })}
          </Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Button title={t('account.devices.mine')} size="sm" onPress={trustNewDevices} testID="new-device-mine" />
        <Button title={t('account.devices.notMine')} size="sm" variant="danger" loading={busy} onPress={() => void run()} testID="new-device-out" />
      </View>
    </Card>
  );
}

/** Réglages › Sécurité : la liste, et de quoi fermer les autres. */
export function DevicesRow() {
  const { spacing } = useTheme();
  // Connu dès que la base sait lister les appareils.
  const ready = useSyncState((state) => state.accountUserId !== null && state.knownDeviceIds !== null);
  const [open, setOpen] = useState(false);
  const [devices, setDevices] = useState<Awaited<ReturnType<typeof myDevices>>>(null);
  const { busy, run } = useSignOutOthers();
  if (!ready) return null;

  const show = async () => {
    setDevices(await myDevices());
    setOpen(true);
  };
  const others = devices?.some((device) => !device.current);
  return (
    <>
      <Card padding="none">
        <ListRow
          title={t('account.devices.title')}
          subtitle={t('account.devices.rowHint')}
          left={<Icon name="phone-portrait-outline" tone="primary" />}
          onPress={() => void show()}
          chevron
          testID="devices"
        />
      </Card>
      <Sheet visible={open} onClose={() => setOpen(false)} title={t('account.devices.title')} scroll testID="devices-sheet">
        <View style={{ gap: spacing.md, paddingBottom: spacing.md }}>
          {devices ? null : <Text tone="secondary">{t('account.devices.unavailable')}</Text>}
          {(devices ?? []).map((device) => (
            <ListRow
              key={device.id}
              title={nameOf(device)}
              subtitle={device.current ? t('account.devices.current') : t('account.devices.since', { date: dateOf(device) })}
              left={<Icon name="phone-portrait-outline" tone={device.current ? 'success' : 'secondary'} />}
            />
          ))}
          {others ? (
            <Button
              title={t('account.devices.signOutOthers')}
              variant="danger"
              loading={busy}
              onPress={() => void run().then((done) => done && setOpen(false))}
              fullWidth
              testID="devices-out"
            />
          ) : null}
        </View>
      </Sheet>
    </>
  );
}
