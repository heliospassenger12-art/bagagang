import { OpeningGate } from '@/features/start/OpeningGate';
import { StartScreen } from '@/features/start/StartScreen';

/** Route « /start » : le carrousel des pochettes, premier écran sans voyage en cours ou à venir, retrouvé depuis l'accueil. */
export default function StartRoute() {
  return (
    <OpeningGate screen="start">
      <StartScreen />
    </OpeningGate>
  );
}
