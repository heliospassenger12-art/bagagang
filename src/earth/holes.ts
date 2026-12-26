/**
 * Les trous d'une coupure de réseau : MapLibre ne redemande jamais une tuile perdue, la carte resterait vide à cet
 * endroit (dans le métro, par exemple) tant qu'on ne la bouge pas. Ici on la redemande, de moins en moins souvent.
 */
import type { Map as MapLibreMap, VectorTileSource } from 'maplibre-gl';

import { afterSeconds } from './dom';

/** Attente avant chaque nouvel essai (secondes) : inutile d'insister auprès d'un réseau absent. */
const WAITS = [3, 6, 12, 30, 60, 120];
/** Une perte si longtemps après le dernier essai (ms) est une nouvelle coupure : on reprend vite. */
const NEW_CUT = 45_000;

export class HoleMender {
  private readonly lost = new WeakSet<object>();
  /** Sources dont même l'adresse des tuiles n'est pas arrivée. */
  private readonly silent = new Set<string>();
  private tries = 0;
  private lastTry = 0;
  private stop: (() => void) | null = null;

  constructor(private readonly map: Pick<MapLibreMap, 'style' | 'getSource' | '_update'>) {}

  /** Une erreur annoncée par la carte : une tuile perdue, ou une source restée muette. */
  missed({ tile, sourceId }: { tile?: object; sourceId?: string }) {
    if (tile) this.lost.add(tile);
    else if (sourceId) this.silent.add(sourceId);
    else return;
    if (this.stop) return;
    if (Date.now() - this.lastTry > NEW_CUT) this.tries = 0;
    this.stop = afterSeconds(WAITS[Math.min(this.tries, WAITS.length - 1)], this.mend);
  }

  /** Le réseau ou la personne revient : on n'attend plus. */
  readonly now = () => {
    if (!this.stop) return;
    this.tries = 0;
    this.mend();
  };

  destroy() {
    this.stop?.();
    this.stop = null;
  }

  private readonly mend = () => {
    this.destroy();
    this.lastTry = Date.now();
    const { map, silent } = this;
    let holes = silent.size;
    for (const id of silent) void map.getSource<VectorTileSource>(id)?.load();
    silent.clear();
    for (const source of Object.values(map.style?.tileManagers ?? {})) {
      for (const id of source._inViewTiles.getAllIds()) {
        const tile = source._inViewTiles.getTileById(id);
        if (tile?.state !== 'errored' || !this.lost.has(tile)) continue;
        // Oubliée, elle est redemandée à la prochaine image ; en attendant, celle du dessus, plus floue, reste affichée.
        source._removeTile(id);
        holes++;
      }
    }
    this.tries = holes ? this.tries + 1 : 0;
    if (holes) map._update();
  };
}
