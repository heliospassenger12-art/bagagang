/** L'étiquette du véhicule choisi : numéro, destination, « en direct ». */
import { make } from '../dom';
import type { Tagged } from './plates';

export class VehicleTag {
  private readonly root: HTMLDivElement;
  private readonly badge: HTMLElement;
  private readonly to: HTMLElement;
  private readonly note: HTMLElement;
  private look = '';
  private width = 0;

  constructor(parent: HTMLElement) {
    this.root = make('div', 'bge-tag', parent);
    this.root.setAttribute('aria-hidden', 'true');
    this.badge = make('b', '', this.root);
    this.to = make('span', 'bge-tag-to', this.root);
    this.note = make('span', 'bge-tag-note', this.root);
    this.hide();
  }

  hide() {
    this.root.style.display = 'none';
  }

  place({ mover: { vehicle }, x, y }: Tagged, room: { width: number }) {
    const { line, color, textColor, label = '', note = '', live = false } = vehicle;
    const look = `${line}|${color}|${textColor}|${label}|${note}|${live}`;
    this.root.style.display = '';
    if (look !== this.look) {
      this.look = look;
      this.badge.textContent = line;
      this.badge.style.background = color;
      this.badge.style.color = textColor;
      this.to.textContent = label;
      this.note.textContent = note;
      this.note.className = `bge-tag-note${live ? ' bge-tag-live' : ''}`;
      this.width = this.root.offsetWidth;
    }
    const half = this.width / 2;
    const shown = Math.max(half + 8, Math.min(room.width - half - 8, x));
    this.root.style.transform = `translate3d(${(shown - half).toFixed(1)}px,${y.toFixed(1)}px,0) translateY(-100%)`;
  }
}
