import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { DESTINATION_COUNTRIES } from '@/data/destinations';
import { SKI_RESORTS_DATE } from '@/data/ski';
import { webSearchUrl } from '@/data/transport/build';
import { formatMonthYear } from '@/domain/dates';
import { photoCredit } from '@/domain/placePhotos';
import { SKI_SEARCHES, skiSearchQuery, type SkiResort, type SkiSearch } from '@/domain/skiResorts';
import type { ISODate } from '@/domain/types';
import { t } from '@/i18n';
import { openEventLink } from '@/services/localEvents';
import { openOfficialLink } from '@/services/officialLinks';
import { catalogPhoto } from '@/services/placePhotos';
import { Badge, Button, Card, Chip, Icon, InfoButton, RemoteImage, Text, useTheme, useToast, type IconName } from '@/ui';

import { skiAltitudeLabel } from './skiDisplay';

const ICONS: Record<SkiSearch, IconName> = {
  passes: 'ticket-outline',
  pistes: 'map-outline',
  snow: 'snow-outline',
  lodging: 'bed-outline',
};

/**
 * La station de ski du voyage : ce que l'app en sait (pays, altitude, site officiel : Wikidata) et,
 * pour tout ce qui change chaque saison (forfaits, plan des pistes, neige, logements), un bouton vers
 * une recherche web neutre. Aucun prix ni aucune hauteur de neige n'est annoncé par l'app.
 */
export function SkiResortCard({ resort, stayStart }: { resort: SkiResort; stayStart: ISODate | null }) {
  const { colors, radius, spacing } = useTheme();
  const toast = useToast();
  const photo = catalogPhoto(`ski-${resort.id}`);
  const [photoFailed, setPhotoFailed] = useState(false);
  const facts = [DESTINATION_COUNTRIES[resort.country]?.name, skiAltitudeLabel(resort)].filter(Boolean).join(' · ');

  const fail = () => toast.show(t('wishes.events.cannotOpen'), { tone: 'danger' });
  const search = async (kind: SkiSearch) => {
    if (!(await openEventLink(webSearchUrl(skiSearchQuery(kind, resort, stayStart))))) fail();
  };
  const official = async () => {
    if (!resort.website || !(await openOfficialLink(resort.website))) fail();
  };

  return (
    <Card testID="discover-ski">
      {photo && !photoFailed ? (
        <View style={{ gap: spacing.xs, marginBottom: spacing.md }}>
          <RemoteImage
            source={{ uri: photo.url }}
            style={[styles.photo, { borderRadius: radius.md, backgroundColor: colors.surfaceAlt }]}
            resizeMode="cover"
            onError={() => setPhotoFailed(true)}
            accessibilityLabel={t('discover.place.photoA11y', { name: resort.name })}
            accessibilityIgnoresInvertColors
            testID="discover-ski-photo"
          />
          <Text variant="caption" tone="tertiary" numberOfLines={2}>
            {t('discover.place.photoCredit', { credit: photoCredit(photo) })}
          </Text>
        </View>
      ) : null}
      <View style={[styles.row, { gap: spacing.md }]}>
        <View style={[styles.icon, { backgroundColor: colors.primarySoft, borderRadius: radius.md }]}>
          <Icon name="snow" size={24} tone="primary" />
        </View>
        <View style={[styles.flex, { gap: 2 }]}>
          <View style={[styles.row, { gap: spacing.sm }]}>
            <Badge text={t('discover.ski.badge')} />
          </View>
          <Text variant="headline" numberOfLines={2}>
            {resort.name}
          </Text>
          {facts ? (
            <Text variant="footnote" tone="secondary" testID="discover-ski-facts">
              {facts}
            </Text>
          ) : null}
        </View>
        <InfoButton
          title={t('discover.ski.infoTitle')}
          lines={[t('discover.ski.info'), t('discover.ski.infoSource', { date: formatMonthYear(SKI_RESORTS_DATE) })]}
          testID="discover-ski-info"
        />
      </View>
      <View style={[styles.row, styles.wrap, { gap: spacing.sm, marginTop: spacing.md }]}>
        {SKI_SEARCHES.map((kind) => (
          <Chip
            key={kind}
            label={t(`discover.ski.searches.${kind}`)}
            icon={ICONS[kind]}
            onPress={() => void search(kind)}
            accessibilityLabel={t('discover.ski.searchA11y', { what: t(`discover.ski.searches.${kind}`), name: resort.name })}
            testID={`discover-ski-${kind}`}
          />
        ))}
      </View>
      {resort.website ? (
        <Button
          title={t('discover.ski.official')}
          icon="open-outline"
          variant="secondary"
          size="sm"
          onPress={() => void official()}
          accessibilityLabel={t('discover.ski.officialA11y', { name: resort.name })}
          style={{ marginTop: spacing.md }}
          testID="discover-ski-official"
        />
      ) : null}
      <Text variant="caption" tone="tertiary" style={{ marginTop: spacing.sm }}>
        {t('discover.ski.around')}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  photo: { width: '100%', height: 160 },
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexWrap: 'wrap' },
  icon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
