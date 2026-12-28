import { useEffect, useRef, useState } from 'react';
import { Image, type ImageProps } from 'react-native';

/** Attentes avant de redemander une photo refusée : le réseau qui saute, puis le serveur de photos occupé, qui demande dix secondes. */
const RETRY_MS = [1500, 11_000, 22_000];

/**
 * Photo venue d'internet : redemandée trois fois avant d'abandonner. `onError` n'est appelé qu'à la fin ;
 * à l'écran appelant de montrer alors une icône, jamais un trou
 * (dans une liste, l'icône est dessous dès le début : l'attente peut durer).
 */
export function RemoteImage({ onError, ...props }: ImageProps) {
  const uri = typeof props.source === 'object' && props.source && 'uri' in props.source ? props.source.uri : undefined;
  const [tries, setTries] = useState({ uri, count: 0 });
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const count = tries.uri === uri ? tries.count : 0;
  useEffect(() => () => clearTimeout(timer.current), [uri]);
  return (
    <Image
      {...props}
      key={`${uri}#${count}`}
      onError={(event) => {
        const wait = RETRY_MS[count];
        if (wait === undefined) onError?.(event);
        // Un peu de hasard : une page de photos refusées ensemble ne revient pas ensemble.
        else timer.current = setTimeout(() => setTries({ uri, count: count + 1 }), wait * (1 + Math.random() * 0.5));
      }}
    />
  );
}
