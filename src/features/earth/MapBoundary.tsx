import { Component, type ReactNode } from 'react';

export interface MapBoundaryProps {
  children: ReactNode;
  /** Affiché à la place de la carte si elle plante. */
  fallback: ReactNode;
  onError?: () => void;
}

interface MapBoundaryState {
  failed: boolean;
}

/**
 * Filet de sécurité autour de la carte du téléphone : si le module de carte plante à l'affichage,
 * on montre le schéma au lieu d'un écran rouge.
 * (Seule exception à « composants en fonctions » : React n'offre ce mécanisme qu'aux classes.)
 */
export class MapBoundary extends Component<MapBoundaryProps, MapBoundaryState> {
  state: MapBoundaryState = { failed: false };

  static getDerivedStateFromError(): MapBoundaryState {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.warn('[itinerary] carte indisponible, passage au schéma', error);
    this.props.onError?.();
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
