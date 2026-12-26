import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

import type { EarthCommand, EarthEvent, EarthOptions, EarthWords } from '@/earth/protocol';
import { t } from '@/i18n';
import { globeColors, useTheme } from '@/ui';

import type { EarthMapProps, EarthMapSettings } from './earthMapTypes';

const KEYS = [
  'theme', 'look', 'padding', 'pins', 'clusterRadius', 'nearZoom', 'selectedId', 'lines', 'circles', 'vehicles', 'vehicleId', 'stops', 'travellers', 'sceneId', 'clock',
  'spin',  'interactive', 'gestures', 'lean', 'relief', 'decor', 'buildings', 'labels', 'minZoom', 'maxZoom', 'credits',
] as const satisfies readonly (keyof EarthMapSettings)[];

/** Les textes que la carte écrit elle-même. */
const WORDS: EarthWords = {
  cluster: t('earth.cluster'),
  credits: t('earth.credits'),
  map: t('earth.map'),
  twoFingers: t('earth.twoFingers'),
  mixedColor: globeColors.pins.mixed,
};

/** Les réglages complets de la carte : ceux de l'écran, le thème et « Réduire les animations ». */
export function useEarthSettings(props: EarthMapSettings): Partial<EarthOptions> {
  const { dark } = useTheme();
  const calm = useReducedMotion();
  const settings: Partial<EarthOptions> = { theme: dark ? 'night' : 'day', calm, words: WORDS };
  for (const key of KEYS) if (props[key] !== undefined) Object.assign(settings, { [key]: props[key] });
  return settings;
}

/** N'envoie à la carte que ce qui a changé depuis le dernier rendu. */
export function useSettingsSync(settings: Partial<EarthOptions>, send: (command: EarthCommand) => void) {
  const sent = useRef(settings);
  useEffect(() => {
    const before = sent.current;
    const names = new Set([...Object.keys(before), ...Object.keys(settings)]) as Set<keyof EarthOptions>;
    const changed: Partial<EarthOptions> = {};
    for (const name of names) if (settings[name] !== before[name] && settings[name] !== undefined) Object.assign(changed, { [name]: settings[name] });
    sent.current = settings;
    if (Object.keys(changed).length > 0) send({ type: 'set', options: changed });
  });
}

/** Demandes d'images : la dernière vue avant de fermer la carte, ou une image finie pour l'écran. */
export const STILL = 'still';
const PICTURE = 'picture';

/** La carte est prête : l'écran veut-il son image ? */
export function pictureOrder({ onPicture, spots }: EarthMapProps): EarthCommand | null {
  return onPicture ? { type: 'snapshot', key: PICTURE, whole: true, spots } : null;
}

/** Une nouvelle de la carte, transmise au bon rappel de l'écran. */
export function passEvent(event: EarthEvent, props: EarthMapProps) {
  if (event.type === 'pin') props.onPin?.(event.id);
  else if (event.type === 'vehicle') props.onVehicle?.(event.id);
  else if (event.type === 'stop') props.onStop?.(event.id);
  else if (event.type === 'traveller') props.onTraveller?.(event.id);
  else if (event.type === 'press') props.onPress?.({ lon: event.lon, lat: event.lat, zoom: event.zoom });
  else if (event.type === 'hold') props.onHold?.({ lon: event.lon, lat: event.lat });
  else if (event.type === 'camera') props.onCamera?.(event.camera, { spanKm: event.spanKm, settled: event.settled, byUser: event.byUser });
  else if (event.type === 'arrived') props.onArrived?.();
  else if (event.type === 'snapshot') props.onPicture?.(event.data ? { uri: event.data, spots: event.spots ?? [], credit: event.credit ?? '' } : null);
}
