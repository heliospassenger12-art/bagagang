"""Donne son rythme à la vidéo d'ouverture : de tout petits temps d'arrêt, et la valise qui se charge avant de partir.

La vidéo de Kling (73 images) n'est pas refaite : on garde ses dessins. On tient un peu la première image et le nom, on
ralentit le saut, et entre « la valise se ferme » et « elle décolle » on ajoute la charge : elle se pose, se tasse, tremble
de plus en plus fort, la lumière et l'air se ramassent autour d'elle… puis elle part d'un coup.

    git show dd70abb:assets/videos/ouverture.mp4 > /tmp/kling.mp4      (la vidéo d'origine)
    python3 -I docs/kling-ouverture/rythme.py /tmp/kling.mp4 assets/videos/ouverture.mp4      (numpy, opencv, ffmpeg)
"""
import os
import subprocess
import sys
import tempfile

import cv2
import numpy as np

FPS = 36
GROUND = 1066  # le sol, en pixels depuis le haut
MIDDLE = 372  # le milieu de la valise
RISE, CHARGE, HOLD = 6, 14, 2
# La fumée et le nuage : une image sur deux au milieu, le départ claque.
BLAST = [*range(50, 57), *range(58, 67, 2), *range(67, 73)]
# CREME : le papier de la vidéo d'origine.
CREME, SOLEIL, CORAIL, LAGON, BLANC, OMBRE = [np.array(c[::-1], float) for c in ((254, 241, 229), (255, 201, 74), (242, 96, 63), (46, 127, 134), (255, 255, 255), (249, 208, 170))]


def smooth(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def suitcase(frame):
    """La valise seule, sans son ombre : couleur, transparence, découpées à sa taille."""
    green = frame[:, :, 1].astype(float)
    alpha = np.clip((196 - green) / 34, 0, 1)
    alpha[:560] = 0
    count, labels, stats, _ = cv2.connectedComponentsWithStats((alpha > 0.3).astype('uint8'))
    keep = np.isin(labels, [i for i in range(1, count) if stats[i, 4] > 25])
    keep = cv2.dilate(keep.astype('uint8'), np.ones((5, 5))) > 0
    alpha = np.where(keep, alpha, 0)
    ys, xs = np.nonzero(alpha > 0.3)
    box = np.s_[ys.min() - 2:ys.max() + 3, xs.min() - 2:xs.max() + 3]
    return frame[box].astype(float), alpha[box]


def disc(image, x, y, r, color, strength=1.0):
    """Un rond plein à bord doux."""
    x0, x1, y0, y1 = int(max(0, x - r - 2)), int(min(image.shape[1], x + r + 3)), int(max(0, y - r - 2)), int(min(image.shape[0], y + r + 3))
    if x1 <= x0 or y1 <= y0:
        return
    yy, xx = np.mgrid[y0:y1, x0:x1]
    a = (np.clip(r - np.hypot(xx - x, yy - y) + 0.5, 0, 1) * strength)[..., None]
    image[y0:y1, x0:x1] = image[y0:y1, x0:x1] * (1 - a) + color * a


def glow(image, x, y, r, color, strength):
    yy, xx = np.mgrid[0:image.shape[0], 0:image.shape[1]]
    d = np.hypot(xx - x, (yy - y) * 1.15) / r
    a = (strength * np.clip(1 - d, 0, 1) ** 2)[..., None]
    image[:] = image * (1 - a) + color * a


def streak(image, a, b, thick, color, strength):
    """Un trait d'air, effilé aux deux bouts."""
    for s in np.linspace(0, 1, 26):
        disc(image, a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, thick * np.sin(np.pi * (0.08 + 0.84 * s)), color, strength)


def draw(image, case, width, height, x, bottom, angle=0.0):
    """Pose la valise, déformée à la taille voulue, sur le sol."""
    color, alpha = case
    h, w = alpha.shape
    c, s = np.cos(angle), np.sin(angle)
    sx, sy = width / w, height / h
    # Pivot : le milieu du bas.
    m = np.array([[c * sx, -s * sy, x - c * sx * w / 2 + s * sy * h], [s * sx, c * sy, bottom - s * sx * w / 2 - c * sy * h]])
    size = (image.shape[1], image.shape[0])
    a = cv2.warpAffine(alpha, m, size, flags=cv2.INTER_AREA)[..., None]
    ink = cv2.warpAffine(color, m, size, flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    image[:] = image * (1 - a) + ink * a


def shadow(image, half):
    cv2.ellipse(image, (int(MIDDLE * 16), int((GROUND + 1) * 16)), (int(half * 16), 7 * 16), 0, 0, 360, OMBRE.tolist(), -1, cv2.LINE_AA, 4)


def main(source, target):
    work = tempfile.mkdtemp()
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', source, os.path.join(work, 'k%03d.png')], check=True)
    kling = [cv2.imread(os.path.join(work, f'k{i:03d}.png')) for i in range(1, 74)]
    tall, low, flat = suitcase(kling[45]), suitcase(kling[46]), suitcase(kling[48])
    size = lambda case: (case[1].shape[1], case[1].shape[0])
    plate = np.empty(kling[0].shape, float)
    plate[:] = CREME
    rng = np.random.default_rng(5)
    # L'air qui se ramasse : (angle, distance de départ, instant, couleur).
    drops = [(rng.uniform(-np.pi, 0.15 * np.pi) - 0.08 * np.pi, rng.uniform(210, 400), rng.uniform(0, 0.72), [SOLEIL, CORAIL, LAGON][n % 3]) for n in range(34)]
    puffs = [(side, rng.uniform(0, 1), rng.uniform(9, 20)) for side in (-1, 1) for _ in range(9)]

    film = [kling[0]] * 7 + kling[:24]
    for one in kling[24:28]:  # le saut, les bras en l'air : un instant suspendu
        film += [one, one]
    film += kling[28:47]

    (tw, th), (lw, lh), (fw, fh) = size(tall), size(low), size(flat)
    # Elle se redresse, et attend.
    for i in range(RISE):
        t = (i + 1) / RISE
        spring = 1 - np.exp(-5.5 * t) * np.cos(9 * t)
        image = plate.copy()
        shadow(image, 118 - 22 * spring)
        draw(image, tall if spring > 0.45 else low, lw + (tw - lw) * spring, lh + (th - lh) * spring, MIDDLE, GROUND + 4)
        film.append(image)
    # Elle charge : tassée, tremblante, la lumière monte.
    for i in range(CHARGE + HOLD):
        t = min(1.0, (i + 1) / CHARGE)
        press = smooth(t) ** 1.2
        shake = 0.0 if i >= CHARGE else t ** 1.6
        beat = np.sin(i * 1.9) * 0.05 * shake
        width = tw + (fw * 1.1 - tw) * press
        height = th + (fh * 0.86 - th) * press
        case = tall if press < 0.34 else low if press < 0.72 else flat
        x = MIDDLE + np.sin(i * 2.7) * 9 * shake
        image = plate.copy()
        glow(image, MIDDLE, GROUND - 60, 170 + 250 * press, SOLEIL, 0.75 * press)
        shadow(image, 96 + 62 * press)
        for angle, far, start, color in drops:
            go = (t - start) / 0.28
            if not 0 < go < 1 or i >= CHARGE:
                continue
            near = lambda g: 46 + (far - 46) * (1 - g ** 1.7)
            turn = lambda g: angle + 0.55 * g
            points = [(MIDDLE + np.cos(turn(g)) * near(g), GROUND - 55 + np.sin(turn(g)) * near(g)) for g in (max(0, go - 0.24), go)]
            streak(image, points[0], points[1], 4.2, color, min(1, 4 * go) * 0.9)
        for side, start, r in puffs:
            go = (t * 1.5 - 0.55 - start * 0.6) / 0.45
            if 0 < go < 1:
                px, py = MIDDLE + side * (width / 2 + 90 * go ** 0.7), GROUND - 6 - 26 * go * start
                disc(image, px, py + 3, r * np.sin(np.pi * go), np.array([226, 226, 218.0]), 0.8)
                disc(image, px, py, r * np.sin(np.pi * go), BLANC)
        draw(image, case, width * (1 + beat), height * (1 - beat), x, GROUND + 4, np.sin(i * 2.3) * 0.045 * shake)
        film.append(image)
    # Partie ! Une secousse, l'air qui claque, puis la vidéo d'origine.
    for n, k in enumerate(BLAST):
        image = kling[k].astype(float)
        # La lumière de la charge retombe avec la fumée.
        glow(image, MIDDLE, GROUND - 60, 420 + 60 * n, SOLEIL, 0.6 * np.exp(-n / 1.8) if n < 8 else 0)
        if n < 7:
            go = (n + 1) / 7
            for a in np.linspace(-np.pi * 0.98, -0.02 * np.pi, 11):
                r0, r1 = 120 + 250 * go ** 0.6, 150 + 330 * go ** 0.5
                y = GROUND - 30
                streak(image, (MIDDLE + np.cos(a) * r0, y + np.sin(a) * r0 * 0.75), (MIDDLE + np.cos(a) * r1, y + np.sin(a) * r1 * 0.75), 6 * (1 - go), SOLEIL, 1 - go)
        kick = 26 * np.exp(-n / 2.4) * np.cos(n * 2.2)
        image = cv2.warpAffine(image, np.array([[1, 0, 0], [0, 1, kick]], float), (720, 1280), borderMode=cv2.BORDER_REPLICATE)
        film.append(image)
    film += [kling[72]] * 9

    pipe = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', '720x1280', '-r', str(FPS), '-i', '-',
                             '-vf', 'scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int+full_chroma_inp+lanczos', '-c:v', 'libx264', '-profile:v', 'main', '-preset', 'veryslow', '-crf', '20', '-pix_fmt', 'yuv420p',
                             '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', '-an', target], stdin=subprocess.PIPE)
    # Le fond de la vidéo doit être exactement celui de la page autour (`brand.colors.creme`).
    paper = np.array([231, 243, 254]) / np.median(kling[0][20:60, 20:700].reshape(-1, 3), 0)
    for image in film:
        image = image * paper
        pipe.stdin.write(np.clip(image, 0, 255).astype('uint8').tobytes())
    pipe.stdin.close()
    pipe.wait()
    print(f'{len(film)} images, {len(film) / FPS:.2f} s, {os.path.getsize(target) // 1024} Ko ; départ à {(len(film) - 9 - len(BLAST)) / FPS:.2f} s')


main(*sys.argv[1:])
