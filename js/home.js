import * as THREE from 'three';
import { makeEnv, createBottle, getLogoTex } from '/js/bottles.js';
import { initCommon, lenis } from '/js/common.js';

initCommon();
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const PRODUCTS = window.MLS_PRODUCTS, N = PRODUCTS.length;
const canvas = document.getElementById('gl');

/* ================= split hero title into masked characters ================= */
(function splitTitle() {
  const h1 = document.querySelector('[data-split]'); if (!h1) return;
  const walk = node => {
    [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const f = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(tok => {
          if (!tok) return;
          if (/^\s+$/.test(tok)) { const s = document.createElement('span'); s.className = 'sp'; f.appendChild(s); return; }
          const word = document.createElement('span'); word.className = 'wd';
          [...tok].forEach(ch => { const w = document.createElement('span'); w.className = 'ch'; const i = document.createElement('i'); i.textContent = ch; w.appendChild(i); word.appendChild(w); });
          f.appendChild(word);
        });
        n.replaceWith(f);
      } else walk(n);
    });
  };
  h1.setAttribute('aria-label', h1.textContent.trim().replace(/\s+/g, ' '));
  walk(h1);
  h1.querySelectorAll('.ch i').forEach(i => (i.style.transform = reduce ? 'none' : 'translateY(115%) rotate(6deg)'));
})();

/* ================= renderer / scene ================= */
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92;
renderer.setClearColor(0, 0);
const scene = new THREE.Scene();
scene.environment = makeEnv(renderer);
scene.fog = new THREE.Fog(0x3a3f46, 22, 46);
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 120);
const key = new THREE.DirectionalLight(0xdfe9ff, 0.35); key.position.set(-3, 4, 5); scene.add(key);
const mlight = new THREE.PointLight(0xffffff, 30, 0, 2); scene.add(mlight);
getLogoTex();

const R = 13, H = 3.8, FLOOR = -H / 2 - 0.02;
const ring = new THREE.Group(); scene.add(ring);

/* soft contact shadow */
const shadowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(0,0,0,.6)'); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
})();

/* bottles on a circle */
const bottles = PRODUCTS.map((p, i) => {
  const a = (i / N) * Math.PI * 2;
  const holder = new THREE.Group(); holder.position.set(Math.sin(a) * R, 0, Math.cos(a) * R);
  const b = createBottle(p.slug, p.date, H); holder.add(b);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.9), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, fog: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = FLOOR; holder.add(sh);
  ring.add(holder);
  return { holder, b, a };
});

/* glowing stage rings on the floor */
const glowRings = [];
[[R, .5, .03], [R * 1.45, .22, .02], [R * .55, .22, .02]].forEach(([r, o, w], i) => {
  const m = new THREE.Mesh(new THREE.RingGeometry(r - w, r + w, 160), new THREE.MeshBasicMaterial({ color: 0xdfe9ff, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = FLOOR + 0.01 * i; scene.add(m); glowRings.push(m);
});
/* tick marks around the main ring */
{
  const g = new THREE.BufferGeometry(), pts = [];
  for (let i = 0; i < 120; i++) { const a = i / 120 * Math.PI * 2, r0 = R * 1.45 + .15, r1 = r0 + (i % 5 === 0 ? .5 : .22); pts.push(Math.sin(a) * r0, 0, Math.cos(a) * r0, Math.sin(a) * r1, 0, Math.cos(a) * r1); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const ticks = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xdfe9ff, transparent: true, opacity: .28, blending: THREE.AdditiveBlending, fog: false }));
  ticks.position.y = FLOOR + .02; scene.add(ticks); glowRings.push(ticks);
}
/* floor halo (tinted per fragrance) */
const haloMat = new THREE.MeshBasicMaterial({ color: 0x7b8490, transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
haloMat.map = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(.5, 'rgba(255,255,255,.25)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); })();
const halo = new THREE.Mesh(new THREE.PlaneGeometry(R * 3.4, R * 3.4), haloMat); halo.rotation.x = -Math.PI / 2; halo.position.y = FLOOR - .02; scene.add(halo);

/* glitter dust */
const dust = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const M = 1600, pos = new Float32Array(M * 3), sz = new Float32Array(M);
  for (let i = 0; i < M; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * R * 1.8; pos.set([Math.sin(a) * r, (Math.random() - .35) * 11, Math.cos(a) * r], i * 3); sz[i] = .4 + Math.random() * 1.6; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('size', new THREE.BufferAttribute(sz, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { map: { value: new THREE.CanvasTexture(c) }, time: { value: 0 }, px: { value: renderer.getPixelRatio() } },
    vertexShader: `attribute float size; uniform float time; uniform float px; varying float vA;
      void main(){ vec3 p=position; p.y+=sin(time*.4+position.x*3.)*.1; p.x+=cos(time*.3+position.y*2.)*.08;
      vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=size*px*(90./-mv.z); vA=.3+.7*abs(sin(time*.8+position.x*9.+position.y*5.)); }`,
    fragmentShader: `uniform sampler2D map; varying float vA; void main(){ gl_FragColor=vec4(.8,.86,.95,1.)*texture2D(map,gl_PointCoord)*vA; }`
  });
  const pts = new THREE.Points(geo, mat); scene.add(pts); return pts;
})();

/* ================= scroll-driven state ================= */
const DIST = 11.8;
const HERO = { rot: 0, hero: 1, cx: 0, cy: 6.2, cz: R + 18, tx: 0, ty: 0.2, tz: 3, off: 0 };
const S = { ...HERO };
const KF = PRODUCTS.map((p, i) => ({ rot: -(i / N) * Math.PI * 2, hero: 0, cx: 0, cy: 0.5, cz: R + DIST, tx: 0, ty: 0, tz: R, off: p.side === 'left' ? -5.5 : 5.5 }));
const intro = { v: reduce ? 1 : 0, spin: 0 };

const secs = gsap.utils.toArray('.pscreen');
secs.forEach((sec, i) => {
  const from = i === 0 ? HERO : KF[i - 1], to = KF[i];
  gsap.fromTo(S, from, { ...to, ease: 'power2.inOut', immediateRender: false,
    scrollTrigger: { trigger: sec, start: 'top bottom', end: 'top 12%', scrub: 1.1 } });

  const info = sec.querySelector('.pinfo'), big = sec.querySelector('.bigdate');
  const tl = gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top 45%', end: 'bottom 55%', scrub: true } });
  tl.fromTo(info, { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: .22, ease: 'power2.out' })
    .to(info, { opacity: 1, duration: .56 })
    .to(info, { opacity: 0, y: -40, duration: .22, ease: 'power2.in' });
  gsap.fromTo(big, { yPercent: -35, opacity: 0 }, { yPercent: -65, opacity: 1, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.to(big, { opacity: 0, ease: 'none', scrollTrigger: { trigger: sec, start: 'bottom 70%', end: 'bottom 20%', scrub: true } });

  const glowCol = new THREE.Color(PRODUCTS[i].glow);
  ScrollTrigger.create({ trigger: sec, start: 'top 55%', end: 'bottom 55%',
    onToggle: self => { if (self.isActive) { gsap.to(document.documentElement, { '--glow': PRODUCTS[i].glow, duration: 1.2, overwrite: true }); gsap.to(haloMat.color, { r: glowCol.r, g: glowCol.g, b: glowCol.b, duration: 1.2 }); } } });
});
gsap.to('.hero h1', { yPercent: -12, scale: .96, opacity: 0, ease: 'none', scrollTrigger: { trigger: '#hero', start: '4% top', end: '34% top', scrub: true } });
gsap.to('.hero-sub,.hero .kicker', { opacity: 0, y: -30, scrollTrigger: { trigger: '#hero', start: '4% top', end: '26% top', scrub: true } });
gsap.to('.marquee', { xPercent: -8, opacity: 0, ease: 'none', scrollTrigger: { trigger: '#hero', start: '6% top', end: '40% top', scrub: true } });
gsap.to('.scroll-cue', { opacity: 0, scrollTrigger: { trigger: '#hero', start: '3% top', end: '12% top', scrub: true } });
ScrollTrigger.create({ trigger: '#collection', start: 'top 75%', onEnter: () => { canvas.style.opacity = 0; gsap.to('.glow', { opacity: 0, duration: .6 }); }, onLeaveBack: () => { canvas.style.opacity = 1; gsap.to('.glow', { opacity: 1, duration: .6 }); } });

/* intro sequence once the loader is gone */
document.addEventListener('mls:ready', () => {
  if (reduce) { document.querySelectorAll('.hero h1 .ch i').forEach(i => (i.style.transform = 'none')); return; }
  const tl = gsap.timeline();
  tl.to(intro, { v: 1, duration: 3.2, ease: 'power3.out' }, 0)
    .to('.hero h1 .ch i', { y: 0, yPercent: 0, rotate: 0, duration: 1.3, ease: 'expo.out', stagger: { each: .028, from: 'start' } }, .5)
    .from('.hero .kicker', { opacity: 0, y: 14, duration: 1 }, .35)
    .from('.hero-sub', { opacity: 0, y: 14, duration: 1.1 }, 1.4)
    .from('.marquee', { opacity: 0, yPercent: 40, duration: 1.4, ease: 'power3.out' }, 1.2)
    .from('.scroll-cue', { opacity: 0, duration: 1 }, 2);
  gsap.set('.hero h1 .ch i', { transform: '' });
  gsap.fromTo('.hero h1 .ch i', { yPercent: 115, rotate: 6 }, { yPercent: 0, rotate: 0, duration: 1.3, ease: 'expo.out', stagger: .028, delay: .5, overwrite: true });
}, { once: true });
if (reduce) intro.v = 1;

/* card tilt (desktop) */
if (matchMedia('(hover:hover)').matches && !reduce) document.querySelectorAll('.card').forEach(c => {
  const img = c.querySelector('.card-img img');
  c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; gsap.to(img, { rotateY: x * 14, rotateX: -y * 8, duration: .6, ease: 'power3.out', transformPerspective: 700 }); });
  c.addEventListener('pointerleave', () => gsap.to(img, { rotateY: 0, rotateX: 0, duration: .8, ease: 'power3.out' }));
});

/* ================= loop ================= */
const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth - .5; mouse.y = e.clientY / innerHeight - .5; });
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

const clock = new THREE.Clock(), look = new THREE.Vector3(), dir = new THREE.Vector3();
let visible = true, vel = 0;
new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(document.getElementById('story'));
const ease = x => 1 - Math.pow(1 - x, 4);

function frame() {
  if (!visible) return;
  const t = clock.getElapsedTime();
  mouse.sx += (mouse.x - mouse.sx) * .05; mouse.sy += (mouse.y - mouse.sy) * .05;
  vel += ((lenis ? lenis.velocity : 0) - vel) * .12;
  const narrow = camera.aspect < 1, zf = narrow ? 1.55 + (0.85 - 1.55) * S.hero : 1;
  const iv = intro.v;

  ring.rotation.y = S.rot + S.hero * (t * .14 - (1 - ease(Math.min(1, iv))) * 3.0);
  const lift = narrow ? -1.2 * (1 - S.hero) : 0;
  look.set(S.tx, S.ty + lift, S.tz);
  dir.set(S.cx - S.tx, S.cy - S.ty, (S.cz - S.tz) * zf);
  dir.z += (1 - ease(Math.min(1, iv))) * 12 * S.hero;
  camera.position.copy(look).add(dir);
  camera.position.x += mouse.sx * .9 * (1 + S.hero); camera.position.y -= mouse.sy * .5;
  camera.lookAt(look);
  camera.fov = 32 + Math.min(Math.abs(vel) * .35, 7); camera.filmOffset = narrow ? 0 : S.off; camera.updateProjectionMatrix();

  bottles.forEach(({ holder, b, a }, i) => {
    const e = ease(Math.min(1, Math.max(0, (iv * 1.35 - i * .12))));
    holder.position.y = (1 - e) * 13 + Math.sin(t * .8 + i * 1.3) * .06;
    let d = ((a + ring.rotation.y) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI; d = Math.abs(d);
    const bell = 1 - THREE.MathUtils.smoothstep(d, 0.12, 0.95), foc = bell + (1 - bell) * S.hero;
    holder.scale.setScalar((.7 + .3 * e) * Math.max(foc, 0.0001));
    const wy = .35 + Math.sin(t * .5 + i) * .08 + mouse.sx * .5 + vel * .05;
    b.rotation.y = wy - ring.rotation.y - a + (1 - e) * Math.PI * 2;
    b.rotation.x = mouse.sy * .12;
  });
  glowRings.forEach((r, i) => (r.rotation.z = r.isLineSegments ? 0 : 0, r.rotation.y = r.isLineSegments ? t * .03 : r.rotation.y));
  halo.material.opacity = .35 + .2 * Math.sin(t * .6);
  mlight.position.set(mouse.sx * 14, 3 - mouse.sy * 8, S.cz * .5 + 6).add(new THREE.Vector3(0, 0, S.tz * .5));
  dust.material.uniforms.time.value = t;
  dust.rotation.y = t * .01 + S.rot * -0.2;
  renderer.render(scene, camera);
}
gsap.ticker.add(frame);
