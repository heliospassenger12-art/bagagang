import { HomeScreen } from '@/features/home/HomeScreen';
import { OpeningGate } from '@/features/start/OpeningGate';

/** Route « / » : l'accueil (« Mes futurs voyages »). À l'ouverture sans voyage en cours ou à venir, le carrousel passe d'abord. */
export default function HomeRoute() {
  return (
    <OpeningGate screen="home">
      <HomeScreen />
    </OpeningGate>
  );
}
