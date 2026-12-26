"""Bouffées de nuage traversées pendant la descente vers une ville : dessinées par calcul.

  python3 -I docs/globe/terre/bouffees.py   → public/earth/puffs/{0,1,2}.webp
"""
import os
import numpy as np
from PIL import Image, ImageFilter

out = os.path.join(os.path.dirname(__file__), '../../../public/earth/puffs')
os.makedirs(out, exist_ok=True)
W, H = 640, 400


def noise(rng, octaves=6):
    total, weight = np.zeros((H, W)), 0
    for o in range(octaves):
        n = 2 ** (o + 1)
        small = rng.random((n + 2, int(n * 1.6) + 2)).astype(np.float32)
        big = np.asarray(Image.fromarray(small).resize((W, H), Image.BICUBIC))
        total += big * 0.55 ** o
        weight += 0.55 ** o
    return total / weight


y, x = np.mgrid[0:H, 0:W]
for index in range(3):
    rng = np.random.default_rng(40 + index)
    body = np.zeros((H, W))
    for _ in range(17):
        cx, cy = W * (0.5 + 0.27 * rng.normal() * 0.8), H * (0.56 + 0.11 * rng.normal())
        r = H * rng.uniform(0.13, 0.27)
        body = np.maximum(body, np.clip(1 - np.hypot((x - cx) / 1.25, y - cy) / r, 0, 1) ** 0.75)
    n = noise(rng)
    edge = np.clip(1 - np.maximum(np.abs(x / W - 0.5) * 2, np.abs(y / H - 0.5) * 2) ** 4, 0, 1)
    alpha = np.clip((body * 1.35 + (n - 0.5) * 1.5 - 0.28) * 1.5, 0, 1) * edge
    light = np.clip(0.9 + 0.16 * (1 - y / H) + (n - 0.5) * 0.42, 0, 1)
    rgb = np.stack([light * 0.985, light * 0.995, np.clip(light + 0.03, 0, 1)], -1)
    image = Image.fromarray((np.dstack([rgb, alpha]) * 255).astype(np.uint8), 'RGBA').filter(ImageFilter.GaussianBlur(1.4))
    image.save(os.path.join(out, f'{index}.webp'), quality=58, method=6)
    print(index, os.path.getsize(os.path.join(out, f'{index}.webp')) // 1024, 'Ko')
