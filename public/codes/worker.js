// Lecteur de codes-barres de BagaGang (version web) : reçoit une image, renvoie les codes trouvés.
/* global importScripts, ZXingWASM */
importScripts('zxing.js');

const base = self.location.href.replace(/[^/]*$/, '');
const ready = ZXingWASM.prepareZXingModule({
  overrides: { locateFile: (path) => (path.endsWith('.wasm') ? `${base}zxing_reader.wasm` : base + path) },
  fireImmediately: true,
});

self.onmessage = async (event) => {
  const { id, image, formats } = event.data;
  try {
    await ready;
    const found = await ZXingWASM.readBarcodes(image, { formats, tryHarder: true, maxNumberOfSymbols: 4 });
    self.postMessage({ id, codes: found.filter((code) => code.isValid).map((code) => ({ type: code.format, data: code.text })) });
  } catch (error) {
    self.postMessage({ id, error: String(error) });
  }
};
