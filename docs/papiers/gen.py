#!/usr/bin/env python3
"""Fabrique src/data/entryRulesWorld.ts : les papiers demandés à un voyageur français, pays par pays.

  python3 -I docs/papiers/gen.py

Sources, toutes dans ce dossier :
- releves/<fiche>.json : une fiche « Entrée / séjour » de diplomatie.gouv.fr ; chaque phrase garde sa citation mot pour mot ;
- territoires.json : pays et territoires qui n'ont pas leur propre fiche (outre-mer, Hong Kong, Jersey…), avec leur page officielle ;
- corrections.json : règle datée confirmée depuis sur un site officiel, lien http retiré, nom court (source notée) ;
- codes.json : code du pays -> nom de la fiche.
Rien n'est écrit de mémoire : un pays sans relevé n'est pas dans le fichier, l'écran renvoie alors au site officiel.
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'src', 'data', 'entryRulesWorld.ts')
FICHE = 'https://www.diplomatie.gouv.fr/fr/information-par-pays/%s/conseils-aux-voyageurs-entree-sejour'


def load(name):
    with open(os.path.join(HERE, name), encoding='utf-8') as f:
        return json.load(f)


def rule(doc, notes, auth, source):
    out = {'document': doc, 'notes': notes}
    if auth:
        out['authorization'] = {'name': auth['name'], 'note': auth['note']}
        if auth.get('url'):
            if not auth['url'].startswith('https://'):
                sys.exit('lien non https : ' + auth['url'])
            out['authorization']['url'] = auth['url']
    out['source'] = source
    return out


codes, fixes = load('codes.json'), load('corrections.json')
rules, missing = {}, []
for code, (slug, _) in codes.items():
    path = os.path.join(HERE, 'releves', slug + '.json')
    if not os.path.exists(path):
        missing.append(slug)
        continue
    d, fix = load(os.path.join('releves', slug + '.json')), fixes.get(slug, {})
    notes = []
    for n in d['notes']:
        text = fix.get('notes', {}).get(n['text'], n['text'])
        if text:
            notes.append(text)
    notes += fix.get('ajouts', [])
    auth = d.get('authorization')
    if auth:
        change = fix.get('authorization', {})
        auth = None if change is None else {**auth, **change}
    rules[code] = rule(d['document'], notes, auth, FICHE % slug)
for slug, fix in fixes.items():
    texts = [n['text'] for n in load(os.path.join('releves', slug + '.json'))['notes']]
    for old in fix.get('notes', {}):
        if old not in texts:
            sys.exit('correction sans phrase correspondante : %s, %s' % (slug, old))
for d in load('territoires.json'):
    if d['code'] in rules:
        sys.exit('pays en double : ' + d['code'])
    rules[d['code']] = rule(d['document'], [n['text'] for n in d['notes']], d.get('authorization'), d['source'])

# « Visa », « ETA »… : un papier rangé pour un pays ne vaut pas pour un autre, son nom dit donc le pays.
# L'ETA britannique vaut aussi pour Jersey, Guernesey et l'île de Man ; l'ETA-IL, pour Israël et les Territoires palestiniens.
SAME = {'GB', 'GG', 'IM', 'JE', 'IL', 'PS'}
names = {c: v[1] for c, v in codes.items()}
shared = {}
for code, r in rules.items():
    if 'authorization' in r:
        shared.setdefault(r['authorization']['name'].lower(), set()).add(code)
for group in shared.values():
    for code in group - SAME:
        if len(group) > 1 and code != 'CA' and code in names:
            rules[code]['authorization']['name'] += ' (%s)' % names[code]

q = lambda s: "'" + s.replace('\\', '\\\\').replace("'", "\\'") + "'"
lines = []
for code in sorted(rules):
    r = rules[code]
    part = ["document: " + q(r['document']), 'notes: [' + ', '.join(map(q, r['notes'])) + ']']
    if 'authorization' in r:
        part.append('authorization: { ' + ', '.join('%s: %s' % (k, q(v)) for k, v in r['authorization'].items()) + ' }')
    slug = codes[code][0] if code in codes and r['source'] == FICHE % codes[code][0] else None
    part.append('source: ' + ('fiche(%s)' % q(slug) if slug else q(r['source'])))
    lines.append('  %s: { %s },' % (code, ', '.join(part)))
text = """/**
 * FICHIER GÉNÉRÉ par docs/papiers/gen.py : ne pas modifier à la main.
 * Papiers demandés à un voyageur FRANÇAIS, relevés sur diplomatie.gouv.fr et service-public.gouv.fr.
 * Chaque phrase a sa citation mot pour mot dans docs/papiers/releves/.
 */
import type { EntryRule } from '@/domain/entryRules';

const fiche = (slug: string) =>
  `https://www.diplomatie.gouv.fr/fr/information-par-pays/${slug}/conseils-aux-voyageurs-entree-sejour`;

export const ENTRY_RULES_WORLD: Readonly<Record<string, EntryRule>> = {
%s
};
""" % '\n'.join(lines)
with open(OUT, 'w', encoding='utf-8') as f:
    f.write(text)
print(len(rules), 'pays et territoires,', len(text.encode()) // 1024, 'Ko ; sans relevé :', ' '.join(missing) or 'aucun')
