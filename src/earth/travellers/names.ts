/** Les prénoms posés au-dessus des véhicules : de petits boutons, qui ne se recouvrent pas. */
import { rgb } from '../city/palette';
import { make } from '../dom';
import type { Projector } from '../projector';
import type { Rides } from './rides';

interface Tag {
  root: HTMLButtonElement;
  text: HTMLElement;
  look: string;
  width: number;
}

const HEIGHT = 26;

export class NameBoard {
  private readonly tags = new Map<string, Tag>();

  constructor(private readonly parent: HTMLElement, private readonly rides: Rides, private readonly projector: Projector, private readonly onPick: (id: string) => void) {}

  /** Vrai s'il reste des prénoms à l'écran (à retirer quand il n'y a plus personne). */
  get any(): boolean {
    return this.tags.size > 0;
  }

  frame(width: number, height: number, perPixel: number) {
    const wanted = new Set<string>();
    const placed: { x: number; y: number; half: number }[] = [];
    // Du plus haut au plus bas : celui d'en dessous pousse les autres vers le haut.
    const seen = this.rides.list
      .filter((ride) => ride.traveller.label && ride.traveller.id !== this.rides.sceneId)
      .flatMap((ride) => {
        const spot = this.projector.project(ride.lon, ride.lat, ride.lift);
        return spot ? [{ ride, ...spot }] : [];
      })
      .sort((a, b) => b.y - a.y);
    for (const { ride, x, y, away } of seen) {
      const { id, label = '', color } = ride.traveller;
      const tag = this.tagOf(id, label, color);
      const half = tag.width / 2;
      let top = y - (ride.size / perPixel / Math.max(0.6, away)) * 0.36 - HEIGHT - 8;
      if (x < -half || x > width + half || y < -40 || y > height + 40) continue;
      const middle = Math.max(half + 6, Math.min(width - half - 6, x));
      for (const other of placed) if (Math.abs(other.x - middle) < other.half + half + 4 && Math.abs(other.y - top) < HEIGHT + 3) top = other.y - HEIGHT - 3;
      placed.push({ x: middle, y: top, half });
      wanted.add(id);
      tag.root.style.transform = `translate3d(${(middle - half).toFixed(1)}px,${top.toFixed(1)}px,0)`;
      tag.root.style.opacity = String(ride.alpha);
      tag.root.style.display = '';
    }
    for (const [id, tag] of this.tags) {
      if (wanted.has(id)) continue;
      tag.root.style.display = 'none';
      if (!this.rides.find(id)) {
        tag.root.remove();
        this.tags.delete(id);
      }
    }
  }

  private tagOf(id: string, label: string, color: string): Tag {
    let tag = this.tags.get(id);
    if (!tag) {
      const root = make('button', 'bge-rider', this.parent);
      root.type = 'button';
      root.addEventListener('click', (event) => {
        event.stopPropagation();
        this.onPick(id);
      });
      tag = { root, text: make('span', '', root), look: '', width: 0 };
      this.tags.set(id, tag);
    }
    const look = `${label}|${color}`;
    if (tag.look !== look) {
      tag.look = look;
      tag.text.textContent = label;
      tag.root.setAttribute('aria-label', label);
      tag.root.style.background = color;
      const [r, g, b] = rgb(color);
      tag.root.style.color = r * 0.299 + g * 0.587 + b * 0.114 > 0.62 ? '#12303A' : '#FFFFFF';
      tag.root.style.display = '';
      tag.width = tag.root.offsetWidth;
    }
    return tag;
  }
}
