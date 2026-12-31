import { Asset } from 'expo-asset';
import { Image } from 'expo-image';
import { useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Image as RNImage, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { useRows } from '@/data/db';
import { useTripContext, type TripContext } from '@/data/hooks';
import { formatTripDates } from '@/domain/oneWay';
import { recapPhotoChoices, tripRecap, type RecapEarth, type RecapPicture } from '@/domain/recap';
import type { MediaItem } from '@/domain/types';
import { useLocalFileUri } from '@/features/common/useLocalFileUri';
import { TripUnavailable } from '@/features/trip';
import { tripCover } from '@/features/trip/tripCover';
import { t, tn } from '@/i18n';
import { canCaptureViews, captureView } from '@/services/capture';
import { useCompanions } from '@/services/companions';
import { haptics } from '@/services/haptics';
import { downloadRecap, drawRecap, drawsRecap } from '@/services/recapImage';
import { shareFile } from '@/services/share';
import { Button, Icon, PressableScale, Screen, ScreenHeader, Text, useTheme, useToast } from '@/ui';
import { routeLabel } from '@/domain/roadTrip';

import { RecapMap } from './RecapMap';
import type { RecapView } from './recapView';
import { useRecapMap } from './useRecapMap';

/** Format de l'image : portrait 4:5, celui qui passe le mieux dans Messages et sur les réseaux. */
const RATIO = 5 / 4;
const FILE_NAME = 'bagagang-voyage.jpg';

/**
 * « Résumé du voyage » : UNE image à partager (nom, dates, quelques chiffres). Elle ne contient aucun
 * prénom, aucun montant, aucun logement et jamais la photo d'un autre : le fond est l'illustration du voyage ou une de
 * MES photos. Rien ne part sans « Partager ».
 */
export function RecapScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  return <RecapContent key={ctx.me.id} ctx={ctx} />;
}

function RecapContent({ ctx }: { ctx: TripContext }) {
  const { trip, tripId, me } = ctx;
  const { colors, spacing, radius } = useTheme();
  const toast = useToast();
  const { width } = useWindowDimensions();
  const events = useRows('planEvents', (row) => row.tripId === tripId, [tripId]);
  const media = useRows('media', (row) => row.tripId === tripId, [tripId]);
  const albums = useRows('albums', (row) => row.tripId === tripId, [tripId]);
  const companions = useCompanions(tripId, me.id);
  const recap = useMemo(() => tripRecap({ trip, viewerId: me.id, companions, events, media, albums }), [trip, me.id, companions, events, media, albums]);
  const choices = useMemo(() => recapPhotoChoices(media, albums, trip, me.id), [media, albums, trip, me.id]);
  const [photoId, setPhotoId] = useState<string | null>(null);
  const photo = choices.find((item) => item.id === photoId) ?? null;
  const photoUri = useLocalFileUri(photo?.file);
  const [busy, setBusy] = useState(false);
  const cardRef = useRef<ComponentRef<typeof View>>(null);

  const cardWidth = Math.min(width - spacing.lg * 2, 420);
  const cardHeight = Math.round(cardWidth * RATIO);
  const stats: { value: number; label: string }[] = [
    { value: recap.days, label: tn('recap.days', recap.days) },
    { value: recap.travellers, label: tn('recap.travellers', recap.travellers) },
    { value: recap.steps, label: tn('recap.steps', recap.steps) },
    { value: recap.photos, label: tn('recap.photos', recap.photos) },
  ].filter((stat) => stat.value > 0);

  const plan = useRecapMap(ctx, events, Math.round(cardWidth * 0.44), Math.round(cardWidth * 0.4));
  // La Terre en 3D dessine la même carte ; son image remplace le dessin dès qu'elle est finie.
  const [seen, setSeen] = useState<{ view: RecapView; earth: RecapEarth | null } | null>(null);
  const answered = seen !== null && seen.view === plan?.view;
  const map = plan && { ...plan.drawing, earth: answered ? seen.earth : null };
  const subtitle = [routeLabel(trip.destination), formatTripDates(trip)].filter(Boolean).join(' · ');

  // Navigateur : l'image est dessinée d'avance, car Safari n'ouvre le partage que dans l'instant qui suit le toucher.
  const [ready, setReady] = useState<{ uri: string; background: string } | null>(null);
  const cover = Asset.fromModule(tripCover(trip) as number).uri;
  const background = photoUri ?? cover;
  const picture = drawsRecap ? JSON.stringify({ width: cardWidth, height: cardHeight, background, title: trip.name, subtitle, stats, map } satisfies RecapPicture) : null;
  useEffect(() => {
    if (!picture) return undefined;
    let alive = true;
    void drawRecap(JSON.parse(picture) as RecapPicture).then((uri) => {
      if (!uri) return;
      if (alive) setReady({ uri, background });
      else URL.revokeObjectURL(uri);
    });
    return () => {
      alive = false;
    };
  }, [picture, background]);
  // Une image est libérée quand la suivante la remplace.
  useEffect(() => (ready ? () => URL.revokeObjectURL(ready.uri) : undefined), [ready]);
  // Autre fond choisi : l'ancienne image ne se partage plus. Carte plus belle : elle reste partageable en attendant.
  const drawn = ready?.background === background ? ready.uri : null;

  const shareDrawn = async () => {
    if (!drawn || busy) return;
    setBusy(true);
    try {
      const outcome = await shareFile({ uri: drawn, mimeType: 'image/jpeg', fileName: FILE_NAME }, { dialogTitle: t('recap.title') });
      if (outcome.status === 'shared') return;
      // Pas de feuille de partage (ordinateur) : l'image va dans les téléchargements.
      if (downloadRecap(drawn, FILE_NAME)) toast.show(t('recap.downloaded'), { tone: 'success' });
      else toast.show(t('recap.failed'), { tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  const share = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const uri = await captureView(cardRef, { format: 'jpg', quality: 0.95 });
      if (!uri) {
        toast.show(t('recap.failed'), { tone: 'danger' });
        return;
      }
      haptics.success();
      const outcome = await shareFile({ uri, mimeType: 'image/jpeg', fileName: FILE_NAME }, { dialogTitle: t('recap.title') });
      if (outcome.status === 'error' || outcome.status === 'unavailable') toast.show(t('recap.failed'), { tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen
      scroll
      header={<ScreenHeader look="recap" sticker="hotAir" title={t('recap.title')} subtitle={trip.name} back />}
      footer={
        <Button
          title={t('recap.share')}
          icon="share-outline"
          onPress={() => void (canCaptureViews ? share() : shareDrawn())}
          loading={busy}
          disabled={!canCaptureViews && !drawn}
          fullWidth
          testID="recap-share"
        />
      }
      testID="recap-screen">
      <View style={{ gap: spacing.lg, alignItems: 'center', paddingVertical: spacing.md }}>
        {/* `collapsable={false}` : la vue doit exister pour de bon côté natif pour être capturée. */}
        <View
          ref={cardRef}
          collapsable={false}
          style={[styles.card, { width: cardWidth, height: cardHeight, borderRadius: radius.lg, backgroundColor: colors.surfaceAlt }]}
          accessible
          accessibilityRole="image"
          accessibilityLabel={t('recap.a11y', { trip: trip.name, stats: stats.map((stat) => `${stat.value} ${stat.label}`).join(', ') })}
          testID="recap-card">
          {photoUri ? (
            <Image source={{ uri: photoUri }} style={StyleSheet.absoluteFill} contentFit="cover" />
          ) : (
            <RNImage source={tripCover(trip)} resizeMode="cover" style={styles.fill} />
          )}
          <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]} />
          <View style={[styles.brand, { padding: spacing.lg }]}>
            <Text variant="headline" style={{ color: colors.onMedia }}>
              BagaGang
            </Text>
          </View>
          {map ? (
            <View style={[styles.map, { top: spacing.lg, right: spacing.lg }]}>
              <RecapMap map={map} view={answered ? null : plan.view} onEarth={(earth) => setSeen({ view: plan.view, earth })} />
            </View>
          ) : null}
          <View style={[styles.bottom, { padding: spacing.lg, gap: spacing.sm, backgroundColor: colors.overlay }]}>
            <Text variant="largeTitle" numberOfLines={2} style={{ color: colors.onMedia }}>
              {trip.name}
            </Text>
            <Text variant="callout" numberOfLines={1} style={{ color: colors.onMedia }}>
              {subtitle}
            </Text>
            <View style={[styles.stats, { marginTop: spacing.sm }]}>
              {stats.map((stat) => (
                <View key={stat.label} style={styles.stat}>
                  <Text variant="title" style={{ color: colors.onMedia }}>
                    {stat.value}
                  </Text>
                  <Text variant="caption" numberOfLines={1} style={{ color: colors.onMedia }}>
                    {stat.label}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {choices.length > 0 ? (
          <View style={{ gap: spacing.sm, alignSelf: 'stretch' }}>
            <Text variant="footnote" weight="semibold" tone="secondary">
              {t('recap.background')}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
              <Choice selected={photo === null} label={t('recap.illustration')} onPress={() => setPhotoId(null)} testID="recap-bg-cover">
                <RNImage source={tripCover(trip)} resizeMode="cover" style={styles.fill} />
              </Choice>
              {choices.map((item) => (
                <PhotoChoice key={item.id} media={item} selected={photo?.id === item.id} onPress={() => setPhotoId(item.id)} />
              ))}
            </ScrollView>
          </View>
        ) : null}

        <View style={[styles.note, { gap: spacing.sm }]}>
          <Icon name="lock-closed-outline" size={16} tone="secondary" />
          <Text variant="footnote" tone="secondary" style={styles.flex}>
            {t('recap.privacy')}
          </Text>
        </View>
      </View>
    </Screen>
  );
}

function Choice({ selected, label, onPress, testID, children }: { selected: boolean; label: string; onPress: () => void; testID: string; children: ReactNode }) {
  const { colors, radius } = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      style={[styles.choice, { borderRadius: radius.md, borderColor: selected ? colors.primary : 'transparent', backgroundColor: colors.surfaceAlt }]}
      testID={testID}>
      {children}
    </PressableScale>
  );
}

function PhotoChoice({ media, selected, onPress }: { media: MediaItem; selected: boolean; onPress: () => void }) {
  const uri = useLocalFileUri(media.file);
  return (
    <Choice selected={selected} label={t('recap.myPhoto')} onPress={onPress} testID={`recap-bg-${media.id}`}>
      {uri ? <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}
    </Choice>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { overflow: 'hidden' },
  fill: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  brand: { position: 'absolute', top: 0, left: 0 },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  map: { position: 'absolute' },
  stats: { flexDirection: 'row', justifyContent: 'space-between' },
  stat: { alignItems: 'flex-start', flexShrink: 1 },
  choice: { width: 64, height: 80, overflow: 'hidden', borderWidth: 3 },
  note: { flexDirection: 'row', alignItems: 'flex-start', alignSelf: 'stretch' },
});
