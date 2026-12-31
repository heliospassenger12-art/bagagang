# Ouverture BagaGang en vidéo (Kling 4.5) — prêt à lancer après la recharge Higgsfield

## Réglages

| Réglage | Valeur |
| --- | --- |
| Modèle | Kling 4.5 Preview (`kling_4_5_preview`) |
| Durée | 3 s (le minimum du modèle) ; accélérée à 2 s dans l'app |
| Format | 9:16 (vertical, écran de téléphone) |
| Qualité | 1080p |
| Image de départ | `depart.png` : l'illustration d'accueil |
| Image d'arrivée | `arrivee.png` : le nuage avec « BagaGang » |
| Coût | 7,5 crédits par essai (3 crédits pour un brouillon en 480p) |

Le nom « BagaGang » est donné par l'image d'arrivée : les modèles vidéo écrivent mal les lettres quand on le leur
demande dans le texte. Ainsi le nom final est net et exact.

## Consigne (prompt)

Directive validée : les personnages doivent être **exactement ceux de l'image de départ** (même dessin, mêmes
vêtements, mêmes sacs), aspirés par la valise corail **dans un tourbillon**. Animation catchy, fun et dynamique.

Prompt final, prêt à lancer (à copier tel quel) :

> STYLE LOCK: keep the exact same four characters as the first frame, pixel-faithful: same faces, hair, skin
> tones, clothes, backpacks, shoes and proportions; same flat 2D hand-drawn illustration style with soft paper grain,
> same muted teal, coral, sand and navy palette, same warm cream background. Do not redesign, add or remove anyone.
>
> 0.0s: the four friends look up from the map, surprised and excited. The coral suitcase on the right pops its lid
> open with a bouncy squash and starts spinning on its wheels.
> 0.5s: a playful swirling whirlwind bursts out of it: spiral wind ribbons in cream and teal, dotted swirl lines like
> the paper plane trail, a few leaves from the palm tree.
> 0.8s: the travelers are lifted off their feet one after another, laughing, arms up, the map flapping away; they
> spin in a fast tight spiral around the suitcase, stretching and shrinking, and get sucked inside one by one with a
> little pop. The palm tree and the teal suitcase wobble in the wind.
> 1.9s: the coral suitcase slams shut, squashes, hops once, then blasts off upward like a small airplane, leaving a
> thick puffy white smoke trail.
> 2.4s: the smoke trail curls and gathers into one big fluffy white cloud in the center, landing exactly on the last
> frame.
>
> Motion: snappy, bouncy, joyful cartoon animation with strong squash and stretch and clear arcs, fast pacing, smooth
> locked camera, no camera shake, no motion blur smear, no extra text, no logos, no new characters.

Mode de consigne conseillé : `precision` (Kling suit la consigne au plus près). Si le brouillon ne garde pas les
personnages à l'identique, refaire avec le mode `director`.

## Paramètres exacts au lancement

`model: kling_4_5_preview`, `duration: 3`, `aspect_ratio: 9:16`, `prompt_mode: precision`,
`medias: depart.png (start_image), arrivee.png (end_image)`, brouillon : `draft: true`, `resolution: 480p`.
Version finale : `draft_job_id` = le brouillon validé, `resolution: 1080p`.

## Étapes après la recharge

1. Un brouillon en 480p (3 crédits) pour valider le mouvement et vérifier que les personnages sont identiques.
2. Si le brouillon vous plaît, sa version finale en 1080p, à partir du même brouillon. Sinon, une nouvelle tentative
   avec la consigne ajustée.
3. Dans l'app : la vidéo accélérée à 2 s, sans son, jouée par-dessus l'app au premier affichage (`expo-video`, déjà
   inclus dans Expo Go). Un toucher la passe. Avec « Réduire les animations », on montre directement l'image
   d'arrivée. Si la vidéo ne se charge pas, l'animation dessinée actuelle reste en secours.
4. Le fond de l'écran de démarrage natif passe en crème (`#FFF3E7`) pour que le passage vers la vidéo ne se voie pas.

## Le même film en image animée (site)

L'iPhone en économie d'énergie refuse la vidéo : le site (`scripts/web-app/ouverture.js`) montre alors `assets/videos/ouverture.webp`. À refaire à CHAQUE
changement de `ouverture.mp4`, sinon une ancienne ouverture réapparaît :

`ffmpeg -y -i assets/videos/ouverture.mp4 -vf "fps=25" -c:v libwebp_anim -quality 62 -compression_level 6 -loop 1 assets/videos/ouverture.webp`
