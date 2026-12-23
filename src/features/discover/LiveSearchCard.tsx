import { StyleSheet, View } from 'react-native';

import { webSearchUrl } from '@/data/transport/build';
import { t } from '@/i18n';
import { openEventLink } from '@/services/localEvents';
import { Card, Chip, Icon, Text, useTheme, useToast, type IconName } from '@/ui';

import { LIVE_SEARCHES, liveSearchQuery, stayMonthLabel, type LiveSearch } from './seasonalDisplay';

const ICONS: Record<LiveSearch, IconName> = {
  popup: 'storefront-outline',
  matches: 'trophy-outline',
  concerts: 'musical-notes-outline',
  races: 'walk-outline',
};

/**
 * « Sur le moment » : boutiques éphémères, matchs, courses ouvertes au public. Tout cela change chaque
 * semaine et aucune source libre ne le liste : l'app ne l'invente pas, elle ouvre une recherche web
 * neutre (sujet, lieu, mois du séjour ; rien sur la personne).
 */
export function LiveSearchCard({ placeName, stayStart, onMatches }: { placeName: string; stayStart: string; onMatches?: () => void }) {
  const { colors, radius, spacing } = useTheme();
  const toast = useToast();
  const when = stayMonthLabel(stayStart);

  const search = async (kind: LiveSearch) => {
    // « Matchs à voir » a son écran (un sport = une recherche, stades, billetteries).
    if (kind === 'matches' && onMatches) return onMatches();
    const opened = await openEventLink(webSearchUrl(liveSearchQuery(kind, placeName, stayStart)));
    if (!opened) toast.show(t('wishes.events.cannotOpen'), { tone: 'danger' });
  };

  return (
    <Card elevated={false} testID="discover-live">
      <View style={[styles.row, { gap: spacing.md }]}>
        <View style={[styles.icon, { backgroundColor: colors.surfaceAlt, borderRadius: radius.md }]}>
          <Icon name="flash-outline" size={22} tone="secondary" />
        </View>
        <View style={[styles.flex, { gap: 2 }]}>
          <Text variant="headline">{t('discover.seasonal.live.title')}</Text>
          <Text variant="footnote" tone="secondary">
            {t('discover.seasonal.live.hint')}
          </Text>
        </View>
      </View>
      <View style={[styles.row, styles.wrap, { gap: spacing.sm, marginTop: spacing.md }]}>
        {LIVE_SEARCHES.map((kind) => (
          <Chip
            key={kind}
            label={t(`discover.seasonal.live.${kind}`)}
            icon={ICONS[kind]}
            onPress={() => void search(kind)}
            accessibilityLabel={t('discover.seasonal.live.a11y', { what: t(`discover.seasonal.live.${kind}`), place: placeName, when })}
            testID={`discover-live-${kind}`}
          />
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexWrap: 'wrap' },
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
