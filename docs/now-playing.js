(() => {
  'use strict';
  const panel = document.getElementById('nowPlaying');
  if (!panel) return;
  const endpoint = 'https://machadoxz.nobleplover16.chatgpt.site/api/spotify/now';
  let previous = '', pending = false;
  function element(tag, className, text) {
    const n = document.createElement(tag);
    if (className) n.className = className;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function trustedUrl(value, origin, prefix) {
    try {
      const url = new URL(value);
      return url.origin === origin && url.pathname.startsWith(prefix)
        && !url.username && !url.password ? url.href : '';
    } catch { return ''; }
  }
  function render(data) {
    const url = trustedUrl(data?.url, 'https://open.spotify.com', '/track/');
    const playing = data?.status === 'playing' && url && typeof data.title === 'string';
    const cover = trustedUrl(data?.cover, 'https://i.scdn.co', '/image/');
    const title = playing ? data.title : '';
    const artist = playing && typeof data.artist === 'string' ? data.artist : '';
    const key = JSON.stringify([!!playing, url, cover, title, artist]);
    if (key === previous) return;
    previous = key;
    panel.replaceChildren();
    panel.hidden = !playing;
    if (!playing) return;
    const a = element('a', 'now-track');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    if (cover) {
      const img = element('img');
      img.src = cover;
      img.alt = '';
      a.append(img);
    }
    const info = element('span', 'now-track-text');
    info.append(element('strong', '', title), element('small', '', artist));
    a.append(info);
    panel.append(a);
  }
  async function refresh() {
    if (pending) return;
    pending = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const res = await fetch(endpoint, { cache: 'no-store', credentials: 'omit', signal: controller.signal });
      if (!res.ok) throw new Error('Spotify indisponível');
      render(await res.json());
    } catch {
      render({ status: 'unavailable' });
    } finally {
      clearTimeout(timeout);
      pending = false;
    }
  }
  refresh();
  setInterval(() => { if (!document.hidden) refresh(); }, 18000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
})();
