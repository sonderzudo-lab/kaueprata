// home: abas no lugar, video que abre dentro do trabalho e a atividade do github
(() => {
  const pt = document.documentElement.lang.toLowerCase().startsWith('pt');
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

  // abas: sem js tudo aparece empilhado; com js uma aba por vez, ligada ao #hash
  const tabs = $$('[data-tab]');
  const panels = $$('.h-panel');
  if (tabs.length && panels.length) {
    document.body.classList.add('js-tabs');
    const show = (id, focus) => {
      if (!panels.some((p) => p.id === id)) id = panels[0].id;
      tabs.forEach((t) => {
        const on = t.dataset.tab === id;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
      });
      panels.forEach((p) => { p.hidden = p.id !== id; });
      if (focus) tabs.find((t) => t.dataset.tab === id)?.focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', (e) => {
        e.preventDefault();
        history.replaceState(null, '', '#' + t.dataset.tab);
        show(t.dataset.tab);
      });
      t.addEventListener('keydown', (e) => {
        const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!step) return;
        e.preventDefault();
        const next = tabs[(i + step + tabs.length) % tabs.length];
        history.replaceState(null, '', '#' + next.dataset.tab);
        show(next.dataset.tab, true);
      });
    });
    window.addEventListener('hashchange', () => show(location.hash.slice(1)));
    show(location.hash.slice(1));
  }

  // video de cada trabalho: abre embaixo da linha, so um por vez
  const label = { open: pt ? '▶ vídeo' : '▶ video', close: pt ? 'fechar vídeo' : 'close video' };
  const toggles = $$('[data-video]');
  const setOpen = (fig, open) => {
    fig.hidden = !open;
    const v = fig.querySelector('video');
    toggles.filter((b) => b.dataset.video === fig.id).forEach((b) => {
      b.setAttribute('aria-expanded', String(open));
      if (b.classList.contains('h-play')) b.textContent = open ? label.close : label.open;
    });
    if (open) { const p = v.play(); if (p && p.catch) p.catch(() => {}); } else v.pause();
  };
  toggles.forEach((b) => b.addEventListener('click', () => {
    const fig = document.getElementById(b.dataset.video);
    if (!fig) return;
    const open = fig.hidden;
    $$('.h-work .case-shot').forEach((f) => { if (f !== fig && !f.hidden) setOpen(f, false); });
    setOpen(fig, open);
  }));

  // atividade publica no github, 90 dias
  const heat = document.querySelector('[data-heat]');
  const foot = document.querySelector('[data-heat-foot]');
  if (!heat) return;
  for (let i = 0; i < 90; i++) heat.appendChild(document.createElement('span'));
  const level = (n) => (n <= 0 ? 0 : n <= 2 ? 1 : n <= 5 ? 2 : n <= 9 ? 3 : 4);
  const ago = (iso) => {
    const rtf = new Intl.RelativeTimeFormat(pt ? 'pt-BR' : 'en', { numeric: 'auto' });
    const s = (new Date(iso) - Date.now()) / 1000;
    const units = [['day', 86400], ['hour', 3600], ['minute', 60]];
    for (const [u, sec] of units) if (Math.abs(s) >= sec) return rtf.format(Math.round(s / sec), u);
    return pt ? 'agora' : 'just now';
  };
  fetch('/api/github', { headers: { accept: 'application/json' } })
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((d) => {
      const days = Array.isArray(d.days) ? d.days.slice(-90) : [];
      const cells = heat.children;
      const off = 90 - days.length;
      days.forEach((n, i) => { cells[off + i].dataset.l = String(level(n)); });
      heat.setAttribute('aria-label', pt
        ? `${d.total || 0} contribuições públicas nos últimos 90 dias`
        : `${d.total || 0} public contributions in the last 90 days`);
      if (foot) {
        foot.textContent = d.last && d.last.at
          ? (pt ? `último commit público: ${d.last.repo} · ${ago(d.last.at)}` : `last public commit: ${d.last.repo} · ${ago(d.last.at)}`)
          : (pt ? `${d.total || 0} contribuições nos últimos 90 dias` : `${d.total || 0} contributions in the last 90 days`);
      }
    })
    .catch(() => {
      if (foot) foot.textContent = pt ? 'atividade indisponível agora' : 'activity unavailable right now';
    });
})();
