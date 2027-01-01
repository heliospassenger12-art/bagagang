/**
 * L'ouverture du site, avant même que l'app soit arrivée. Le logo est déjà écrit dans la page ; ici, le film de 3 secondes prend sa place
 * pendant que l'app se télécharge. L'app prévient quand son premier écran est là (`src/features/launch/pageCover.web.ts`) : le film finit,
 * puis tout s'efface. S'il finit avant elle, sa dernière image (« BagaGang » dans le nuage) attend.
 *
 * Posé par `scripts/web-app.mjs`, qui écrit FILM (ses deux adresses) et donne au fichier un nom tiré de son contenu.
 */
/* global FILM */
(function () {
  /** L'app est prête mais le film n'a pas démarré : on n'attend pas plus. */
  const START_LIMIT = 3000;
  /** Quoi qu'il arrive, le film ne retient jamais plus longtemps une app prête. */
  const HARD_LIMIT = 6000;
  /** Le premier écran a son texte : sa police et ses images ont encore une seconde pour arriver, il apparaît alors tout entier. */
  const DRESS_LIMIT = 1000;
  const IMAGE_MS = 2980;
  const EXIT_MS = 260;

  const cover = document.getElementById('ouverture');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { search } = window.location;
  // `?launch=0` saute le film ; un navigateur piloté par un programme ne le joue qu'avec `?launch=1`.
  const wanted = !calm && (search.includes('launch=1') || (!search.includes('launch=0') && !navigator.webdriver));
  const since = performance.now();

  let film = null;
  let playing = false;
  let over = !wanted;
  let readyAt = 0;
  let state = 'here';
  const waiting = [];

  /** Le réseau a coupé avant la fin du tout premier téléchargement : on le dit, et un toucher (ou son retour) recommence. */
  let cut = false;
  window.addEventListener(
    'error',
    ({ target }) => {
      if (cut || state !== 'here' || !(target instanceof HTMLScriptElement)) return;
      cut = true;
      const words = cover.querySelector('p');
      words.textContent = 'La connexion a coupé. Touchez l’écran pour réessayer.';
      words.style.visibility = 'visible';
      words.setAttribute('role', 'alert');
      const again = () => window.location.reload();
      cover.addEventListener('click', again);
      window.addEventListener('online', again);
    },
    true,
  );

  function dressed() {
    if (document.fonts.status === 'loading') return false;
    return [...document.querySelectorAll('#root img')].every((image) => {
      const { width, top, bottom } = image.getBoundingClientRect();
      return image.complete || width < 2 || bottom < 0 || top > window.innerHeight;
    });
  }

  function leave() {
    if (!over || !readyAt || state !== 'here') return;
    if ((playing || calm) && !dressed() && performance.now() - readyAt < DRESS_LIMIT) {
      setTimeout(leave, 50);
      return;
    }
    state = 'leaving';
    const end = () => {
      state = 'gone';
      cover.remove();
      for (const done of waiting.splice(0)) done();
    };
    if (!playing) {
      end();
      return;
    }
    cover.style.pointerEvents = 'none';
    cover.style.opacity = '0';
    setTimeout(end, EXIT_MS);
  }

  function finish() {
    over = true;
    leave();
  }

  function begin(limit) {
    if (playing) return;
    playing = true;
    film.style.opacity = '1';
    setTimeout(finish, limit);
  }

  /** Le même film en image animée : l'iPhone en économie d'énergie refuse toute vidéo qui part seule, jamais une image. */
  function still() {
    if (state !== 'here' || film instanceof HTMLImageElement) return;
    const image = new Image();
    image.alt = '';
    image.className = 'ouverture-film';
    image.dataset.testid = 'launch-film';
    image.onload = () => begin(IMAGE_MS);
    image.onerror = finish;
    image.src = FILM.image;
    film.replaceWith(image);
    film = image;
  }

  function hurry() {
    if (playing || over) return;
    // Déjà venu : l'image est gardée sur le téléphone, elle part tout de suite. Sinon elle pèserait plus que l'attente.
    if (film instanceof HTMLVideoElement && navigator.serviceWorker?.controller) {
      still();
      setTimeout(hurry, START_LIMIT);
    } else finish();
  }

  window.bagagangOuverture = {
    /** L'app a un écran à montrer. `done` est appelé une fois la place libre. */
    ready(done) {
      if (state === 'gone') {
        done();
        return;
      }
      waiting.push(done);
      if (readyAt) return;
      readyAt = performance.now();
      leave();
      if (!over && !playing) setTimeout(hurry, Math.max(0, START_LIMIT - (readyAt - since)));
    },
  };

  if (!wanted) return;
  const video = document.createElement('video');
  // Safari ne lance une vidéo tout seul que si elle est muette et « dans la page » DÈS sa création.
  video.muted = true;
  video.defaultMuted = true;
  for (const name of ['muted', 'autoplay', 'playsinline', 'webkit-playsinline', 'disablepictureinpicture']) video.setAttribute(name, '');
  video.preload = 'auto';
  video.className = 'ouverture-film';
  video.dataset.testid = 'launch-video';
  video.onplaying = () => begin(HARD_LIMIT);
  video.onended = finish;
  video.onerror = still;
  video.src = FILM.video;
  film = video;
  // Un toucher passe le film (dès que l'app est là).
  cover.addEventListener('click', finish);
  cover.append(video);
  video.play()?.catch(() => {
    if (!playing) still();
  });
})();
