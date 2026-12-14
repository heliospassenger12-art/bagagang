/**
 * Son du montage joué dans Escale : réglage de la session audio du téléphone.
 * (La lecture elle-même se fait avec le lecteur d'expo-audio, dans l'écran du montage.)
 */
import { Platform } from 'react-native';

let prepared = false;

/**
 * Permet d'entendre la musique même quand l'iPhone est en mode silencieux (comme une vidéo),
 * en se mélangeant poliment aux autres sons. Sans effet dans un navigateur ; ne lève jamais d'erreur.
 */
export async function prepareMontageAudio(): Promise<void> {
  if (prepared || Platform.OS === 'web') return;
  try {
    const audio = await import('expo-audio');
    await audio.setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers' });
    prepared = true;
  } catch {
    // Le son suivra simplement le bouton silencieux du téléphone.
  }
}
