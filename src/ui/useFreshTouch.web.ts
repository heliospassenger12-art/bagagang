import { useEffect } from 'react';

/** Le « clic » d'un doigt qui se lève arrive au plus tard ce temps après, en millisecondes. */
const LATE_CLICK = 350;

let down = 0;
let watching = false;
/** Doigt posé AVANT l'ouverture de la fenêtre : son lever ne compte pas. */
let ignoring = false;

function watch() {
  if (watching || typeof document === 'undefined') return;
  watching = true;
  const count = (event: TouchEvent) => {
    down = event.touches.length;
    if (down === 0 && ignoring) setTimeout(() => (ignoring = down > 0 && ignoring), LATE_CLICK);
  };
  for (const name of ['touchstart', 'touchend', 'touchcancel'] as const) document.addEventListener(name, count, { capture: true, passive: true });
  window.addEventListener(
    'click',
    (event) => {
      if (!ignoring) return;
      ignoring = false;
      event.stopPropagation();
      event.preventDefault();
    },
    { capture: true },
  );
}
watch();

/** Site : une fenêtre ouverte par un appui long ne doit pas être « touchée » par le doigt qui se lève. */
export function useFreshTouch(open: boolean) {
  useEffect(() => {
    if (open && down > 0) ignoring = true;
  }, [open]);
}
