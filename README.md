# MLS — Vetiver Noir (3D scroll website)

Static site, koi build step nahi. Vercel par deploy:

1. vercel.com -> Add New -> Project, ya terminal mein: `npx vercel --prod` (is folder ke andar)
2. Framework Preset: "Other". Build command aur Output directory khali chhor dein.

Local test: `npx serve .` (ES modules ki wajah se file:// se nahi chalta).

Edit karne ki jaga:
- Text: index.html
- Colors: style.css (:root variables)
- 3D / scroll camera positions: main.js (KF array)
- Order button ka link: index.html mein id="cta" aur main.js ke aakhir mein
