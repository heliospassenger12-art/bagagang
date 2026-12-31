import { useVideoPlayer, VideoView } from 'expo-video';
import { memo, useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import type { MediaItem } from '@/domain/types';
import { useLocalFileUri } from '@/features/common/useLocalFileUri';

import { ViewerMissing } from './ViewerMissing';

export interface ViewerVideoPageProps {
  media: MediaItem;
  /** Prénom de l'auteur ; absent : c'est moi. */
  authorName?: string;
  width: number;
  height: number;
  /** Page actuellement à l'écran : la vidéo se met en pause dès qu'on la quitte. */
  active: boolean;
  /** Place laissée aux barres du haut et du bas, pour ne pas recouvrir les commandes de lecture. */
  topInset: number;
  bottomInset: number;
}

/** Une page de la visionneuse : la vidéo, avec les commandes de lecture du téléphone. */
export const ViewerVideoPage = memo(function ViewerVideoPage({
  media,
  authorName,
  width,
  height,
  active,
  topInset,
  bottomInset,
}: ViewerVideoPageProps) {
  // Sur le site, une vidéo ne se télécharge que si on la regarde : pas celle d'à côté.
  const wanted = active || Platform.OS !== 'web';
  const uri = useLocalFileUri(wanted ? media.file : null);
  return (
    <View style={{ width, height, paddingTop: topInset, paddingBottom: bottomInset }}>
      {uri ? (
        <VideoPlayerView uri={uri} active={active} testID={`viewer-video-${media.id}`} />
      ) : wanted ? (
        <ViewerMissing media={media} authorName={authorName} />
      ) : null}
    </View>
  );
});

function VideoPlayerView({ uri, active, testID }: { uri: string; active: boolean; testID: string }) {
  // Le lecteur est créé avec la page et libéré automatiquement quand elle disparaît.
  const player = useVideoPlayer(uri, (created) => {
    created.loop = false;
  });

  useEffect(() => {
    try {
      // Lecture automatique à l'arrivée sur la page (pas dans un navigateur, qui la bloque avec le son).
      if (active && Platform.OS !== 'web') player.play();
      // On s'éloigne : pause, pour ne pas entendre une vidéo qu'on ne voit plus.
      if (!active) player.pause();
    } catch {
      // Lecteur déjà libéré : rien à faire.
    }
  }, [active, player]);

  return <VideoView player={player} nativeControls contentFit="contain" style={styles.video} testID={testID} />;
}

const styles = StyleSheet.create({
  video: { flex: 1 },
});
