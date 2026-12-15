// home: abas no lugar e video que abre dentro do trabalho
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
})();

// hero: o sinal percorre o grafo e a cada volta o exemplo troca
(() => {
  const svg = document.querySelector('[data-hx]');
  if (!svg) return;
  const pt = document.documentElement.lang.toLowerCase().startsWith('pt');
  const flows = pt ? [
    [['formulário do site', 'chegou às 09:41'], ['IA avalia', 'nota 87, quente'], ['planilha', 'linha 214 salva'], ['WhatsApp da equipe', 'próximo passo enviado']],
    [['comentário no post', '"tem sem lactose?"'], ['bot responde', 'em 4 segundos'], ['contato salvo', 'marcado: interessado'], ['loja avisada', 'conversa esperando']],
    [['empresa envia docs', '11 arquivos'], ['sistema confere', '2 pendências'], ['cadastro', '5 de 7 completos'], ['equipe avisada', 'pacote .zip pronto']],
  ] : [
    [['website form', 'arrived 09:41'], ['AI scores it', '87, hot lead'], ['spreadsheet', 'row 214 saved'], ['team WhatsApp', 'next step sent']],
    [['post comment', '"any lactose-free?"'], ['bot replies', 'in 4 seconds'], ['contact saved', 'tagged: interested'], ['shop notified', 'chat waiting']],
    [['company sends docs', '11 files'], ['system checks', '2 items missing'], ['record', '5 of 7 complete'], ['team notified', '.zip package ready']],
  ];
  const nodes = Array.from(svg.querySelectorAll('.hx-node'));
  const wires = Array.from(svg.querySelectorAll('.hx-wire'));
  const packets = Array.from(svg.querySelectorAll('.hx-packet'));
  const labels = svg.querySelector('.hx-labels');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  const fill = (f) => nodes.forEach((n, i) => {
    n.querySelector('.hx-t').textContent = f[i][0];
    n.querySelector('.hx-s').textContent = f[i][1];
  });
  fill(flows[0]);
  if (reduce.matches) { nodes.forEach((n) => n.classList.add('is-done')); wires.forEach((w) => w.classList.add('is-on')); return; }

  // so anda quando o hero esta na tela e a aba visivel
  let seen = true;
  new IntersectionObserver((e) => { seen = e[0].isIntersecting; }, { threshold: .15 }).observe(svg);
  const awake = () => new Promise((go) => {
    const check = () => (seen && !document.hidden ? go() : setTimeout(check, 400));
    check();
  });
  const wait = (ms) => new Promise((go) => setTimeout(go, ms));
  const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const travel = (pairs, ms) => new Promise((go) => {
    const t0 = performance.now();
    pairs.forEach(([, p]) => { p.style.opacity = '1'; });
    const step = (now) => {
      const k = Math.min(1, (now - t0) / ms);
      pairs.forEach(([w, p]) => {
        const at = w.getPointAtLength(w.getTotalLength() * ease(k));
        p.setAttribute('cx', at.x); p.setAttribute('cy', at.y);
      });
      if (k < 1) requestAnimationFrame(step);
      else { pairs.forEach(([, p]) => { p.style.opacity = '0'; }); go(); }
    };
    requestAnimationFrame(step);
  });
  const on = (i) => { nodes[i].classList.add('is-on'); };
  const done = (i) => { nodes[i].classList.remove('is-on'); nodes[i].classList.add('is-done'); };

  (async () => {
    await wait(1900); // espera o desenho de entrada
    for (let k = 0; ; k++) {
      await awake();
      on(0); await wait(650); done(0);
      wires[0].classList.add('is-on');
      await travel([[wires[0], packets[0]]], 800);
      on(1); await wait(750); done(1);
      wires[1].classList.add('is-on'); wires[2].classList.add('is-on');
      await travel([[wires[1], packets[1]], [wires[2], packets[2]]], 850);
      on(2); on(3); await wait(650); done(2); done(3);
      await wait(2300);
      await awake();
      labels.classList.add('is-out');
      await wait(380);
      nodes.forEach((n) => n.classList.remove('is-done', 'is-on'));
      wires.forEach((w) => w.classList.remove('is-on'));
      fill(flows[(k + 1) % flows.length]);
      labels.classList.remove('is-out');
      await wait(500);
    }
  })();

  // no computador o grafo inclina um pouco seguindo o mouse
  if (window.matchMedia('(pointer: fine)').matches) {
    const box = svg.closest('.hx');
    box.addEventListener('pointermove', (e) => {
      const r = box.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5;
      const y = (e.clientY - r.top) / r.height - .5;
      svg.style.transform = `rotateY(${(x * 7).toFixed(2)}deg) rotateX(${(-y * 6).toFixed(2)}deg)`;
    });
    box.addEventListener('pointerleave', () => { svg.style.transform = ''; });
  }
})();
