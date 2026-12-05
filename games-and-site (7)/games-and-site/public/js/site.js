(function () {
  const stage = document.getElementById('gameStage');
  const frame = document.getElementById('gameFrame');
  const stageTitle = document.getElementById('stageTitle');
  const stageBack = document.getElementById('stageBack');

  const GAMES = {
    numberpath: {
      url: 'number-path/',
      title: 'ԹՎԵՐԻ ՈՒՂԻ'
    },
    fluffy: {
      url: 'fluffy/',
      title: 'FLUFFY SHAPES'
    },
    spacefighter: {
      url: 'space-fighter/',
      title: '🚀 SPACE FIGHTER'
    },
    neontoxic: {
      url: 'neon-toxic/',
      title: 'NEON TOXIC BREAKER'
    },
    diamondsort: {
      url: 'diamond-sort/',
      title: '💎 DIAMOND COLORING'
    }
  };

  function openGame(id) {
    const g = GAMES[id];
    if (!g || !stage || !frame) return;
    stageTitle.textContent = g.title;
    frame.src = g.url;
    stage.classList.remove('hidden');
    stage.setAttribute('aria-hidden', 'false');
    document.body.classList.add('playing');
  }

  function closeGame() {
    if (!stage || !frame) return;
    stage.classList.add('hidden');
    stage.setAttribute('aria-hidden', 'true');
    frame.src = 'about:blank';
    document.body.classList.remove('playing');
  }

  document.querySelectorAll('[data-open]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      openGame(btn.getAttribute('data-open'));
    });
  });

  if (stageBack) {
    stageBack.addEventListener('click', closeGame);
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && document.body.classList.contains('playing')) {
      closeGame();
    }
  });
})();
