// fundo do hero: um campo de voxels que respira, sobe perto do mouse e leva "pacotes" de dados
import * as THREE from '/assets/v5/vendor/three/three.module.min.js';

const host = document.querySelector('[data-voxels]');
if (host) start();

function start() {
  const canvas = host.querySelector('canvas');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { return; }
  if (!renderer.getContext()) return;

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const small = innerWidth < 760;
  const NX = small ? 26 : 62;
  const NZ = small ? 34 : 40;
  // aparelho mais fraco ou celular: 30 quadros por segundo bastam
  const lowPower = small || (navigator.hardwareConcurrency || 8) <= 4;
  const frameMs = lowPower ? 1000 / 30 : 0;
  const COUNT = NX * NZ;

  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
  const fog = new THREE.Fog(0x0f1012, 22, 62);
  scene.fog = fog;

  const geo = new THREE.BoxGeometry(0.84, 1, 0.84);
  geo.translate(0, 0.5, 0);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.2 });
  const mesh = new THREE.InstancedMesh(geo, mat, COUNT);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.setColorAt(0, new THREE.Color());
  mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  scene.add(mesh);

  const hemi = new THREE.HemisphereLight(0xffffff, 0x222222, 1.1);
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(-12, 22, 14);
  const glow = new THREE.PointLight(0x1ec8e0, 0, 16, 1.6);
  scene.add(hemi, sun, glow);

  // cores do tema, lidas do css
  const base = new THREE.Color(), accent = new THREE.Color(), tmp = new THREE.Color();
  let light = false;
  const readTheme = () => {
    const cs = getComputedStyle(document.documentElement);
    const v = (n) => cs.getPropertyValue(n).trim();
    light = document.documentElement.dataset.theme === 'light';
    accent.set(v('--accent') || '#1EC8E0');
    fog.color.set(v('--bg') || '#0F1012');
    if (light) { base.set('#dcd6ca'); hemi.intensity = 1.5; sun.intensity = 1.4; }
    else { base.set('#353a44'); hemi.intensity = 1.3; sun.intensity = 2.1; }
    glow.color.copy(accent);
    if (reduce) draw(0);
  };

  // posicao de cada celula
  const px = new Float32Array(COUNT), pz = new Float32Array(COUNT), delay = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    const x = i % NX, z = (i / NX) | 0;
    px[i] = x - NX / 2 + 0.5;
    pz[i] = z - NZ / 2 + 0.5;
    // a entrada vem do canto de tras em diagonal
    delay[i] = (x + (NZ - z)) * 0.016;
  }

  // pacotes correm por linhas e colunas
  const packets = Array.from({ length: small ? 4 : 7 }, () => newPacket());
  function newPacket(p = {}) {
    p.row = Math.random() < 0.6;
    p.line = p.row ? (Math.random() * NZ) | 0 : (Math.random() * NX) | 0;
    p.len = p.row ? NX : NZ;
    p.dir = Math.random() < 0.5 ? 1 : -1;
    p.speed = 9 + Math.random() * 9;
    p.head = -4 - Math.random() * 30;
    return p;
  }

  // mouse e ondas de clique, no plano do chao
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hit = new THREE.Vector3();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.8);
  const mouse = { x: 999, z: 999, sx: 999, sz: 999, on: 0, son: 0 };
  const waves = [];
  const toGround = (cx, cy) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.ray.intersectPlane(plane, hit);
  };
  const zone = host.closest('.hx') || host;
  if (fine && !reduce) {
    zone.addEventListener('pointermove', (e) => {
      if (toGround(e.clientX, e.clientY)) { mouse.x = hit.x; mouse.z = hit.z; mouse.on = 1; }
    });
    zone.addEventListener('pointerleave', () => { mouse.on = 0; });
  }
  if (!reduce) {
    zone.addEventListener('pointerdown', (e) => {
      if (e.target.closest('a,button')) return;
      if (toGround(e.clientX, e.clientY)) waves.push({ x: hit.x, z: hit.z, t: clock });
      if (waves.length > 4) waves.shift();
    });
  }

  // camera: no celular mais alta e mais longe, para o campo caber em pe
  const fit = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75, Math.sqrt(2.0e6 / (w * h))));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const tall = w / h < 1;
    camera.fov = tall ? 50 : 32;
    if (tall) { camera.position.set(0, 21, 11); camera.lookAt(0, 0, -3); }
    else { camera.position.set(-6, 17, 27); camera.lookAt(5, 0, -1); }
    camera.updateProjectionMatrix();
    if (reduce) draw(0);
  };

  const m = mesh.instanceMatrix.array;
  const c = mesh.instanceColor.array;
  for (let i = 0; i < COUNT; i++) { m[i * 16] = 1; m[i * 16 + 10] = 1; m[i * 16 + 15] = 1; }
  const glowAt = new Float32Array(COUNT);
  const ease = (k) => 1 - Math.pow(1 - k, 3);

  function draw(t) {
    glowAt.fill(0);
    if (!reduce) {
      for (const p of packets) {
        for (let k = 0; k < 9; k++) {
          const at = Math.floor(p.head) - k;
          if (at < 0 || at >= p.len) continue;
          const pos = p.dir > 0 ? at : p.len - 1 - at;
          const i = p.row ? p.line * NX + pos : pos * NX + p.line;
          glowAt[i] = Math.max(glowAt[i], Math.exp(-k / 2.6));
        }
      }
    }
    mouse.sx += (mouse.x - mouse.sx) * 0.12;
    mouse.sz += (mouse.z - mouse.sz) * 0.12;
    mouse.son += (mouse.on - mouse.son) * 0.06;
    glow.position.set(mouse.sx, 3.2, mouse.sz);
    glow.intensity = mouse.son * (light ? 26 : 40);

    for (let i = 0; i < COUNT; i++) {
      const x = px[i], z = pz[i];
      let h = 0.35
        + 1.05 * (0.5 + 0.5 * Math.sin(x * 0.21 + t * 0.55) * Math.cos(z * 0.26 - t * 0.42))
        + 0.55 * (0.5 + 0.5 * Math.sin((x + z) * 0.11 + t * 0.7));
      let lift = 0;
      if (mouse.son > 0.01) {
        const dx = x - mouse.sx, dz = z - mouse.sz;
        lift = 2.4 * mouse.son * Math.exp(-(dx * dx + dz * dz) / 14);
      }
      for (const w of waves) {
        const age = t - w.t;
        if (age > 3) continue;
        const dx = x - w.x, dz = z - w.z;
        const d = Math.sqrt(dx * dx + dz * dz) - age * 13;
        lift += 1.8 * Math.exp(-d * d / 2.2) * (1 - age / 3);
      }
      const g = glowAt[i];
      h += lift + g * 0.9;
      const intro = reduce ? 1 : ease(Math.min(1, Math.max(0, (t - delay[i]) / 0.9)));
      m[i * 16 + 5] = Math.max(0.02, h * intro);
      m[i * 16 + 12] = x;
      m[i * 16 + 14] = z;
      const mix = Math.min(1, g + lift * 0.28 + Math.max(0, h - 1.4) * 0.12);
      tmp.copy(base).lerp(accent, mix);
      c[i * 3] = tmp.r; c[i * 3 + 1] = tmp.g; c[i * 3 + 2] = tmp.b;
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
    renderer.render(scene, camera);
  }

  // so anima com o hero na tela e a aba visivel
  let clock = 0, last = 0, running = false, seen = true;
  const loop = (now) => {
    if (!running) return;
    requestAnimationFrame(loop);
    if (frameMs && now - last < frameMs - 2) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    clock += dt;
    for (const p of packets) {
      p.head += p.speed * dt;
      if (p.head > p.len + 12) newPacket(p);
    }
    while (waves.length && clock - waves[0].t > 3) waves.shift();
    draw(clock);
  };
  const play = () => {
    const go = seen && !document.hidden && !reduce;
    if (go && !running) { running = true; last = performance.now(); requestAnimationFrame(loop); }
    if (!go) running = false;
  };
  new IntersectionObserver((e) => { seen = e[0].isIntersecting; play(); }).observe(host);
  document.addEventListener('visibilitychange', play);
  window.addEventListener('kp-theme-change', readTheme);
  new ResizeObserver(fit).observe(host);

  readTheme();
  fit();
  host.classList.add('is-on');
  if (reduce) draw(0); else play();
}
