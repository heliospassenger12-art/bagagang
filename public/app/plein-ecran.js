// Ouvert depuis l'écran d'accueil : la page va jusqu'en bas de l'écran, et l'app garde elle-même ses marges
// (`useSafeInsets`). Dans Safari, rien ne change.
(function () {
  var installed = window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
  var viewport = document.querySelector('meta[name="viewport"]');
  if (installed && viewport) viewport.content += ', viewport-fit=cover';
})();
