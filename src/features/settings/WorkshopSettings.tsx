import { router } from 'expo-router';
import { useState } from 'react';

import { session, useSession } from '@/data/session';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { createDemoTrip } from '@/services/demo';
import { Card, Divider, Icon, ListRow, SectionHeader, SwitchRow, useTheme, useToast } from '@/ui';

import { OfflineDemoSetting } from './OfflineDemoSetting';

/**
 * Notre atelier (fausses réponses, coupure simulée, voyage d'exemple, galerie des composants). En développement SEULEMENT :
 * dans l'app livrée, personne ne doit le voir (essai du 30/12).
 */
export function WorkshopSettings({ ownerId }: { ownerId: string | null }) {
  const { spacing } = useTheme();
  const toast = useToast();
  const simulateReplies = useSession((state) => state.simulateReplies);
  const [busy, setBusy] = useState(false);

  const loadDemo = async () => {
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

  return (
    <>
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
          title={t('settings.demo.gallery')}
          subtitle={t('settings.demo.galleryHint')}
          left={<Icon name="color-palette-outline" tone="secondary" />}
          onPress={() => router.push('/dev/ui')}
          chevron
          testID="settings-dev-ui"
        />
      </Card>
    </>
  );
}
