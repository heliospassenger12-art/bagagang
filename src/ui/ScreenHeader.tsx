import type { ReactNode } from 'react';
import { useContext } from 'react';
import { View } from 'react-native';

import type { PictureStickerId } from '@/domain/postcardPictures';

import { HeaderEdges } from './bandContext';
import { pageColors, type PageLook } from './iconColors';
import { StickerTop } from './StickerTop';

export interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  /** La couleur de la page (`pageColors`) ; par défaut, le lagon. */
  look?: PageLook;
  /** Une autre couleur que celles de `pageColors` (les familles d'Explorer). */
  colors?: { fill: string; ink: string };
  /** L'autocollant posé à droite du titre. */
  sticker?: PictureStickerId;
  /** Grand titre sous les boutons, avec un grand autocollant : pour une page courte ou d'accueil. */
  large?: boolean;
  /**
   * `true` : chevron « retour » qui revient à l'écran précédent.
   * Une fonction : même chevron, mais c'est elle qui est appelée.
   */
  back?: boolean | (() => void);
  /** Actions à droite (un ou deux `IconButton`). */
  right?: ReactNode;
  /** Sous le titre, dans la couleur : une recherche, des personnages… */
  children?: ReactNode;
}

/**
 * En-tête affiché DANS l'écran (l'en-tête natif est masqué partout) : le même bandeau en couleur
 * que les souvenirs et Explorer, d'un bord à l'autre. À placer dans `<Screen header={...}>`.
 */
export function ScreenHeader({ look = 'trip', colors = pageColors[look], back = false, large = false, ...top }: ScreenHeaderProps) {
  const edges = useContext(HeaderEdges);
  return (
    <View style={{ marginTop: -edges.top, marginHorizontal: -edges.side }}>
      <StickerTop {...top} colors={colors} compact={!large} insetTop={edges.top} back={back === true ? undefined : back} />
    </View>
  );
}
