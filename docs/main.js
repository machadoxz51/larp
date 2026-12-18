(() => {
  'use strict';
  const intro = document.getElementById('intro');
  const video = document.getElementById('introVideo');
  const background = document.getElementById('background');
  let revealed = false;
  let startTimer;
  let endTimer;
  let backgroundLoaded = false;
  const portrait = window.matchMedia('(orientation: portrait)').matches;
  // Calendar-day alternation, identical for visitors in every time zone.
  const dateParts = new Intl.DateTimeFormat('en-CA', {timeZone:'America/Fortaleza',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
  const get = name => Number(dateParts.find(p => p.type === name).value);
  const day = Math.round(Date.UTC(get('year'),get('month')-1,get('day'))/86400000);
  const cycle = ((day - Math.round(Date.UTC(2026,11,18)/86400000)) % 3 + 3) % 3;
  const suffix = portrait ? '-portrait' : '';
  const theme = ['amen','void','rose'][cycle];
  const poster = `./${theme}-poster${suffix}.webp?v=9`;
  document.body.dataset.scene = theme;
  background.poster = poster;
  background.parentElement.style.backgroundImage = `url('${poster}')`;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function prepareBackground() {
    if (backgroundLoaded || reduce) return;
    backgroundLoaded = true;
    background.src = `./${theme}-loop${suffix}.mp4?v=9`;
    background.defaultPlaybackRate = background.playbackRate = theme === 'rose' ? .55 : 1;
    background.play().catch(() => {
      // Poster permanece visível se o navegador bloquear o vídeo.
      background.removeAttribute('src');
      background.load();
    });
  }

  function reveal() {
    if (revealed) return;
    revealed = true;
    clearTimeout(startTimer);
    clearTimeout(endTimer);
    video.pause();
    prepareBackground();
    document.body.classList.add('ready');
    intro.classList.add('leaving');
    setTimeout(() => {
      intro.remove();
      video.removeAttribute('src');
      video.load();
    }, 600);
  }

  if (reduce) {
    reveal();
    return;
  }

  video.src = `./${theme==='void'?'intro':theme+'-intro'}${suffix}.mp4?v=9`;
  video.defaultPlaybackRate = video.playbackRate = theme === 'rose' ? .80 : 1;
  video.muted = true;
  video.defaultMuted = true;
  video.addEventListener('playing', () => clearTimeout(startTimer), { once: true });
  video.addEventListener('ended', reveal, { once: true });
  video.addEventListener('error', reveal, { once: true });
  video.addEventListener('timeupdate', () => {
    if (video.currentTime >= 5.8) prepareBackground();
  });
  startTimer = setTimeout(reveal, 6000);
  endTimer = setTimeout(reveal, 18000);
  video.play().catch(reveal);
})();
