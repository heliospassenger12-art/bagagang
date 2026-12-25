import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useCurrentUser, useIsImpersonating } from '@/data/hooks';
import { fullNameOf } from '@/domain/profile';
import { session, useSession, type ThemePreference } from '@/data/session';
import { useSyncState } from '@/data/syncState';
import { MyPaypalRow } from '@/features/payments';
import { AccountRow } from '@/features/account/AccountRow';
import { DiscoverRadiusSetting } from '@/features/discover/DiscoverRadiusSetting';
import { CatalogSetting } from '@/features/stay/CatalogSetting';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { createDemoTrip } from '@/services/demo';
import { haptics } from '@/services/haptics';
import { resetApp, resetToDeviceUser } from '@/services/users';
import { sounds } from '@/services/sounds';
import {
  Avatar,
  Card,
  confirm,
  Divider,
  Icon,
  ListRow,
  Screen,
  ScreenHeader,
  SectionHeader,
  SegmentedControl,
  SwitchRow,
  Text,
  useTheme,
  useToast,
  type SegmentedOption,
} from '@/ui';

import { SecuritySettings } from './SecuritySettings';
import { OfflineDemoSetting } from './OfflineDemoSetting';

const THEME_OPTIONS: SegmentedOption<ThemePreference>[] = [
  { value: 'system', label: t('settings.theme.system'), icon: 'phone-portrait-outline' },
  { value: 'light', label: t('settings.theme.light'), icon: 'sunny-outline' },
  { value: 'dark', label: t('settings.theme.dark'), icon: 'moon-outline' },
];

/** Réglages : apparence, outils de démonstration, réinitialisation, à propos. */
export function SettingsScreen() {
  const theme = useTheme();
  const toast = useToast();
  const themePreference = useSession((state) => state.themePreference);
  const simulateReplies = useSession((state) => state.simulateReplies);
  const soundsOn = useSession((state) => state.sounds !== false);
  const vibrationsOn = useSession((state) => state.vibrations !== false);
  const deviceUserId = useSession((state) => state.deviceUserId);
  const impersonating = useIsImpersonating();
  const codeToNote = useSyncState((state) => !state.recoveryNoted && Object.keys(state.tripKeys).length > 0);
  const me = useCurrentUser();
  const [busy, setBusy] = useState(false);
  const { spacing } = theme;
  const version = Constants.expoConfig?.version ?? t('settings.about.versionUnknown');

  const loadDemo = async () => {
    const ownerId = deviceUserId ?? me?.id;
    if (!ownerId || busy) return;
    setBusy(true);
    try {
      const trip = await createDemoTrip(ownerId);
      toast.show(t('home.demoLoaded'), { tone: 'success' });
      router.push(`/trip/${trip.id}`);
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  const backToMe = async () => {
    try {
      await resetToDeviceUser();
      haptics.selection();
      toast.show(t('trip.identity.backToMeToast'), { icon: 'person-circle-outline' });
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };

  const reset = async () => {
    const confirmed = await confirm({
      title: t('settings.data.resetConfirmTitle'),
      message: [t('settings.data.resetConfirmMessage'), codeToNote ? t('settings.data.resetKeepCode') : null].filter(Boolean).join('\n\n'),
      confirmLabel: t('settings.data.resetConfirm'),
      destructive: true,
    });
    if (!confirmed) return;
    // Une fois la session effacée, l'app revient d'elle-même à l'accueil (voir src/app/_layout.tsx).
    await resetApp();
    toast.show(t('settings.data.resetDone'), { tone: 'success' });
  };

  return (
    <Screen scroll header={<ScreenHeader title={t('settings.title')} back />} testID="settings">
      <SectionHeader title={t('settings.appearance')} style={{ marginTop: spacing.sm }} />
      <Card>
        <View style={{ gap: spacing.md }}>
          <Text variant="subhead" weight="medium" tone="secondary">
            {t('settings.theme.label')}
          </Text>
          <SegmentedControl
            options={THEME_OPTIONS}
            value={themePreference}
            onChange={(value) => session.set({ themePreference: value })}
            accessibilityLabel={t('settings.theme.label')}
            testID="theme-preference"
          />
          <Text variant="footnote" tone="secondary">
            {t('settings.theme.hint')}
          </Text>
        </View>
      </Card>

      <SectionHeader title={t('settings.feel.section')} />
      <Card padding="none">
        <SwitchRow
          label={t('settings.feel.sounds')}
          description={t('settings.feel.soundsHint')}
          value={soundsOn}
          onValueChange={(value) => {
            session.set({ sounds: value });
            if (value) sounds.play('bagagang');
          }}
          icon="musical-notes-outline"
          testID="settings-sounds"
        />
        <Divider inset={spacing.lg} />
        <SwitchRow
          label={t('settings.feel.vibrations')}
          description={t('settings.feel.vibrationsHint')}
          value={vibrationsOn}
          onValueChange={(value) => session.set({ vibrations: value })}
          icon="phone-portrait-outline"
          testID="settings-vibrations"
        />
      </Card>

      {me ? (
        <>
          <SectionHeader title={t('profile.title')} />
          <Card padding="none">
            <ListRow
              title={fullNameOf(me)}
              subtitle={me.email ?? t('settings.profileHint')}
              left={<Avatar name={me.name} color={me.color} size={36} />}
              onPress={() => router.push('/profile')}
              accessibilityLabel={t('profile.rowA11y', { name: fullNameOf(me) })}
              chevron
              testID="settings-profile"
            />
            <Divider inset={56} />
            {/* `key` : la feuille repart de zéro quand on change d'identité (« Je suis… »). */}
            <MyPaypalRow key={`paypal-${me.id}`} user={me} asOther={impersonating} />
          </Card>
        </>
      ) : null}

      <AccountRow />

      <DiscoverRadiusSetting />
      <CatalogSetting />
      <SecuritySettings />

      <SectionHeader title={t('settings.demo.section')} />
      <Card padding="none">
        <SwitchRow
          label={t('settings.demo.simulateReplies')}
          description={t('settings.demo.simulateRepliesHint')}
          value={simulateReplies}
          onValueChange={(value) => session.set({ simulateReplies: value })}
          icon="chatbubbles-outline"
          testID="simulate-replies"
        />
        <Divider inset={spacing.lg} />
        <OfflineDemoSetting />
        <Divider inset={spacing.lg} />
        <ListRow
          title={t('settings.demo.loadDemo')}
          subtitle={t('settings.demo.loadDemoHint')}
          left={<Icon name="sparkles-outline" tone="primary" />}
          onPress={() => void loadDemo()}
          disabled={busy}
          chevron
          testID="settings-load-demo"
        />
        <Divider inset={spacing.lg} />
        <ListRow
          title={t('settings.demo.backToMe')}
          subtitle={
            impersonating && me ? t('settings.demo.backToMeHint', { name: me.name }) : t('settings.demo.backToMeIdle')
          }
          left={<Icon name="person-circle-outline" tone={impersonating ? 'warning' : 'secondary'} />}
          onPress={() => void backToMe()}
          disabled={!impersonating}
          testID="settings-back-to-me"
        />
      </Card>

      <SectionHeader title={t('settings.data.section')} />
      <Card padding="none">
        <ListRow
          title={t('settings.data.reset')}
          subtitle={t('settings.data.resetHint')}
          left={<Icon name="trash-outline" tone="danger" />}
          onPress={() => void reset()}
          destructive
          testID="settings-reset"
        />
      </Card>

      <SectionHeader title={t('settings.about.section')} />
      <Card padding="none">
        <ListRow
          title={t('common.appName')}
          subtitle={t('settings.about.tagline')}
          left={<Icon name="briefcase-outline" tone="primary" />}
          right={
            <Text tone="secondary" testID="app-version">
              {`${t('settings.about.version')} ${version}`}
            </Text>
          }
        />
        <Divider inset={spacing.lg} />
        <ListRow
          title={t('partners.rules.title')}
          left={<Icon name="information-circle-outline" tone="secondary" />}
          onPress={() => router.push('/suggestions')}
          chevron
          testID="settings-suggestions-rules"
        />
        <Divider inset={spacing.lg} />
        <ListRow
          title={t('settings.about.devGallery')}
          subtitle={t('settings.about.devGalleryHint')}
          left={<Icon name="color-palette-outline" tone="secondary" />}
          onPress={() => router.push('/dev/ui')}
          chevron
          testID="settings-dev-ui"
        />
      </Card>
    </Screen>
  );
}
