/**
 * `qrcode` (le moteur de `react-native-qrcode-svg`) n'a pas de types : on déclare la seule fonction utilisée.
 */
declare module 'qrcode' {
  export function create(text: string, options?: { errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H' }): { modules: { size: number; data: Uint8Array } };
}
