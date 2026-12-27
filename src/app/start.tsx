import { OpeningGate } from '@/features/start/OpeningGate';
import { StartScreen } from '@/features/start/StartScreen';

/** Route « /start » : le carrousel des pochettes, premier écran de l'app et retrouvé depuis l'accueil. */
export default function StartRoute() {
  return (
    <OpeningGate screen="start">
      <StartScreen />
    </OpeningGate>
  );
}
