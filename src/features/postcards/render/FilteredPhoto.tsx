import { Image } from 'expo-image';
import { memo, useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, FeColorMatrix, Filter, Image as SvgImage } from 'react-native-svg';

import { POSTCARD_FILTERS, filterMatrixValues } from '@/domain/postcardFilters';
import { photoPlacement, type PhotoCrop } from '@/domain/postcardLayouts';
import type { PostcardFilterId, PostcardPhoto } from '@/domain/postcards';
import { useFilesArrival } from '@/features/common/useLocalFileUri';
import { uriFor } from '@/services/files';

export interface FilteredPhotoProps {
  photo: PostcardPhoto;
  /** Taille de la zone visible, en points. */
  width: number;
  height: number;
  crop: PhotoCrop;
  filter: PostcardFilterId;
  /**
   * Rendu léger : le filtre est remplacé par son voile de couleur. Utilisé pendant un geste
   * (recadrage au doigt) et dans les petites vignettes, où recalculer le vrai filtre serait trop lent.
   */
  fast?: boolean;
}

/**
 * Une photo recadrée dans sa zone, avec son filtre.
 *
 * Trois couches, de bas en haut :
 * 1. la photo normale (`expo-image`) ;
 * 2. un voile de couleur qui s'approche du filtre ;
 * 3. la photo filtrée pour de bon, dessinée en SVG avec une matrice de couleur.
 * La couche 3 recouvre les deux autres. Si un appareil ne savait pas la dessiner, on verrait
 * simplement la photo et son voile : la carte reste correcte, le filtre est juste approché.
 * Le dessin SVG fait partie de l'image de la vue : il est donc repris tel quel dans la capture.
 */
export const FilteredPhoto = memo(function FilteredPhoto({ photo, width, height, crop, filter, fast = false }: FilteredPhotoProps) {
  useFilesArrival();
  // Identifiant unique du filtre SVG : deux cartes à l'écran ne doivent pas partager le même.
  const filterId = `pcf${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const uri = uriFor(photo.file);
  if (!uri || !(width > 0) || !(height > 0)) return null;

  const placed = photoPlacement(width, height, photo, crop);
  const spec = POSTCARD_FILTERS[filter] ?? POSTCARD_FILTERS.none;
  const filtered = filter !== 'none' && !fast;
  // Taille de la photo inconnue : on ne peut pas calculer sa place exacte, on la laisse remplir la zone.
  const known = photo.width > 0 && photo.height > 0;

  return (
    <View style={[styles.clip, { width, height }]}>
      {/* La photo ne capte pas le doigt : c'est son emplacement qui réagit (et, dans un navigateur,
          la souris ne « décroche » pas l'image au lieu de la recadrer). */}
      <View style={[StyleSheet.absoluteFill, styles.inert]}>
        <Image
          source={{ uri }}
          style={{ position: 'absolute', left: placed.left, top: placed.top, width: placed.width, height: placed.height }}
          contentFit={known ? 'fill' : 'cover'}
          transition={0}
          accessible={false}
        />
      </View>
      {spec.veil ? (
        <View style={[StyleSheet.absoluteFill, styles.inert, { backgroundColor: spec.veil.color, opacity: spec.veil.opacity }]} />
      ) : null}
      {filtered ? (
        <Svg width={width} height={height} style={[StyleSheet.absoluteFill, styles.inert]}>
          <Defs>
            <Filter id={filterId}>
              <FeColorMatrix type="matrix" values={filterMatrixValues(filter)} />
            </Filter>
          </Defs>
          <SvgImage
            href={{ uri }}
            x={placed.left}
            y={placed.top}
            width={placed.width}
            height={placed.height}
            preserveAspectRatio={known ? 'none' : 'xMidYMid slice'}
            filter={`url(#${filterId})`}
          />
        </Svg>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  inert: { pointerEvents: 'none' },
});
