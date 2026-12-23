import { useRef, useState } from 'react';

import type { GeoPoint } from '@/domain/itinerary';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { isOfflineNow } from '@/services/network';
import {
  ADDRESS_SEARCH_AVAILABLE,
  geocodeAddress,
  getCurrentPosition,
  openAppSettings,
} from '@/services/places';
import { ActionSheet, confirm, useToast, type ActionSheetAction } from '@/ui';

import { CoordinatesSheet } from './CoordinatesSheet';
import { MAP_FIRST } from './PointPickerMap';
import { PointPickerSheet } from './PointPickerSheet';
import { useMapStart } from './useMapStart';

/** D'où vient le point choisi (le formulaire s'en sert pour compléter le lieu). */
export type PointSource = 'map' | 'position' | 'address' | 'coordinates' | 'removed';
export type PointBusy = 'locating' | 'searching' | null;

export interface PointChooserProps {
  /** Menu des façons de choisir le point. */
  visible: boolean;
  onClose: () => void;
  /** Titre du menu et de la carte (« Point de départ »…). */
  title: string;
  value: GeoPoint | null;
  /** Texte du champ « Lieu » : c'est lui que « Chercher l'adresse » recherche. */
  placeText: string;
  /** Un autre lieu du voyage, pour ouvrir la carte au bon endroit. */
  around: GeoPoint | null;
  /** Point choisi, ou `null` quand il est retiré. Rien n'est enregistré ici. */
  onChange: (point: GeoPoint | null, source: PointSource) => void;
  onBusyChange?: (busy: PointBusy) => void;
}

/**
 * Toutes les façons de donner un point GPS : placer sur la carte, position actuelle, recherche de
 * l'adresse, saisie ou collage de coordonnées, retrait. Sert au formulaire d'un événement comme
 * au bouton « Placer sur la carte » de l'itinéraire.
 * Sur le site, sans point encore choisi, la carte s'ouvre tout de suite : la recherche d'adresse n'y existe
 * pas, un menu ne ferait qu'ajouter un toucher.
 * Les refus (position non autorisée, pas de réseau, adresse introuvable) sont expliqués, jamais muets.
 */
export function PointChooser({ visible, onClose, title, value, placeText, around, onChange, onBusyChange }: PointChooserProps) {
  const toast = useToast();
  const [sheet, setSheet] = useState<'picker' | 'coordinates' | null>(null);
  // Réseau absent quand la carte a été ouverte : le fond de carte peut manquer, la feuille le dit.
  const [pickerOffline, setPickerOffline] = useState(false);
  // Suite à donner une fois la carte refermée (iOS n'ouvre pas une feuille pendant qu'une autre se ferme).
  const afterPicker = useRef<(() => void) | null>(null);

  // La carte ouverte sans passer par le menu (site, rien de placé).
  const direct = MAP_FIRST && visible && !value && sheet === null;
  const pickerOpen = sheet === 'picker' || direct;
  const start = useMapStart(pickerOpen && !value, around);
  const closePicker = () => {
    setSheet(null);
    if (direct) onClose();
  };

  const locate = async () => {
    onBusyChange?.('locating');
    toast.show(t('itinerary.point.locating'), { icon: 'locate-outline' });
    const result = await getCurrentPosition();
    onBusyChange?.(null);
    if (result.status === 'ok') {
      haptics.success();
      onChange(result.point, 'position');
      toast.show(
        result.accuracyMeters === null
          ? t('itinerary.point.locatedPlain')
          : t('itinerary.point.located', { meters: result.accuracyMeters }),
        { tone: 'success', icon: 'locate' },
      );
    } else if (result.status === 'denied' && !result.canAskAgain) {
      // Refus définitif : seul un passage par les Réglages du téléphone peut le lever.
      const go = await confirm({
        title: t('itinerary.point.deniedTitle'),
        message: t('itinerary.point.deniedMessage'),
        confirmLabel: t('itinerary.point.openSettings'),
      });
      if (go) await openAppSettings();
    } else if (result.status === 'denied') {
      toast.show(t('itinerary.point.deniedSoft'), { tone: 'danger' });
    } else if (result.status === 'disabled') {
      toast.show(t('itinerary.point.disabled'), { tone: 'danger' });
    } else {
      toast.show(t('itinerary.point.unavailable'), { tone: 'danger' });
    }
  };

  const search = async () => {
    const place = placeText.trim();
    if (place.length === 0) {
      toast.show(t('itinerary.point.needPlace'));
      return;
    }
    if (await isOfflineNow()) {
      toast.show(t('itinerary.point.offlineSearch'), { tone: 'danger', icon: 'cloud-offline-outline' });
      return;
    }
    onBusyChange?.('searching');
    const point = await geocodeAddress(place);
    onBusyChange?.(null);
    if (point) {
      haptics.success();
      onChange(point, 'address');
      toast.show(t('itinerary.point.found'), { tone: 'success', icon: 'location' });
    } else {
      toast.show(t('itinerary.point.notFound', { place }), { tone: 'danger' });
    }
  };

  /** Hors ligne, la carte s'ouvre quand même (des rues déjà vues peuvent rester en mémoire), avec une note. */
  const openPicker = async () => {
    setPickerOffline(await isOfflineNow());
    setSheet('picker');
  };

  /** Ferme la carte, puis enchaîne une fois qu'elle a disparu. */
  const leavePicker = (next: () => void) => {
    afterPicker.current = next;
    closePicker();
  };

  const actions: ActionSheetAction[] = [
    { key: 'map', label: t('itinerary.point.onMap'), icon: 'map-outline', onPress: () => void openPicker() },
    { key: 'position', label: t('itinerary.point.myPosition'), icon: 'locate-outline', onPress: () => void locate() },
    ...(ADDRESS_SEARCH_AVAILABLE
      ? [{ key: 'address', label: t('itinerary.point.searchAddress'), icon: 'search-outline' as const, onPress: () => void search() }]
      : []),
    {
      key: 'coordinates',
      label: t('itinerary.point.typeCoordinates'),
      icon: 'keypad-outline',
      onPress: () => setSheet('coordinates'),
    },
  ];
  if (value) {
    actions.push({
      key: 'remove',
      label: t('itinerary.point.remove'),
      icon: 'trash-outline',
      destructive: true,
      onPress: () => onChange(null, 'removed'),
    });
  }

  return (
    <>
      <ActionSheet visible={visible && !(MAP_FIRST && !value)} onClose={onClose} title={title} actions={actions} />
      <PointPickerSheet
        visible={pickerOpen}
        onClose={closePicker}
        title={title}
        initial={value}
        around={start}
        placeText={placeText}
        onConfirm={(point) => {
          closePicker();
          haptics.success();
          onChange(point, 'map');
        }}
        onTypeInstead={() => leavePicker(() => setSheet('coordinates'))}
        offline={pickerOffline}
        onUseMyPosition={() => leavePicker(() => void locate())}
        onClosed={() => {
          const next = afterPicker.current;
          afterPicker.current = null;
          next?.();
        }}
      />
      <CoordinatesSheet
        visible={sheet === 'coordinates'}
        onClose={() => setSheet(null)}
        initial={value}
        onConfirm={(point) => {
          setSheet(null);
          haptics.success();
          onChange(point, 'coordinates');
        }}
      />
    </>
  );
}
