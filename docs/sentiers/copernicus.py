"""Altitudes du monde entier : modèle Copernicus GLO-30 (© DLR e.V. 2010-2014 et © Airbus Defence and Space GmbH 2014-2018, fourni par
Copernicus, Union européenne et ESA ; libre avec cette mention). Un fichier par degré, lu sans être gardé ; sans outil à installer.

C'est le dessus du sol (arbres compris). Comparé à l'IGN sur 350 balades de France : 4 m d'écart (médiane) ; avec `calme` et `montee`, les montées
sortent environ 10 % plus basses (README).
"""
import collections, hashlib, math, os, struct, subprocess, sys, time, zlib
from concurrent.futures import ProcessPoolExecutor
import numpy as np

CACHE = os.environ['SENTIERS_CACHE'].rstrip('/') + '/'
BASE = 'https://copernicus-dem-30m.s3.amazonaws.com/'


def nom(la, lo):
    return 'Copernicus_DSM_COG_10_%s%02d_00_%s%03d_00_DEM' % ('N' if la >= 0 else 'S', abs(la), 'E' if lo >= 0 else 'W', abs(lo))


def sans_copernicus(la, lo):
    """L'Arménie et l'Azerbaïdjan manquent à l'édition publique : mesures de la navette américaine (SRTM, NASA, domaine public), 30 m aussi."""
    if not (38 <= la <= 41 and 43 <= lo <= 50): return None
    url = 'https://elevation-tiles-prod.s3.amazonaws.com/skadi/N%02d/N%02dE%03d.hgt.gz' % (la, la, lo)
    p = subprocess.run(['curl', '-sf', '-m', '120', '--retry', '4', url], capture_output=True)
    if p.returncode: sys.exit('SRTM : pas de réponse pour %d %d' % (la, lo))
    return np.frombuffer(zlib.decompress(p.stdout, 47), '>i2').reshape(3601, 3601).astype(np.float32)


def entre(grid, x, y):
    x0, y0 = np.clip(x.astype(int), 0, 3599), np.clip(y.astype(int), 0, 3599)
    fx, fy = x - x0, y - y0
    return (grid[y0, x0] * (1 - fx) + grid[y0, x0 + 1] * fx) * (1 - fy) + (grid[y0 + 1, x0] * (1 - fx) + grid[y0 + 1, x0 + 1] * fx) * fy


def telecharge(name):
    for wait in (1, 5, 20, 60, 0):
        p = subprocess.run(['curl', '-s', '-m', '120', '-w', '%{stderr}%{http_code}', BASE + name + '/' + name + '.tif'], capture_output=True)
        code = p.stderr.decode()[-3:]
        if p.returncode == 0 and code == '200':
            return p.stdout
        if code == '404':  # La mer : pas de fichier.
            return None
        time.sleep(wait)
    sys.exit('Copernicus : pas de réponse pour ' + name)


class Tuile:
    """Le minimum pour lire ces fichiers TIFF : pavés compressés (deflate), nombres à virgule « prédits »."""
    def __init__(self, data):
        self.data = data
        at = struct.unpack('<I', data[4:8])[0]
        tags = {}
        for i in range(struct.unpack('<H', data[at:at + 2])[0]):
            tag, kind, count, value = struct.unpack('<HHII', data[at + 2 + 12 * i:at + 14 + 12 * i])
            code, size = {3: ('H', 2), 4: ('I', 4), 12: ('d', 8), 2: ('s', 1)}.get(kind, ('B', 1))
            where = at + 10 + 12 * i if count * size <= 4 else value
            if code != 's':
                tags[tag] = struct.unpack('<%d%s' % (count, code), data[where:where + count * size])
        self.w, self.h, self.tw, self.th = tags[256][0], tags[257][0], tags[322][0], tags[323][0]
        self.off, self.len, self.pred = tags[324], tags[325], tags.get(317, (1,))[0]
        assert tags[259][0] in (8, 32946) and tags[258][0] == 32
        self.blocs = {}

    def bloc(self, i, j):
        n = i * math.ceil(self.w / self.tw) + j
        if n not in self.blocs:
            raw = np.frombuffer(zlib.decompress(self.data[self.off[n]:self.off[n] + self.len[n]]), np.uint8).reshape(self.th, self.tw * 4)
            if self.pred == 3:
                raw = np.cumsum(raw, axis=1, dtype=np.uint8).reshape(self.th, 4, self.tw)
                raw = raw[:, ::-1].transpose(0, 2, 1).copy()
                self.blocs[n] = raw.view('<f4')[:, :, 0]
            elif self.pred == 1:
                self.blocs[n] = raw.view('<f4')
            else:
                raise ValueError('prédicteur %d' % self.pred)
        return self.blocs[n]

    def lit(self, x, y):
        """Altitude entre quatre mesures ; `x`, `y` en cases depuis le coin nord-ouest."""
        x, y = np.clip(x, 0, self.w - 1), np.clip(y, 0, self.h - 1)
        x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int)
        x1, y1 = np.minimum(x0 + 1, self.w - 1), np.minimum(y0 + 1, self.h - 1)
        fx, fy = x - x0, y - y0
        def at(yy, xx):
            out = np.zeros(len(xx), np.float32)
            n = yy // self.th * 1000 + xx // self.tw
            for k in np.unique(n):
                m = n == k
                out[m] = self.bloc(int(k // 1000), int(k % 1000))[yy[m] % self.th, xx[m] % self.tw]
            return out
        return (at(y0, x0) * (1 - fx) + at(y0, x1) * fx) * (1 - fy) + (at(y1, x0) * (1 - fx) + at(y1, x1) * fx) * fy


def une(args):
    la, lo, pts = args
    file = CACHE + 'dem/%d_%d_%s.npy' % (la, lo, hashlib.sha1(pts.tobytes()).hexdigest()[:16])
    if os.path.exists(file):
        return la, lo, np.load(file)
    data = telecharge(nom(la, lo))
    autre = sans_copernicus(la, lo) if data is None else None
    if autre is not None:
        z = entre(autre, (pts[:, 0] - lo) * 3600, (la + 1 - pts[:, 1]) * 3600).astype(np.float32)
    elif data is None:
        z = np.zeros(len(pts), np.float32)
    else:
        t = Tuile(data)
        # La première case est centrée sur le coin : les fichiers débordent d'une demi-case.
        z = t.lit((pts[:, 0] - lo) * t.w, (la + 1 - pts[:, 1]) * t.h)
    np.save(file, z)
    return la, lo, z


def altitudes(points, travailleurs=12):
    """Altitudes d'une liste de points (lon, lat) ; surtout de l'attente du réseau, d'où plus de travailleurs que de cœurs."""
    os.makedirs(CACHE + 'dem', exist_ok=True)
    p = np.array(points, np.float64)
    cell = np.floor(p[:, 1]).astype(int) * 1000 + np.floor(p[:, 0]).astype(int) + 180
    order = np.argsort(cell, kind='stable')
    cells, first = np.unique(cell[order], return_index=True)
    jobs = [(int(math.floor(c / 1000)), int(c % 1000) - 180, p[part]) for c, part in zip(cells, np.split(order, first[1:]))]
    out, t0 = np.zeros(len(p), np.float32), time.time()
    with ProcessPoolExecutor(travailleurs) as pool:
        for n, (part, (_, _, z)) in enumerate(zip(np.split(order, first[1:]), pool.map(une, jobs))):
            out[part] = z
            if n % 50 == 49:
                print('   altitudes', n + 1, '/', len(jobs), int(time.time() - t0), 's', flush=True)
    return out.tolist()
