// Bevo avatars: 15 low-poly longhorn characters built from three.js primitives.
// Each one matches one of the 15 chosen poses from the Bevo character sheet (TEXAS fan, graduate, cyclist, ...).
// Usage:
//   const av = makeBevo(index, { professor });   // av.root goes in the scene
//   setHandRaised(av, true);                       // ✋ raises the free arm
//   updateBevo(av, { dt, t, moving, seated, bob }); // call every frame
// The character faces +z. Big props (the bike, the suitcase) hide while seated
// in a classroom chair, so a seated Bevo only keeps what it wears or holds.
import * as THREE from 'three';

export const BEVOS = [
  { key: 'texas', name: 'Texas Fan' },
  { key: 'graduate', name: 'Graduate' },
  { key: 'backpacker', name: 'Coffee Run' },
  { key: 'cheer', name: 'Cheerleader' },
  { key: 'scientist', name: 'Scientist' },
  { key: 'aplus', name: 'A+ Student' },
  { key: 'books', name: 'Book Carrier' },
  { key: 'cyclist', name: 'Cyclist' },
  { key: 'phone', name: 'Phone Walker' },
  { key: 'guitar', name: 'Guitarist' },
  { key: 'runner', name: 'Runner' },
  { key: 'traveler', name: 'Traveler' },
  { key: 'zen', name: 'Meditator' },
  { key: 'photo', name: 'Photographer' },
  { key: 'map', name: 'Explorer' },
];

const C = {
  fur: 0xad5a28, furDark: 0x7a3d1a, muzzle: 0xf3e7d3, horn: 0xefe7d6, hoof: 0x3a2a22,
  shirt: 0xe0701f, white: 0xf7f5f0, black: 0x1d1d1f, eye: 0xffffff, pupil: 0x141414,
  wood: 0x8a5a33, metal: 0x6f747c, grey: 0x9a9ea6,
};
const DOWN = new THREE.Vector3(0, -1, 0);
const X_AXIS = new THREE.Vector3(1, 0, 0);
const HAND = 0.34; // shoulder to hand centre
const SHOULDER_Y = 0.9, SHOULDER_X = 0.27, HIP_Y = 0.42, HIP_X = 0.12;

// ---------- shared materials and canvas textures ----------
const mats = new Map();
function mat(color, opacity = 1) {
  const key = color + ':' + opacity;
  if (!mats.has(key)) mats.set(key, new THREE.MeshLambertMaterial({ color, transparent: opacity < 1, opacity }));
  return mats.get(key);
}
const glow = (color) => new THREE.MeshBasicMaterial({ color });
const texs = new Map();
function tex(key, w, h, draw) {
  if (!texs.has(key)) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    texs.set(key, t);
  }
  return texs.get(key);
}
function longhorn(g, cx, cy, s, color) {
  g.fillStyle = g.strokeStyle = color; g.lineWidth = 0.16 * s; g.lineCap = 'round';
  g.beginPath(); g.moveTo(cx - 0.95 * s, cy - 0.42 * s); g.quadraticCurveTo(cx - 0.45 * s, cy + 0.12 * s, cx, cy);
  g.quadraticCurveTo(cx + 0.45 * s, cy + 0.12 * s, cx + 0.95 * s, cy - 0.42 * s); g.stroke();
  g.beginPath(); g.moveTo(cx - 0.3 * s, cy - 0.1 * s); g.lineTo(cx + 0.3 * s, cy - 0.1 * s); g.lineTo(cx + 0.15 * s, cy + 0.55 * s);
  g.quadraticCurveTo(cx, cy + 0.75 * s, cx - 0.15 * s, cy + 0.55 * s); g.closePath(); g.fill();
}
const TEX = {
  texas: () => tex('texas', 256, 96, (g, w, h) => { g.fillStyle = '#fff'; g.font = '900 80px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TEXAS', w / 2, h / 2 + 4); }),
  logo: () => tex('logo', 256, 160, (g, w) => longhorn(g, w / 2, 62, 110, '#fff')),
  aplus: () => tex('aplus', 256, 320, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#cc2a1e'; g.font = 'bold 110px Georgia, serif'; g.fillText('A+', 70, 125);
    g.fillStyle = '#9aa3ad'; for (let i = 0; i < 6; i++) g.fillRect(30, 170 + i * 22, i === 5 ? 120 : 196, 6);
  }),
  map: () => tex('map', 512, 352, (g, w, h) => {
    g.fillStyle = '#bfe3f2'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#9fd18c';
    for (const [x, y, r] of [[120, 120, 90], [200, 210, 80], [380, 120, 70], [420, 250, 90], [60, 290, 60]]) { g.beginPath(); g.ellipse(x, y, r, r * 0.7, 0.4, 0, 7); g.fill(); }
    g.strokeStyle = '#e9c46a'; g.lineWidth = 6; g.beginPath(); g.moveTo(20, 200); g.bezierCurveTo(150, 60, 300, 330, 490, 140); g.stroke();
    g.strokeStyle = '#d62828'; g.setLineDash([12, 10]); g.lineWidth = 5; g.beginPath(); g.moveTo(90, 300); g.lineTo(220, 180); g.lineTo(400, 230); g.stroke();
    g.setLineDash([]); g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 3;
    for (const x of [171, 342]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  }),
};

// ---------- the kit: helpers bound to one character ----------
function geoMesh(geo, color, parent, pos = [0, 0, 0], rot = [0, 0, 0], scale) {
  const m = new THREE.Mesh(geo, typeof color === 'number' ? mat(color) : color);
  if (pos) m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  if (scale) m.scale.set(...scale);
  parent.add(m); return m;
}
const box = (w, h, d, c, p, pos, rot, s) => geoMesh(new THREE.BoxGeometry(w, h, d), c, p, pos, rot, s);
const sph = (r, c, p, pos, s, rot) => geoMesh(new THREE.SphereGeometry(r, 14, 10), c, p, pos, rot, s);
const cyl = (rt, rb, h, c, p, pos, rot, s, seg = 14) => geoMesh(new THREE.CylinderGeometry(rt, rb, h, seg), c, p, pos, rot, s);
const cap = (r, len, c, p, pos, rot, s) => geoMesh(new THREE.CapsuleGeometry(r, len, 4, 10), c, p, pos, rot, s);
const cone = (r, h, c, p, pos, rot) => geoMesh(new THREE.ConeGeometry(r, h, 10), c, p, pos, rot);
const torus = (R, r, c, p, pos, rot, arc = Math.PI * 2) => geoMesh(new THREE.TorusGeometry(R, r, 8, 20, arc), c, p, pos, rot);
function decal(texture, w, h, p, pos, rot, flat = false) {
  const Mat = flat ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new Mat({ map: texture, transparent: true }));
  m.position.set(...pos); if (rot) m.rotation.set(...rot); p.add(m); return m;
}
function group(parent, pos = [0, 0, 0], rot = [0, 0, 0]) { const g = new THREE.Group(); g.position.set(...pos); g.rotation.set(...rot); parent.add(g); return g; }

function makeKit(opts) {
  const root = new THREE.Group();
  const body = group(root);
  const k = { root, body, scenery: [], legsWalk: true, bodyY: 0, free: 'R', update: null };
  const shirt = opts.shirt === undefined ? C.shirt : opts.shirt;
  const sleeve = opts.sleeve ?? shirt ?? C.fur;

  // legs: pivot at the hip, hang along -y
  k.legs = [-1, 1].map((s) => {
    const leg = group(body, [s * HIP_X, HIP_Y, 0]);
    cap(0.1, 0.2, C.fur, leg, [0, -0.17, 0]);
    if (opts.shoes) {
      box(0.17, 0.09, 0.27, opts.shoes, leg, [0, -0.37, 0.04]);
      box(0.18, 0.025, 0.28, C.white, leg, [0, -0.41, 0.04]);
    } else cyl(0.1, 0.11, 0.09, C.hoof, leg, [0, -0.37, 0]);
    leg.userData.rest = leg.quaternion.clone();
    return leg;
  });
  // torso
  k.torso = cap(0.23, 0.15, shirt ?? C.fur, body, [0, 0.7, 0], [0, 0, 0], [1.05, 1, 0.9]);
  if (shirt != null) cyl(0.2, 0.2, 0.06, C.fur, body, [0, 0.4, 0], [0, 0, 0], [1.05, 1, 0.9]); // fur below the hem
  if (opts.decal === 'texas') decal(TEX.texas(), 0.3, 0.12, body, [0, 0.74, 0.222], null, true);
  if (opts.decal === 'logo') decal(TEX.logo(), 0.3, 0.19, body, [0, 0.77, 0.218]);
  // tail
  cyl(0.018, 0.018, 0.26, C.fur, body, [0, 0.44, -0.27], [0.7, 0, 0]);
  sph(0.05, C.furDark, body, [0, 0.35, -0.37], [1, 1.4, 1]);
  // arms: pivot at the shoulder
  const arm = (s) => {
    const a = group(body, [s * SHOULDER_X, SHOULDER_Y, 0]);
    cap(0.075, 0.2, C.fur, a, [0, -0.17, 0]);
    cyl(0.092, 0.095, 0.13, sleeve, a, [0, -0.06, 0]);
    a.userData.hand = sph(0.085, C.fur, a, [0, -HAND, 0]);
    a.userData.side = s;
    return a;
  };
  k.armL = arm(-1); k.armR = arm(1);
  // head
  const head = k.head = group(body, [0, 1.33, 0]);
  sph(0.3, C.fur, head, [0, 0, 0], [1.05, 0.95, 0.95]);
  sph(0.2, C.muzzle, head, [0, -0.1, 0.21], [1.2, 0.78, 0.75]);
  for (const s of [-1, 1]) {
    k['eye' + s] = [sph(0.075, C.eye, head, [s * 0.11, 0.07, 0.25], [1, 1.15, 0.6]), sph(0.038, C.pupil, head, [s * 0.1, 0.06, 0.296])];
    sph(0.026, C.furDark, head, [s * 0.065, -0.06, 0.352]);
    sph(0.09, C.fur, head, [s * 0.33, 0.04, 0.02], [1.6, 0.6, 0.9], [0, 0, -s * 0.4]);
    sph(0.05, 0xe8a07a, head, [s * 0.36, 0.035, 0.07], [1.5, 0.4, 0.6], [0, 0, -s * 0.4]);
    cyl(0.05, 0.055, 0.16, C.horn, head, [s * 0.3, 0.17, -0.02], [0, 0, Math.PI / 2]);
    cone(0.05, 0.18, C.horn, head, [s * 0.39, 0.27, -0.02], [0, 0, -s * 0.35]);
  }
  if (opts.mouth === 'open') sph(0.05, 0x6b1f1a, head, [0, -0.165, 0.33], [1.2, 0.8, 0.5]);
  else torus(0.045, 0.011, C.furDark, head, [0, -0.15, 0.352], [0, 0, Math.PI], Math.PI);
  for (const [x, z, r] of [[-0.07, 0.04, 0.3], [0, 0.01, 0], [0.07, 0.04, -0.3]]) cone(0.05, 0.12, C.furDark, head, [x, 0.3, z], [0, 0, r]);

  // ----- pose helpers -----
  k.aim = (a, x, y, z) => { // point arm a at (x,y,z) in body space; returns the hand position
    const d = new THREE.Vector3(x, y, z).sub(a.position).normalize();
    a.quaternion.setFromUnitVectors(DOWN, d);
    return a.position.clone().addScaledVector(d, HAND);
  };
  k.legAim = (leg, x, y, z) => leg.quaternion.setFromUnitVectors(DOWN, new THREE.Vector3(x, y, z).normalize());
  k.stride = (a = 0.35) => { k.legs[0].rotation.x = -a; k.legs[1].rotation.x = a; };
  k.sitLegs = (a = -Math.PI / 2) => { for (const l of k.legs) l.rotation.x = a; k.legsWalk = false; };
  k.grip = (a, obj) => { root.updateMatrixWorld(true); a.attach(obj); }; // keep obj in the hand when the arm moves
  k.hookem = (a) => { for (const s of [-1, 1]) cyl(0.017, 0.017, 0.1, C.fur, a, [s * 0.04, -HAND - 0.1, 0.02]); };
  k.prop = (pos, rot, parent = body) => group(parent, pos, rot);
  k.scene = (obj) => { k.scenery.push(obj); return obj; };
  k.closeEyes = () => {
    for (const s of [-1, 1]) { for (const m of k['eye' + s]) m.visible = false; torus(0.05, 0.012, C.furDark, head, [s * 0.11, 0.06, 0.27], [0, 0, Math.PI], Math.PI); }
  };
  k.goggles = (lens = 0x7fd6d0, strap = C.black) => {
    torus(0.3, 0.022, strap, head, [0, 0.07, 0], [Math.PI / 2, 0, 0]);
    for (const s of [-1, 1]) {
      cyl(0.085, 0.085, 0.06, strap, head, [s * 0.11, 0.07, 0.27], [Math.PI / 2, 0, 0]);
      cyl(0.075, 0.075, 0.065, mat(lens, 0.55), head, [s * 0.11, 0.07, 0.275], [Math.PI / 2, 0, 0]);
    }
  };
  k.backpack = (color, trim) => {
    const b = k.prop([0, 0.74, -0.27]);
    box(0.38, 0.44, 0.18, color, b, [0, 0, 0]);
    box(0.3, 0.18, 0.06, trim ?? color, b, [0, -0.1, -0.11]);
    for (const s of [-1, 1]) box(0.045, 0.3, 0.04, trim ?? C.black, body, [s * 0.19, 0.86, 0.16], [0.2, 0, s * 0.12]);
    return b;
  };
  return k;
}

// ---------- the 24 characters ----------
const POSES = {
  texas(k) {
    k.hookem(k.armL); k.aim(k.armL, -0.6, 1.4, 0.15);
    k.aim(k.armR, 0.32, 0.55, 0.05); k.backpack(0x4a4d52, 0x2c2e31);
    k.free = 'L';
  },
  graduate(k) {
    cyl(0.26, 0.37, 0.78, C.black, k.body, [0, 0.62, -0.01]);
    for (const s of [-1, 1]) { box(0.07, 0.48, 0.02, C.white, k.body, [s * 0.1, 0.74, 0.27], [-0.12, 0, s * 0.08]); box(0.072, 0.05, 0.022, C.shirt, k.body, [s * 0.105, 0.56, 0.296], [-0.12, 0, s * 0.08]); }
    k.hookem(k.armL); k.aim(k.armL, -0.6, 1.45, 0.1);
    const h = k.aim(k.armR, 0.46, 0.68, 0.2);
    const scroll = cyl(0.035, 0.035, 0.3, C.white, k.body, [h.x, h.y + 0.05, h.z + 0.02]);
    cyl(0.038, 0.038, 0.04, 0xc0392b, scroll, [0, 0, 0]);
    k.grip(k.armR, scroll); k.mortarboard = 0xe0701f;
  },
  backpacker(k) {
    k.backpack(0xe8a920, 0x3d6fb6); k.stride();
    const h = k.aim(k.armR, 0.45, 0.72, 0.25);
    const cup = k.prop([h.x, h.y + 0.07, h.z]);
    cyl(0.06, 0.048, 0.17, C.white, cup, [0, 0, 0]); cyl(0.062, 0.056, 0.06, 0xc8742c, cup, [0, -0.01, 0]); cyl(0.064, 0.064, 0.025, 0x3a2a22, cup, [0, 0.095, 0]);
    k.grip(k.armR, cup); k.aim(k.armL, -0.4, 0.55, -0.1);
  },
  cheer(k) {
    for (const a of [k.armL, k.armR]) {
      const h = k.aim(a, a.userData.side * 0.62, 1.35, 0.15);
      const pom = k.prop([h.x, h.y, h.z]);
      for (let i = 0; i < 18; i++) {
        const u = Math.acos(1 - 2 * (i + 0.5) / 18), v = i * 2.4;
        sph(0.06, i % 3 ? C.shirt : C.white, pom, [Math.sin(u) * Math.cos(v) * 0.11, Math.cos(u) * 0.11, Math.sin(u) * Math.sin(v) * 0.11]);
      }
      k.grip(a, pom);
    }
  },
  scientist(k) {
    box(0.06, 0.32, 0.01, C.black, k.body, [0, 0.8, 0.24], [-0.1, 0, 0]);
    k.goggles();
    const h = k.aim(k.armR, 0.52, 1.25, 0.18);
    const f = k.prop([h.x, h.y + 0.1, h.z + 0.02]);
    cyl(0.03, 0.11, 0.18, mat(0xdff5ff, 0.45), f, [0, 0, 0]); cyl(0.032, 0.032, 0.1, mat(0xdff5ff, 0.45), f, [0, 0.14, 0]);
    cyl(0.05, 0.1, 0.1, mat(0x6fcf4f, 0.9), f, [0, -0.04, 0]);
    sph(0.018, mat(0x9be37a), f, [0.02, 0.05, 0]); sph(0.014, mat(0x9be37a), f, [-0.01, 0.2, 0]);
    k.grip(k.armR, f); k.aim(k.armL, -0.2, 0.6, 0.3); k.free = 'L';
  },
  aplus(k) {
    const h = k.aim(k.armR, 0.45, 0.85, 0.22);
    const paper = decal(TEX.aplus(), 0.26, 0.33, k.body, [h.x + 0.04, h.y + 0.08, h.z + 0.04], [0, -0.2, -0.08]);
    k.grip(k.armR, paper); k.aim(k.armL, -0.44, 0.62, -0.05); k.free = 'L';
  },
  books(k) {
    const st = k.prop([0, 0.78, 0.32]);
    [0x2f6db5, 0xc0392b, 0x2e8b57, 0x2f6db5, 0x6b4f2a].forEach((c, i) => {
      box(0.36, 0.07, 0.26, c, st, [((i * 7) % 3 - 1) * 0.015, i * 0.075, 0], [0, (i % 2 ? 1 : -1) * 0.05, 0]);
      box(0.34, 0.055, 0.25, C.white, st, [((i * 7) % 3 - 1) * 0.015 + 0.012, i * 0.075, 0.005], [0, (i % 2 ? 1 : -1) * 0.05, 0]);
    });
    k.aim(k.armL, -0.21, 0.74, 0.32); k.aim(k.armR, 0.21, 0.74, 0.32); k.stride();
  },
  cyclist(k) {
    const helm = sph(0.32, C.shirt, k.head, [0, 0.07, -0.02], [1.02, 0.85, 1.05]);
    helm.geometry = new THREE.SphereGeometry(0.32, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    for (const x of [-0.08, 0.08]) box(0.03, 0.02, 0.5, C.white, k.head, [x, 0.335, -0.02], [0, 0, 0]);
    const bike = k.scene(k.prop([0, 0, 0.05], [0, 0, 0], k.root));
    const frame = 0x8fb3b0;
    k.wheels = [-0.45, 0.45].map((z) => {
      const w = group(bike, [0, 0.3, z]);
      torus(0.28, 0.03, 0x222222, w, [0, 0, 0], [0, Math.PI / 2, 0]);
      for (let i = 0; i < 3; i++) box(0.01, 0.54, 0.01, C.metal, w, [0, 0, 0], [i * Math.PI / 3, 0, 0]);
      return w;
    });
    const bar = (a, b) => { const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b); const m = cyl(0.025, 0.025, va.distanceTo(vb), frame, bike); m.position.copy(va).add(vb).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize()); };
    bar([0, 0.3, -0.45], [0, 0.33, 0]); bar([0, 0.33, 0], [0, 0.62, -0.12]); bar([0, 0.3, -0.45], [0, 0.62, -0.12]);
    bar([0, 0.33, 0], [0, 0.72, 0.36]); bar([0, 0.62, -0.12], [0, 0.72, 0.36]); bar([0, 0.3, 0.45], [0, 0.86, 0.4]);
    box(0.5, 0.03, 0.03, 0x333333, bike, [0, 0.86, 0.4]); box(0.14, 0.04, 0.24, 0x222222, bike, [0, 0.66, -0.14]);
    k.bodyY = 0.27; k.legsWalk = false;
    k.legAim(k.legs[0], 0, -0.75, 0.6); k.legAim(k.legs[1], 0, -0.9, 0.2);
    k.aim(k.armL, -0.2, 0.62, 0.37); k.aim(k.armR, 0.2, 0.62, 0.37);
    k.update = (av, s) => { for (const w of av.k.wheels) w.rotation.x += s.moving ? s.dt * 9 : 0; };
  },
  phone(k) {
    box(0.04, 0.6, 0.03, 0x6b4423, k.body, [0, 0.72, 0.22], [0, 0, 0.75]);
    box(0.26, 0.2, 0.1, 0x8b5a2b, k.body, [-0.32, 0.45, 0.08]);
    box(0.27, 0.07, 0.11, 0x6b4423, k.body, [-0.32, 0.53, 0.085]);
    const h = k.aim(k.armR, 0.3, 1.15, 0.32);
    const ph = box(0.075, 0.14, 0.015, C.black, k.body, [h.x - 0.02, h.y + 0.06, h.z + 0.02], [0, -0.5, 0]);
    k.grip(k.armR, ph); k.aim(k.armL, -0.32, 0.55, 0.1); k.stride(); k.head.rotation.y = 0.25; k.free = 'L';
  },
  guitar(k) {
    const g = k.prop([0.02, 0.66, 0.3], [0, 0, -0.95]);
    const wood = 0xc98b4a;
    sph(0.21, wood, g, [0, -0.08, 0], [1, 1, 0.35]); sph(0.16, wood, g, [0, 0.16, 0], [1, 1, 0.35]);
    cyl(0.06, 0.06, 0.01, C.black, g, [0, 0.03, 0.075], [Math.PI / 2, 0, 0]);
    box(0.06, 0.6, 0.03, 0x5a3820, g, [0, 0.5, 0.03]); box(0.09, 0.12, 0.035, 0x3b2414, g, [0, 0.85, 0.03]);
    box(0.12, 0.03, 0.02, 0x3b2414, g, [0, -0.17, 0.075]);
    k.aim(k.armR, 0.42, 1.0, 0.36); k.aim(k.armL, -0.04, 0.66, 0.42);
    k.notes = [[0.45, 1.75, 0.1], [-0.42, 1.6, 0.15]].map(([x, y, z]) => {
      const n = k.prop([x, y, z]); sph(0.04, C.black, n, [0, 0, 0], [1.3, 1, 0.6]); box(0.012, 0.14, 0.012, C.black, n, [0.04, 0.07, 0]); return n;
    });
    k.update = (av, s) => av.k.notes.forEach((n, i) => { n.position.y = 1.65 + Math.sin(s.t * 2 + i * 2) * 0.08; });
  },
  runner(k) {
    torus(0.3, 0.035, C.white, k.head, [0, 0.12, -0.01], [Math.PI / 2 - 0.15, 0, 0]);
    k.stride(0.55); k.aim(k.armL, -0.35, 0.65, 0.3); k.aim(k.armR, 0.35, 0.68, -0.25);
    k.update = (av, s) => {
      if (s.seated) return;
      const w = s.moving ? Math.sin(s.bob) * 0.7 : 0;
      av.k.armL.rotation.x = -0.6 - w; av.k.armR.rotation.x = 0.5 + w;
    };
    k.runnerArms = true;
  },
  traveler(k) {
    box(0.06, 0.3, 0.015, 0x1f3a5f, k.body, [0, 0.8, 0.235], [-0.12, 0, 0]);
    box(0.08, 0.05, 0.02, 0x1f3a5f, k.body, [0, 0.96, 0.22]);
    const h = k.aim(k.armL, -0.5, 0.55, -0.08);
    const s = k.scene(k.prop([h.x - 0.08, 0.02, h.z - 0.2], [0, 0, 0.25]));
    box(0.2, 0.46, 0.32, 0x5b7088, s, [0, 0.27, 0]); box(0.21, 0.02, 0.33, 0x4a5d73, s, [0, 0.27, 0]);
    for (const z of [-0.12, 0.12]) cyl(0.035, 0.035, 0.03, C.black, s, [0, 0.03, z], [0, 0, Math.PI / 2]);
    cyl(0.012, 0.012, 0.32, C.metal, s, [0.02, 0.62, 0.05]); box(0.03, 0.03, 0.12, C.black, s, [0.02, 0.78, 0.05]);
    s.position.set(h.x + 0.2, -0.02, h.z - 0.05); s.rotation.z = 0.35;
    k.stride(); k.aim(k.armR, 0.4, 0.6, 0.2); k.free = 'R';
  },
  zen(k) {
    k.closeEyes(); k.bodyY = -0.3; k.legsWalk = false;
    k.legAim(k.legs[0], 0.55, -0.05, 0.85); k.legAim(k.legs[1], -0.55, -0.12, 0.85);
    for (const a of [k.armL, k.armR]) { k.aim(a, a.userData.side * 0.42, 0.45, 0.28); torus(0.03, 0.01, C.fur, a, [0, -HAND - 0.07, 0.03], [Math.PI / 2, 0, 0]); }
    k.update = (av, s) => { if (!s.seated) av.k.body.position.y = av.k.bodyY + 0.06 + Math.sin(s.t * 1.6) * 0.04; };
    k.free = 'R';
  },
  photo(k) {
    const cam = k.prop([0, 1.27, 0.48]);
    box(0.28, 0.17, 0.1, C.black, cam, [0, 0, 0]); box(0.1, 0.05, 0.08, C.black, cam, [-0.04, 0.1, 0]);
    cyl(0.065, 0.07, 0.1, 0x3a3d42, cam, [0.02, -0.01, 0.09], [Math.PI / 2, 0, 0]);
    cyl(0.05, 0.05, 0.01, mat(0x5a8fb8), cam, [0.02, -0.01, 0.141], [Math.PI / 2, 0, 0]);
    box(0.05, 0.03, 0.02, C.grey, cam, [0.1, 0.05, 0.05]);
    k.aim(k.armL, -0.15, 1.2, 0.46); k.aim(k.armR, 0.15, 1.2, 0.46);
  },
  map(k) {
    k.backpack(0x5c5a3e, 0x3b3a28);
    const m = k.prop([0, 0.98, 0.42], [-0.35, 0, 0]);
    const t = TEX.map();
    [-1, 0, 1].forEach((i) => {
      const tt = t.clone(); tt.needsUpdate = true; tt.repeat.set(1 / 3, 1); tt.offset.set((i + 1) / 3, 0);
      decal(tt, 0.22, 0.42, m, [i * 0.21, 0, -Math.abs(i) * 0.04], [0, -i * 0.35, 0]);
    });
    k.aim(k.armL, -0.3, 0.9, 0.38); k.aim(k.armR, 0.3, 0.9, 0.38); k.head.rotation.x = 0.18;
  },
};

// ---------- public API ----------
const LAB = new Set(['scientist']);
const SHIRTS = {
  texas: { decal: 'texas' }, cheer: { decal: 'logo', mouth: 'open' }, runner: { decal: 'logo', shoes: 0x1f2f55, sleeve: C.fur },
  zen: { decal: 'logo' }, photo: { decal: 'logo' }, cyclist: { shirt: C.shirt, sleeve: C.white }, graduate: { shirt: C.black, sleeve: C.black },
  traveler: { shirt: 0xc9692b }, guitar: { decal: 'logo' },
};

export function bevoIndexFor(id) { // stable fallback when a peer has no avatar index
  let h = 0; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % BEVOS.length;
}

export function makeBevo(index, { professor = false } = {}) {
  const i = ((index | 0) % BEVOS.length + BEVOS.length) % BEVOS.length;
  const { key, name } = BEVOS[i];
  const opts = { ...(SHIRTS[key] || {}) };
  if (LAB.has(key)) { opts.shirt = C.white; opts.sleeve = C.white; }
  const k = makeKit(opts);
  if (LAB.has(key)) { // lab coat tails over the torso
    cyl(0.25, 0.31, 0.5, C.white, k.body, [0, 0.55, -0.01], null, [1, 1, 0.92]);
    box(0.08, 0.5, 0.01, 0x8a96a3, k.body, [0, 0.66, 0.255]);
  }
  POSES[key](k);
  if (professor || k.mortarboard) {
    const tassel = k.mortarboard || 0xf2c230;
    cyl(0.2, 0.22, 0.12, C.black, k.head, [0, 0.27, 0]);
    box(0.56, 0.04, 0.56, C.black, k.head, [0, 0.34, 0], [0, Math.PI / 4, 0]);
    cyl(0.012, 0.012, 0.2, tassel, k.head, [0.2, 0.26, 0.2]); sph(0.03, tassel, k.head, [0.2, 0.15, 0.2]);
  }
  k.body.position.y = k.bodyY;
  if (k.legsHidden) for (const l of k.legs) l.visible = false;
  for (const l of k.legs) l.userData.rest = l.quaternion.clone();
  const freeArm = k.free === 'L' ? k.armL : k.armR;
  freeArm.userData.rest = freeArm.quaternion.clone();
  freeArm.userData.up = new THREE.Quaternion().setFromUnitVectors(DOWN, new THREE.Vector3(freeArm.userData.side * 0.25, 1, 0.08).normalize());
  const pickables = [];
  k.body.traverse((o) => { if (o.isMesh && !k.scenery.some((s) => s === o || isChild(o, s))) pickables.push(o); });
  return { root: k.root, k, key, name, index: i, pickables, freeArm, raised: false, seated: null };
}
function isChild(o, parent) { for (let p = o.parent; p; p = p.parent) if (p === parent) return true; return false; }

export function setHandRaised(av, raised) {
  av.raised = !!raised;
  av.freeArm.quaternion.copy(raised ? av.freeArm.userData.up : av.freeArm.userData.rest);
}

const tmpQ = new THREE.Quaternion();
export function updateBevo(av, { dt = 0, t = 0, moving = false, seated = false, bob = 0 } = {}) {
  const k = av.k;
  if (av.seated !== seated) { // switch between the pose and sitting in a classroom chair
    av.seated = seated;
    for (const s of k.scenery) s.visible = !seated;
    for (const l of k.legs) {
      l.visible = seated || !k.legsHidden;
      if (seated) l.quaternion.setFromAxisAngle(X_AXIS, -Math.PI / 2); else l.quaternion.copy(l.userData.rest);
    }
  }
  if (seated) k.body.position.y = 0.12;
  else {
    k.body.position.y = k.bodyY + (k.legsWalk ? Math.abs(Math.sin(bob)) * 0.06 : 0);
    if (k.legsWalk) for (const [i, l] of k.legs.entries()) {
      l.quaternion.copy(l.userData.rest);
      if (moving || Math.abs(bob) > 0.05) l.quaternion.multiply(tmpQ.setFromAxisAngle(X_AXIS, Math.sin(bob) * 0.55 * (i ? 1 : -1)));
    }
  }
  if (k.update) k.update(av, { dt, t, moving, seated, bob });
  if (av.raised) av.freeArm.quaternion.copy(av.freeArm.userData.up);
}
