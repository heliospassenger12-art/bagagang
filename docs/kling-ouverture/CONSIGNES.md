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

> Flat 2D hand-drawn illustration style with soft paper grain, warm cream background, exactly matching the first
> frame. The four young travelers stop looking at the map, look at each other with excited smiles, then one after
> another they hop playfully into the big coral suitcase, which shrinks them as they dive in. The coral suitcase
> zips itself shut, wobbles, then blasts off upward like a small airplane, leaving a thick puffy white smoke trail
> behind it. The smoke trail swirls and gathers into one big fluffy white cloud in the center of the frame, while the
> suitcase disappears in the sky. The cloud settles and the wordmark appears inside it, exactly as in the last frame.
> Smooth, snappy, joyful cartoon motion, fast pacing, no camera shake, no extra characters, no extra text.

## Étapes après la recharge

1. Un brouillon en 480p (3 crédits) pour valider le mouvement avec vous.
2. Si le brouillon vous plaît, sa version finale en 1080p, à partir du même brouillon. Sinon, une nouvelle tentative
   avec la consigne ajustée.
3. Dans l'app : la vidéo accélérée à 2 s, sans son, jouée par-dessus l'app au premier affichage (`expo-video`, déjà
   inclus dans Expo Go). Un toucher la passe. Avec « Réduire les animations », on montre directement l'image
   d'arrivée. Si la vidéo ne se charge pas, l'animation dessinée actuelle reste en secours.
4. Le fond de l'écran de démarrage natif passe en crème (`#FFF3E7`) pour que le passage vers la vidéo ne se voie pas.
