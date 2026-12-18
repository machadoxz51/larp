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
  const themes = ['amen','void','rose'];
  let previous = '';
  try { previous = sessionStorage.getItem('machadoxz.scene') || ''; } catch {}
  const choices = themes.filter(t => t !== previous);
  const theme = choices[Math.floor(Math.random() * choices.length)];
  try { sessionStorage.setItem('machadoxz.scene', theme); } catch {}
  const suffix = portrait ? '-portrait' : '';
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
