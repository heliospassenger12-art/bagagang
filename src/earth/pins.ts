/**
 * Les épingles : de vrais boutons posés sur la carte (donc lus par VoiceOver), regroupés quand ils
 * se touchent. Vus de biais, ils s'élèvent sur une tige pour passer au-dessus des immeubles.
 */
import { byWeight, groupPins, groupText, pickLabels, type PinGroup, type PlacedPin } from './grouping';
import { chipColors, make } from './dom';
import { ICONS } from './icons';
import type { Projector } from './projector';
import type { EarthOptions, EarthPin } from './protocol';

const MAX_PINS = 70;
/** Dès ce zoom, deux lieux du même immeuble se comptent ensemble : s'approcher encore ne les séparerait pas. */
const STREET_ZOOM = 16.5;
const MARGIN = 30;

/** Hauteur de la tige : rien vu du dessus ou de loin, de plus en plus quand on se penche. */
const liftOf = ({ zoom, pitch }: { zoom: number; pitch: number }) => {
  const lean = Math.sin((pitch * Math.PI) / 180);
  return zoom > 12 && lean > 0.35 ? Math.round(34 * lean) : 0;
};

interface PinNode {
  root: HTMLDivElement;
  dot: HTMLButtonElement;
  stem: HTMLDivElement;
  foot: HTMLDivElement;
  name: HTMLDivElement | null;
  group: PinGroup;
  /** Ce qui est dessiné en ce moment, pour ne toucher à la page que si ça change. */
  look: string;
  size: number;
  /** Plus large que haute quand le texte est long (« 12–15 »). */
  width: number;
  height: number;
}

export interface PinHost {
  projector: Projector;
  /** Hauteur du sol, quand le relief est allumé. */
  ground(lon: number, lat: number): number;
  onPin(pin: EarthPin): void;
  onGroup(pins: readonly EarthPin[], lead: EarthPin): void;
}

export class PinBoard {
  private readonly board: HTMLDivElement;
  private nodes = new Map<string, PinNode>();
  private sorted: EarthPin[] = [];
  private options: EarthOptions;
  private groupedAt = 0;
  private groupedZoom = -9;
  private groupedPitch = -9;
  private stale = true;
  private lastX = 0;
  private lastY = 0;

  constructor(parent: HTMLElement, options: EarthOptions, private readonly host: PinHost) {
    this.board = make('div', 'bge-pins', parent);
    this.options = options;
    this.update(options);
  }

  update(options: EarthOptions) {
    const before = this.options;
    this.options = options;
    if (options.pins !== before.pins || !this.sorted.length) this.sorted = [...options.pins].sort(byWeight);
    if (options.theme !== before.theme) for (const node of this.nodes.values()) node.look = '';
    this.stale = true;
  }

  /** Appelé à chaque image de la carte. */
  frame(view: { zoom: number; pitch: number; width: number; height: number; moving: boolean }) {
    const { projector } = this.host;
    if (!projector.ready) return;
    const now = performance.now();
    const anchor = projector.project(this.anchorLon, this.anchorLat);
    const slid = anchor ? Math.hypot(anchor.x - this.lastX, anchor.y - this.lastY) : 999;
    // Regrouper coûte : seulement quand l'échelle a changé, qu'on a glissé, ou que tout s'arrête.
    if (this.stale || Math.abs(view.zoom - this.groupedZoom) > 0.12 || Math.abs(view.pitch - this.groupedPitch) > 6 || (slid > 26 && now - this.groupedAt > 90)) this.regroup(view, now);
    const high = view.zoom > 12;
    const lift = liftOf(view);
    for (const node of this.nodes.values()) {
      const { lead } = node.group;
      const spot = projector.project(lead.lon, lead.lat, high ? this.host.ground(lead.lon, lead.lat) : 0);
      if (!spot || spot.x < -80 || spot.y < -80 || spot.x > view.width + 80 || spot.y > view.height + 120) {
        node.root.style.display = 'none';
        continue;
      }
      node.root.style.display = '';
      node.root.style.transform = `translate3d(${spot.x.toFixed(1)}px,${spot.y.toFixed(1)}px,0)`;
      node.root.style.zIndex = String(lead.id === this.options.selectedId ? 9999 : Math.max(1, Math.round(spot.y)));
      if (lift !== node.height) this.raise(node, lift);
    }
  }

  private anchorLon = 0;
  private anchorLat = 0;
  private shouted: string | null = null;

  /** Le nom écrit en lettres géantes n'est pas répété sur l'épingle. */
  hush(name: string | null) {
    if (name === this.shouted) return;
    this.shouted = name;
    this.stale = true;
  }

  private regroup(view: { zoom: number; pitch: number; width: number; height: number }, now: number) {
    const { projector } = this.host;
    const { clusterRadius, nearZoom, selectedId, labels } = this.options;
    const near = view.zoom >= nearZoom;
    const placed: PlacedPin[] = [];
    for (const pin of this.sorted) {
      if (pin.range === 'near' ? !near : pin.range === 'far' && near) continue;
      const spot = projector.project(pin.lon, pin.lat);
      if (!spot || spot.x < -MARGIN || spot.y < -MARGIN || spot.x > view.width + MARGIN || spot.y > view.height + MARGIN) continue;
      placed.push({ pin, x: spot.x, y: spot.y });
    }
    const groups = groupPins(placed, clusterRadius, selectedId, MAX_PINS, view.zoom < STREET_ZOOM);
    const names = labels ? pickLabels(groups, Math.max(7, Math.round(view.width / (this.sorted[0]?.soft ? 32 : 60))), selectedId, view.width, liftOf(view)) : new Map<string, string>();
    const kept = new Set<string>();
    for (const group of groups) {
      kept.add(group.lead.id);
      let node = this.nodes.get(group.lead.id);
      if (!node) {
        node = this.create(group);
        this.nodes.set(group.lead.id, node);
      }
      node.group = group;
      const name = names.get(group.lead.id) ?? null;
      this.paint(node, name === this.shouted ? null : name);
    }
    for (const [id, node] of this.nodes) {
      if (kept.has(id)) continue;
      node.root.remove();
      this.nodes.delete(id);
    }
    this.stale = false;
    this.groupedAt = now;
    this.groupedZoom = view.zoom;
    this.groupedPitch = view.pitch;
    if (placed[0]) {
      this.anchorLon = placed[0].pin.lon;
      this.anchorLat = placed[0].pin.lat;
      this.lastX = placed[0].x;
      this.lastY = placed[0].y;
    }
  }

  private create(group: PinGroup): PinNode {
    const root = make('div', 'bge-pin', this.board);
    const inner = make('div', 'bge-in', root);
    const stem = make('div', 'bge-stem', inner);
    const foot = make('div', 'bge-foot', inner);
    const dot = make('button', 'bge-dot', inner);
    dot.type = 'button';
    const node: PinNode = { root, dot, stem, foot, name: null, group, look: '', size: 0, width: 0, height: -1 };
    dot.addEventListener('click', (event) => {
      event.stopPropagation();
      const { lead, members } = node.group;
      if (members.length === 1) this.host.onPin(lead);
      else this.host.onGroup(members, lead);
    });
    return node;
  }

  private raise(node: PinNode, height: number) {
    node.height = height;
    const { size, width, dot, stem, foot, name } = node;
    const lifted = height > 0;
    const top = lifted ? -height - size : -size / 2;
    dot.style.left = `${-width / 2}px`;
    dot.style.top = `${top}px`;
    stem.style.display = foot.style.display = lifted ? '' : 'none';
    stem.style.height = `${height}px`;
    if (name) name.style.top = lifted ? `${top - 23}px` : `${size / 2 + 4}px`;
  }

  private paint(node: PinNode, label: string | null) {
    const { lead, members } = node.group;
    const { theme, selectedId, words } = this.options;
    const many = members.length > 1;
    const selected = !many && lead.id === selectedId;
    // Un groupe de genres différents n'a la couleur d'aucun genre.
    const mixed = many && members.some((member) => member.color !== lead.color && member.range === lead.range) && lead.range === 'near';
    const text = many ? groupText(members) : (lead.text ?? '');
    const hollow = !many && !!lead.hollow;
    const look = `${many}|${text}|${selected}|${mixed}|${hollow}|${lead.color}|${lead.icon}|${lead.label}|${label}|${theme}`;
    if (look === node.look) return;
    node.look = look;
    const { dot } = node;
    const { ink, paper } = chipColors(theme);
    const size = many ? 34 + Math.min(14, Math.round(4 * Math.log2(members.length))) : selected ? 42 : 32;
    node.size = size;
    node.width = text.length > 2 ? Math.max(size, 14 + text.length * 8) : size;
    dot.style.width = `${node.width}px`;
    dot.style.height = `${size}px`;
    dot.style.background = hollow ? paper : mixed ? words.mixedColor : lead.color;
    dot.style.color = hollow ? lead.color : '#fff';
    dot.style.borderColor = selected ? ink : hollow ? lead.color : paper === '#FFFBF2' ? '#fff' : '#f3f6fb';
    dot.style.borderWidth = selected ? '3px' : '2.5px';
    dot.dataset.testid = `${many ? 'earth-cluster' : 'earth-pin'}-${lead.id}`;
    const spoken = many ? words.cluster.replace('{count}', String(members.length)).replace('{name}', lead.label ?? '') : [lead.text, lead.label].filter(Boolean).join(' · ');
    dot.setAttribute('aria-label', spoken);
    dot.setAttribute('aria-pressed', String(selected));
    const icon = !text && lead.icon ? ICONS.get(lead.icon) : undefined;
    dot.textContent = '';
    if (icon) {
      const i = make('i', '', dot);
      i.textContent = icon;
      i.setAttribute('aria-hidden', 'true');
      i.style.fontSize = selected ? '21px' : '16px';
    } else dot.textContent = text;
    if (label) {
      node.name ??= make('div', 'bge-name', node.dot.parentElement!);
      node.name.textContent = label;
      node.name.style.background = paper;
      node.name.style.color = ink;
      node.name.setAttribute('aria-hidden', 'true');
    } else if (node.name) {
      node.name.remove();
      node.name = null;
    }
    this.raise(node, Math.max(0, node.height));
  }

  destroy() {
    this.board.remove();
    this.nodes.clear();
  }
}
