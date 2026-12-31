/** Petites pièces de page (épingles, étoiles, bouffées de nuage, crédits) posées sur la carte. */
import { earthColors } from '@/ui/earthColors';

import type { EarthTheme } from './protocol';

const STYLE_ID = 'baga-earth-style';

const RULES = `
.bge{position:absolute;inset:0;overflow:hidden;opacity:0;transition:opacity .45s;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;font-family:BagaEarth,Fredoka,-apple-system,system-ui,sans-serif}
.bge-on{opacity:1}
.bge *{box-sizing:border-box}
.bge-sky,.bge-map{position:absolute;inset:0;width:100%;height:100%}
.bge-map .maplibregl-canvas-container{position:absolute;inset:0}
.bge-map canvas{position:absolute;left:0;top:0;outline:none}
.bge-live .maplibregl-canvas-container{touch-action:none;cursor:grab}
.bge-live .maplibregl-canvas-container:active{cursor:grabbing}
.bge-map .maplibregl-control-container{display:none}
.bge-map .maplibregl-cooperative-gestures,.bge-map .maplibregl-cooperative-gestures .maplibregl-canvas{touch-action:pan-x pan-y}
.maplibregl-cooperative-gesture-screen{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:16px;text-align:center;font-size:17px;font-weight:600;color:#fff;background:rgba(8,24,40,.52);opacity:0;pointer-events:none;visibility:hidden;transition:opacity .5s .5s,visibility 0s 1s;z-index:3}
.maplibregl-cooperative-gesture-screen.maplibregl-show{opacity:1;visibility:visible;transition:opacity .08s}
.maplibregl-cooperative-gesture-screen .maplibregl-mobile-message{display:none}
@media (hover:none),(pointer:coarse){.maplibregl-cooperative-gesture-screen .maplibregl-desktop-message{display:none}.maplibregl-cooperative-gesture-screen .maplibregl-mobile-message{display:block}}
.bge-pins{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.bge-pin{position:absolute;left:0;top:0;width:0;height:0;will-change:transform}
.bge-dot{position:absolute;display:flex;align-items:center;justify-content:center;padding:0;margin:0;border-radius:99px;border:2.5px solid #fff;color:#fff;box-shadow:0 2px 7px rgba(8,24,40,.34);pointer-events:auto;cursor:pointer;font:600 13px/1 BagaEarth,Fredoka,-apple-system,sans-serif;-webkit-appearance:none;appearance:none;transition:width .18s,height .18s,left .18s,top .18s}
.bge-dot::after{content:'';position:absolute;inset:-9px;border-radius:99px}
.bge-dot i{font:normal 17px/1 BagaIcons;display:block}
.bge-stem{position:absolute;left:-1px;width:2px;bottom:0;border-radius:2px;background:#fff;box-shadow:0 0 3px rgba(8,24,40,.4);transform-origin:bottom}
.bge-foot{position:absolute;left:-4px;top:-3px;width:8px;height:6px;border-radius:50%;background:#fff;box-shadow:0 0 0 1.5px rgba(8,24,40,.25)}
.bge-name{position:absolute;left:0;transform:translateX(-50%);max-width:134px;padding:2px 8px;border-radius:9px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600;font-size:12px;line-height:16px;pointer-events:none;box-shadow:0 1px 4px rgba(8,24,40,.22)}
.bge-tag{position:absolute;left:0;top:0;z-index:1;display:flex;align-items:center;gap:8px;max-width:calc(100% - 16px);padding:4px 12px 4px 4px;border-radius:13px;background:rgba(12,22,42,.93);color:#fff;box-shadow:0 4px 16px rgba(8,24,40,.38);font-weight:600;font-size:14px;line-height:24px;white-space:nowrap;pointer-events:none;will-change:transform}
.bge-tag b{flex:none;min-width:28px;padding:0 7px;border-radius:9px;text-align:center;font-weight:600}
.bge-tag-to{overflow:hidden;text-overflow:ellipsis}
.bge-tag-note{flex:none;font-size:12px;color:#c4cede}
.bge-tag-live{color:#6fe39a}
.bge-tag-live::before{content:'';display:inline-block;width:7px;height:7px;margin-right:6px;border-radius:50%;background:#6fe39a;box-shadow:0 0 0 3px rgba(111,227,154,.28);vertical-align:1px}
.bge-rider{position:absolute;left:0;top:0;z-index:1;height:26px;max-width:150px;padding:0 11px;border:2px solid #fff;border-radius:13px;font:600 13px/22px BagaEarth,Fredoka,-apple-system,sans-serif;white-space:nowrap;overflow:visible;box-shadow:0 2px 8px rgba(8,24,40,.36);pointer-events:auto;cursor:pointer;-webkit-appearance:none;appearance:none;will-change:transform}
.bge-rider span{display:block;max-width:124px;overflow:hidden;text-overflow:ellipsis}
.bge-rider::after{content:'';position:absolute;inset:-9px}
.bge-in{animation:bge-in .26s cubic-bezier(.2,1.5,.5,1) both}
@keyframes bge-in{from{transform:scale(.2);opacity:0}to{transform:none;opacity:1}}
.bge-calm .bge-in{animation:none}
.bge-puffs{position:absolute;inset:0;pointer-events:none;overflow:hidden;display:none}
.bge-puffs img{position:absolute;left:50%;top:50%;width:640px;height:400px;margin:-200px 0 0 -320px;will-change:transform,opacity;opacity:0}
.bge-puffs div{position:absolute;inset:0;opacity:0}
.bge-credits{position:absolute;z-index:2;max-width:min(320px,72%);padding:2px 7px;border-radius:8px;font:500 9.5px/13px -apple-system,system-ui,sans-serif;text-align:left;border:0;cursor:pointer;-webkit-appearance:none;appearance:none;opacity:.86}
.bge-credits:not(.bge-open)::after{content:'';position:absolute;inset:-14px -6px}
.bge-credits a{color:inherit;text-decoration:underline}
.bge-credits.bge-open{padding:8px 11px;font-size:11.5px;line-height:17px;opacity:1;box-shadow:0 3px 14px rgba(8,24,40,.28)}
`;

/** Adresse d'un fichier du moteur ; `version` évite qu'un navigateur garde l'ancien après une mise à jour. */
export function assetUrl(assets: string, path: string, version?: string): string {
  return `${assets}/${path}${version ? `?v=${version}` : ''}`;
}

export function installStyle(assets: string, version?: string) {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent =
    `@font-face{font-family:BagaEarth;src:url(${JSON.stringify(assetUrl(assets, 'fonts/fredoka.ttf'))});font-display:swap}` +
    `@font-face{font-family:BagaIcons;src:url(${JSON.stringify(assetUrl(assets, 'fonts/icones.woff2', version))}) format('woff2');font-display:block}${RULES}`;
  document.head.appendChild(style);
}

export function make<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, parent?: HTMLElement): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  element.className = className;
  parent?.appendChild(element);
  return element;
}

/** Couleurs des étiquettes et des crédits, selon le thème. */
export function chipColors(theme: EarthTheme): { ink: string; paper: string } {
  const c = earthColors[theme];
  return { ink: c.label, paper: c.labelHalo };
}

/**
 * Prévient après `seconds` secondes REGARDÉES : téléphone verrouillé ou page cachée, rien n'arrive et ce n'est pas une
 * panne. Rend de quoi ne plus attendre.
 */
export function afterSeconds(seconds: number, then: () => void): () => void {
  let left = seconds;
  const timer = window.setInterval(() => {
    if (document.hidden || --left > 0) return;
    clearInterval(timer);
    then();
  }, 1000);
  return () => clearInterval(timer);
}
