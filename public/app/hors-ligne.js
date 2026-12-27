// Une fois l'app ouverte, garde une copie de ses fichiers pour l'ouvrir sans réseau (voir `scripts/web-app/sw.js`).
(function () {
  if (!('serviceWorker' in navigator)) return;
  const root = document.currentScript.src.replace(/app\/hors-ligne\.js.*$/, '');
  window.addEventListener('load', function () {
    setTimeout(function () {
      navigator.serviceWorker
        .register(root + 'sw.js')
        .then(function () {
          return navigator.serviceWorker.ready;
        })
        .then(function (registration) {
          const saving = navigator.connection && navigator.connection.saveData;
          const seen = performance.getEntriesByType('resource').map(function (entry) {
            return new URL(entry.name).pathname;
          });
          if (!saving && registration.active) registration.active.postMessage({ seen: seen });
        })
        .catch(function () {});
    }, 4000);
  });
})();
