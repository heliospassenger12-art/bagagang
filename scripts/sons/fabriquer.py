"""Fabrique les sons de BagaGang (assets/sounds/*.m4a). Tout est synthétisé ici : aucun son ne vient d'ailleurs.

Identité : un piano feutré, des nappes d'air et un peu de salle. Notes du médium (jamais d'aigu perçant), attaques
arrondies, aucun choc ni claquement. Une seule famille d'accords (ré majeur ouvert) : tout s'accorde, même superposé.

Le niveau de chaque son est DANS le fichier (`NIVEAU`) : Safari sur iPhone ignore le volume demandé par un site.

    python3 -I scripts/sons/fabriquer.py      (demande numpy et ffmpeg)
"""
import os
import subprocess
import tempfile
import wave

import numpy as np

SR = 44100
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'sounds')
NOTE = {'D3': 146.83, 'A3': 220.0, 'B3': 246.94, 'D4': 293.66, 'E4': 329.63, 'F#4': 369.99, 'G4': 392.0, 'A4': 440.0, 'B4': 493.88, 'D5': 587.33, 'E5': 659.25, 'F#5': 739.99}
HASARD = np.random.default_rng(7)


def temps(dur):
    return np.arange(int(SR * dur)) / SR


def arrondi(t, dur):
    """Montée en demi-cosinus : la note apparaît, elle ne frappe pas."""
    return 0.5 - 0.5 * np.cos(np.pi * np.clip(t / dur, 0, 1))


def feutre(note, dur, force=1.0, attaque=0.022, tenue=2.6):
    """Une note de piano feutré : presque une onde pure, deux cordes à peine désaccordées, harmoniques qui fondent vite."""
    t, freq = temps(dur), NOTE[note]
    son = np.zeros_like(t)
    for rang, gain, chute in ((1, 1.0, tenue), (2, 0.20, tenue * 2.2), (3, 0.05, tenue * 4)):
        for ecart in (-0.0009, 0.0009):
            son += 0.5 * gain * np.sin(2 * np.pi * freq * rang * (1 + ecart) * t) * np.exp(-t * chute)
    return force * son * arrondi(t, attaque) * arrondi(dur - t, min(0.15, dur / 3))


def nappe(notes, dur, force=1.0, montee=0.35):
    """Un accord soufflé, très bas, qui se lève et retombe."""
    t = temps(dur)
    son = np.zeros_like(t)
    for n, note in enumerate(notes):
        for ecart in (-0.0022, 0.0, 0.0022):
            son += np.sin(2 * np.pi * NOTE[note] * (1 + ecart) * t + n * 1.7 + ecart * 900)
    return force * son / (3 * len(notes)) * arrondi(t, montee) * arrondi(dur - t, dur - montee)


def filtre(son, bas, haut):
    """Ne garde qu'une bande de fréquences, à bords très doux."""
    spectre = np.fft.rfft(son, 2 * len(son))
    f = np.fft.rfftfreq(2 * len(son), 1 / SR)
    gain = 1 / (1 + (f / haut) ** 4)
    if bas:
        gain *= 1 / (1 + (bas / np.maximum(f, 1)) ** 4)
    return np.fft.irfft(spectre * gain)[: len(son)]


def souffle(dur, sommet, force=1.0, bas=250, haut=1100):
    """De l'air qui passe : du bruit filtré, sans sifflement."""
    t = temps(dur)
    air = filtre(HASARD.standard_normal(len(t)), bas, haut)
    return force * air / np.max(np.abs(air)) * arrondi(t, sommet) * arrondi(dur - t, dur - sommet)


def pose(duree, *sons):
    """Place des sons dans le temps : (instant, son)."""
    piste = np.zeros(int(SR * duree))
    for quand, son in sons:
        i = int(SR * quand)
        n = min(len(son), len(piste) - i)
        piste[i:i + n] += son[:n]
    return piste


def salle(son, mix=0.3, longueur=0.9):
    """Une petite pièce tapissée : l'écho est diffus et sans aigu."""
    t = temps(longueur)
    echo = filtre(HASARD.standard_normal(len(t)) * np.exp(-t * 6 / longueur) * arrondi(t, 0.03), 180, 1800)
    echo /= np.sqrt(np.sum(echo ** 2))
    n = len(son) + len(echo)
    mouille = np.fft.irfft(np.fft.rfft(son, n) * np.fft.rfft(echo, n), n)[: len(son)]
    return son + mix * mouille


def toucher():
    return feutre('A3', 0.16, attaque=0.012, tenue=22) + 0.35 * feutre('A4', 0.16, attaque=0.014, tenue=30)


def fait():
    return salle(pose(1.1, (0, feutre('A4', 0.7, 0.75)), (0.13, feutre('D5', 0.95, 0.9))))


def bagagang():
    return salle(pose(2.1, (0, nappe(['D3', 'A3', 'D4'], 2.0, 0.4)), (0, feutre('D4', 1.2, 0.8)), (0.15, feutre('F#4', 1.2, 0.75)), (0.30, feutre('A4', 1.7, 0.9, tenue=2.0))), 0.35)


def envoi():
    return salle(pose(0.8, (0, souffle(0.42, 0.2, 0.22)), (0.05, feutre('D4', 0.5, 0.6)), (0.15, feutre('A4', 0.6, 0.75))))


def message():
    return salle(pose(1.3, (0, feutre('D5', 0.8, 0.75)), (0.17, feutre('A4', 1.1, 0.9))), 0.35)


def oups():
    return salle(pose(0.8, (0, feutre('E4', 0.45, 0.7, attaque=0.03)), (0.16, feutre('B3', 0.62, 0.9, attaque=0.03))))


def envol():
    """La pochette explose : l'air gonfle, puis un grand accord s'ouvre comme une fleur. Doux, jamais un coup."""
    accord = [(0.34 + n * 0.035, feutre(note, 1.7, force, attaque=0.05, tenue=1.8)) for n, (note, force) in enumerate((('D3', 0.9), ('A3', 0.8), ('D4', 0.7), ('F#4', 0.6), ('A4', 0.55), ('E5', 0.3)))]
    return salle(pose(2.3, (0, souffle(1.3, 0.38, 0.55, 180, 900)), (0.2, nappe(['D3', 'A3', 'E4'], 2.0, 0.6, 0.3)), *accord), 0.4, 1.2)


def appel():
    """On lance un appel : une berceuse de quatre notes, deux fois."""
    phrase = [(0, 'D4'), (0.28, 'A4'), (0.56, 'F#4'), (0.84, 'D5')]
    notes = [(depart + quand, feutre(note, 1.2, 0.8, attaque=0.03)) for depart in (0, 1.9) for quand, note in phrase]
    return salle(pose(4.0, (0, nappe(['D3', 'A3'], 1.8, 0.35)), (1.9, nappe(['D3', 'A3'], 1.8, 0.35)), *notes), 0.35)


# Nom du fichier : (fabrique, niveau le plus fort, entre 0 et 1). Bas exprès : on les entend sans sursauter.
SONS = {
    'toucher': (toucher, 0.09),
    'fait': (fait, 0.20),
    'bagagang': (bagagang, 0.26),
    'envoi': (envoi, 0.16),
    'message': (message, 0.24),
    'oups': (oups, 0.17),
    'envol': (envol, 0.32),
    'appel': (appel, 0.32),
}


def ecrire(nom, son, niveau):
    son = filtre(son, 0, 2600)
    son = son / max(1e-9, np.max(np.abs(son))) * niveau
    t = np.arange(len(son)) / SR
    son *= arrondi(t[-1] - t, 0.06)
    son = np.concatenate([np.zeros(int(SR * 0.01)), son, np.zeros(int(SR * 0.03))])
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as f:
        chemin = f.name
    with wave.open(chemin, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((son * 32767).astype('<i2').tobytes())
    cible = os.path.join(OUT, nom + '.m4a')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', chemin, '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', cible], check=True)
    os.unlink(chemin)
    print(f'{nom}.m4a  {len(son) / SR:.2f} s  {os.path.getsize(cible)} octets')


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for nom, (fabrique, niveau) in SONS.items():
        ecrire(nom, fabrique(), niveau)
