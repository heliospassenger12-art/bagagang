/**
 * Nom approché d'une couleur (« bleu foncé », « gris clair », « doré »), pour que VoiceOver lise un
 * nom au lieu d'un code comme « #F2603F ».
 *
 * Le nuancier des cartes est calculé (teinte × luminosité, voir `postcardPalette.ts`) et une couleur
 * peut venir d'un modèle ou d'une carte plus ancienne : une table de noms fixe ne suffirait pas. On
 * classe donc n'importe quel `#RRGGBB` d'après sa teinte, sa luminosité et sa saturation.
 *
 * Le domaine ne renvoie que des identifiants ; l'écran en fait un texte avec `t()`
 * (`postcards.editor.colorNames.hues.<hue>` et `postcards.editor.colorNames.shades.<shade>`).
 */
import { hexToHsl } from './postcardPalette';

/** Familles de couleurs, de la plus neutre à la plus colorée. */
export const COLOR_HUES = [
  'white',
  'black',
  'gray',
  'cream',
  'beige',
  'brown',
  'red',
  'orange',
  'gold',
  'yellow',
  'lime',
  'green',
  'turquoise',
  'skyBlue',
  'blue',
  'purple',
  'magenta',
  'pink',
] as const;
export type ColorHueId = (typeof COLOR_HUES)[number];

/** Nuances : de « très clair » à « très foncé » ; « vif » = luminosité moyenne et couleur bien saturée. */
export const COLOR_SHADES = ['veryLight', 'light', 'normal', 'vivid', 'dark', 'veryDark'] as const;
export type ColorShadeId = (typeof COLOR_SHADES)[number];

export interface ColorName {
  hue: ColorHueId;
  shade: ColorShadeId;
}

/**
 * Clarté d'une couleur d'après sa luminosité HSL (0–100). Les seuils séparent les cinq lignes du
 * nuancier (88, 74, 60, 46 et 32 %) : chaque pastille d'une même teinte a un nom différent.
 */
function shadeOf(lightness: number, saturation: number, allowVivid: boolean): ColorShadeId {
  if (lightness >= 82) return 'veryLight';
  if (lightness >= 70) return 'light';
  if (lightness >= 39) return allowVivid && lightness < 55 && saturation >= 60 ? 'vivid' : 'normal';
  if (lightness >= 22) return 'dark';
  return 'veryDark';
}

/** Famille d'une couleur selon sa teinte (0–360°), une fois écartés les neutres et les tons chauds ternes. */
function hueOf(hue: number): ColorHueId {
  if (hue >= 345 || hue < 10) return 'red';
  if (hue < 40) return 'orange';
  if (hue < 65) return 'yellow';
  if (hue < 95) return 'lime';
  if (hue < 165) return 'green';
  if (hue < 190) return 'turquoise';
  if (hue < 215) return 'skyBlue';
  if (hue < 245) return 'blue';
  if (hue < 285) return 'purple';
  if (hue < 320) return 'magenta';
  return 'pink';
}

/** Nom approché d'une couleur `#RRGGBB` (ou `#RGB`). Une valeur illisible compte comme du noir. */
export function colorNameOf(hex: string): ColorName {
  const { hue, saturation, lightness } = hexToHsl(hex);
  // Quantité de couleur (0 = gris, 100 = couleur pure) : près du noir et du blanc, la saturation HSL
  // peut valoir 100 % pour une couleur presque grise ; la « chroma » ne s'y trompe pas.
  const chroma = (saturation * (100 - Math.abs(2 * lightness - 100))) / 100;
  const normal = (name: ColorHueId): ColorName => ({ hue: name, shade: 'normal' });

  if (lightness >= 97) return normal('white');
  if (lightness < 10) return normal('black');

  // Neutres : presque pas de couleur (ex. le gris-bleu ardoise #3A4750 reste un gris).
  if (chroma < 6 || saturation < 12 || (chroma < 10 && saturation < 30)) {
    if (lightness >= 92) return normal('white');
    if (lightness < 18) return normal('black');
    return { hue: 'gray', shade: shadeOf(lightness, saturation, false) };
  }
  // Très sombre et à peine teinté (l'encre « presque noire » des cartes) : noir.
  if (lightness < 18 && chroma < 10) return normal('black');

  // Tons chauds : crème (très clair), marron (sombre ou terne), beige (clair et terne), doré.
  if (hue >= 35 && hue < 65 && lightness >= 82) return normal('cream');
  if (hue >= 10 && hue < 50 && (lightness < 39 || (saturation < 55 && lightness < 55))) {
    return { hue: 'brown', shade: lightness < 22 ? 'dark' : lightness >= 45 ? 'light' : 'normal' };
  }
  if (hue >= 20 && hue < 65 && saturation < 55 && lightness >= 55) return normal('beige');
  if (hue >= 40 && hue < 55 && saturation >= 55 && lightness >= 39 && lightness < 58) return normal('gold');

  const family = hueOf(hue);
  // Un rouge très clair se dit « rose ».
  const name: ColorHueId = family === 'red' && lightness >= 70 ? 'pink' : family;
  return { hue: name, shade: shadeOf(lightness, saturation, true) };
}
