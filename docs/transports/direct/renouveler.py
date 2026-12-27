#!/usr/bin/env python3
"""
Refait tout seul les plans d'« En direct » qui vont finir, avant chaque mise en ligne du site.

    python3 -I docs/transports/direct/renouveler.py                      ceux qui finissent dans moins de trois semaines
    python3 -I docs/transports/direct/renouveler.py --site https://…     … en reprenant ceux déjà refaits sur le site en ligne
    python3 -I docs/transports/direct/renouveler.py --reseau metz        celui-là, même s'il est encore bon

Lancé par `.github/workflows/web.yml`, à chaque envoi et deux fois par semaine. Rien n'est écrit dans le dépôt depuis GitHub :
les plans refaits partent avec le site. Un plan n'est remplacé que si le nouveau est meilleur (`refusal`) ; au moindre doute,
l'ancien reste, et l'app dit elle-même quand un plan est dépassé. Une panne n'empêche jamais la mise en ligne.

Où lire le fichier officiel de chaque réseau : `plans.json`.
"""
import argparse
import concurrent.futures
import datetime
import json
import math
import os
import re
import shutil
import statistics
import subprocess
import sys
import tempfile
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..', '..', '..')
PLANS = os.path.join(ROOT, 'public', 'transit')
# On s'y prend trois semaines avant la fin. Prague ne publie que deux semaines à la fois : une semaine (`avance` dans plans.json),
# sinon on lui redemanderait 50 Mo à chaque mise en ligne.
SOON = 21
# Bornes : un fichier officiel pèse 50 Mo au plus (Prague), un plan 750 Ko.
MOST_DOWNLOAD = 150_000_000
MOST_PLAN = 800_000
# En dessous de cette part des lignes et des arrêts d'avant, le fichier est sans doute incomplet.
LEAST_KEPT = 0.5
# Un réseau ne déménage pas (kilomètres, entre les milieux des deux plans).
MOVED = 10


def day(text):
    return datetime.datetime.strptime(text, '%Y%m%d').date()


def middle(plan):
    return statistics.median(stop[1] for stop in plan['stops']) / 1e5, statistics.median(stop[2] for stop in plan['stops']) / 1e5


def refusal(old, new, size, today):
    """Pourquoi garder l'ancien plan ; `None` si le nouveau le remplace."""
    if new.get('version') != old['version'] or new.get('network') != old['network'] or new.get('licence') != old.get('licence'):
        return "ce n'est pas le même plan"
    if not re.fullmatch(r'\d{8}', new.get('until') or '') or new['until'] <= old['until']:
        return f"le réseau n'a pas encore publié la suite (jusqu'au {new.get('until')})"
    if day(new['until']) < today:
        return 'déjà fini'
    if size > MOST_PLAN:
        return f'trop lourd ({size // 1024} Ko)'
    for what, name in (('lines', 'lignes'), ('stops', 'arrêts')):
        if len(new[what]) < LEAST_KEPT * len(old[what]):
            return f"{len(new[what])} {name} au lieu de {len(old[what])}"
    # Kuala Lumpur : trois fichiers. Si celui du métro est en retard, on ne le perd pas pour autant.
    gone = {line['kind'] for line in old['lines']} - {line['kind'] for line in new['lines']}
    if gone:
        return f"il manque : {', '.join(sorted(gone))}"
    (lat, lon), (lat2, lon2) = middle(old), middle(new)
    if math.hypot((lon - lon2) * 111 * math.cos(math.radians(lat)), (lat - lat2) * 111) > MOVED:
        return 'pas au même endroit'
    return None


def fetch(url, target, most):
    """Télécharge un fichier, sans dépasser la taille prévue."""
    request = urllib.request.Request(url, headers={'User-Agent': 'catalog-builder/1.0'})
    with urllib.request.urlopen(request, timeout=60) as answer, open(target, 'wb') as out:
        size = 0
        while block := answer.read(1 << 20):
            size += len(block)
            if size > most:
                raise ValueError('fichier trop lourd')
            out.write(block)


def with_key(url, network):
    """Bordeaux et Le Mans : la clé publique est déjà écrite dans l'app, à un seul endroit."""
    if '{clé}' not in url:
        return url
    with open(os.path.join(ROOT, 'src', 'data', 'transport', 'liveNetworks.ts'), encoding='utf-8') as f:
        text = f.read()
    return url.replace('{clé}', re.search({'bordeaux': r"BORDEAUX_KEY = '([\w-]+)'", 'le-mans': r'lemans\?apiKey=(\w+)'}[network], text)[1])


def read(path):
    with open(path, encoding='utf-8') as f:
        return json.load(f)


def starts(archive_path, today):
    """Le fichier fait-il déjà rouler quelque chose aujourd'hui ou demain ? Une suite publiée d'avance peut ne commencer qu'à sa date."""
    import importlib.util
    import zipfile
    spec = importlib.util.spec_from_file_location('gen', os.path.join(HERE, 'gen.py'))
    gen = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(gen)
    return bool(gen.services_in_use(zipfile.ZipFile(archive_path), today - datetime.timedelta(days=1), today + datetime.timedelta(days=3)))


def renew(network, source, site, today, force):
    """Remplace le plan d'un réseau s'il va finir ; rend ce qui s'est passé, en une phrase (`None` : rien à faire)."""
    path, soon = os.path.join(PLANS, f'{network}.json'), source.get('avance', SOON)
    plan, told = read(path), []
    ends = lambda: (day(plan['until']) - today).days
    if ends() > soon and not force:
        return None
    with tempfile.TemporaryDirectory() as work:

        def take(candidate):
            nonlocal plan
            new = read(candidate)
            why = refusal(plan, new, os.path.getsize(candidate), today)
            if why is None:
                # D'un disque à l'autre, on copie d'abord : le plan est remplacé d'un coup, jamais à moitié.
                shutil.copyfile(candidate, f'{path}.nouveau')
                os.replace(f'{path}.nouveau', path)
                plan = new
            return why

        # Déjà refait lors d'une mise en ligne précédente : pas la peine de redemander au réseau.
        if site:
            try:
                fetch(f'{site}/transit/{network}.json', os.path.join(work, 'site.json'), MOST_PLAN)
                if take(os.path.join(work, 'site.json')) is None:
                    told.append(f"repris du site, jusqu'au {plan['until']}")
            except Exception as error:
                told.append(f'site : {type(error).__name__}')
        if ends() <= soon or force:
            try:
                gtfs = os.path.join(work, 'gtfs.zip')
                fetch(with_key(source['plan'], network), gtfs, MOST_DOWNLOAD)
                files = [gtfs]
                for index, url in enumerate(source.get('aussi', [])):
                    files.append(os.path.join(work, f'aussi-{index}.zip'))
                    fetch(url, files[-1], MOST_DOWNLOAD)
                command = [sys.executable, '-I', os.path.join(HERE, 'gen.py'), network, *files, '--vers', work]
                if 'traces' in source:
                    fetch(with_key(source['traces'], network), os.path.join(work, 'traces.zip'), MOST_DOWNLOAD)
                    command += ['--traces', os.path.join(work, 'traces.zip')]
                if 'licence' in source:
                    command += ['--licence', source['licence']]
                if not starts(gtfs, today):
                    told.append('la suite est publiée, mais ne commence pas encore')
                else:
                    subprocess.run(command, check=True, timeout=240, capture_output=True)
                    told.append(take(os.path.join(work, f'{network}.json')) or f"REFAIT, jusqu'au {plan['until']}")
            except Exception as error:
                # Le détail d'une erreur peut contenir une adresse ou un texte du fichier : son nom suffit.
                told.append(f'réseau : {type(error).__name__} {getattr(error, "code", "")}'.strip())
    return ' ; '.join(told) + f' (reste {ends()} jours)'


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--site')
    parser.add_argument('--reseau', action='append')
    options = parser.parse_args()
    sources, today = read(os.path.join(HERE, 'plans.json')), datetime.date.today()
    chosen = options.reseau or list(sources)
    with concurrent.futures.ThreadPoolExecutor(3) as pool:
        jobs = {network: pool.submit(renew, network, sources[network], options.site, today, bool(options.reseau)) for network in chosen}
        for network, job in jobs.items():
            try:
                said = job.result()
            except Exception as error:
                said = f'panne : {type(error).__name__}'
            if said:
                print(f'{network} : {said}', flush=True)


if __name__ == '__main__':
    main()
