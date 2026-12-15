"""Vérifie chaque info.json : la citation existe mot pour mot dans la page enregistrée, et contient
le prix / la durée / le numéro annoncés. Écrit verified.json (seulement ce qui passe) et un rapport."""
import json, os, re, sys, unicodedata
ROOT = os.path.dirname(os.path.abspath(__file__))
def norm(s):
    s = unicodedata.normalize('NFKC', s or '')
    s = s.replace('’', "'").replace('‘', "'").replace(' ', ' ').replace('\xa0', ' ')
    s = s.replace('–', '-').replace('—', '-')
    return re.sub(r'\s+', ' ', s).strip().lower()
def digits(s): return re.sub(r'\D', '', s or '')
out, report = {}, []
for code in sorted(os.listdir(ROOT)):
    p = os.path.join(ROOT, code, 'info.json')
    if not os.path.isfile(p): continue
    try: info = json.load(open(p, encoding='utf-8'))
    except Exception as e: report.append(f'{code}: JSON illisible {e}'); continue
    cache = {}
    def page(f):
        if f not in cache:
            fp = os.path.join(ROOT, code, f)
            cache[f] = (open(fp, encoding='utf-8', errors='ignore').read() if os.path.isfile(fp) else None)
        return cache[f]
    def check(label, item, must=()):
        if not item: return None
        f, q = item.get('file'), item.get('quote')
        text = page(f) if f else None
        if not text: report.append(f'{code} {label}: fichier absent {f}'); return None
        if not q or norm(q) not in norm(text): report.append(f'{code} {label}: citation introuvable'); return None
        nq = norm(q)
        for key in must:
            v = item.get(key)
            if not v: continue
            if key == 'phone' or key == 'value':
                if digits(v)[-8:] not in digits(q): report.append(f'{code} {label}: {key} "{v}" absent de la citation'); return None
            else:
                nums = re.findall(r'\d+(?:[.,]\d+)?', v)
                if not nums or not all(n in nq or n.replace(',', '.') in nq or n.replace('.', ',') in nq for n in nums):
                    report.append(f'{code} {label}: {key} "{v}" non prouvé -> retiré'); item[key] = None
        for key in ('url',):
            u = item.get(key)
            if u and not u.startswith('https://'): report.append(f'{code} {label}: url non https'); item[key] = None
        return item
    res = {'code': code, 'website': info.get('website'), 'sources': sorted({(page(f) or '').split('\n', 1)[0].strip() for f in cache if page(f)})}
    res['phone'] = check('téléphone', info.get('phone'), ('value',))
    res['parking'] = check('parking', info.get('parking'))
    res['transfers'] = [t for t in (check(f"transfert {t.get('name')}", t, ('price', 'duration')) for t in info.get('transfers') or []) if t]
    res['taxi'] = check('taxi', info.get('taxi'), ('price', 'phone'))
    res['rideHailing'] = check('VTC', info.get('rideHailing'))
    res['carRental'] = check('loueurs', info.get('carRental'))
    res['sources'] = sorted({(page(f) or '').split('\n', 1)[0].strip() for f in cache if page(f)})
    out[code] = res
    n = sum(1 for k in ('phone', 'parking', 'taxi', 'rideHailing', 'carRental') if res[k]) + len(res['transfers'])
    report.append(f'{code}: {n} infos vérifiées ({len(res["transfers"])} transports)')
json.dump(out, open(os.path.join(ROOT, 'verified.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('\n'.join(report))
