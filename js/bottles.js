import * as THREE from 'three';
import { ConvexGeometry } from '/assets/vendor/addons/ConvexGeometry.js';

/* ---------- shared environment (studio strips reflected by the steel) ---------- */
export function makeEnv(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const e = new THREE.Scene();
  e.background = new THREE.Color(0x3a4048);
  e.add(new THREE.Mesh(new THREE.SphereGeometry(60, 32, 16), new THREE.MeshBasicMaterial({ color: 0x4a515a, side: THREE.BackSide })));
  const strip = (w, h, pos, c, i) => {
    const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide }));
    q.position.set(...pos); q.lookAt(0, 0, 0); e.add(q);
  };
  strip(5, 16, [-9, 2, 6], 0xffffff, 7);
  strip(3, 16, [10, 3, 3], 0xdce8ff, 6);
  strip(16, 3, [0, 10, 3], 0xffffff, 5);
  strip(30, 22, [0, 0, 14], 0x8a929b, 0.45);
  strip(16, 1.5, [0, -6, 9], 0xffeedd, 2.2);
  strip(4, 14, [3, 2, -10], 0xffffff, 4);
  strip(1.5, 9, [-5, 1, 9], 0xdfe8ff, 3.5);
  const tex = pmrem.fromScene(e, 0.02).texture;
  pmrem.dispose();
  return tex;
}

/* ---------- textures ---------- */
let logoTex = null;
export function getLogoTex() {
  if (!logoTex) {
    logoTex = new THREE.TextureLoader().load('/assets/logo-dark.png');
    logoTex.colorSpace = THREE.SRGBColorSpace; logoTex.anisotropy = 8;
  }
  return logoTex;
}
function dateTex(text) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '300 96px "Cormorant Garamond", Georgia, serif';
  g.fillText(text, 256, 84);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

const decalMat = map => new THREE.MeshStandardMaterial({ color: 0xc8ced4, map, transparent: true, metalness: 0.6, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 });
function addDecals(group, z, logoY, logoW, date, dateY, dateW) {
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(logoW, logoW * 623 / 1229), decalMat(getLogoTex()));
  logo.position.set(0, logoY, z + 0.004); group.add(logo);
  if (date) {
    const d = new THREE.Mesh(new THREE.PlaneGeometry(dateW, dateW * 160 / 512), decalMat(dateTex(date)));
    d.position.set(0, dateY, z + 0.004); group.add(d);
  }
}

const chrome = () => new THREE.MeshPhysicalMaterial({ color: 0xf2f5f8, metalness: 1, roughness: 0.08, envMapIntensity: 1.5, clearcoat: 1 });
const steel = (color, rough, flat) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness: rough, flatShading: !!flat, emissive: 0x20242a, envMapIntensity: 1.25 });

/* ---------- caps ---------- */
function cap(kind, x, y, ch) {
  const g = new THREE.Group();
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.34, 40), ch); neck.position.y = 0.1; g.add(neck);
  const lathe = (pts, py) => { const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 64), ch); m.position.y = py; g.add(m); };
  if (kind === 'cyl') lathe([[0, 0], [0.4, 0], [0.42, 0.02], [0.42, 0.28], [0.4, 0.3], [0, 0.3]], 0.2);
  if (kind === 'slim') lathe([[0, 0], [0.2, 0], [0.22, 0.02], [0.22, 0.62], [0.19, 0.66], [0, 0.66]], 0.2);
  if (kind === 'sphere') { const s = new THREE.Mesh(new THREE.SphereGeometry(0.3, 48, 32), ch); s.position.y = 0.46; g.add(s); lathe([[0, 0], [0.26, 0], [0.26, 0.06], [0, 0.06]], 0.2); }
  if (kind === 'disc') lathe([[0, 0], [0.5, 0], [0.52, 0.03], [0.52, 0.17], [0.5, 0.2], [0, 0.2]], 0.2);
  if (kind === 'crown') lathe([[0, 0], [0.26, 0], [0.34, 0.06], [0.3, 0.2], [0.2, 0.34], [0.07, 0.5], [0, 0.52]], 0.2);
  g.position.set(x, y, 0);
  return g;
}

/* ---------- bottle builders. each returns group with body centred near origin ---------- */
const BUILD = {
  /* 17.09: faceted diamond flask */
  '17-09'(date) {
    const g = new THREE.Group(), W = 1.5, H = 2.4, D = 0.5, B = 0.13, hw = W / 2, hh = H / 2, hd = D / 2;
    const pts = [];
    for (const x of [-hw, hw]) for (const y of [-hh, hh]) for (const z of [-hd, hd]) pts.push(new THREE.Vector3(x, y, z));
    pts.push(new THREE.Vector3(0, hh, hd + B), new THREE.Vector3(0, -hh, hd + B), new THREE.Vector3(hw, 0, hd + B), new THREE.Vector3(-hw, 0, hd + B));
    g.add(new THREE.Mesh(new ConvexGeometry(pts), steel(0xbfc5cc, 0.34, true)));
    g.add(cap('cyl', 0, hh - 0.02, chrome()));
    addDecals(g, hd + B, 0, 0.92, null);
    return g;
  },
  /* 08.04: slanted wedge with oval aperture */
  '08-04'(date) {
    const g = new THREE.Group();
    const s = new THREE.Shape(); s.moveTo(-0.55, -1.35); s.lineTo(0.55, -1.35); s.lineTo(0.55, 0.95); s.lineTo(-0.55, 1.35); s.closePath();
    const h = new THREE.Path(); h.absellipse(0.02, 0.4, 0.24, 0.4, 0, Math.PI * 2, true); s.holes.push(h);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.44, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 4, curveSegments: 48 });
    geo.translate(0, 0, -0.22);
    g.add(new THREE.Mesh(geo, steel(0xc3d3e3, 0.2, false)));
    g.add(cap('slim', -0.18, 1.11, chrome()));
    addDecals(g, 0.26, -0.55, 0.7, date, -0.95, 0.42);
    return g;
  },
  /* 26.11: gently twisting column */
  '26-11'(date) {
    const g = new THREE.Group();
    const geo = new THREE.BoxGeometry(1.1, 2.5, 0.56, 1, 120, 1);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const a = 0.3 * y * Math.abs(y);
      const cx = x * Math.cos(a) + z * Math.sin(a), cz = -x * Math.sin(a) + z * Math.cos(a);
      p.setXYZ(i, cx + Math.sin(y * 1.5) * 0.1, y, cz);
    }
    geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, steel(0xa6bdb0, 0.24, false)));
    const topA = 0.3 * 1.25 * 1.25, topX = Math.sin(1.25 * 1.5) * 0.1;
    const c = cap('sphere', topX, 1.23, chrome()); c.rotation.y = topA; g.add(c);
    addDecals(g, 0.285, 0.1, 0.62, date, -0.32, 0.4);
    return g;
  },
  /* 12.06: solid block with circular void */
  '12-06'(date) {
    const g = new THREE.Group(), w = 1.5, h = 1.8, r = 0.14;
    const s = new THREE.Shape();
    s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
    s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2);
    s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
    const hole = new THREE.Path(); hole.absarc(0.28, 0.4, 0.36, 0, Math.PI * 2, true); s.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.68, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 4, curveSegments: 64 });
    geo.translate(0, 0, -0.34);
    g.add(new THREE.Mesh(geo, steel(0x9b9188, 0.4, false)));
    g.add(cap('disc', -0.3, h / 2 - 0.02, chrome()));
    addDecals(g, 0.38, -0.5, 0.78, date, -0.78, 0.45);
    return g;
  },
  /* 03.02: soft oval flask */
  '03-02'(date) {
    const g = new THREE.Group();
    const prof = [[0, -1.3], [0.42, -1.3], [0.62, -1.12], [0.72, -0.4], [0.7, 0.25], [0.56, 0.8], [0.3, 1.05], [0.2, 1.14], [0, 1.14]].map(p => new THREE.Vector2(p[0], p[1]));
    const curve = new THREE.SplineCurve(prof);
    const geo = new THREE.LatheGeometry(curve.getPoints(64).map(v => new THREE.Vector2(Math.max(v.x, 0), v.y)), 96);
    geo.scale(1, 1, 0.52);
    g.add(new THREE.Mesh(geo, steel(0xdccfb2, 0.2, false)));
    g.add(cap('crown', 0, 1.1, chrome()));
    addDecals(g, 0.37, 0.05, 0.58, null);
    return g;
  }
};

/* ---------- public ---------- */
export function createBottle(slug, date, targetHeight = 3) {
  const raw = BUILD[slug](date);
  const box = new THREE.Box3().setFromObject(raw), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  const wrap = new THREE.Group(); raw.position.sub(c); wrap.add(raw);
  const k = targetHeight / size.y; wrap.scale.setScalar(k);
  wrap.userData.size = size.clone().multiplyScalar(k);
  return wrap;
}
