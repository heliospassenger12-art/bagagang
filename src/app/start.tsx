import { OpeningGate } from '@/features/start/OpeningGate';
import { StartScreen } from '@/features/start/StartScreen';

/** Route « /start » : le carrousel des pochettes, premier écran tant qu'il n'y a pas de voyage, retrouvé depuis l'accueil. */
export default function StartRoute() {
  return (
    <OpeningGate screen="start">
      <StartScreen />
    </OpeningGate>
  );
}
