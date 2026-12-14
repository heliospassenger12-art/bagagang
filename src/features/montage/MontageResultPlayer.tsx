import { useFocusEffect } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useCallback } from 'react';
import { View } from 'react-native';

export interface MontageResultPlayerProps {
  /** Adresse du fichier vidéo sur l'appareil. */
  uri: string;
  width: number;
  height: number;
  testID?: string;
}

/** Lecteur de la vidéo terminée, avec les commandes habituelles du téléphone (lecture, son, plein écran). */
export function MontageResultPlayer({ uri, width, height, testID }: MontageResultPlayerProps) {
  // Le lecteur est créé avec la carte et libéré automatiquement quand elle disparaît.
  const player = useVideoPlayer(uri, (created) => {
    created.loop = false;
  });

  // On quitte l'écran (aperçu, modification…) : pause, pour ne pas entendre une vidéo qu'on ne voit plus.
  useFocusEffect(
    useCallback(() => {
      return () => {
        try {
          player.pause();
        } catch {
          // Lecteur déjà libéré : rien à faire.
        }
      };
    }, [player]),
  );

  // Taille donnée en chiffres aux deux étages : dans un navigateur, une vidéo sans largeur ni hauteur
  // explicites garde sa taille d'origine et déborde du cadre.
  return (
    <View style={{ width, height }} testID={testID}>
      <VideoView player={player} nativeControls contentFit="contain" style={{ width, height }} />
    </View>
  );
}
