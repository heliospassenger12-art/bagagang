import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { a11yState, Card, Divider, Icon, PressableScale, Text, useTheme } from '@/ui';

import { NETWORK_NEEDS } from './offlineText';

/**
 * Carte « Ce qui demande du réseau » : courte liste, pour ne pas avoir de surprise en voyage.
 * La liste (les SEULES actions qui ont besoin d'une connexion) est tenue dans `offlineText.ts`.
 */
export function NeedsNetworkCard() {
  const { spacing } = useTheme();
  // Une seule ligne dépliée à la fois : le titre suffit, le détail vient d'un toucher.
  const [openId, setOpenId] = useState<string | null>(null);
  return (
    <Card padding="none" testID="offline-needs-network">
      <Text
        variant="footnote"
        tone="secondary"
        style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.sm }}>
        {t('offline.needsNetwork.intro')}
      </Text>
      {NETWORK_NEEDS.map((need, index) => (
        <View key={need.id}>
          {index > 0 ? <Divider inset={spacing.lg + 22 + spacing.md} /> : null}
          <PressableScale
            onPress={() => setOpenId((current) => (current === need.id ? null : need.id))}
            accessibilityRole="button"
            accessibilityLabel={`${t(need.title)}. ${t(need.hint)}`}
            {...a11yState({ expanded: openId === need.id })}
            testID={`needs-network-${need.id}`}
            style={[styles.row, { gap: spacing.md, paddingVertical: spacing.md, paddingHorizontal: spacing.lg }]}>
            <Icon name={need.icon} size={20} tone="secondary" style={styles.icon} />
            <View style={styles.texts}>
              <Text variant="subhead" weight="semibold">
                {t(need.title)}
              </Text>
              {openId === need.id ? (
                <Text variant="footnote" tone="secondary" style={{ marginTop: spacing.xs }}>
                  {t(need.hint)}
                </Text>
              ) : null}
            </View>
            <Icon name={openId === need.id ? 'chevron-up' : 'chevron-down'} size={16} tone="tertiary" style={styles.icon} />
          </PressableScale>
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
