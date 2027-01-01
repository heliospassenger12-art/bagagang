import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { thumbUrl } from '@/domain/placePhotos';
import type { RankedPlace } from '@/domain/places';
import type { ID, User } from '@/domain/types';
import { t } from '@/i18n';
import { AvatarStack, FramedTile, Icon, Rays, RemoteImage, solid, Text, useTheme } from '@/ui';

import { AccessLine } from './AccessLine';
import { accessLabel, placeIcon, placeLine, reasonOf, themeLabel, type AwayFrom } from './discoverDisplay';
import { EscaleStars, fameOf } from './EscaleStars';
import { kindDrawing } from './kindArt';
import { usePlacePhoto } from './usePlacePhoto';

export interface PlaceTileProps {
  ranked: RankedPlace;
  /** La couleur du cadre, et celle de ce qui est écrit dessus. */
  colors: { fill: string; ink: string };
  usersById: Record<ID, User>;
  meId: ID;
  /** Combien on est (« Dans les goûts de tout le gang »). */
  gangSize: number;
  /** Au-dessus du nom (« Pour Malik », « Partenaire »). */
  eyebrow?: string;
  /** Toute la largeur : le premier de la liste. */
  big?: boolean;
  /** D'où partent les distances. */
  from?: AwayFrom;
  /** « Fermé le lundi » (`closedLabel`), pour le jour dont on parle. */
  closed?: string | null;
  /** Quelqu'un du gang est à mobilité réduite : l'accès en fauteuil se lit sur la tuile. */
  access?: boolean;
  onPress: () => void;
  testID?: string;
}

const PICTURE = 124;
const BIG_PICTURE = 208;

/** Un fait court reste d'un bloc ; plus long que la tuile, il doit pouvoir passer à la ligne entre deux mots (« keb-ab », vu à Istanbul). */
const ONE_LINE = 20;

/**
 * Un lieu en image encadrée d'une couleur franche : sa photo (créditée sur sa fiche), sinon le dessin de son genre, sinon son icône ;
 * son nom et une ligne dessous. À qui il plaît se voit en petit sur l'image, et s'entend en entier avec VoiceOver.
 */
export function PlaceTile({ ranked, colors: frame, usersById, meId, gangSize, eyebrow, big = false, from, closed, access = false, onPress, testID }: PlaceTileProps) {
  const { colors, radius, spacing } = useTheme();
  const { place, likedBy, wishedBy, mustBy, matchedThemes } = ranked;
  const photo = usePlacePhoto(place);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const shown = photo && failedUrl !== photo.url ? photo : null;
  const drawing = shown ? null : kindDrawing(place);
  // Une distance ne se coupe pas en deux : on passe à la ligne entre deux précisions.
  const [kind, ...others] = placeLine(ranked, from, { brief: !big }).map((fact) => (fact.length <= ONE_LINE ? fact.replace(/ /g, '\u00a0') : fact));
  const hint = big ? [kind, ...others].join(' · ') : [kind, others.join(' · ')].filter(Boolean).join('\n');
  const reason = reasonOf(ranked, { meId, usersById, gangSize });
  const wanted = mustBy.length + wishedBy.length > 0;
  // Seul, « dans mes goûts » n'apprend rien : seules les envies se montrent.
  const fans = gangSize > 1 ? likedBy.map((id) => usersById[id]).filter((user): user is User => !!user) : [];
  const illustration = !!shown?.illustration || !!drawing;
  const starred = !!place.escaleStars && !place.wikidata;
  const pill = [styles.pill, { backgroundColor: colors.inverseSurface, borderRadius: radius.pill, paddingHorizontal: spacing.sm }];

  return (
    <FramedTile
      label={place.name}
      hint={hint}
      hintLines={3}
      colors={frame}
      full={big}
      previewHeight={big ? BIG_PICTURE : PICTURE}
      lines={3}
      onPress={onPress}
      accessibilityLabel={[eyebrow, place.name, placeLine(ranked, from).join(', '), access ? accessLabel(place) : null, closed, reason, matchedThemes.slice(0, 2).map(themeLabel).join(', ')].filter(Boolean).join('. ')}
      eyebrow={eyebrow}
      extra={
        access || closed ? (
          <>
            {access ? <AccessLine place={place} color={frame.ink} /> : null}
            {closed ? (
              <Text variant="caption" weight="bold" align="center" style={{ color: frame.ink }} testID="place-card-closed">
                {closed}
              </Text>
            ) : null}
          </>
        ) : null
      }
      testID={testID}>
      <View style={[styles.picture, { borderRadius: radius.lg }]} testID={shown ? 'place-tile-photo' : drawing ? 'place-tile-drawing' : 'place-tile-icon'}>
        {/* Dessous pendant que l'image arrive : jamais un rectangle vide. */}
        <View style={styles.rays} pointerEvents="none">
          <Rays size={320} color={frame.ink} strength={0.35} />
        </View>
        <Icon name={solid(placeIcon(place))} size={big ? 84 : 56} color={frame.ink} />
        {shown ? (
          <RemoteImage source={{ uri: big ? shown.url : thumbUrl(shown, 500) }} style={styles.photo} resizeMode="cover" onError={() => setFailedUrl(shown.url)} accessibilityIgnoresInvertColors />
        ) : drawing ? (
          <>
            {/* La vignette (10 Ko) d'abord, le grand dessin (10 fois plus lourd) par-dessus dès qu'il est là. */}
            <Image source={drawing.mini} style={styles.drawing} resizeMode="cover" accessibilityIgnoresInvertColors />
            <Image source={drawing.full} style={styles.drawing} resizeMode="cover" accessibilityIgnoresInvertColors />
          </>
        ) : null}
        {illustration ? (
          <View style={[pill, styles.top]} testID="place-tile-illustration">
            <Text variant="caption" weight="semibold" maxFontSizeMultiplier={1.3} style={{ color: colors.onInverseSurface }}>
              {t('discover.place.illustration')}
            </Text>
          </View>
        ) : null}
        {starred || fameOf(place) ? (
          <View style={starred ? [styles.pill, styles.bottom, styles.stars, { borderRadius: radius.pill, paddingHorizontal: spacing.sm, backgroundColor: colors.scrim }] : styles.bottom}>
            <EscaleStars place={place} onMedia />
          </View>
        ) : null}
        {wanted || fans.length > 0 ? (
          <View style={styles.people} testID={wanted ? 'place-tile-wished' : 'place-tile-liked'}>
            {wanted ? (
              <View style={[styles.heart, { backgroundColor: colors.surface }]}>
                <Icon name={mustBy.length > 0 ? 'star' : 'heart'} size={17} tone="accent" />
              </View>
            ) : (
              <AvatarStack users={fans} size={26} max={3} ringColor="#FFFFFF" />
            )}
          </View>
        ) : null}
      </View>
    </FramedTile>
  );
}

const styles = StyleSheet.create({
  picture: { width: '100%', height: '100%', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  // Un peu agrandie : le bord blanc ou déchiré de certaines photos reste hors du cadre.
  photo: { ...StyleSheet.absoluteFill, transform: [{ scale: 1.12 }] },
  drawing: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  rays: { position: 'absolute' },
  pill: { paddingVertical: 2 },
  top: { position: 'absolute', top: 8, left: 8 },
  bottom: { position: 'absolute', bottom: 8, left: 8 },
  stars: { paddingVertical: 4 },
  people: { position: 'absolute', top: 7, right: 7 },
  heart: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
});
