import { skiAltitudes, type SkiResort } from '@/domain/skiResorts';
import { formatCount as meters, t } from '@/i18n';

/** « 1 850 m » ou « 1 100 – 3 230 m » : seulement ce que Wikidata donne, sinon `null`. */
export function skiAltitudeLabel(resort: Pick<SkiResort, 'low' | 'high'>): string | null {
  const altitudes = skiAltitudes(resort);
  if (!altitudes) return null;
  return altitudes.high
    ? t('discover.ski.altitudeRange', { low: meters(altitudes.low), high: meters(altitudes.high) })
    : t('discover.ski.altitude', { low: meters(altitudes.low) });
}
