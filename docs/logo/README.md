# Le logo

« BagaGang » écrit en Fredoka, à nos couleurs (Lagon, Soleil, Corail), sur fond crème. Choix du propriétaire (28/12) : simple, rien
d'autre que le nom ; une valise avec un visage ou des lunettes a été refusée, ne pas y revenir.

- Le nom est sur deux lignes (« Baga » / « Gang ») : sur une seule, il ne se lirait plus en petit.
- Changer partout d'un coup : `python3 -I docs/logo/installer.py`. Il fait aussi `scripts/web-app/logo.svg`, le même logo en tracés, écrit dans
  la page du site : il s'affiche tout de suite, avant l'app.
- Après un changement, augmenter `?v=` de `icone-180.png` dans `scripts/web-app.mjs` : l'iPhone garde longtemps l'ancienne icône.
- L'image montrée quand on envoie le lien du site (`public/app/partage.jpg`) : `python3 -I docs/logo/partage.py`, puis augmenter son `?v=` au même endroit.
