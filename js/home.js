import * as THREE from 'three';
import { makeEnv, createBottle, getLogoTex } from '/js/bottles.js';
import { initCommon, lenis } from '/js/common.js';

initCommon();
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const PRODUCTS = window.MLS_PRODUCTS;
const canvas = document.getElementById('gl');

/* ---------------- renderer / scene ---------------- */
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.9;
renderer.setClearColor(0, 0);
const scene = new THREE.Scene();
scene.environment = makeEnv(renderer);
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 80);
const key = new THREE.DirectionalLight(0xdfe9ff, 0.35); key.position.set(-3, 4, 5); scene.add(key);
getLogoTex();

/* soft contact shadow */
const shadowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(0,0,0,.55)'); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
})();

/* ---------------- bottles in a row ---------------- */
const SP = 9, H = 3;
const bottles = PRODUCTS.map((p, i) => {
  const b = createBottle(p.slug, p.date, H);
  b.position.set((i - 2) * SP, 0, 0);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.4), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.set(b.position.x, -H / 2 - 0.02, 0); scene.add(sh);
  scene.add(b); return b;
});

/* glitter dust across the whole row */
const dust = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const N = 1400, pos = new Float32Array(N * 3), sz = new Float32Array(N);
  for (let i = 0; i < N; i++) { pos.set([(Math.random() - .5) * 64, (Math.random() - .5) * 9, (Math.random() - .5) * 7 - 1], i * 3); sz[i] = .4 + Math.random() * 1.6; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('size', new THREE.BufferAttribute(sz, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { map: { value: new THREE.CanvasTexture(c) }, time: { value: 0 }, px: { value: renderer.getPixelRatio() } },
    vertexShader: `attribute float size; uniform float time; uniform float px; varying float vA;
      void main(){ vec3 p=position; p.y+=sin(time*.4+position.x*3.)*.08; p.x+=cos(time*.3+position.y*2.)*.06;
      vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=size*px*(80./-mv.z); vA=.3+.7*abs(sin(time*.8+position.x*9.+position.y*5.)); }`,
    fragmentShader: `uniform sampler2D map; varying float vA; void main(){ gl_FragColor=vec4(.8,.86,.95,1.)*texture2D(map,gl_PointCoord)*vA; }`
  });
  const pts = new THREE.Points(geo, mat); scene.add(pts); return pts;
})();

/* ---------------- scroll state ---------------- */
const S = { cx: 0, cy: 0.5, cz: 17, tx: 0, ty: 1.3, off: 0 };
const DIST = 9.2;
const KF = PRODUCTS.map((p, i) => ({ cx: (i - 2) * SP, cy: 0.1, cz: DIST, tx: (i - 2) * SP, ty: 0, off: p.side === 'left' ? -5.5 : 5.5 }));
const HERO = { ...S };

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
  gsap.fromTo(big, { yPercent: -35, opacity: 0 }, { yPercent: -65, opacity: 1, ease: 'none',
    scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.to(big, { opacity: 0, ease: 'none', scrollTrigger: { trigger: sec, start: 'bottom 70%', end: 'bottom 20%', scrub: true } });

  ScrollTrigger.create({ trigger: sec, start: 'top 55%', end: 'bottom 55%',
    onToggle: self => { if (self.isActive) gsap.to(document.documentElement, { '--glow': PRODUCTS[i].glow, duration: 1.2, overwrite: true }); } });
});
gsap.to('.hero h1 span:first-child', { xPercent: -5, scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
gsap.to('.hero h1 span:last-child', { xPercent: 5, scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
gsap.to('.hero-sub,.hero .kicker', { opacity: 0, y: -30, scrollTrigger: { trigger: '#hero', start: '6% top', end: '36% top', scrub: true } });
gsap.to('.scroll-cue', { opacity: 0, scrollTrigger: { trigger: '#hero', start: '3% top', end: '12% top', scrub: true } });
ScrollTrigger.create({ trigger: '#collection', start: 'top 75%', onEnter: () => { canvas.style.opacity = 0; gsap.to('.glow', { opacity: 0, duration: .6 }); }, onLeaveBack: () => { canvas.style.opacity = 1; gsap.to('.glow', { opacity: 1, duration: .6 }); } });

/* card tilt (desktop) */
if (matchMedia('(hover:hover)').matches && !reduce) document.querySelectorAll('.card').forEach(c => {
  const img = c.querySelector('.card-img img');
  c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; gsap.to(img, { rotateY: x * 14, rotateX: -y * 8, duration: .6, ease: 'power3.out', transformPerspective: 700 }); });
  c.addEventListener('pointerleave', () => gsap.to(img, { rotateY: 0, rotateX: 0, duration: .8, ease: 'power3.out' }));
});

/* ---------------- loop ---------------- */
const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth - .5; mouse.y = e.clientY / innerHeight - .5; });
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

const clock = new THREE.Clock(), look = new THREE.Vector3(), dir = new THREE.Vector3();
let visible = true;
new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(document.getElementById('story'));
function frame() {
  if (!visible) return;
  const t = clock.getElapsedTime();
  mouse.sx += (mouse.x - mouse.sx) * .05; mouse.sy += (mouse.y - mouse.sy) * .05;
  const narrow = camera.aspect < 1, zf = narrow ? 1.7 : 1;
  const lift = narrow ? -1.15 * Math.min(1, S.cz < 12 ? 1 : 0) : 0;
  look.set(S.tx, S.ty + lift, 0);
  dir.set(S.cx - S.tx, S.cy - S.ty, S.cz * zf);
  camera.position.copy(look).add(dir);
  camera.position.x += mouse.sx * .5; camera.position.y -= mouse.sy * .3;
  camera.lookAt(look);
  camera.filmOffset = narrow ? 0 : S.off; camera.updateProjectionMatrix();
  bottles.forEach((b, i) => {
    const d = S.cx - b.position.x;
    const near = Math.max(0, 1 - Math.abs(d) / SP);
    b.rotation.y = -d * .22 + near * Math.PI * 2 * (1 - near) * .0 + Math.sin(t * .5 + i) * .05 + mouse.sx * .3 * near;
    b.position.y = Math.sin(t * .8 + i * 1.3) * .05;
  });
  dust.material.uniforms.time.value = t;
  renderer.render(scene, camera);
}
gsap.ticker.add(frame);
