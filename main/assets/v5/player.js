// player proprio do site: troca os controles do navegador por botoes no tema do site.
// sem js o video continua com os controles nativos.
(() => {
  'use strict';

  const pt = document.documentElement.lang.toLowerCase().startsWith('pt');
  const L = pt
    ? { play: 'Tocar vídeo', pause: 'Pausar', replay: 'Ver de novo', mute: 'Tirar o som', unmute: 'Ligar o som', full: 'Tela cheia', exit: 'Sair da tela cheia', seek: 'Posição do vídeo', volume: 'Volume' }
    : { play: 'Play video', pause: 'Pause', replay: 'Watch again', mute: 'Mute', unmute: 'Unmute', full: 'Full screen', exit: 'Exit full screen', seek: 'Video position', volume: 'Volume' };

  const svg = (d) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${d}</svg>`;
  const I = {
    play: svg('<path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.4-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z"/>'),
    pause: svg('<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>'),
    replay: svg('<path d="M12 5V2L7 6l5 4V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z"/>'),
    sound: svg('<path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 8.5a4.5 4.5 0 0 1 0 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M18.5 6a8 8 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'),
    muted: svg('<path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 9.5l5 5m0-5l-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'),
    full: svg('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'),
    exit: svg('<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>')
  };

  const fmt = (s) => {
    if (!Number.isFinite(s) || s < 0) s = 0;
    const m = Math.floor(s / 60);
    return `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  };

  const players = [];

  const build = (video) => {
    const box = document.createElement('div');
    box.className = 'kp-player is-fresh';
    video.parentNode.insertBefore(box, video);
    box.appendChild(video);
    video.controls = false;
    video.removeAttribute('controls');

    const big = document.createElement('button');
    big.type = 'button';
    big.className = 'kp-big';

    const bar = document.createElement('div');
    bar.className = 'kp-bar';
    bar.innerHTML =
      '<button type="button" class="kp-btn" data-k="play"></button>' +
      '<span class="kp-time">0:00 / 0:00</span>' +
      `<div class="kp-track" role="slider" tabindex="0" aria-label="${L.seek}" aria-valuemin="0" aria-valuemax="0" aria-valuenow="0">` +
      '<span class="kp-buf"></span><span class="kp-fill"></span><span class="kp-knob"></span></div>' +
      '<div class="kp-vol"><button type="button" class="kp-btn" data-k="mute"></button>' +
      `<input class="kp-vol-range" type="range" min="0" max="1" step="0.05" value="1" aria-label="${L.volume}"></div>` +
      '<button type="button" class="kp-btn" data-k="full"></button>';
    box.append(big, bar);

    const q = (k) => bar.querySelector(`[data-k="${k}"]`);
    const bPlay = q('play'), bMute = q('mute'), bFull = q('full');
    const time = bar.querySelector('.kp-time');
    const track = bar.querySelector('.kp-track');
    const fill = bar.querySelector('.kp-fill');
    const buf = bar.querySelector('.kp-buf');
    const knob = bar.querySelector('.kp-knob');
    // volume: no iphone o volume so muda pelos botoes do aparelho, entao a barra some la
    const vol = bar.querySelector('.kp-vol-range');
    const paintVol = () => {
      const v = video.muted ? 0 : video.volume;
      vol.value = String(v);
      vol.style.setProperty('--v', `${v * 100}%`);
    };
    video.volume = 0.5;
    if (video.volume !== 0.5) vol.hidden = true;
    video.volume = 1;
    vol.addEventListener('input', () => {
      const v = Number(vol.value);
      video.volume = v;
      video.muted = v === 0;
      paintVol();
    });
    video.addEventListener('volumechange', paintVol);
    paintVol();
    const canFull = !!(box.requestFullscreen || video.webkitEnterFullscreen);
    if (!canFull) bFull.hidden = true;

    const set = (btn, icon, label) => { btn.innerHTML = icon; btn.setAttribute('aria-label', label); btn.title = label; };

    const paint = () => {
      const d = Math.round(video.duration || 0), t = Math.min(video.currentTime || 0, d);
      const p = d ? (t / d) * 100 : 0;
      fill.style.width = `${p}%`;
      knob.style.left = `${p}%`;
      time.textContent = `${fmt(t)} / ${fmt(d)}`;
      track.setAttribute('aria-valuemax', String(Math.round(d)));
      track.setAttribute('aria-valuenow', String(Math.round(t)));
      track.setAttribute('aria-valuetext', `${fmt(t)} / ${fmt(d)}`);
      if (d && video.buffered.length) buf.style.width = `${(video.buffered.end(video.buffered.length - 1) / d) * 100}%`;
    };

    const sync = () => {
      const playing = !video.paused && !video.ended;
      box.classList.toggle('is-playing', playing);
      box.classList.toggle('is-ended', video.ended);
      set(bPlay, playing ? I.pause : I.play, playing ? L.pause : L.play);
      set(big, video.ended ? I.replay : I.play, video.ended ? L.replay : L.play);
      set(bMute, video.muted ? I.muted : I.sound, video.muted ? L.unmute : L.mute);
      const isFull = document.fullscreenElement === box;
      set(bFull, isFull ? I.exit : I.full, isFull ? L.exit : L.full);
      if (!playing) wake(false);
    };

    // a barra some sozinha enquanto o video toca e ninguem mexe
    let idle = 0;
    const wake = (autoHide = true) => {
      box.classList.remove('is-idle');
      clearTimeout(idle);
      if (autoHide && !video.paused) idle = setTimeout(() => {
        if (!box.contains(document.activeElement) || document.activeElement === box) box.classList.add('is-idle');
      }, 2200);
    };

    const toggle = () => {
      if (video.paused || video.ended) {
        players.forEach((p) => { if (p !== video && !p.paused) p.pause(); });
        box.classList.remove('is-fresh');
        video.play().catch(() => {});
      } else video.pause();
    };

    const seekTo = (clientX) => {
      const r = track.getBoundingClientRect();
      const k = Math.min(Math.max((clientX - r.left) / r.width, 0), 1);
      if (video.duration) { video.currentTime = k * video.duration; paint(); }
    };

    const fullscreen = () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (box.requestFullscreen) box.requestFullscreen().catch(() => {});
      else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
    };

    big.addEventListener('click', toggle);
    bPlay.addEventListener('click', toggle);
    // no toque, com a barra escondida, o primeiro toque so mostra os controles
    let touch = false;
    box.addEventListener('pointerdown', (e) => { touch = e.pointerType === 'touch'; }, true);
    video.addEventListener('click', () => {
      if (touch && box.classList.contains('is-idle')) wake();
      else toggle();
    });
    video.addEventListener('dblclick', fullscreen);
    bMute.addEventListener('click', () => {
      if (video.muted && video.volume === 0) video.volume = 0.6;
      video.muted = !video.muted;
    });
    bFull.addEventListener('click', fullscreen);

    track.addEventListener('pointerdown', (e) => {
      track.setPointerCapture(e.pointerId);
      track.classList.add('is-drag');
      if (video.preload === 'none') video.preload = 'metadata';
      seekTo(e.clientX);
    });
    track.addEventListener('pointermove', (e) => { if (track.classList.contains('is-drag')) seekTo(e.clientX); });
    const endDrag = () => track.classList.remove('is-drag');
    track.addEventListener('pointerup', endDrag);
    track.addEventListener('pointercancel', endDrag);

    box.tabIndex = -1;
    box.addEventListener('keydown', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const onButton = e.target.tagName === 'BUTTON';
      const k = e.key.toLowerCase();
      if ((k === ' ' && !onButton) || k === 'k') { e.preventDefault(); toggle(); }
      else if (k === 'arrowright' || k === 'arrowleft') {
        e.preventDefault();
        if (video.duration) video.currentTime = Math.min(Math.max(video.currentTime + (k === 'arrowright' ? 5 : -5), 0), video.duration);
      } else if (k === 'home' && e.target === track) { e.preventDefault(); video.currentTime = 0; }
      else if (k === 'end' && e.target === track && video.duration) { e.preventDefault(); video.currentTime = video.duration; }
      else if (k === 'm') video.muted = !video.muted;
      else if (k === 'f') fullscreen();
      else return;
      wake();
    });

    box.addEventListener('pointermove', () => wake());
    box.addEventListener('pointerleave', () => { if (!video.paused) box.classList.add('is-idle'); });
    box.addEventListener('focusin', () => wake());

    ['play', 'pause', 'ended', 'volumechange'].forEach((ev) => video.addEventListener(ev, sync));
    ['timeupdate', 'durationchange', 'loadedmetadata', 'progress', 'seeked'].forEach((ev) => video.addEventListener(ev, paint));
    video.addEventListener('play', () => { box.classList.remove('is-fresh'); wake(); });
    document.addEventListener('fullscreenchange', sync);

    players.push(video);
    sync();
    paint();
  };

  document.querySelectorAll('.case-shot video').forEach(build);
})();
