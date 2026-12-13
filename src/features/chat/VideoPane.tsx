import { useVideoPlayer, VideoView } from 'expo-video';
import { StyleSheet } from 'react-native';

export interface VideoPaneProps {
  uri: string;
}

/**
 * Lecteur vidéo plein écran avec les commandes du téléphone (lecture, pause,
 * barre de temps). Composant à part : le lecteur n'est créé que lorsqu'une
 * vidéo est réellement ouverte, et il est libéré à la fermeture.
 */
export function VideoPane({ uri }: VideoPaneProps) {
  const player = useVideoPlayer(uri, (created) => {
    created.loop = false;
    created.play();
  });
  return <VideoView player={player} style={styles.video} nativeControls contentFit="contain" testID="chat-viewer-video" />;
}

const styles = StyleSheet.create({
  video: { flex: 1, alignSelf: 'stretch' },
});
