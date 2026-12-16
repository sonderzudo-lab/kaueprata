// fundo do hero nas tres paginas: um campo de pontos que respira em ondas,
// sobe perto do mouse e de tempos em tempos passa um pulso ciano
import * as THREE from '/assets/v5/vendor/three/three.module.min.js';

const host = document.querySelector('[data-waves]');
if (host) start();

function start() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = innerWidth < 768;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: !small, powerPreference: 'high-performance' });
  } catch (e) { return; }
  if (!renderer.getContext()) return;
  host.appendChild(renderer.domElement);

  // cores vem do css; o lab nao tem as variaveis do hero, entao tem um padrao por tema
  const colors = () => {
    const cs = getComputedStyle(document.documentElement);
    const light = document.documentElement.dataset.theme === 'light';
    const v = (n) => cs.getPropertyValue(n).trim();
    const point = (v('--hero-point') || (light ? '50,62,69' : '154,154,158')).split(',').map(Number);
    return {
      point: new THREE.Color(`rgb(${point.join(',')})`),
      accent: new THREE.Color(v('--accent') || '#1EC8E0'),
      opacity: Math.min(1, (Number.parseFloat(v('--hero-point-opacity')) || (light ? 0.72 : 0.55)) * (light ? 1.15 : 1.45)),
      size: (Number.parseFloat(v('--hero-point-size')) || (light ? 0.028 : 0.022)) * (small ? 2.2 : 1.8),
    };
  };
  let c = colors();

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(small ? 62 : 55, 1, 0.1, 100);
  const size = small ? 64 : 90;
  const span = 20;
  const pos = new Float32Array(size * size * 3);
  let k = 0;
  for (let x = 0; x < size; x++) {
    for (let z = 0; z < size; z++) {
      pos[k++] = (x / (size - 1) - 0.5) * span;
      pos[k++] = 0;
      pos[k++] = (z / (size - 1) - 0.5) * span;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color: c.point, size: c.size, transparent: true, opacity: c.opacity, sizeAttenuation: true, depthWrite: false });

  const uniforms = {
    uTime: { value: 0 }, uIntro: { value: reduce ? 1 : 0 }, uScroll: { value: 0 },
    uPointer: { value: new THREE.Vector2(99, 99) }, uAccent: { value: c.accent.clone() },
  };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = `
uniform float uTime;
uniform float uIntro;
uniform float uScroll;
uniform vec2 uPointer;
varying float vEnergy;
varying float vIntro;
float kpHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
` + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float order = kpHash(position.xz);
      vIntro = smoothstep(order * 0.72, order * 0.72 + 0.28, uIntro);
      float breathing = sin(transformed.x * 0.7 + uTime * 0.28) * 0.11
        + cos(transformed.z * 0.6 + uTime * 0.2) * 0.11;
      float pd = distance(transformed.xz, uPointer);
      float lift = exp(-pd * pd * 0.52) * 0.68;
      float phase = mod(uTime, 12.0);
      float pulsePos = -18.0 + phase * 3.0;
      float pulse = 1.0 - smoothstep(0.0, 1.15, abs((transformed.x + transformed.z) - pulsePos));
      pulse *= smoothstep(0.25, 1.0, phase) * (1.0 - smoothstep(10.8, 12.0, phase));
      vEnergy = max(lift * 0.55, pulse);
      transformed.y = breathing + lift + pulse * 0.12;
      transformed.y -= (1.0 - vIntro) * (1.3 + order * 1.5);
      transformed.y -= uScroll * 0.35;`);
    sh.fragmentShader = `
varying float vEnergy;
varying float vIntro;
uniform vec3 uAccent;
` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float signal = smoothstep(0.08, 0.78, vEnergy);
      diffuseColor.rgb = mix(diffuseColor.rgb, uAccent, signal);
      diffuseColor.a *= vIntro * (0.74 + signal * 0.26);`);
  };
  const points = new THREE.Points(geo, mat);
  points.position.y = -1.4;
  scene.add(points);

  const fit = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5, Math.sqrt(2.2e6 / (w * h))));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (reduce) frame(0);
  };

  // mouse: so o de verdade, toque nao conta
  let tx = 0, ty = 0, mx = 0, my = 0, tpx = 99, tpz = 99, px = 99, pz = 99, scroll = 0;
  addEventListener('pointermove', (e) => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    tx = e.clientX / innerWidth - 0.5;
    ty = e.clientY / innerHeight - 0.5;
    tpx = tx * 12; tpz = ty * 10;
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { tx = ty = 0; tpx = tpz = 99; });

  let t = 0, intro = 0, last = 0;
  const frameMs = small ? 1000 / 30 : 0;
  function frame(dt) {
    t += dt; intro += dt;
    scroll += (Math.min(scrollY / Math.max(innerHeight * 0.8, 1), 1) - scroll) * 0.06;
    px += (tpx - px) * 0.075; pz += (tpz - pz) * 0.075;
    uniforms.uTime.value = t;
    uniforms.uPointer.value.set(px, pz);
    if (!reduce) uniforms.uIntro.value = Math.min(intro / 2.3, 1);
    uniforms.uScroll.value = scroll;
    points.rotation.y = Math.sin(t * 0.08) * 0.018;
    points.position.y = -1.4 - scroll * 0.72;
    mat.opacity = c.opacity * (1 - scroll * 0.68);
    mx += (tx - mx) * 0.04; my += (ty - my) * 0.04;
    camera.position.set(mx * 0.52, (small ? 2.2 : 1.4) - my * 0.32, small ? 7 : 6);
    camera.lookAt(0, -0.6, 0);
    renderer.render(scene, camera);
  }

  let running = false, seen = true;
  const loop = (now) => {
    if (!running) return;
    requestAnimationFrame(loop);
    if (frameMs && now - last < frameMs - 2) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    frame(dt);
  };
  const play = () => {
    const go = seen && !document.hidden && !reduce;
    if (go && !running) { running = true; last = performance.now(); requestAnimationFrame(loop); }
    if (!go) running = false;
  };
  new IntersectionObserver((e) => { seen = e[0].isIntersecting; play(); }).observe(host.parentElement || host);
  document.addEventListener('visibilitychange', play);
  // o tema troca pelo atributo no <html>, em qualquer pagina
  new MutationObserver(() => {
    c = colors();
    mat.color.copy(c.point); mat.size = c.size;
    uniforms.uAccent.value.copy(c.accent);
    if (reduce) frame(0);
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  new ResizeObserver(fit).observe(host);
  fit();
  host.classList.add('has-webgl');
  if (reduce) frame(0); else play();
}
