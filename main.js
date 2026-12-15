import * as THREE from 'three';
import { ConvexGeometry } from './assets/vendor/addons/ConvexGeometry.js';
import Lenis from './assets/vendor/lenis.mjs';

gsap.registerPlugin(ScrollTrigger);

/* ------------------------------------------------------------------ */
/*  Renderer / scene                                                   */
/* ------------------------------------------------------------------ */
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.88;
renderer.setClearColor(0x000000, 0);

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
function makeEnv() {
  const e = new THREE.Scene(); e.background = new THREE.Color(0x3a4048);
  e.add(new THREE.Mesh(new THREE.SphereGeometry(60, 32, 16), new THREE.MeshBasicMaterial({ color: 0x4a515a, side: THREE.BackSide })));
  const strip = (w, h, pos, c, i) => {
    const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide }));
    q.position.set(...pos); q.lookAt(0, 0, 0); e.add(q);
  };
  strip(5, 16, [-9, 2, 6], 0xffffff, 7);
  strip(3, 16, [10, 3, 3], 0xb4ccff, 6);
  strip(16, 3, [0, 10, 3], 0xffffff, 5);
  strip(30, 22, [0, 0, 14], 0x8a929b, 0.45);
  strip(16, 1.5, [0, -6, 9], 0xffeedd, 2.2);
  strip(4, 14, [3, 2, -10], 0xffffff, 4);
  strip(1.5, 9, [-5, 1, 9], 0xdfe8ff, 3.5);
  return pmrem.fromScene(e, 0.02).texture;
}
scene.environment = makeEnv();
scene.environmentIntensity = 1.0;

const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);

const key = new THREE.DirectionalLight(0xdfe9ff, 0.35); key.position.set(-3, 4, 5); scene.add(key);
const rim = new THREE.DirectionalLight(0x8fb2ff, 0.5); rim.position.set(4, 2, -4); scene.add(rim);

/* ------------------------------------------------------------------ */
/*  Bottle                                                             */
/* ------------------------------------------------------------------ */
const W = 1.5, H = 2.4, D = 0.5, B = 0.13; // width, height, depth, facet bulge
const bottle = new THREE.Group();
scene.add(bottle);

const steel = new THREE.MeshPhysicalMaterial({
  color: 0xbfc5cc, metalness: 1, roughness: 0.34, flatShading: true,
  emissive: 0x20242a, envMapIntensity: 1.25
});
const chrome = new THREE.MeshPhysicalMaterial({ color: 0xf2f5f8, metalness: 1, roughness: 0.08, envMapIntensity: 1.5, clearcoat: 1 });

const hw = W / 2, hh = H / 2, hd = D / 2;
const pts = [];
for (const x of [-hw, hw]) for (const y of [-hh, hh]) for (const z of [-hd, hd]) pts.push(new THREE.Vector3(x, y, z));
pts.push(new THREE.Vector3(0, hh, hd + B), new THREE.Vector3(0, -hh, hd + B), new THREE.Vector3(hw, 0, hd + B), new THREE.Vector3(-hw, 0, hd + B));
const body = new THREE.Mesh(new ConvexGeometry(pts), steel);
bottle.add(body);

// neck + cap
const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 0.34, 48), chrome);
neck.position.y = hh + 0.15; bottle.add(neck);
const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.05, 48), chrome);
collar.position.y = hh + 0.03; bottle.add(collar);
const capProfile = [[0, 0], [0.4, 0], [0.42, 0.02], [0.42, 0.28], [0.4, 0.3], [0, 0.3]].map(p => new THREE.Vector2(p[0], p[1]));
const cap = new THREE.Mesh(new THREE.LatheGeometry(capProfile, 64), chrome);
cap.position.y = hh + 0.32; bottle.add(cap);

// engraved monogram
const logoTex = new THREE.TextureLoader().load('assets/logo-dark.png');
logoTex.colorSpace = THREE.SRGBColorSpace; logoTex.anisotropy = 8;
const logo = new THREE.Mesh(
  new THREE.PlaneGeometry(0.92, 0.92 * 623 / 1229),
  new THREE.MeshStandardMaterial({ color: 0xc8ced4, map: logoTex, transparent: true, metalness: 0.6, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 })
);
logo.position.z = hd + B + 0.004; bottle.add(logo);

bottle.position.y = -0.05;

/* ------------------------------------------------------------------ */
/*  Liquid-chrome splash ring                                          */
/* ------------------------------------------------------------------ */
const R = 1.95;
const rand = (a, b) => a + Math.random() * (b - a);
let seed = 7; const srand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function ringPoint(t, off = 0) {
  const ang = THREE.MathUtils.degToRad(212 - t * 262);
  const r = R * (1 + 0.07 * Math.sin(t * 19) + 0.05 * Math.sin(t * 7 + 1));
  return new THREE.Vector3(Math.cos(ang) * (r + off), Math.sin(ang) * (r + off) * 0.98, 0.28 * Math.sin(t * 9 + 0.5) - 0.1);
}
const splash = new THREE.Group();
scene.add(splash);
{
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: 140 }, (_, i) => ringPoint(i / 139)));
  const TS = 420, RS = 14;
  const geo = new THREE.TubeGeometry(curve, TS, 0.06, RS, false);
  const p = geo.attributes.position, tmp = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i <= TS; i++) {
    const t = i / TS; curve.getPointAt(t, c);
    const f = (0.35 + 2.4 * Math.pow(Math.abs(Math.sin(t * Math.PI * 2.5 + 0.4)), 2.2)) * Math.sin(Math.PI * Math.min(1, t * 6, (1 - t) * 6) * 0.5 + 0.0001);
    for (let j = 0; j <= RS; j++) {
      const k = i * (RS + 1) + j;
      tmp.fromBufferAttribute(p, k).sub(c).multiplyScalar(Math.max(0.12, f) * (1 + 0.25 * Math.sin(j * 3 + t * 60)));
      p.setXYZ(k, c.x + tmp.x, c.y + tmp.y, c.z + tmp.z);
    }
  }
  geo.computeVertexNormals();
  splash.add(new THREE.Mesh(geo, chrome));

  const dropGeo = new THREE.SphereGeometry(1, 24, 16);
  for (let i = 0; i < 90; i++) {
    const t = srand() * 0.96 + 0.02;
    const base = ringPoint(t, (srand() - 0.5) * 0.7);
    const m = new THREE.Mesh(dropGeo, chrome);
    const s = 0.012 + Math.pow(srand(), 3) * 0.075;
    m.scale.set(s, s * (1 + srand() * 0.6), s);
    m.position.copy(base).add(new THREE.Vector3((srand() - 0.5) * 0.3, (srand() - 0.5) * 0.3, (srand() - 0.5) * 0.5));
    m.rotation.z = srand() * 6;
    splash.add(m);
  }
}

/* ------------------------------------------------------------------ */
/*  Ingredients                                                        */
/* ------------------------------------------------------------------ */
const ingredients = new THREE.Group(); scene.add(ingredients);

// black pepper (top)
const pepper = new THREE.Group();
{
  const mat = new THREE.MeshStandardMaterial({ color: 0x1b1612, roughness: 0.55, metalness: 0.1, flatShading: true });
  const geo = new THREE.IcosahedronGeometry(1, 1);
  for (let i = 0; i < 55; i++) {
    const m = new THREE.Mesh(geo, mat);
    const s = 0.018 + Math.pow(srand(), 2) * 0.05;
    m.scale.set(s * (0.8 + srand() * 0.4), s * (0.8 + srand() * 0.4), s);
    m.position.set((srand() - 0.5) * 0.9, (srand() - 0.5) * 0.55, (srand() - 0.5) * 0.6);
    m.rotation.set(srand() * 6, srand() * 6, srand() * 6);
    m.userData = { sp: 0.3 + srand(), ph: srand() * 6 };
    pepper.add(m);
  }
  pepper.position.set(0.55, 1.95, 0.1);
  ingredients.add(pepper);
}

// vetiver (left)
const vetiver = new THREE.Group();
{
  const mat = new THREE.MeshStandardMaterial({ color: 0x6d7864, roughness: 0.38, metalness: 0.25, side: THREE.DoubleSide });
  const mk = (len, wid, bend) => {
    const g = new THREE.PlaneGeometry(wid, len, 2, 22); g.translate(0, len / 2, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) / len, x = p.getX(i);
      const taper = Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, y), 1.5)), 0.8);
      p.setX(i, x * taper + bend * y * y * len * 0.35);
      p.setZ(i, Math.abs(x) * 0.6 * taper - bend * y * y * len * 0.1);
    }
    for (let i = 0; i < p.count * 3; i++) if (!isFinite(p.array[i])) p.array[i] = 0;
    g.computeVertexNormals(); return g;
  };
  const blades = [[1.7, .09, .5, -.35], [1.5, .08, .3, -.15], [1.9, .1, .6, -.5], [1.35, .07, .2, .0], [1.6, .08, -.2, .2], [1.2, .07, -.4, .35], [1.75, .09, -.3, .1]];
  blades.forEach(([len, wid, bend, rz], i) => {
    const m = new THREE.Mesh(mk(len, wid, bend), mat);
    m.rotation.z = rz + 0.15 - 0.25; m.rotation.y = (i - 3) * 0.12;
    m.position.set((i - 3) * 0.06, -0.8, (i % 3) * 0.04);
    vetiver.add(m);
  });
  vetiver.position.set(-2.0, 0.0, 0.1);
  ingredients.add(vetiver);
}

// cedar shavings (right)
const cedar = new THREE.Group();
{
  class Helix extends THREE.Curve {
    constructor(r, turns, pitch) { super(); this.r = r; this.turns = turns; this.pitch = pitch; }
    getPoint(t, target = new THREE.Vector3()) {
      const a = t * this.turns * Math.PI * 2, r = this.r * (1 - 0.35 * t);
      return target.set(Math.cos(a) * r, Math.sin(a) * r, (t - 0.5) * this.pitch);
    }
  }
  const ribbon = (r, turns, w) => {
    const N = 140, pos = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, a = t * turns * Math.PI * 2, rr = r * (1 - 0.45 * t), ww = w * (1 - 0.5 * t) * (0.6 + 0.4 * Math.sin(Math.PI * Math.min(1, t * 3)));
      const x = Math.cos(a) * rr, y = Math.sin(a) * rr, z = (t - 0.5) * 0.45;
      pos.push(x, y, z - ww / 2, x, y, z + ww / 2);
      if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  const wood = new THREE.MeshStandardMaterial({ color: 0xe6bd94, roughness: 0.5, metalness: 0.05, side: THREE.DoubleSide });
  [[0.24, 1.7, 0.2, 0, 0.35, 0.3], [0.19, 1.5, 0.17, 0.55, -0.5, 1.1], [0.16, 1.4, 0.15, -0.5, -0.25, 0.1]].forEach(([r, turns, w, x, y, rx], i) => {
    const m = new THREE.Mesh(ribbon(r, turns, w), wood);
    m.position.set(x, y, 0); m.rotation.set(rx, 0.4 + i * 0.7, i * 0.8);
    m.userData = { sp: 0.2 + i * 0.1 };
    cedar.add(m);
  });
  cedar.position.set(1.95, 0.55, 0.15);
  ingredients.add(cedar);
}

/* ------------------------------------------------------------------ */
/*  Glitter dust                                                       */
/* ------------------------------------------------------------------ */
const dust = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const N = 700, pos = new Float32Array(N * 3), sz = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const t = srand(), p = ringPoint(t, (srand() - 0.5) * 1.6);
    pos.set([p.x + (srand() - .5) * .6, p.y + (srand() - .5) * .6, (srand() - .5) * 2.2], i * 3); sz[i] = 0.4 + srand() * 1.6;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('size', new THREE.BufferAttribute(sz, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { map: { value: new THREE.CanvasTexture(c) }, time: { value: 0 }, px: { value: renderer.getPixelRatio() } },
    vertexShader: `attribute float size; uniform float time; uniform float px; varying float vA;
      void main(){ vec3 p=position; p.y+=sin(time*.4+position.x*3.)*.06; p.x+=cos(time*.3+position.y*2.)*.05;
      vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=size*px*(80./-mv.z); vA=.35+.65*abs(sin(time*.8+position.x*9.+position.y*5.)); }`,
    fragmentShader: `uniform sampler2D map; varying float vA; void main(){ gl_FragColor=vec4(.78,.85,.95,1.)*texture2D(map,gl_PointCoord)*vA; }`
  });
  const pts = new THREE.Points(geo, mat); scene.add(pts); return pts;
})();

/* ------------------------------------------------------------------ */
/*  Scroll-driven state                                                */
/* ------------------------------------------------------------------ */
const S = { cx: 0, cy: 0.15, cz: 9.2, tx: 0, ty: 0.05, tz: 0, rot: 0, splash: 0, off: 0 };
const KF = [
  { cx: 0.3, cy: 1.55, cz: 3.9, tx: 0.45, ty: 1.45, tz: 0, rot: 0.55, splash: -0.15, off: -6 },   // pepper
  { cx: -1.5, cy: 0.35, cz: 4.3, tx: -1.35, ty: 0.25, tz: 0, rot: -0.7, splash: 0.1, off: -4 },  // vetiver
  { cx: 1.5, cy: 0.5, cz: 4.3, tx: 1.35, ty: 0.45, tz: 0, rot: 0.7, splash: -0.1, off: 4.5 },     // cedar
  { cx: 0.0, cy: 0.05, cz: 3.7, tx: 0.0, ty: 0.0, tz: 0.4, rot: -0.28, splash: 0.2, off: 5 },   // engraving close-up
  { cx: 0, cy: -1.0, cz: 10.5, tx: 0, ty: -1.6, tz: 0, rot: Math.PI * 2, splash: 0.6, off: 0 }       // final pull back
];

const tl = gsap.timeline({ scrollTrigger: { trigger: '#story', start: 'top top', end: 'bottom bottom', scrub: 1.2 } });
tl.to({}, { duration: 0.6 });
KF.forEach((k, i) => {
  tl.to(S, { ...k, duration: 1, ease: 'power2.inOut' });
  tl.to({}, { duration: i === KF.length - 1 ? 0.6 : 0.8 });
});

// panel reveals
gsap.utils.toArray('.panel, .final-inner').forEach(el => {
  gsap.to(el, { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out',
    scrollTrigger: { trigger: el, start: 'top 72%', end: 'bottom 22%', toggleActions: 'play reverse play reverse' } });
});
gsap.to('.hero h1 span:first-child', { xPercent: -6, scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
gsap.to('.hero h1 span:last-child', { xPercent: 6, scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
gsap.to('.hero-sub,.hero .kicker', { opacity: 0, y: -30, scrollTrigger: { trigger: '#hero', start: '8% top', end: '40% top', scrub: true } });
gsap.to('.scroll-cue', { opacity: 0, scrollTrigger: { trigger: '#hero', start: '3% top', end: '12% top', scrub: true } });
gsap.to('.campaign-img img', { yPercent: -12, ease: 'none', scrollTrigger: { trigger: '.campaign', start: 'top bottom', end: 'bottom top', scrub: true } });
gsap.to('#progress-fill', { scaleY: 1, ease: 'none', scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: true } });
ScrollTrigger.create({ trigger: '#story', start: 'bottom 40%', onEnter: () => (canvas.style.opacity = 0), onLeaveBack: () => (canvas.style.opacity = 1) });

/* ------------------------------------------------------------------ */
/*  Smooth scroll                                                      */
/* ------------------------------------------------------------------ */
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lenis = new Lenis({ duration: reduce ? 0.01 : 1.25, smoothWheel: true });
lenis.on('scroll', ScrollTrigger.update);
document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const id = a.getAttribute('href'); if (id.length < 2) return;
  e.preventDefault(); lenis.scrollTo(id, { offset: 0 });
}));

/* ------------------------------------------------------------------ */
/*  Loop                                                               */
/* ------------------------------------------------------------------ */
const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; });

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

const clock = new THREE.Clock();
const look = new THREE.Vector3(), dir = new THREE.Vector3();
function frame() {
  const t = clock.getElapsedTime();
  mouse.sx += (mouse.x - mouse.sx) * 0.05; mouse.sy += (mouse.y - mouse.sy) * 0.05;
  const narrow = camera.aspect < 1;
  const zf = narrow ? 1.6 : 1;

  look.set(S.tx, S.ty, S.tz);
  dir.set(S.cx - S.tx, S.cy - S.ty, (S.cz - S.tz) * zf);
  camera.position.copy(look).add(dir);
  camera.position.x += mouse.sx * 0.5; camera.position.y -= mouse.sy * 0.3;
  camera.lookAt(look);
  camera.filmOffset = narrow ? 0 : S.off; camera.updateProjectionMatrix();

  bottle.rotation.y = S.rot + mouse.sx * 0.35 + Math.sin(t * 0.5) * 0.04;
  bottle.rotation.x = mouse.sy * 0.1;
  bottle.position.y = -0.05 + Math.sin(t * 0.8) * 0.03;
  splash.rotation.z = S.splash + t * 0.02; splash.rotation.y = Math.sin(t * 0.3) * 0.08;
  ingredients.rotation.z = 0;

  pepper.children.forEach(m => { m.position.y += Math.sin(t * m.userData.sp + m.userData.ph) * 0.0006; m.rotation.x += 0.003; m.rotation.y += 0.004; });
  pepper.rotation.y = t * 0.15;
  vetiver.rotation.z = Math.sin(t * 0.5) * 0.04; vetiver.rotation.y = Math.sin(t * 0.3) * 0.2;
  cedar.children.forEach(m => { m.rotation.z += 0.002 * m.userData.sp * 3; });
  cedar.position.y = 0.55 + Math.sin(t * 0.7) * 0.05;
  dust.material.uniforms.time.value = t;

  renderer.render(scene, camera);
}
gsap.ticker.add(time => { lenis.raf(time * 1000); frame(); });
gsap.ticker.lagSmoothing(0);

/* loader */
const done = () => setTimeout(() => document.getElementById('loader').classList.add('done'), 600);
if (logoTex.image && logoTex.image.complete) done(); else THREE.DefaultLoadingManager.onLoad = done;
addEventListener('load', done);

// keep the CTA easy to edit: change this link to your store / WhatsApp / Instagram
document.getElementById('cta').href = '#discover';
window.__S = S;
