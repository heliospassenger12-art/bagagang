# Affichage d'un PDF dans l'app (version web)

Le dossier porte le numéro de version : `sw.js` garde ces fichiers sur le téléphone (un billet s'ouvre alors sans réseau),
une nouvelle version doit donc changer d'adresse. En changer = nouveau dossier, `PDF_VERSION` dans
`src/services/pdfPages.web.ts`, puis effacer l'ancien dossier.

Copies exactes, sans modification, du paquet npm pdfjs-dist 6.5.438 (Mozilla, Apache 2.0) :

- `pdf.js` : `legacy/build/pdf.min.mjs` ; `pdf.worker.js` : `legacy/build/pdf.worker.min.mjs`
- `cmaps/`, `iccs/`, `standard_fonts/` (polices de secours : Foxit, Liberation, licences dans le dossier)
- `wasm/` : les seuls lecteurs d'images rangées dans un PDF (JPEG 2000, JBIG2, couleurs)

`lecteur.js` est écrit pour BagaGang. Le lecteur de scripts des PDF (« sandbox ») n'est pas repris : rien de ce qu'un PDF
voudrait lancer ne s'exécute. Les billets sont dessinés dans le navigateur et ne sont envoyés nulle part.
