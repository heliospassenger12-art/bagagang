"""Range la lecture de la planète en tableaux : chaque chemin et ses points. À lancer une fois après `lire.py`, dans le même dossier.

Écrit ids.npy (numéros des chemins), debut.npy (où commence chacun), points.npy (latitude, longitude en 1e-7 degré), et pois.tsv, pistes.tsv.
"""
import glob, json, sys, time
import numpy as np

t0 = time.time()
blocs = [np.fromfile(f, dtype=np.dtype([('id', '<i8'), ('p', '<i4', 2)])) for f in sorted(glob.glob('out/n????.xy'))]
xy = np.concatenate(blocs)
del blocs
nid = xy['id'].copy()
assert (np.diff(nid) > 0).all()
pts = xy['p'].copy()
del xy
print(len(nid), 'points', int(time.time() - t0), 's', flush=True)


def places(refs):
    at = np.searchsorted(nid, refs)
    at[at == len(nid)] = 0
    return at, nid[at] == refs


ids, sizes, lines = [], [], []
pistes, pois = open('pistes.tsv', 'w', encoding='utf-8'), open('pois.tsv', 'w', encoding='utf-8')
for f in sorted(glob.glob('out/w????')):
    mine, size, refs, tete = [], [], [], []
    for l in open(f, encoding='utf-8', errors='replace'):
        p = l.rstrip('\n').split('\t')
        if len(p) != 4:
            continue
        if p[0] == 'l':
            if p[2].isdigit():
                tete.append((int(p[2]), p[3]))
            continue
        r = p[2].split(',')
        if len(r) < 2 or not r[0].isdigit():
            continue
        mine.append(int(p[1])); size.append(len(r)); refs.append(p[2])
        if p[0] == 'p':
            pistes.write(p[1] + '\t' + p[3] + '\n')
    if mine:
        every = np.array(','.join(refs).split(','), dtype=np.int64)
        at, ok = places(every)
        q = pts[at]
        q[~ok] = -2147483648
        ids.append(np.array(mine, np.int64)); sizes.append(np.array(size, np.int64)); lines.append(q)
    if tete:
        at, ok = places(np.array([t[0] for t in tete], np.int64))
        for (_, tags), i, good in zip(tete, at, ok):
            if good:
                pois.write('%.5f\t%.5f\t%s\n' % (pts[i][0] / 1e7, pts[i][1] / 1e7, tags))
ids = np.concatenate(ids)
debut = np.concatenate([[0], np.cumsum(np.concatenate(sizes))])
order = np.argsort(ids, kind='stable')
np.save('ids.npy', ids[order])
np.save('debut.npy', np.stack([debut[:-1][order], debut[1:][order]], 1))
np.save('points.npy', np.concatenate(lines))
for f in sorted(glob.glob('out/n????')):
    for l in open(f, encoding='utf-8', errors='replace'):
        if l.count('\t') == 2:
            pois.write(l)
print(len(ids), 'chemins', debut[-1], 'points', int(time.time() - t0), 's')
