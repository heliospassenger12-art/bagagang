# Lecteur de texte des images (version web)

Copies exactes, sans modification (sauf la ligne `sourceMappingURL` retirée), des paquets npm :

- `tesseract.min.js`, `worker.min.js` : tesseract.js 7.0.0 (Apache 2.0)
- `tesseract-core-simd-lstm.wasm.js` : tesseract.js-core 7.0.0 (Apache 2.0)
- `fra.traineddata.gz` : @tesseract.js-data/fra 1.0.0, dossier `4.0.0_best_int` (MIT)

Utilisé par `src/services/imageText.web.ts`. Les images sont lues dans le navigateur et ne sont envoyées nulle part.
