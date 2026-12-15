# MLS — Fragrance Collection (static site)

Koi build step nahi chahiye. Vercel par: Framework "Other", Build/Install command khali (vercel.json mein already set hai).

## Structure
- `index.html` — home (3D scroll story, collection, philosophy, contact)
- `products/<date>/index.html` — 5 product pages (17-09, 08-04, 26-11, 12-06, 03-02)
- `data/products.json` — saara copy/notes/SEO. Edit karke `python3 tools/build.py` chalayen to pages dobara ban jate hain.
- `js/config.js` — **WhatsApp / email / Instagram yahan daalen** (order buttons chalne lagenge)
- `js/bottles.js` — 5 bottles ke 3D models
- `assets/products/*.png` — card images (render.html + tools/render_products.py se bante hain)
- `CREATIVE-BRIEF.md` — brand brief, colour palettes, 25 image-generation prompts, SEO (internal, website par nahi dikhta)

Local test: `npx serve .`
Deploy ke baad `sitemap.xml` / `robots.txt` mein `YOUR-DOMAIN.vercel.app` apne domain se badal dein.
