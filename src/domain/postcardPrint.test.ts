import {
  A4_LONG_MM,
  A4_SHORT_MM,
  CROP_MARK_MM,
  CROP_MARK_OFFSET_MM,
  PRINT_LAYOUT_IDS,
  cardSizeMm,
  cropMarks,
  escapeHtml,
  isPrintLayoutId,
  jpegDataUri,
  printHtml,
  printPlan,
  type PrintBox,
} from './postcardPrint';

const FRONT = jpegDataUri('RlJPTlQ=');
const BACK = jpegDataUri('QkFDSw==');

function inside(box: PrintBox, pageW: number, pageH: number): boolean {
  return box.x >= 0 && box.y >= 0 && box.x + box.w <= pageW + 1e-6 && box.y + box.h <= pageH + 1e-6;
}

describe('mises en page d’impression', () => {
  it('reconnaît les mises en page', () => {
    expect(PRINT_LAYOUT_IDS).toEqual(['a6-front', 'a6-duplex', 'a4-sheet']);
    expect(isPrintLayoutId('a4-sheet')).toBe(true);
    expect(isPrintLayoutId('a3')).toBe(false);
  });

  it('donne la taille A6 de la carte selon son sens', () => {
    expect(cardSizeMm('landscape')).toEqual({ w: 148, h: 105 });
    expect(cardSizeMm('portrait')).toEqual({ w: 105, h: 148 });
  });

  it('A6 recto seul : une page au format de la carte, image plein cadre', () => {
    const plan = printPlan('a6-front', 'landscape');
    expect(plan.pageWidthMm).toBe(148);
    expect(plan.pageHeightMm).toBe(105);
    // 148 mm = 419,5 points ; 105 mm = 297,6 points.
    expect(plan.widthPt).toBe(420);
    expect(plan.heightPt).toBe(298);
    expect(plan.orientation).toBe('landscape');
    expect(plan.pages).toHaveLength(1);
    expect(plan.pages[0].images).toEqual([{ side: 'front', x: 0, y: 0, w: 148, h: 105 }]);
    expect(plan.pages[0].marks).toEqual([]);
    expect(plan.sides).toEqual(['front']);
  });

  it('A6 recto verso : deux pages, le recto puis le verso', () => {
    const plan = printPlan('a6-duplex', 'portrait');
    expect(plan.widthPt).toBe(298);
    expect(plan.heightPt).toBe(420);
    expect(plan.orientation).toBe('portrait');
    expect(plan.pages.map((page) => page.images[0].side)).toEqual(['front', 'back']);
    expect(plan.sides).toEqual(['front', 'back']);
  });

  it.each(['landscape', 'portrait'] as const)('feuille A4 (%s) : deux faces à taille réelle, dans la page, sans se toucher', (orientation) => {
    const plan = printPlan('a4-sheet', orientation);
    const card = cardSizeMm(orientation);
    expect([plan.pageWidthMm, plan.pageHeightMm].sort((a, b) => a - b)).toEqual([A4_SHORT_MM, A4_LONG_MM]);
    expect([plan.widthPt, plan.heightPt].sort((a, b) => a - b)).toEqual([595, 842]);
    expect(plan.orientation).toBe(orientation === 'landscape' ? 'portrait' : 'landscape');
    expect(plan.pages).toHaveLength(1);

    const [front, back] = plan.pages[0].images;
    expect(front.side).toBe('front');
    expect(back.side).toBe('back');
    for (const image of [front, back]) {
      // Taille réelle : exactement le format A6.
      expect(image.w).toBe(card.w);
      expect(image.h).toBe(card.h);
      expect(inside(image, plan.pageWidthMm, plan.pageHeightMm)).toBe(true);
    }
    // Les deux faces ne se chevauchent pas, et leurs traits de coupe non plus.
    const reach = CROP_MARK_OFFSET_MM + CROP_MARK_MM;
    const apart = orientation === 'landscape' ? back.y - (front.y + front.h) : back.x - (front.x + front.w);
    expect(apart).toBeGreaterThan(reach * 2);

    expect(plan.pages[0].marks).toHaveLength(16);
    for (const mark of plan.pages[0].marks) {
      for (const value of [mark.x1, mark.x2]) {
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThanOrEqual(plan.pageWidthMm);
      }
      for (const value of [mark.y1, mark.y2]) {
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThanOrEqual(plan.pageHeightMm);
      }
    }
    const caption = plan.pages[0].caption;
    expect(caption).not.toBeNull();
    if (caption) expect(inside(caption, plan.pageWidthMm, plan.pageHeightMm)).toBe(true);
  });

  it('trace deux traits par coin, à l’extérieur de la carte', () => {
    const box = { x: 31, y: 29, w: 148, h: 105 };
    const marks = cropMarks(box);
    expect(marks).toHaveLength(8);
    for (const mark of marks) {
      const horizontal = mark.y1 === mark.y2;
      expect(horizontal || mark.x1 === mark.x2).toBe(true);
      const length = horizontal ? Math.abs(mark.x2 - mark.x1) : Math.abs(mark.y2 - mark.y1);
      expect(length).toBeCloseTo(CROP_MARK_MM);
      // Aucun point d’un trait n’est à l’intérieur de la carte.
      const midX = (mark.x1 + mark.x2) / 2;
      const midY = (mark.y1 + mark.y2) / 2;
      const within = midX > box.x && midX < box.x + box.w && midY > box.y && midY < box.y + box.h;
      expect(within).toBe(false);
    }
    // Coin haut gauche : un trait vers la gauche, un vers le haut.
    expect(marks).toContainEqual({ x1: 29, y1: 29, x2: 23, y2: 29 });
    expect(marks).toContainEqual({ x1: 31, y1: 27, x2: 31, y2: 21 });
  });
});

describe('page HTML', () => {
  it('protège le texte et nettoie le base64', () => {
    expect(escapeHtml('<b>"Rome" & \'Naples\'</b>')).toBe('&lt;b&gt;&quot;Rome&quot; &amp; &#39;Naples&#39;&lt;/b&gt;');
    expect(jpegDataUri('QUJD\n"><script>')).toBe('data:image/jpeg;base64,QUJDscript');
    expect(jpegDataUri(undefined as unknown as string)).toBe('data:image/jpeg;base64,');
  });

  it('A6 recto seul : une page à la taille de la carte, sans marge', () => {
    const html = printHtml(printPlan('a6-front', 'landscape'), { images: { front: FRONT, back: BACK }, title: 'Carte de Rome' });
    expect(html.startsWith('<!DOCTYPE html>')).toBe(true);
    expect(html).toContain('@page { size: 148mm 105mm; margin: 0; }');
    expect(html.match(/<div class="page/g)).toHaveLength(1);
    expect(html).toContain('<div class="page last">');
    expect(html).toContain(`src="${FRONT}"`);
    // Le verso n’est pas demandé par cette mise en page : il n’est pas incorporé.
    expect(html).not.toContain(BACK);
    expect(html).toContain('left:0%;top:0%;width:100%;height:100%');
    expect(html).toContain('<title>Carte de Rome</title>');
  });

  it('garde la boîte de page un cheveu sous la proportion du papier (pas de page blanche en trop)', () => {
    const html = printHtml(printPlan('a6-front', 'landscape'), { images: { front: FRONT }, title: 't' });
    const match = /padding-top: ([0-9.]+)%/.exec(html);
    expect(match).not.toBeNull();
    const ratio = Number(match?.[1]);
    const exact = (105 / 148) * 100;
    expect(ratio).toBeLessThan(exact);
    expect(exact - ratio).toBeLessThan(0.3);
  });

  it('A6 recto verso : deux pages séparées par un saut de page', () => {
    const html = printHtml(printPlan('a6-duplex', 'portrait'), { images: { front: FRONT, back: BACK }, title: 't' });
    expect(html).toContain('@page { size: 105mm 148mm; margin: 0; }');
    expect(html.match(/<div class="page/g)).toHaveLength(2);
    expect(html.match(/<div class="page last">/g)).toHaveLength(1);
    expect(html).toContain('page-break-after: always');
    expect(html.indexOf(FRONT)).toBeLessThan(html.indexOf(BACK));
  });

  it('feuille A4 : deux images, seize traits de coupe et la légende protégée', () => {
    const html = printHtml(printPlan('a4-sheet', 'landscape'), {
      images: { front: FRONT, back: BACK },
      title: 'Rome <3',
      caption: 'Découpez & collez',
    });
    expect(html).toContain('@page { size: 210mm 297mm; margin: 0; }');
    expect(html.match(/<img class="card"/g)).toHaveLength(2);
    expect(html.match(/<div class="mark"/g)).toHaveLength(16);
    expect(html).toContain('Découpez &amp; collez');
    expect(html).toContain('<title>Rome &lt;3</title>');
    // Largeur de la carte : 148 mm sur 210 mm de feuille.
    expect(html).toContain('width:70.4762%');
  });

  it('n’appelle aucune ressource extérieure et ne contient aucun script', () => {
    for (const layout of PRINT_LAYOUT_IDS) {
      const html = printHtml(printPlan(layout, 'landscape'), { images: { front: FRONT, back: BACK }, title: 't', caption: 'c' });
      expect(html).not.toMatch(/https?:\/\//);
      expect(html).not.toMatch(/<script/i);
    }
  });

  it('laisse vide une face absente au lieu de planter', () => {
    const html = printHtml(printPlan('a6-duplex', 'landscape'), { images: { front: FRONT }, title: 't' });
    expect(html.match(/<img class="card"/g)).toHaveLength(1);
    expect(html.match(/<div class="page/g)).toHaveLength(2);
  });
});
