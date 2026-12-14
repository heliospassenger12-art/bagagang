import { StyleSheet, View } from 'react-native';

import { t, type TKey } from '@/i18n';
import { Card, Divider, Icon, Text, useTheme, type IconName } from '@/ui';

interface NetworkNeed {
  id: string;
  icon: IconName;
  title: TKey;
  hint: TKey;
}

/** Les seules actions de l'app qui ont besoin d'une connexion. */
const NEEDS: readonly NetworkNeed[] = [
  { id: 'map', icon: 'map-outline', title: 'offline.needsNetwork.map', hint: 'offline.needsNetwork.mapHint' },
  {
    id: 'geocoding',
    icon: 'search-outline',
    title: 'offline.needsNetwork.geocoding',
    hint: 'offline.needsNetwork.geocodingHint',
  },
  {
    id: 'postcard',
    icon: 'paper-plane-outline',
    title: 'offline.needsNetwork.postcard',
    hint: 'offline.needsNetwork.postcardHint',
  },
  { id: 'calls', icon: 'call-outline', title: 'offline.needsNetwork.calls', hint: 'offline.needsNetwork.callsHint' },
  { id: 'capcut', icon: 'cut-outline', title: 'offline.needsNetwork.capcut', hint: 'offline.needsNetwork.capcutHint' },
];

/** Carte « Ce qui demande du réseau » : courte liste, pour ne pas avoir de surprise en voyage. */
export function NeedsNetworkCard() {
  const { spacing } = useTheme();
  return (
    <Card padding="none" testID="offline-needs-network">
      <Text
        variant="footnote"
        tone="secondary"
        style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.sm }}>
        {t('offline.needsNetwork.intro')}
      </Text>
      {NEEDS.map((need, index) => (
        <View key={need.id}>
          {index > 0 ? <Divider inset={spacing.lg + 22 + spacing.md} /> : null}
          <View
            accessible
            accessibilityRole="text"
            accessibilityLabel={`${t(need.title)}. ${t(need.hint)}`}
            testID={`needs-network-${need.id}`}
            style={[styles.row, { gap: spacing.md, paddingVertical: spacing.md, paddingHorizontal: spacing.lg }]}>
            <Icon name={need.icon} size={22} tone="secondary" style={styles.icon} />
            <View style={styles.texts}>
              <Text variant="headline">{t(need.title)}</Text>
              <Text variant="footnote" tone="secondary">
                {t(need.hint)}
              </Text>
            </View>
          </View>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  icon: { marginTop: 1 },
  texts: { flex: 1 },
});
