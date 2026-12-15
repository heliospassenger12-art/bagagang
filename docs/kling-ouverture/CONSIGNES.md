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

> Keep the exact same four characters, art style, colors, clothes, backpacks and cream background as the first
> frame: flat 2D hand-drawn illustration with soft paper grain, no redesign of any character.
> The coral suitcase on the right suddenly pops open its lid and starts spinning, creating a powerful swirling
> whirlwind vortex of cream wind and dotted swirl lines. The four travelers are pulled off their feet one after
> another, laughing, the map flying away, spinning in a fast spiral around the suitcase and getting sucked inside
> it, shrinking as they go in. The palm tree and the teal suitcase wobble in the wind. The coral suitcase slams shut,
> bounces once, then blasts off upward like a small airplane, leaving a thick puffy white smoke trail that swirls and
> gathers into one big fluffy white cloud in the center, matching the last frame exactly.
> Very dynamic, snappy, joyful cartoon motion, squash and stretch, fast pacing, smooth camera, no extra characters,
> no text other than the last frame.

Mode de consigne conseillé : `precision` (Kling suit la consigne au plus près). Si le brouillon ne garde pas les
personnages à l'identique, refaire avec le mode `director`.

## Étapes après la recharge

1. Un brouillon en 480p (3 crédits) pour valider le mouvement et vérifier que les personnages sont identiques.
2. Si le brouillon vous plaît, sa version finale en 1080p, à partir du même brouillon. Sinon, une nouvelle tentative
   avec la consigne ajustée.
3. Dans l'app : la vidéo accélérée à 2 s, sans son, jouée par-dessus l'app au premier affichage (`expo-video`, déjà
   inclus dans Expo Go). Un toucher la passe. Avec « Réduire les animations », on montre directement l'image
   d'arrivée. Si la vidéo ne se charge pas, l'animation dessinée actuelle reste en secours.
4. Le fond de l'écran de démarrage natif passe en crème (`#FFF3E7`) pour que le passage vers la vidéo ne se voie pas.
