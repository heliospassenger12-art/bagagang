import { useEffect, useRef, useState } from 'react';
import { Image, type ImageProps } from 'react-native';

/** Attentes avant de redemander une photo refusée (réseau qui saute, serveur de photos occupé). */
const RETRY_MS = [1500, 5000];

/**
 * Photo venue d'internet : redemandée deux fois avant d'abandonner. `onError` n'est appelé qu'à la fin ;
 * à l'écran appelant de montrer alors une icône, jamais un trou.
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
        else timer.current = setTimeout(() => setTries({ uri, count: count + 1 }), wait);
      }}
    />
  );
}
