import { useState } from 'react';
import { Image, type ImageProps } from 'react-native';

import type { Trip } from '@/domain/types';
import { townArt } from '@/services/townArt';
import { useDestination } from '@/services/towns';
import { RemoteImage } from '@/ui';

import { tripCover, wantsTownArt } from './tripCover';

export interface TripCoverImageProps extends Pick<ImageProps, 'style' | 'accessibilityLabel' | 'accessibilityIgnoresInvertColors' | 'testID'> {
  trip: Pick<Trip, 'coverKey' | 'destination' | 'type'>;
}

/** L'illustration d'un voyage ; celle de sa ville se pose par-dessus dès qu'elle est lue sur le site. Sans réseau : l'image de l'app reste, jamais un trou. */
export function TripCoverImage({ trip, ...props }: TripCoverImageProps) {
  const [failed, setFailed] = useState<string | null>(null);
  const town = useDestination(wantsTownArt(trip) ? trip.destination : '');
  const drawn = town ? townArt(town.name, town.country) : null;
  const uri = drawn && typeof drawn === 'object' && 'uri' in drawn ? drawn.uri : undefined;
  return (
    <>
      <Image source={tripCover(trip)} resizeMode="cover" {...props} />
      {uri && failed !== uri ? (
        <RemoteImage source={{ uri }} resizeMode="cover" accessible={false} accessibilityIgnoresInvertColors style={[props.style, { position: 'absolute', left: 0, top: 0 }]} onError={() => setFailed(uri)} testID="trip-town-art" />
      ) : null}
    </>
  );
}
