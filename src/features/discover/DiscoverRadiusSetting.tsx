import { View } from 'react-native';

import { useSession } from '@/data/session';
import { normalizeRadiusKm } from '@/domain/places';
import { t } from '@/i18n';
import { setDiscoverRadius } from '@/services/discover';
import { Card, SectionHeader, Text, useTheme } from '@/ui';

import { RadiusPicker } from './RadiusPicker';

/** Réglages → « Découvrir » : rayon des suggestions autour d'un lieu (3 km par défaut). */
export function DiscoverRadiusSetting() {
  const { spacing } = useTheme();
  const radiusKm = normalizeRadiusKm(useSession((state) => state.discoverRadiusKm));
  return (
    <>
      <SectionHeader title={t('discover.settings.section')} />
      <Card>
        <View style={{ gap: spacing.md }}>
          <Text variant="subhead" weight="medium" tone="secondary">
            {t('discover.settings.radius')}
          </Text>
          <RadiusPicker value={radiusKm} onChange={(km) => void setDiscoverRadius(km)} testID="settings-discover-radius" />
          <Text variant="footnote" tone="secondary">
            {t('discover.settings.radiusHint')}
          </Text>
        </View>
      </Card>
    </>
  );
}
