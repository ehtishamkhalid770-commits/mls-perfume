import * as THREE from 'three';
import { makeEnv, createBottle, getLogoTex } from '/js/bottles.js';
import { initCommon } from '/js/common.js';

initCommon();
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const { slug, date } = document.body.dataset;
const canvas = document.getElementById('pcanvas'), wrap = canvas.parentElement;

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { renderer = null; }

if (renderer) {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.9; renderer.setClearColor(0, 0);
  const scene = new THREE.Scene(); scene.environment = makeEnv(renderer);
  const key = new THREE.DirectionalLight(0xdfe9ff, 0.35); key.position.set(-3, 4, 5); scene.add(key);
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 50);
  const bottle = createBottle(slug, date, 3.1); scene.add(bottle);
  getLogoTex();

  const size = () => {
    const w = wrap.clientWidth, h = wrap.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.position.set(0, 0.1, w / h < 0.9 ? 12.6 : 9.6); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
  };
  new ResizeObserver(size).observe(wrap); size();

  /* drag to rotate with inertia */
  let yaw = 0.55, vel = 0, drag = false, lastX = 0, target = 0.55, tilt = 0;
  wrap.addEventListener('pointerdown', e => { drag = true; lastX = e.clientX; wrap.setPointerCapture(e.pointerId); document.querySelector('.drag-hint')?.remove(); });
  wrap.addEventListener('pointermove', e => { if (drag) { vel = (e.clientX - lastX) * 0.012; yaw += vel; lastX = e.clientX; } else tilt = (e.clientY / innerHeight - .5) * .12; });
  wrap.addEventListener('pointerup', () => (drag = false));
  wrap.addEventListener('pointercancel', () => (drag = false));

  let visible = true; new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(wrap);
  const clock = new THREE.Clock(); let ready = false;
  gsap.ticker.add(() => {
    if (!visible) return;
    const t = clock.getElapsedTime();
    if (!drag) { vel *= 0.94; yaw += vel; if (!reduce) yaw += 0.004; }
    bottle.rotation.y = yaw; bottle.rotation.x += (tilt - bottle.rotation.x) * .05;
    bottle.position.y = Math.sin(t * .8) * .05;
    renderer.render(scene, camera);
    if (!ready) { ready = true; document.body.classList.add('gl-ready'); }
  });
  /* intro: spin in */
  if (!reduce) gsap.from(bottle.scale, { x: .85, y: .85, z: .85, duration: 1.6, ease: 'power3.out' });
  if (!reduce) gsap.from({ v: 0 }, { duration: 0 });
  document.addEventListener('mls:ready', () => { if (!reduce) { yaw -= 2.2; gsap.to({}, { duration: 0 }); const o = { v: yaw }; gsap.to(o, { v: yaw + 2.2, duration: 2.2, ease: 'power3.out', onUpdate: () => { yaw = o.v; } }); } }, { once: true });
}

/* hero entrance */
if (!reduce) {
  document.addEventListener('mls:ready', () => {
    gsap.from('.phero-copy > *', { y: 40, opacity: 0, duration: 1.2, ease: 'power3.out', stagger: .1, delay: .3 });
    gsap.from('.pstage .bigdate', { opacity: 0, scale: .92, duration: 1.8, ease: 'power3.out' });
  }, { once: true });
  gsap.to('.pstage .bigdate', { yPercent: -45, ease: 'none', scrollTrigger: { trigger: '.phero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.utils.toArray('.ncol li').forEach(li => gsap.from(li, { opacity: 0, x: -24, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: li, start: 'top 92%' } }));
}
