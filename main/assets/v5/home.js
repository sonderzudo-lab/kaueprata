// home: abas com movimento, video que abre dentro do trabalho, brilho nos cards
(() => {
  const pt = document.documentElement.lang.toLowerCase().startsWith('pt');
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const soft = 'cubic-bezier(.16,1,.3,1)';
  const items = (panel) => $$('.h-work, .h-more, .h-sv li, .h-services > :not(ul), .h-about > *', panel);

  // abas: sem js tudo aparece empilhado; com js uma aba por vez, ligada ao #hash
  const nav = document.querySelector('.h-tabs');
  const tabs = $$('[data-tab]');
  const panels = $$('.h-panel');
  if (nav && tabs.length && panels.length) {
    document.body.classList.add('js-tabs');
    const ink = document.createElement('span');
    ink.className = 'h-ink';
    ink.setAttribute('aria-hidden', 'true');
    nav.prepend(ink);
    let current = null;
    let busy = null;

    const show = (id, opts = {}) => {
      if (!panels.some((p) => p.id === id)) id = panels[0].id;
      const idx = tabs.findIndex((t) => t.dataset.tab === id);
      tabs.forEach((t, i) => {
        const on = i === idx;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
      });
      ink.style.setProperty('--i', idx);
      if (opts.focus) tabs[idx].focus();
      const next = panels.find((p) => p.id === id);
      const prev = current;
      current = next;
      if (prev === next) return;
      if (prev) $$('video', prev).forEach(v => v.pause());
      if (!prev || reduce || !opts.animate) {
        panels.forEach((p) => { p.hidden = p !== next; });
        return;
      }
      // a aba velha sai para um lado e a nova entra em cascata do outro
      const dir = panels.indexOf(next) > panels.indexOf(prev) ? 1 : -1;
      if (busy) busy.finish();
      busy = prev.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-dir * 18}px)` }],
        { duration: 160, easing: 'ease-in' });
      busy.onfinish = () => {
        busy = null;
        panels.forEach((p) => { p.hidden = p !== next; });
        if (current !== next) return;
        items(next).slice(0, 10).forEach((el, i) => el.animate([
          { opacity: 0, transform: `translate(${dir * 34}px, 10px)`, filter: 'blur(6px)' },
          { opacity: 1, transform: 'none', filter: 'blur(0)' },
        ], { duration: 620, delay: i * 60, easing: soft, fill: 'backwards' }));
      };
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', (e) => {
        e.preventDefault();
        history.replaceState(null, '', '#' + t.dataset.tab);
        show(t.dataset.tab, { animate: true });
      });
      t.addEventListener('keydown', (e) => {
        const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!step) return;
        e.preventDefault();
        const next = tabs[(i + step + tabs.length) % tabs.length];
        history.replaceState(null, '', '#' + next.dataset.tab);
        show(next.dataset.tab, { focus: true, animate: true });
      });
    });
    window.addEventListener('hashchange', () => show(location.hash.slice(1), { animate: true }));
    show(location.hash.slice(1));
  }

  // video de cada trabalho: abre deslizando embaixo da linha, so um por vez
  const label = { open: pt ? '▶ vídeo' : '▶ video', close: pt ? 'fechar vídeo' : 'close video' };
  const toggles = $$('[data-video]');
  const setOpen = (fig, open) => {
    const v = fig.querySelector('video');
    toggles.filter((b) => b.dataset.video === fig.id).forEach((b) => {
      b.setAttribute('aria-expanded', String(open));
      if (b.classList.contains('h-play')) b.textContent = open ? label.close : label.open;
    });
    if (open) {
      fig.hidden = false;
      const p = v.play(); if (p && p.catch) p.catch(() => {});
      if (!reduce) {
        const h = fig.offsetHeight;
        fig.animate([{ height: '0px', opacity: 0, marginTop: '0px' }, { height: h + 'px', opacity: 1, marginTop: '12px' }],
          { duration: 520, easing: soft }).onfinish = () => {
          const r = fig.getBoundingClientRect();
          if (r.bottom > innerHeight) fig.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        };
      }
    } else {
      v.pause();
      if (reduce) { fig.hidden = true; return; }
      const h = fig.offsetHeight;
      fig.style.overflow = 'hidden';
      fig.animate([{ height: h + 'px', opacity: 1, marginTop: '12px' }, { height: '0px', opacity: 0, marginTop: '0px' }],
        { duration: 340, easing: 'cubic-bezier(.4,0,.2,1)' }).onfinish = () => { fig.hidden = true; fig.style.overflow = ''; };
    }
  };
  toggles.forEach((b) => b.addEventListener('click', () => {
    const fig = document.getElementById(b.dataset.video);
    if (!fig) return;
    const open = fig.hidden;
    $$('.h-work .case-shot').forEach((f) => { if (f !== fig && !f.hidden) setOpen(f, false); });
    setOpen(fig, open);
  }));

  if (reduce) return;

  // o que esta abaixo do hero sobe quando entra na tela
  const rv = $$('.h-tabs, .h-lab, .h-foot, .h-legal');
  const firstPanel = panels.find((p) => !p.hidden);
  if (firstPanel) rv.push(...items(firstPanel).slice(0, 6));
  rv.forEach((el) => el.classList.add('rv'));
  const io = new IntersectionObserver((list) => list.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('is-in');
    io.unobserve(e.target);
  }), { rootMargin: '0px 0px -8% 0px' });
  rv.forEach((el, i) => { el.style.setProperty('--d', (i % 6) * 70 + 'ms'); io.observe(el); });

  if (!fine) return;

  // brilho que segue o mouse nos cards
  $$('.h-work, .h-services, .h-about, .h-lab').forEach((el) => {
    el.classList.add('glow');
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', e.clientX - r.left + 'px');
      el.style.setProperty('--my', e.clientY - r.top + 'px');
    });
  });

  // botoes do hero puxados de leve pelo cursor
  $$('.hx-actions .h-btn').forEach((b) => {
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) * 0.22;
      const y = (e.clientY - r.top - r.height / 2) * 0.35;
      b.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    });
    b.addEventListener('pointerleave', () => { b.style.transform = ''; });
  });
})();
