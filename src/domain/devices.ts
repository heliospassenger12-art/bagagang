/** Appareils connectés à un compte : de quoi les reconnaître d'un coup d'œil. */
export interface AccountDevice {
  id: string;
  /** Date de connexion. */
  since: string;
  /** Ce que l'appareil dit de lui-même ; il peut mentir, on ne s'en sert que pour l'afficher. */
  userAgent: string;
}

/** « iPhone · Safari », « Windows · Chrome »… ou `null` si l'on ne reconnaît rien. */
export function deviceLabel(userAgent: string): string | null {
  const find = (names: [RegExp, string][]) => names.find(([pattern]) => pattern.test(userAgent))?.[1];
  const machine = find([[/iPhone/, 'iPhone'], [/iPad/, 'iPad'], [/Android/, 'Android'], [/Macintosh|Mac OS/, 'Mac'], [/Windows/, 'Windows'], [/CrOS/, 'Chromebook'], [/Linux/, 'Linux']]);
  const browser = find([[/Edg/, 'Edge'], [/OPR|Opera/, 'Opera'], [/SamsungBrowser/, 'Samsung'], [/Firefox|FxiOS/, 'Firefox'], [/Chrome|CriOS/, 'Chrome'], [/Safari/, 'Safari']]);
  return [machine, browser].filter(Boolean).join(' · ') || null;
}
