"""Fabrique les sons de BagaGang (assets/sounds/*.m4a). Tout est synthétisé ici : aucun son ne vient d'ailleurs.

Identité : un seul instrument (lame de bois douce, type marimba/kalimba) et un seul motif, « Ba-ga-Gang » :
trois notes qui montent (ré, fa dièse, la), deux brèves puis une tenue. Chaque son de l'app en est un morceau.

    python3 -I scripts/sons/fabriquer.py      (demande numpy et ffmpeg)
"""
import os
import subprocess
import tempfile
import wave

import numpy as np

SR = 44100
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'sounds')
NOTE = {'A4': 440.0, 'D5': 587.33, 'E5': 659.25, 'F#5': 739.99, 'A5': 880.0, 'B5': 987.77, 'D6': 1174.66, 'B4': 493.88, 'F#4': 369.99}


def lame(freq, dur, force=1.0, doux=False):
    """Une note de lame de bois : fondamentale + partiels inharmoniques (x4, x10) qui s'éteignent vite."""
    t = np.arange(int(SR * dur)) / SR
    son = np.sin(2 * np.pi * freq * t) * np.exp(-t * (5.0 if doux else 7.0))
    son += 0.28 * np.sin(2 * np.pi * freq * 4.0 * t) * np.exp(-t * 22)
    son += 0.10 * np.sin(2 * np.pi * freq * 10.0 * t) * np.exp(-t * 60)
    son += 0.20 * np.sin(2 * np.pi * freq * 2.0 * t) * np.exp(-t * 9)  # un peu de rondeur (kalimba)
    attaque = np.minimum(1.0, t / 0.004)
    fin = np.minimum(1.0, (dur - t) / 0.03)
    return force * son * attaque * fin


def piste(duree):
    return np.zeros(int(SR * duree))


def pose(sur, son, quand):
    i = int(SR * quand)
    sur[i:i + len(son)] += son[: max(0, len(sur) - i)]


def salle(son, mix=0.12):
    """Un tout petit écho de pièce, pour que les notes ne soient pas sèches."""
    out = son.copy()
    for retard, gain in ((0.031, 0.5), (0.057, 0.3), (0.089, 0.18)):
        i = int(SR * retard)
        out[i:] += mix * gain * son[:-i]
    return out


def motif(notes, pas, tenue=0.5, forces=None):
    total = pas * (len(notes) - 1) + tenue + 0.15
    p = piste(total)
    for n, note in enumerate(notes):
        dernier = n == len(notes) - 1
        pose(p, lame(NOTE[note], tenue if dernier else 0.22, (forces or [0.8] * len(notes))[n], doux=dernier), n * pas)
    return salle(p)


SONS = {
    # Un toucher : la première syllabe seule, très brève.
    'toc': lambda: lame(NOTE['D5'], 0.09, 0.55),
    # Un choix (onglet, pastille) : plus léger et plus haut.
    'tic': lambda: lame(NOTE['A5'], 0.06, 0.35),
    # C'est fait : « ga-Gang ».
    'fait': lambda: motif(['F#5', 'A5'], 0.09, 0.38, [0.6, 0.8]),
    # Une étape du voyage validée, l'ouverture : le motif entier, « Ba-ga-Gang ».
    'bagagang': lambda: motif(['D5', 'F#5', 'A5'], 0.11, 0.7, [0.7, 0.7, 0.95]),
    # Message envoyé : deux notes qui s'envolent.
    'envoi': lambda: motif(['A5', 'D6'], 0.07, 0.25, [0.5, 0.6]),
    # Message reçu : le motif à l'envers, il arrive.
    'message': lambda: motif(['A5', 'F#5', 'D5'], 0.10, 0.5, [0.8, 0.7, 0.8]),
    # Attention / refus : deux notes graves qui descendent.
    'oups': lambda: motif(['B4', 'F#4'], 0.12, 0.3, [0.6, 0.6]),
}


def appel():
    """On lance un appel : le motif deux fois, comme une sonnerie courte."""
    un = motif(['D5', 'F#5', 'A5', 'F#5', 'A5'], 0.13, 0.45, [0.8, 0.7, 0.9, 0.6, 0.9])
    p = piste(len(un) / SR * 2 + 0.25)
    pose(p, un, 0)
    pose(p, un, len(un) / SR + 0.2)
    return p


SONS['appel'] = appel


def ecrire(nom, son):
    son = son / max(1e-9, np.max(np.abs(son))) * 0.8
    son = np.concatenate([np.zeros(int(SR * 0.005)), son, np.zeros(int(SR * 0.02))])
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as f:
        chemin = f.name
    with wave.open(chemin, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((son * 32767).astype('<i2').tobytes())
    cible = os.path.join(OUT, nom + '.m4a')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', chemin, '-c:a', 'aac', '-b:a', '96k', cible], check=True)
    os.unlink(chemin)
    print(f'{nom}.m4a  {len(son) / SR:.2f} s  {os.path.getsize(cible)} octets')


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for nom, fabrique in SONS.items():
        ecrire(nom, fabrique())
