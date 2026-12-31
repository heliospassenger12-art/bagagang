/** Le drapeau d'un pays, à partir de son code ISO à deux lettres. */
export function flagOf(code: string): string | undefined {
  if (!/^[A-Z]{2}$/.test(code)) return undefined;
  return String.fromCodePoint(...[...code].map((letter) => 0x1f1e6 + letter.charCodeAt(0) - 65));
}
