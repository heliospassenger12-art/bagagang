/** D'où viennent les cartes : toujours écrit en bas, le détail quand on touche. */
import { chipColors, make } from './dom';
import type { EarthOptions } from './protocol';

const LINK = (url: string, name: string) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${name}</a>`;

/** Textes écrits en dur : ce sont les mentions demandées par chaque source, mot pour mot. */
function credits(photo: boolean): { short: string; full: string } {
  const osm = LINK('https://www.openstreetmap.org/copyright', '© OpenStreetMap');
  const common = [LINK('https://openfreemap.org', 'OpenFreeMap'), LINK('https://www.openmaptiles.org/', '© OpenMapTiles'), `Data from ${osm}`, LINK('https://mapterhorn.com/attribution', '© Mapterhorn'), `${LINK('https://geoservices.ign.fr', '© IGN')} (Licence Ouverte)`, 'NASA Blue Marble · Black Marble', 'Natural Earth'];
  if (photo) common.push(`${LINK('https://cloudless.eox.at', 'EOxCloudless')} by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016) CC BY 4.0`);
  return { short: photo ? '© OpenStreetMap · IGN · EOX · NASA' : '© OpenStreetMap · OpenFreeMap · IGN', full: common.join(' · ') };
}

/** La mention à écrire sur une image tirée de la carte. */
export const creditLine = (photo: boolean): string => credits(photo).short;

export class Credits {
  private readonly box: HTMLDivElement;
  private open = false;

  constructor(parent: HTMLElement, private options: EarthOptions) {
    this.box = make('div', 'bge-credits', parent);
    this.box.setAttribute('role', 'button');
    this.box.tabIndex = 0;
    const toggle = () => {
      this.open = !this.open;
      this.update(this.options);
    };
    this.box.addEventListener('click', (event) => {
      if ((event.target as HTMLElement).tagName !== 'A') toggle();
    });
    this.box.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && event.target === this.box) toggle();
    });
    this.update(options);
  }

  update(options: EarthOptions) {
    this.options = options;
    const { ink, paper } = chipColors(options.theme);
    const { short, full } = credits(options.look === 'photo');
    const { style } = this.box;
    style.display = options.credits ? '' : 'none';
    style.left = `${options.padding.left + 6}px`;
    style.bottom = `${options.padding.bottom + 5}px`;
    style.color = ink;
    style.background = this.open ? paper : `${paper}b8`;
    this.box.className = `bge-credits${this.open ? ' bge-open' : ''}`;
    this.box.setAttribute('aria-label', options.words.credits);
    this.box.setAttribute('aria-expanded', String(this.open));
    // Textes fixes écrits ci-dessus, jamais une donnée venue d'ailleurs.
    this.box.innerHTML = this.open ? full : short;
  }

  close() {
    if (!this.open) return;
    this.open = false;
    this.update(this.options);
  }
}
