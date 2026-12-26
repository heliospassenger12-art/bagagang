/** Épingles trop proches à l'écran : on les regroupe, et on n'écrit que les noms qui ont la place. */
import type { EarthPin } from './protocol';

export interface PlacedPin {
  pin: EarthPin;
  x: number;
  y: number;
}

export interface PinGroup {
  /** L'épingle la plus importante : elle donne la place et le nom. */
  lead: EarthPin;
  x: number;
  y: number;
  members: EarthPin[];
}

export const byWeight = (a: EarthPin, b: EarthPin) => (b.weight ?? 0) - (a.weight ?? 0) || (a.id < b.id ? -1 : 1);

/** `placed` doit être rangé du plus important au moins important (`byWeight`). */
export function groupPins(placed: readonly PlacedPin[], radius: number, selectedId: string | null, limit: number): PinGroup[] {
  const groups: PinGroup[] = [];
  // Quadrillage à la taille du rayon : on ne compare qu'avec les voisins.
  const cells = new Map<string, PinGroup[]>();
  const size = Math.max(1, radius);
  for (const { pin, x, y } of placed) {
    const cx = Math.floor(x / size);
    const cy = Math.floor(y / size);
    let home: PinGroup | null = null;
    // L'épingle choisie reste toujours seule et visible.
    if (radius > 0 && pin.id !== selectedId) {
      for (let dy = -1; dy <= 1 && !home; dy++) {
        for (let dx = -1; dx <= 1 && !home; dx++) {
          for (const group of cells.get(`${cx + dx},${cy + dy}`) ?? []) {
            if (group.lead.id !== selectedId && (group.x - x) ** 2 + (group.y - y) ** 2 <= radius * radius) {
              home = group;
              break;
            }
          }
        }
      }
    }
    if (home) {
      home.members.push(pin);
      continue;
    }
    const group: PinGroup = { lead: pin, x, y, members: [pin] };
    groups.push(group);
    const key = `${cx},${cy}`;
    const cell = cells.get(key);
    if (cell) cell.push(group);
    else cells.set(key, [group]);
  }
  if (groups.length <= limit) return groups;
  const kept = groups.slice(0, limit);
  const chosen = groups.find((group) => group.lead.id === selectedId);
  if (chosen && !kept.includes(chosen)) kept.push(chosen);
  return kept;
}

/** Noms à écrire : les plus importants d'abord, sans recouvrir ni un nom ni une autre épingle. */
export function pickLabels(groups: readonly PinGroup[], limit: number, selectedId: string | null, width: number): Map<string, string> {
  const out = new Map<string, string>();
  const taken = groups.map((g) => ({ left: g.x - 19, right: g.x + 19, top: g.y - 19, bottom: g.y + 19 }));
  const order = groups.map((group, index) => ({ group, index })).sort((a, b) => Number(b.group.lead.id === selectedId) - Number(a.group.lead.id === selectedId));
  for (const { group, index } of order) {
    if (out.size >= limit) break;
    const name = group.lead.label;
    if (!name) continue;
    const text = group.members.length > 1 ? `${name} +${group.members.length - 1}` : name;
    const half = Math.min(66, text.length * 3.5 + 9);
    const box = { left: group.x - half, right: group.x + half, top: group.y + 18, bottom: group.y + 40 };
    if (box.left < -20 || box.right > width + 20) continue;
    if (taken.some((other, at) => at !== index && box.left < other.right && box.right > other.left && box.top < other.bottom && box.bottom > other.top)) continue;
    taken.push(box);
    out.set(group.lead.id, text);
  }
  return out;
}
