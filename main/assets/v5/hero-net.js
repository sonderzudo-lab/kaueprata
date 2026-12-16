// fundo do hero dos servicos: caixinhas ligadas como um fluxo do n8n,
// pacotes ciano correndo de uma para a outra; perto do mouse elas acendem
const host = document.querySelector('[data-net]');
if (host) start();

function start() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = document.createElement('canvas');
  const g = cv.getContext('2d');
  if (!g) return;
  host.appendChild(cv);
  host.classList.add('has-webgl');

  let W = 0, H = 0, small = false;
  const mouse = { x: -9999, y: -9999, on: false };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const rgba = (rgb, a) => `rgba(${rgb},${a})`;
  const css = () => {
    const s = getComputedStyle(document.documentElement);
    const light = document.documentElement.dataset.theme === 'light';
    return {
      light,
      acc: s.getPropertyValue('--accent-rgb').trim() || '30,200,224',
      pt: s.getPropertyValue('--hero-point').trim() || (light ? '50,62,69' : '154,154,158'),
      bg: s.getPropertyValue('--bg').trim() || (light ? '#F2EFE8' : '#0F1012'),
    };
  };
  let C = css();
  new MutationObserver(() => { C = css(); if (reduce) draw(0, 0); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  let nodes = [], edges = [], packets = [], first = [], timer = 0;
  const build = () => {
    const cols = small ? 4 : 7, x0 = small ? W * 0.08 : W * 0.46, x1 = W * 0.96;
    nodes = []; edges = []; packets = [];
    const byCol = [];
    for (let c = 0; c < cols; c++) {
      const n = small ? 3 + (c % 2) : 3 + ((c * 7) % 3);
      byCol.push([]);
      for (let i = 0; i < n; i++) {
        const node = { bx: x0 + (x1 - x0) * (c / (cols - 1)) + rnd(-18, 18), by: H * (0.18 + 0.64 * ((i + 0.5) / n)) + rnd(-26, 26), glow: 0, ph: rnd(0, 6.28) };
        nodes.push(node); byCol[c].push(node);
      }
    }
    for (let c = 0; c < cols - 1; c++) for (const a of byCol[c]) {
      const near = byCol[c + 1].slice().sort((p, q) => Math.abs(p.by - a.by) - Math.abs(q.by - a.by)).slice(0, 2);
      for (const b of near) edges.push({ a, b });
    }
    first = edges.filter((e) => byCol[0].includes(e.a));
    for (let i = 0; i < 4; i++) spawn();
  };
  const spawn = () => packets.push({ e: first[(Math.random() * first.length) | 0], k: Math.random() * 0.5, sp: rnd(0.35, 0.6) });
  const pos = (n, t) => [n.bx + Math.sin(t * 0.6 + n.ph) * 4, n.by + Math.cos(t * 0.5 + n.ph) * 5];
  const curve = (e, k, t) => {
    const [ax, ay] = pos(e.a, t), [bx, by] = pos(e.b, t), mx = (ax + bx) / 2, u = 1 - k;
    return [u * u * u * ax + 3 * u * u * k * mx + 3 * u * k * k * mx + k * k * k * bx,
      u * u * u * ay + 3 * u * u * k * ay + 3 * u * k * k * by + k * k * k * by];
  };

  function draw(t, dt) {
    g.clearRect(0, 0, W, H);
    g.lineWidth = 1;
    g.strokeStyle = rgba(C.pt, C.light ? 0.3 : 0.22);
    for (const e of edges) {
      const [ax, ay] = pos(e.a, t), [bx, by] = pos(e.b, t), mx = (ax + bx) / 2;
      g.beginPath(); g.moveTo(ax, ay); g.bezierCurveTo(mx, ay, mx, by, bx, by); g.stroke();
    }
    timer += dt;
    if (timer > 0.55 && packets.length < (small ? 8 : 14)) { timer = 0; spawn(); }
    for (const p of packets) {
      p.k += dt * p.sp;
      for (let i = 0; i < 10; i++) {
        const k = p.k - i * 0.018; if (k < 0) continue;
        const [x, y] = curve(p.e, Math.min(k, 1), t);
        g.fillStyle = rgba(C.acc, (1 - i / 10) * 0.9);
        g.beginPath(); g.arc(x, y, i ? 1.6 : 2.6, 0, 6.28); g.fill();
      }
      if (p.k >= 1) {
        p.e.b.glow = 1;
        const next = edges.filter((e) => e.a === p.e.b);
        if (next.length) { p.e = next[(Math.random() * next.length) | 0]; p.k = 0; } else p.dead = true;
      }
    }
    packets = packets.filter((p) => !p.dead);
    for (const n of nodes) {
      const [x, y] = pos(n, t);
      const near = mouse.on ? Math.max(0, 1 - Math.hypot(mouse.x - x, mouse.y - y) / 140) : 0;
      n.glow = Math.max(n.glow - dt * 1.4, near);
      g.fillStyle = C.bg;
      g.strokeStyle = n.glow > 0.05 ? rgba(C.acc, 0.4 + n.glow * 0.6) : rgba(C.pt, 0.55);
      g.lineWidth = 1.4;
      g.beginPath(); g.roundRect(x - 9, y - 9, 18, 18, 5); g.fill(); g.stroke();
      if (n.glow > 0.05) { g.fillStyle = rgba(C.acc, n.glow); g.beginPath(); g.arc(x, y, 3, 0, 6.28); g.fill(); }
    }
  }

  const fit = () => {
    W = host.clientWidth; H = host.clientHeight;
    if (!W || !H) return;
    small = W < 760;
    const dpr = Math.min(devicePixelRatio || 1, 1.75);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    build();
    if (reduce) draw(0, 0);
  };

  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = host.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.on = true;
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { mouse.on = false; });

  let t = 0, last = 0, running = false, seen = true;
  const loop = (now) => {
    if (!running) return;
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now; t += dt;
    draw(t, dt);
  };
  const play = () => {
    const go = seen && !document.hidden && !reduce;
    if (go && !running) { running = true; last = performance.now(); requestAnimationFrame(loop); }
    if (!go) running = false;
  };
  new IntersectionObserver((e) => { seen = e[0].isIntersecting; play(); }).observe(host.parentElement || host);
  document.addEventListener('visibilitychange', play);
  new ResizeObserver(fit).observe(host);
  fit();
  play();
}
