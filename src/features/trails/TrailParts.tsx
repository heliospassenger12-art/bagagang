import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { photoCredit, type PlacePhoto } from '@/domain/placePhotos';
import type { TrailSight } from '@/domain/trails';
import { t } from '@/i18n';
import { openEventLink } from '@/services/localEvents';
import { BrandTitle, Button, Icon, RemoteImage, roundColor, SectionHeader, solid, Text, useTheme, useToast, type IconName } from '@/ui';

import { kmPlain } from './trailLook';

/** La grande photo du haut, créditée. */
export function TrailPhoto({ photo, name }: { photo: PlacePhoto; name: string }) {
  const { colors, radius, spacing } = useTheme();
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <View style={{ gap: spacing.xs }}>
      <RemoteImage source={{ uri: photo.url }} style={[styles.photo, { borderRadius: radius.xl, backgroundColor: colors.surfaceAlt }]} resizeMode="cover" onError={() => setFailed(true)} accessibilityLabel={t('trails.photoA11y', { name })} accessibilityIgnoresInvertColors testID="trail-photo" />
      <Text variant="caption" tone="secondary">
        {t('trails.photoOf', { name })} · {photoCredit(photo)}
      </Text>
    </View>
  );
}

export interface Fact {
  icon: IconName;
  value: string;
  label: string;
}

/** Les chiffres du parcours, en tuiles de couleur, deux ou trois par ligne. */
export function TrailFacts({ facts, start = 0 }: { facts: readonly Fact[]; start?: number }) {
  const { radius, spacing } = useTheme();
  return (
    <View style={[styles.facts, { gap: spacing.sm }]}>
      {facts.map(({ icon, value, label }, index) => {
        const { fill, ink } = roundColor(index + start);
        return (
          <View key={label} accessible accessibilityLabel={`${label} : ${value}`} style={[styles.fact, { backgroundColor: fill, borderRadius: radius.lg, padding: spacing.md }]}>
            <Icon name={solid(icon)} size={18} color={ink} />
            <BrandTitle size={19} color={ink}>
              {value}
            </BrandTitle>
            <Text variant="caption" weight="semibold" style={{ color: ink }}>
              {label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

/** Ce que l'on voit en chemin, dans l'ordre de la marche. */
export function TrailSights({ sights }: { sights: readonly TrailSight[] }) {
  const { spacing } = useTheme();
  const list = [...sights].sort((a, b) => a.km - b.km);
  if (!list.length) return null;
  return (
    <View style={{ gap: spacing.sm }} testID="trail-sights">
      <SectionHeader title={t('trails.onTheWay')} />
      {list.map(({ name, km }, index) => {
        const { fill, ink } = roundColor(index);
        return (
          <View key={`${name}-${index}`} style={[styles.sight, { gap: spacing.md }]} accessible accessibilityLabel={`${t('trails.atKm', { km: kmPlain(km) })}, ${name}`}>
            <View style={[styles.km, { backgroundColor: fill }]}>
              <Text variant="caption" weight="bold" style={{ color: ink }}>
                {t('trails.atKm', { km: kmPlain(km) })}
              </Text>
            </View>
            <Text style={styles.flex}>{name}</Text>
          </View>
        );
      })}
    </View>
  );
}

export interface TrailLink {
  title: string;
  icon: IconName;
  url: string;
  testID: string;
}

/** Vers les sites spécialisés : leur fiche si on la connaît, sinon une recherche. Rien d'autre que le nom du sentier ne part. */
export function TrailLinks({ links }: { links: readonly TrailLink[] }) {
  const { spacing } = useTheme();
  const toast = useToast();
  return (
    <View style={{ gap: spacing.sm }}>
      {links.map(({ title, icon, url, testID }) => (
        <Button
          key={testID}
          title={title}
          icon={icon}
          variant="secondary"
          fullWidth
          onPress={() =>
            void openEventLink(url).then((opened) => {
              if (!opened) toast.show(t('trails.cannotOpen'), { tone: 'danger' });
            })
          }
          testID={testID}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  photo: { width: '100%', height: 220 },
  facts: { flexDirection: 'row', flexWrap: 'wrap' },
  fact: { flexGrow: 1, flexBasis: '30%', gap: 2 },
  sight: { flexDirection: 'row', alignItems: 'center' },
  km: { minWidth: 72, minHeight: 32, borderRadius: 16, paddingHorizontal: 10, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
});
