import { useCallback, useMemo, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';

import type { CityNetwork } from '@/data/transport/liveNetworks';
import { haversineMeters, type GeoPoint } from '@/domain/itinerary';
import { atTown } from '@/domain/placeNames';
import type { EarthPadding } from '@/earth/protocol';
import { t } from '@/i18n';
import { getCurrentPosition } from '@/services/places';
import { useSafeInsets, useTheme, useToast } from '@/ui';

/** Jour ou nuit : gardé tant que l'app est ouverte ; `null` = comme le thème de l'app. */
const last: { night: boolean | null } = { night: null };

export interface TransitStage {
  night: boolean;
  toggleNight: () => void;
  /** Vrai : pas de 3D ici, un dessin à plat remplace la carte. */
  flat: boolean;
  setFlat: (flat: boolean) => void;
  /** Bas de la barre du haut, et place que les fiches laissent à la carte. */
  topHeight: number;
  padding: EarthPadding;
  onTopLayout: (event: LayoutChangeEvent) => void;
  onCardLayout: (event: LayoutChangeEvent) => void;
  /** Où je suis, si je l'ai demandé. */
  here: GeoPoint | null;
  /** Me cherche ; hors de la ville ou introuvable, le dit et rend `null`. */
  locate: () => Promise<GeoPoint | null>;
}

/** Ce que « En direct » et le plan des lignes ont en commun : la place de la carte, le jour ou la nuit, ma position. */
export function useTransitStage(network: CityNetwork): TransitStage {
  const { dark, spacing } = useTheme();
  const insets = useSafeInsets();
  const toast = useToast();
  const [night, setNight] = useState(last.night ?? dark);
  const [flat, setFlat] = useState(false);
  const [topHeight, setTopHeight] = useState(insets.top + 116);
  const [cardHeight, setCardHeight] = useState(120);
  const [here, setHere] = useState<GeoPoint | null>(null);

  const bottom = cardHeight + spacing.lg + insets.bottom;
  const padding = useMemo<EarthPadding>(() => ({ top: topHeight, right: 0, bottom, left: 0 }), [topHeight, bottom]);
  const onTopLayout = useCallback((event: LayoutChangeEvent) => setTopHeight(Math.round(event.nativeEvent.layout.height)), []);
  const onCardLayout = useCallback((event: LayoutChangeEvent) => setCardHeight(Math.round(event.nativeEvent.layout.height)), []);

  const toggleNight = () => {
    last.night = !night;
    setNight(!night);
  };
  const locate = async () => {
    const found = await getCurrentPosition();
    if (found.status !== 'ok') {
      toast.show(t('live.noPosition'), { tone: 'danger' });
      return null;
    }
    if (haversineMeters(found.point, network.center) > network.radiusKm * 1000) {
      toast.show(t('live.farAway', { at: atTown(network.city) }));
      return null;
    }
    setHere(found.point);
    return found.point;
  };

  return { night, toggleNight, flat, setFlat, topHeight, padding, onTopLayout, onCardLayout, here, locate };
}
