"""Contours des lettres en 3D (« BORDEAUX » au-dessus de la ville), tirés de la police Fredoka (OFL).

  python3 -I docs/globe/terre/lettres.py <Fredoka_700Bold.ttf>

Écrit `src/earth/letters/glyphs.ts` (ne pas modifier à la main).
"""
import os, sys
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.cu2quPen import Cu2QuPen

font = TTFont(sys.argv[1])
glyphs, cmap, upm = font.getGlyphSet(), font.getBestCmap(), font['head'].unitsPerEm
letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-'’.()/&" + ''.join(chr(c) for c in range(0xC0, 0xDF) if c != 0xD7) + 'ŒŠŽŁŃŚŹŻĆČĎĚŇŘŤŮŐŰĂÂĐĞİŞȘȚĀĒĪŪĢĶĻŅŸẞ'
SIZE, STEPS = 200, 5


def flatten(name):
    pen = DecomposingRecordingPen(glyphs)
    glyphs[name].draw(pen)
    rings, ring, at = [], [], (0, 0)
    for op, args in pen.value:
        if op == 'moveTo':
            ring, at = [args[0]], args[0]
        elif op == 'lineTo':
            ring.append(args[0]); at = args[0]
        elif op == 'qCurveTo':
            points = list(args)
            if points[-1] is None:
                points = points[:-1]
                start = ((points[-1][0] + points[0][0]) / 2, (points[-1][1] + points[0][1]) / 2)
                ring, at = [start], start
                points.append(start)
            controls, end = points[:-1], points[-1]
            for i, c in enumerate(controls):
                stop = end if i == len(controls) - 1 else ((c[0] + controls[i + 1][0]) / 2, (c[1] + controls[i + 1][1]) / 2)
                for s in range(1, STEPS + 1):
                    t = s / STEPS
                    ring.append(((1 - t) ** 2 * at[0] + 2 * t * (1 - t) * c[0] + t * t * stop[0], (1 - t) ** 2 * at[1] + 2 * t * (1 - t) * c[1] + t * t * stop[1]))
                at = stop
        elif op == 'curveTo':
            a, b, end = args
            for s in range(1, STEPS + 3):
                t = s / (STEPS + 2)
                ring.append(tuple((1 - t) ** 3 * at[k] + 3 * t * (1 - t) ** 2 * a[k] + 3 * t * t * (1 - t) * b[k] + t ** 3 * end[k] for k in (0, 1)))
            at = end
        elif op in ('closePath', 'endPath'):
            clean = []
            for x, y in ring:
                p = (round(x * SIZE / upm), round(y * SIZE / upm))
                if not clean or p != clean[-1]:
                    clean.append(p)
            while len(clean) > 1 and clean[0] == clean[-1]:
                clean.pop()
            if len(clean) > 2:
                rings.append(clean)
    return rings


out = [f'// Fabriqué par docs/globe/terre/lettres.py (police Fredoka, licence OFL) : ne pas modifier à la main.',
       '/** Lettre → [avance, contour, contour…], en 200e de la taille du texte (y vers le haut). */',
       'export const GLYPHS: Record<string, readonly (number | string)[]> = {']
n = 0
for letter in dict.fromkeys(letters):
    name = cmap.get(ord(letter))
    if not name:
        continue
    rings = [' '.join(f'{x} {y}' for x, y in ring) for ring in flatten(name)]
    out.append(f'  {letter!r}: [{round(font["hmtx"][name][0] * SIZE / upm)}, ' + ', '.join(f"'{r}'" for r in rings) + '],')
    n += 1
out += ['};', '']
target = os.path.join(sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), '../../../src/earth/letters'), 'glyphs.ts')
os.makedirs(os.path.dirname(target), exist_ok=True)
open(target, 'w').write('\n'.join(out))
print(n, 'lettres', os.path.getsize(target) // 1024, 'Ko', upm)
