import Lenis from '/assets/vendor/lenis.mjs';
import { CONFIG } from '/js/config.js';

export let lenis;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initCommon() {
  gsap.registerPlugin(ScrollTrigger);
  lenis = new Lenis({ duration: reduce ? 0.01 : 1.2, smoothWheel: true, anchors: false });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  /* ---- mobile menu ---- */
  const body = document.body, burger = document.querySelector('.burger'), menu = document.getElementById('menu');
  const setMenu = open => {
    body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open); burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.setAttribute('aria-hidden', !open);
    open ? lenis.stop() : lenis.start();
  };
  burger.addEventListener('click', () => setMenu(!body.classList.contains('menu-open')));
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  matchMedia('(min-width:821px)').addEventListener('change', e => { if (e.matches) setMenu(false); });

  /* ---- smooth in-page anchors (also "/#id" while already on the home page) ---- */
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]'); if (!a) return;
    const u = new URL(a.href, location.href);
    if (u.pathname === location.pathname && u.hash.length > 1 && document.querySelector(u.hash)) {
      e.preventDefault(); lenis.scrollTo(u.hash, { offset: 0, duration: 1.6 });
    }
  });
  if (location.hash.length > 1) setTimeout(() => { const t = document.querySelector(location.hash); if (t) lenis.scrollTo(t, { immediate: true }); }, 350);

  /* ---- nav: glass on scroll, hide while scrolling down ---- */
  const nav = document.getElementById('nav');
  lenis.on('scroll', ({ scroll, direction }) => {
    nav.classList.toggle('scrolled', scroll > 40);
    nav.classList.toggle('hide', scroll > 300 && direction === 1 && !body.classList.contains('menu-open'));
  });

  /* ---- scroll progress ---- */
  gsap.to('#progress-fill', { scaleY: 1, ease: 'none', scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: true } });

  /* ---- generic reveals ---- */
  if (!reduce) {
    ScrollTrigger.batch('[data-reveal]', {
      start: 'top 88%',
      onEnter: els => gsap.to(els, { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out', stagger: 0.12, overwrite: true }),
      onLeaveBack: els => gsap.to(els, { opacity: 0, y: 34, duration: .6, overwrite: true })
    });
  }

  /* ---- contact / order links from config ---- */
  const wa = CONFIG.whatsapp && `https://wa.me/${CONFIG.whatsapp.replace(/\D/g, '')}`;
  const mail = CONFIG.email && `mailto:${CONFIG.email}`;
  const box = document.querySelector('[data-contact-links]');
  if (box) {
    const add = (t, h) => { const a = document.createElement('a'); a.className = 'btn'; a.href = h; a.target = '_blank'; a.rel = 'noopener'; a.innerHTML = t + ' <i>→</i>'; box.appendChild(a); };
    if (wa) add('WhatsApp', wa); if (mail) add('Email', mail); if (CONFIG.instagram) add('Instagram', CONFIG.instagram);
  }
  document.querySelectorAll('[data-cta]').forEach(a => {
    const p = a.dataset.product, msg = `Hello MLS, I would like to enquire about ${p}.`;
    if (wa) { a.href = `${wa}?text=${encodeURIComponent(msg)}`; a.target = '_blank'; a.rel = 'noopener'; }
    else if (mail) a.href = `${mail}?subject=${encodeURIComponent('Enquiry: ' + p)}&body=${encodeURIComponent(msg)}`;
  });

  /* ---- loader ---- */
  let finished = false;
  const done = () => { if (finished) return; finished = true; setTimeout(() => { document.getElementById('loader').classList.add('done'); document.dispatchEvent(new Event('mls:ready')); }, 500); };
  if (document.readyState === 'complete') done(); else addEventListener('load', done);
  setTimeout(done, 4000);
  return lenis;
}
