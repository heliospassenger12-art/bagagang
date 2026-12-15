/**
 * Petits calculs d'affichage de « Aller à l'aéroport » (sans React) : saisie des nombres,
 * durées lisibles, lignes de coûts et notes du trajet ajouté au planning.
 */
import type { AccessMode, AccessPlan } from '@/domain/airportAccess';
import { formatMoney } from '@/domain/money';
import type { CurrencyCode } from '@/domain/types';
import { t, tn } from '@/i18n';

/** « 6,5 » ou « 6.5 » → 6.5 ; vide ou mal écrit → `null`. */
export function parseDecimal(text: string): number | null {
  const clean = text.trim().replace(/\s/g, '').replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(clean)) return null;
  return Number(clean);
}

/** 6.5 → « 6,5 » (saisie à la française). */
export function decimalText(value: number): string {
  return String(Math.round(value * 100) / 100).replace('.', ',');
}

/** 75 → « 1 h 15 », 45 → « 45 min ». */
export function durationLabel(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return t('airport.minutes', { count: rest });
  if (rest === 0) return t('airport.hours', { hours });
  return t('airport.hoursMinutes', { hours, minutes: String(rest).padStart(2, '0') });
}

/** Estimation arrondie à l'unité (« ≈ 20 € ») : des centimes donneraient une fausse précision. */
export function approxMoney(minor: number, currency: CurrencyCode): string {
  return `≈ ${formatMoney(Math.round(minor / 100) * 100, currency, { compact: true })}`;
}

export interface CostLine {
  id: 'fuel' | 'tolls' | 'parking' | 'taxi';
  label: string;
  value: string;
}

/** Les coûts à afficher pour un mode (rien pour les transports en commun). */
export function costLines(plan: AccessPlan, mode: AccessMode, parkingDays: number, currency: CurrencyCode): CostLine[] {
  const money = (minor: number) => approxMoney(minor, currency);
  const exact = (minor: number) => formatMoney(minor, currency, { compact: true });
  const lines: CostLine[] = [];
  if (plan.fuelMinor !== null) lines.push({ id: 'fuel', label: t('airport.fuel'), value: money(plan.fuelMinor) });
  if (plan.tolls) {
    const value =
      plan.tolls.max === 0
        ? t('airport.tollsNone')
        : `≈ ${t('airport.tollsRange', { min: exact(plan.tolls.min), max: exact(plan.tolls.max) })}`;
    lines.push({ id: 'tolls', label: t('airport.tolls'), value });
  }
  if (plan.parkingMinor !== null && mode === 'car') {
    lines.push({ id: 'parking', label: tn('airport.parking', parkingDays), value: money(plan.parkingMinor) });
  }
  if (plan.taxiMinor !== null) lines.push({ id: 'taxi', label: t('airport.taxi'), value: money(plan.taxiMinor) });
  return lines;
}

/** Notes du trajet ajouté au planning : mode, route et coûts, pour les retrouver sans recalculer. */
export function accessNotes(plan: AccessPlan, mode: AccessMode, lines: readonly CostLine[], totalText: string | null): string {
  const parts = [
    t(`airport.modes.${mode}`),
    t('airport.road', { km: plan.road.km, duration: durationLabel(plan.road.minutes) }),
    ...lines.map((line) => `${line.label} ${line.value}`),
  ];
  if (totalText) parts.push(`${t('airport.total')} ${totalText}`);
  return t('airport.eventNotes', { lines: parts.join(' · ') });
}
