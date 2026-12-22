import { skiAltitudes, type SkiResort } from '@/domain/skiResorts';
import { t } from '@/i18n';

/** « 1 850 » : milliers séparés par une espace fine. */
function meters(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
}

/** « 1 850 m » ou « 1 100 – 3 230 m » : seulement ce que Wikidata donne, sinon `null`. */
export function skiAltitudeLabel(resort: Pick<SkiResort, 'low' | 'high'>): string | null {
  const altitudes = skiAltitudes(resort);
  if (!altitudes) return null;
  return altitudes.high
    ? t('discover.ski.altitudeRange', { low: meters(altitudes.low), high: meters(altitudes.high) })
    : t('discover.ski.altitude', { low: meters(altitudes.low) });
}
