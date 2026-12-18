#!/usr/bin/env python3
"""Generates index.html and products/<slug>/index.html from data/products.json.
Run:  python3 tools/build.py      (only needed if you edit data/products.json)"""
import json, os, html
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = json.load(open(os.path.join(ROOT, 'data/products.json'), encoding='utf-8'))
esc = html.escape

SLOGAN = 'MLS — A date. A scent. An identity.'

def head(title, desc, path, og='/assets/bottle.jpg', page=''):
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<meta name="theme-color" content="#2a2e33">
<meta property="og:type" content="website">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:image" content="{og}">
<link rel="icon" href="/assets/logo-navy.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;1,300;1,400&family=Manrope:wght@300;400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/style.css">
<script type="importmap">{{ "imports": {{ "three": "/assets/vendor/three.module.js" }} }}</script>
</head>
<body class="{page}">
'''

def nav():
    links = ''.join(f'<li><a href="/products/{p["slug"]}/"><span>{p["date"]}</span><em>{esc(p["family"])}</em></a></li>' for p in P)
    return f'''<div id="loader"><span class="plate"><img src="/assets/logo-white.png" alt="MLS"></span><span id="loader-bar"></span></div>
<header class="nav" id="nav">
  <a href="/" class="brand" aria-label="MLS home"><span class="plate"><img src="/assets/logo-white.png" alt="MLS"></span></a>
  <nav class="nav-links" aria-label="Primary">
    <a href="/#collection">Collection</a>
    <a href="/#philosophy">Philosophy</a>
    <a href="/#contact">Contact</a>
  </nav>
  <button class="burger" aria-label="Open menu" aria-expanded="false" aria-controls="menu"><i></i><i></i></button>
</header>
<aside class="menu" id="menu" aria-hidden="true">
  <div class="menu-inner">
    <p class="menu-kicker">The Collection</p>
    <ul class="menu-products">{links}</ul>
    <div class="menu-foot">
      <a href="/#collection">All fragrances</a>
      <a href="/#philosophy">Philosophy</a>
      <a href="/#contact">Contact</a>
    </div>
  </div>
</aside>
<div class="progress"><i id="progress-fill"></i></div>
'''

def footer():
    return f'''<footer class="footer">
  <span class="plate"><img src="/assets/logo-white.png" alt="MLS"></span>
  <p class="slogan">{SLOGAN}</p>
  <ul class="foot-links">{''.join(f'<li><a href="/products/{p["slug"]}/">{p["date"]}</a></li>' for p in P)}</ul>
  <p class="copy">© 2026 MLS. All rights reserved. Fragrance compositions are creative concepts in development.</p>
</footer>
<div class="footer-shade" aria-hidden="true">
  <span class="footer-shade-text">MLS</span>
</div>
'''

def tail(script):
    return f'''<script src="/assets/vendor/gsap.min.js"></script>
<script src="/assets/vendor/ScrollTrigger.min.js"></script>
<script type="module" src="{script}"></script>
</body>
</html>
'''

def pidx(i): return f'{i+1:02d} / {len(P):02d}'

# ----------------------------------------------------------------- HOME
def home():
    MARQ = '<span>' + ''.join(f'{p["date"]}<b>✦</b>' for p in P) * 3 + '</span>'
    meta = json.dumps([{'slug': p['slug'], 'date': p['date'], 'glow': p['glow'], 'side': p['side']} for p in P])
    sections = ''
    for i, p in enumerate(P):
        sections += f'''
    <section class="pscreen" id="p-{p['slug']}" data-i="{i}" data-side="{p['side']}" aria-label="{p['date']}">
      <div class="pstick">
        <div class="bigdate" aria-hidden="true">{p['date']}</div>
        <article class="pinfo {p['side']}">
          <span class="idx">{pidx(i)} — {esc(p['family'])}</span>
          <h2>{p['date']}</h2>
          <p class="ptag">{esc(p['tagline'])}</p>
          <p class="pcard">{esc(p['card'])}</p>
          <a class="btn" href="/products/{p['slug']}/">View Fragrance <i>→</i></a>
        </article>
      </div>
    </section>'''
    cards = ''
    for i, p in enumerate(P):
        cards += f'''
      <a class="card" href="/products/{p['slug']}/" data-reveal style="--accent:{p['accent']};--glow:{p['glow']}">
        <div class="card-img"><img src="/assets/products/{p['slug']}.png" alt="MLS {p['date']} perfume flacon" loading="lazy" width="450" height="600"></div>
        <div class="card-body">
          <span class="idx">{esc(p['family'])}</span>
          <h3>{p['date']}</h3>
          <p>{esc(p['tagline'])}</p>
          <span class="link">View Fragrance <i>→</i></span>
        </div>
      </a>'''
    h = head('MLS — Every Date Holds a Different Identity | Niche Perfumery',
             'MLS is a niche fragrance house. Five fragrances named by date — 17.09, 08.04, 26.11, 12.06 and 03.02 — each in an architectural steel flacon.', '/', page='home')
    h += nav()
    h += f'''<div class="glow" aria-hidden="true"></div>
<canvas id="gl" aria-hidden="true"></canvas>
<main id="top">
  <div id="story">
    <section class="screen hero" id="hero">
      <p class="kicker">MLS · Niche Perfumery</p>
      <h1 data-split><span>Every Date Holds</span><span><em>a Different</em> Identity.</span></h1>
      <p class="hero-sub">Five dates. Five fragrances. One house.</p>
      <div class="marquee" aria-hidden="true"><div class="marquee-track">{MARQ}{MARQ}</div></div>
      <div class="scroll-cue"><span>Scroll</span><i></i></div>
    </section>
{sections}
  </div>

  <section class="collection" id="collection">
    <header class="sec-head" data-reveal>
      <span class="idx">The Collection</span>
      <h2>Five dates. <em>Five identities.</em></h2>
      <p>Every fragrance is known only by its date. Choose the one that already feels like yours.</p>
    </header>
    <div class="grid">{cards}
    </div>
  </section>

  <section class="philosophy" id="philosophy">
    <div class="phil-img" data-reveal><img src="/assets/bottle.jpg" alt="MLS steel flacon with a chrome liquid splash, black pepper, vetiver and cedar shavings" loading="lazy"></div>
    <div class="phil-copy">
      <span class="idx" data-reveal>Philosophy</span>
      <h2 data-reveal>A date is <em>an identity.</em></h2>
      <p data-reveal>MLS is a niche fragrance house built on a simple idea: a date can hold a whole personality. Not a launch, not an expiry, but a moment that has already decided who you are. Each of our five fragrances takes its name from one, and its character from a quieter source of inspiration, expressed through shadow, texture and light rather than words.</p>
      <p data-reveal>Every flacon is conceived as an architectural object: faceted, slanted, twisted, hollowed and softly curved from brushed and polished steel. They are made to be worn, and kept.</p>
      <ul class="pillars" data-reveal>
        <li><b>Architecture</b><span>Sculptural steel flacons, each with its own silhouette.</span></li>
        <li><b>Restraint</b><span>Minimal, exact and unhurried. Nothing decorative.</span></li>
        <li><b>Identity</b><span>One date, one character, one fragrance.</span></li>
      </ul>
    </div>
  </section>

  <section class="contact" id="contact">
    <div class="contact-inner" data-reveal>
      <span class="idx">Orders &amp; enquiries</span>
      <h2>Wear the <em>date.</em></h2>
      <p>To enquire about a fragrance, availability or private orders, get in touch.</p>
      <div class="contact-links" data-contact-links></div>
    </div>
  </section>
</main>
{footer()}
<script>window.MLS_PRODUCTS = {meta};</script>
'''
    h += tail('/js/home.js')
    open(os.path.join(ROOT, 'index.html'), 'w', encoding='utf-8').write(h)

# ----------------------------------------------------------------- PRODUCT PAGES
def notes_col(label, items, n):
    li = ''.join(f'<li style="--d:{k*0.08}s"><span>{esc(x)}</span></li>' for k, x in enumerate(items))
    return f'<div class="ncol" data-reveal><span class="nlab"><b>{n}</b>{label}</span><ul>{li}</ul></div>'

def product(i, p):
    prev, nxt = P[(i - 1) % len(P)], P[(i + 1) % len(P)]
    desc = ''.join(f'<p>{esc(t)}</p>' for t in p['description'])
    occ = ''.join(f'<li>{esc(x)}</li>' for x in p['occasions'])
    n = p['notes']
    h = head(p['seoTitle'], p['metaDesc'], f'/products/{p["slug"]}/', og=f'/assets/products/{p["slug"]}.png', page='product')
    h = h.replace('<body class="product">', f'<body class="product" data-slug="{p["slug"]}" data-date="{p["date"]}" style="--accent:{p["accent"]};--glow:{p["glow"]}">')
    h += nav()
    h += f'''<div class="glow" aria-hidden="true"></div>
<main>
  <section class="phero">
    <div class="phero-copy">
      <a class="back" href="/#collection">← The Collection</a>
      <span class="idx">{pidx(i)} — {esc(p['family'])}</span>
      <h1>{p['date']}</h1>
      <p class="headline">{esc(p['headline'])}</p>
      <p class="ptag">{esc(p['tagline'])}</p>
      <div class="phero-actions">
        <a class="btn" href="/#contact" data-cta data-product="{p['date']}">{esc(p['cta'])} <i>→</i></a>
        <span class="chip">Eau de Parfum</span>
      </div>
    </div>
    <div class="pstage">
      <div class="bigdate" aria-hidden="true">{p['date']}</div>
      <div class="pcanvas-wrap"><canvas id="pcanvas" aria-label="Interactive 3D model of the {p['date']} flacon"></canvas><img class="pfallback" src="/assets/products/{p['slug']}.png" alt="MLS {p['date']} perfume flacon"></div>
      <span class="drag-hint">Drag to rotate</span>
    </div>
  </section>

  <section class="pdesc">
    <div class="wrap">
      <span class="idx" data-reveal>The fragrance</span>
      <div class="pdesc-text" data-reveal>{desc}</div>
    </div>
  </section>

  <section class="pnotes">
    <div class="wrap">
      <header class="sec-head left" data-reveal><span class="idx">Fragrance pyramid</span><h2>Top, heart <em>and base.</em></h2></header>
      <div class="ngrid">
        {notes_col('Top notes', n['top'], '01')}
        {notes_col('Heart notes', n['heart'], '02')}
        {notes_col('Base notes', n['base'], '03')}
      </div>
    </div>
  </section>

  <section class="pprofile">
    <div class="wrap">
      <div class="pgrid">
        <div class="pbox" data-reveal><span class="idx">Family</span><p>{esc(p['family'])}</p></div>
        <div class="pbox" data-reveal><span class="idx">Personality</span><p>{esc(p['personality'])}</p></div>
        <div class="pbox" data-reveal><span class="idx">Seasons</span><p>{esc(p['seasons'])}</p></div>
        <div class="pbox" data-reveal><span class="idx">Suggested audience</span><p>{esc(p['audience'])}</p></div>
        <div class="pbox wide" data-reveal><span class="idx">Recommended occasions</span><ul class="occ">{occ}</ul></div>
      </div>
    </div>
  </section>

  <section class="pflacon">
    <div class="wrap two">
      <div class="pflacon-img" data-reveal><img src="/assets/products/{p['slug']}.png" alt="MLS {p['date']} flacon" loading="lazy" width="450" height="600"></div>
      <div class="pflacon-copy">
        <span class="idx" data-reveal>The flacon</span>
        <h2 data-reveal>Architecture, <em>in steel.</em></h2>
        <p data-reveal>{esc(p['bottle'])}</p>
        <blockquote data-reveal>{esc(p['story'])}</blockquote>
      </div>
    </div>
  </section>

  <section class="pperf">
    <div class="wrap">
      <div class="perf" data-reveal><span class="idx">Longevity</span><p>Awaiting product testing</p></div>
      <div class="perf" data-reveal><span class="idx">Projection</span><p>Awaiting product testing</p></div>
      <p class="fine" data-reveal>This composition is a creative fragrance concept. Performance information will be published once the product has been tested.</p>
    </div>
  </section>

  <section class="pnext">
    <a href="/products/{prev['slug']}/" class="pn"><span class="idx">Previous</span><b>{prev['date']}</b></a>
    <a href="/#collection" class="pn mid"><span class="idx">All</span><b>Collection</b></a>
    <a href="/products/{nxt['slug']}/" class="pn right"><span class="idx">Next</span><b>{nxt['date']}</b></a>
  </section>
</main>
{footer()}
'''
    h += tail('/js/product.js')
    d = os.path.join(ROOT, 'products', p['slug']); os.makedirs(d, exist_ok=True)
    open(os.path.join(d, 'index.html'), 'w', encoding='utf-8').write(h)

home()
for i, p in enumerate(P): product(i, p)

# sitemap + robots
base = 'https://YOUR-DOMAIN.vercel.app'
urls = ['/'] + [f'/products/{p["slug"]}/' for p in P]
open(os.path.join(ROOT, 'sitemap.xml'), 'w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'  <url><loc>{base}{u}</loc></url>\n' for u in urls) + '</urlset>\n')
open(os.path.join(ROOT, 'robots.txt'), 'w').write(f'User-agent: *\nAllow: /\nSitemap: {base}/sitemap.xml\n')
print('built', len(P), 'products')
