# Vidéo d'ouverture, deuxième version — scénario (rien n'est fabriqué)

Attend le choix de la typographie (`?typo=a|b|c|d`, `src/ui/typeface.ts`). Même place et mêmes règles que la première : 2 s à l'écran,
muette, un toucher la passe, l'animation dessinée en secours (voir `CONSIGNES.md`).

| Temps | Image | Mouvement |
| --- | --- | --- |
| 0,0 s | Fond crème, la pochette BagaGang fermée, au centre | Elle tremble, l'avion en papier découpe le haut |
| 0,4 s | La pochette s'ouvre | L'avion de ligne en sort le premier, face à nous, et passe au ras de l'écran |
| 0,8 s | Mer de nuages au soleil levant | Le train, le bateau, la voiture et le bus se croisent, un par temps fort, chacun signé « BagaGang » |
| 1,4 s | Le gang sur l'aile de l'avion | L'avion en papier trace sa boucle autour d'eux |
| 1,7 s | Un seul nuage blanc | Les lettres « BagaGang » arrivent une par une, avec rebond, dans la police choisie |
| 2,0 s | Le logo, net, sur crème | Il file à sa place, en haut de l'accueil |

## Comment la faire

- **Les lettres ne viennent jamais du modèle vidéo**, qui les écrit mal. Sur les véhicules : nos modèles 3D portent déjà le nom.
  À la fin : le logo est dessiné par l'app dans la vraie police, par-dessus la vidéo.
- Véhicules, nuages et lumière : filmés dans notre propre vue 3D (gratuit, et identique à ce que l'on voit dans l'app).
- Les voyageurs : animés par Higgsfield à partir de nos illustrations (images de départ et d'arrivée imposées), un brouillon d'abord.
- Coût estimé avec `estimate_video_cost` et annoncé AVANT de lancer.
