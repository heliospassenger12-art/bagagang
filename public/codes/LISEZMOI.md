# Lecteur de codes-barres dans une image (version web)

Copies exactes, sans modification, du paquet npm zxing-wasm 3.1.9 (MIT) :

- `zxing.js` : `dist/iife/reader/index.js`
- `zxing_reader.wasm` : `dist/reader/zxing_reader.wasm`

`worker.js` est écrit pour BagaGang : il lance le lecteur à part, avec le fichier hébergé ici (par défaut,
la bibliothèque irait le chercher sur un autre site). Utilisé par `src/services/imageBarcode.web.ts`.
Les images sont lues dans le navigateur et ne sont envoyées nulle part.
