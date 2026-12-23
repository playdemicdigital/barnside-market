// Barnside Market: harvest, stock stalls, ring up customers, build out the farm.
import * as THREE from '../vendor/three.module.min.js';
import {
  MAT, C, ITEM, CROP, P, box, mesh, makeItem, setItemModel, makeCharacter, animateCharacter, makeChicken, makeCow,
  makeStall, makeCounter, makeCashPad, makePen, makeHut, makeTrough, makeTray, makePad, makeCompost, makeScenery,
  makeMarketFloor, makeArrow, makeGuide, makeGrassTexture,
} from './build.js';
import * as Assets from './assets.js';
import { audio, sfx, bgm } from './audio.js';
import { LEVELS, MAP_STOPS } from './levels.js';
import { Nav } from './nav.js';
import { renderMap, progress, starsHtml, STAR } from './menu.js';

// ================================================================ data (set per level by useLevel)
const SAVE_KEY = 'barnside-market-v2', OLD_SAVE_KEY = 'barnside-market-v1';
const PEN_W = 5.4, PEN_D = 3.4;
let LV, L, PRODUCTS, FIELDS, PENS, PADS, COUNTER, TILL, CASH, COMPOST;
/** Things upgrades can change; reset whenever a level is (re)built. */
const mods = {};
function useLevel(def) {
  LV = def; L = def.bounds; PRODUCTS = def.products; FIELDS = def.fields; PENS = def.stations; PADS = def.pads;
  COUNTER = def.counter; TILL = def.till; CASH = def.cash; COMPOST = def.compost;
  Object.assign(mods, { stallCap: 10, helperCap: 4, helperSpeed: 3.7, regrow: 1, price: 1, payCashier: 0.55 });
}
useLevel(LEVELS[0]);

// ================================================================ icons (inline SVG for labels and HUD)
const svg = inner => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${inner}</svg>`;
const ICON = {
  wheat: svg('<rect x="2.5" y="6.5" width="19" height="12" rx="2.5" fill="#f1bd3a" stroke="#3a2a1f" stroke-width="1.6"/><path d="M8 6.5v12M16 6.5v12" stroke="#b97f14" stroke-width="2"/>'),
  tomato: svg('<circle cx="12" cy="13.5" r="8" fill="#e5483c" stroke="#3a2a1f" stroke-width="1.6"/><path d="M12 7.5l-3-2.5 3 .6 0-2.6 0 2.6 3-.6z" fill="#4faa3c" stroke="#2c6b25" stroke-width="1.4" stroke-linejoin="round"/>'),
  egg: svg('<ellipse cx="12" cy="13" rx="6.6" ry="8.4" fill="#fff3dd" stroke="#3a2a1f" stroke-width="1.6"/>'),
  milk: svg('<path d="M9 2.5h6v4l2.5 3.5v10a1.5 1.5 0 0 1-1.5 1.500H8a1.500 1.500 0 0 1-1.500-1.500v-10L9 6.500z" fill="#fff" stroke="#3a2a1f" stroke-width="1.6" stroke-linejoin="round"/><rect x="6.500" y="12" width="11" height="5" fill="#4b8fe0"/><rect x="8.5" y="1.5" width="7" height="2.6" rx="1" fill="#4b8fe0" stroke="#3a2a1f" stroke-width="1.2"/>'),
  corn: svg('<ellipse cx="12" cy="10.5" rx="4.6" ry="8.200" fill="#f7d44a" stroke="#3a2a1f" stroke-width="1.6"/><path d="M4.5 11c1 7 4 10.500 7.500 11 3.500-.5 6.500-4 7.500-11-3 1.500-5 4-7.500 7.500C9.500 15 7.500 12.500 4.500 11z" fill="#4faa3c" stroke="#3a2a1f" stroke-width="1.500" stroke-linejoin="round"/>'),
  berry: svg('<path d="M12 22c-4.500-2.500-7.500-7-7.500-11A4.500 4.500 0 0 1 9 6.500h6a4.500 4.500 0 0 1 4.500 4.500c0 4-3 8.500-7.500 11z" fill="#e23a55" stroke="#3a2a1f" stroke-width="1.600" stroke-linejoin="round"/><path d="M12 7.500l-4-3.500 4 1 0-3 0 3 4-1z" fill="#4faa3c" stroke="#2c6b25" stroke-width="1.400" stroke-linejoin="round"/>'),
  cash: svg('<rect x="2" y="6" width="20" height="12" rx="2.500" fill="#7fd68b" stroke="#3a2a1f" stroke-width="1.600"/><circle cx="12" cy="12" r="3.200" fill="#eafbe9" stroke="#3a2a1f" stroke-width="1.400"/>'),
  bag: svg('<path d="M4 10h16l-1.500 10a1.500 1.500 0 0 1-1.500 1.300H7a1.500 1.500 0 0 1-1.500-1.300z" fill="#d9a55b" stroke="#3a2a1f" stroke-width="1.600" stroke-linejoin="round"/><path d="M7.500 10a4.500 4.500 0 0 1 9 0" fill="none" stroke="#3a2a1f" stroke-width="1.800"/>'),
  boot: svg('<path d="M8 3h6v10l6 3v4.500H6V13z" fill="#b5713d" stroke="#3a2a1f" stroke-width="1.600" stroke-linejoin="round"/><path d="M6 18h14" stroke="#3a2a1f" stroke-width="1.600"/>'),
  person: svg('<circle cx="12" cy="7.500" r="4.200" fill="#f3c9a0" stroke="#3a2a1f" stroke-width="1.600"/><path d="M4.500 21a7.500 7.500 0 0 1 15 0z" fill="#58b86a" stroke="#3a2a1f" stroke-width="1.600" stroke-linejoin="round"/>'),
  carrot: svg('<path d="M12 22c-3-3-5.500-8-5-12.500C7.300 7 9.500 6 12 6s4.700 1 5 3.500c.5 4.500-2 9.500-5 12.500z" fill="#f08a2e" stroke="#3a2a1f" stroke-width="1.600" stroke-linejoin="round"/><path d="M12 6.500V2M12 6l-3.500-3M12 6l3.500-3" stroke="#3c8c33" stroke-width="2" stroke-linecap="round"/>'),
  pumpkin: svg('<ellipse cx="12" cy="14" rx="9.500" ry="7.500" fill="#e8792b" stroke="#3a2a1f" stroke-width="1.600"/><path d="M12 7c-3.500 2.500-3.500 11.500 0 14.500M12 7c3.500 2.500 3.500 11.500 0 14.500" fill="none" stroke="#b85a18" stroke-width="1.400"/><path d="M12 7V3" stroke="#3c8c33" stroke-width="2.600" stroke-linecap="round"/>'),
  sunflower: svg('<g fill="#f4c430" stroke="#3a2a1f" stroke-width="1.200"><circle cx="12" cy="4.500" r="3.200"/><circle cx="12" cy="19.500" r="3.200"/><circle cx="4.500" cy="12" r="3.200"/><circle cx="19.500" cy="12" r="3.200"/><circle cx="6.700" cy="6.700" r="3.200"/><circle cx="17.300" cy="6.700" r="3.200"/><circle cx="6.700" cy="17.300" r="3.200"/><circle cx="17.300" cy="17.300" r="3.200"/></g><circle cx="12" cy="12" r="4.600" fill="#7a4a22" stroke="#3a2a1f" stroke-width="1.400"/>'),
  wool: svg('<g fill="#fff" stroke="#3a2a1f" stroke-width="1.600"><circle cx="8" cy="10" r="5"/><circle cx="16" cy="10" r="5"/><circle cx="7" cy="15.500" r="5"/><circle cx="17" cy="15.500" r="5"/><circle cx="12" cy="13" r="5.500"/></g><circle cx="12" cy="13" r="5" fill="#fff"/>'),
  honey: svg('<path d="M6 8h12l1.500 3v8a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2v-8z" fill="#f2b632" stroke="#3a2a1f" stroke-width="1.600" stroke-linejoin="round"/><rect x="6" y="3.500" width="12" height="4.500" rx="1.500" fill="#e5483c" stroke="#3a2a1f" stroke-width="1.600"/><path d="M8 13h8" stroke="#fff6e3" stroke-width="3" stroke-linecap="round"/>'),
  bread: svg('<path d="M3.500 13c0-4 3.500-6.500 8.500-6.500s8.500 2.500 8.500 6.500v3.500a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" fill="#c98a45" stroke="#3a2a1f" stroke-width="1.600" stroke-linejoin="round"/><path d="M8 9.500l1.500 3M12 8.500l1.500 3M16 9.500l1.500 3" stroke="#7a4a22" stroke-width="1.800" stroke-linecap="round"/>'),
  pie: svg('<path d="M3 12h18l-2.500 6.500h-13z" fill="#c9cdd3" stroke="#3a2a1f" stroke-width="1.600" stroke-linejoin="round"/><path d="M3.500 12c0-4 4-6.500 8.500-6.500s8.500 2.500 8.500 6.500z" fill="#e79a3c" stroke="#3a2a1f" stroke-width="1.600" stroke-linejoin="round"/><path d="M8 8l8 4M16 8l-8 4" stroke="#b56a1c" stroke-width="1.600" stroke-linecap="round"/>'),
  crate: svg('<rect x="3" y="6" width="18" height="14" rx="2" fill="#d9a55b" stroke="#3a2a1f" stroke-width="1.600"/><path d="M3 11h18M3 15.500h18" stroke="#3a2a1f" stroke-width="1.400"/><path d="M12 2.500v5M9.500 4.500L12 2l2.500 2.500" fill="none" stroke="#2e7d4f" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'),
  clock: svg('<circle cx="12" cy="12" r="9" fill="#fff" stroke="#3a2a1f" stroke-width="1.800"/><path d="M12 6.500V12l3.500 2.500" fill="none" stroke="#3a2a1f" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>'),
  sprout: svg('<path d="M12 21v-9" stroke="#3c8c33" stroke-width="2.600" stroke-linecap="round"/><path d="M12 13c-1-5-4.500-7-8.500-7 0 5 3.500 7.500 8.500 7zM12 11c.5-4.500 3.500-6.500 8-6.500 0 4.500-3 7-8 6.500z" fill="#66c263" stroke="#3a2a1f" stroke-width="1.600" stroke-linejoin="round"/>'),
  tag: svg('<path d="M3 4h8.500l9.500 9.500-7.500 7.500L4 11.500z" fill="#ffd23a" stroke="#3a2a1f" stroke-width="1.600" stroke-linejoin="round" transform="translate(0 -1)"/><circle cx="8" cy="7.500" r="1.800" fill="#fff6e3" stroke="#3a2a1f" stroke-width="1.400"/>'),
  walk: svg('<circle cx="12" cy="12" r="9" fill="#fff6e3" stroke="#3a2a1f" stroke-width="1.600"/><circle cx="12" cy="12" r="3.600" fill="#ffd23a" stroke="#3a2a1f" stroke-width="1.600"/>'),
};
document.querySelectorAll('[data-ic]').forEach(el => { el.innerHTML = ICON[el.dataset.ic]; });
document.getElementById('moneyIc').innerHTML = ICON.cash;
document.getElementById('loadIc').innerHTML = ICON.bag;
document.getElementById('starIc').innerHTML = STAR(true, 24);

// ================================================================ renderer and scene
const $ = id => document.getElementById(id);
const canvas = $('game');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (err) {
  $('playBtn').textContent = 'This device could not start 3D graphics';
  throw err;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(C.grass);
const camera = new THREE.PerspectiveCamera(50, 1, 2, 140);
const CAM_OFF = new THREE.Vector3(0, 15.5, 12.5);
const CAM_LOOK = new THREE.Vector3();
let W = 1, H = 1;

scene.add(new THREE.HemisphereLight(0xffffff, 0xc8e0a8, 2.1));
const sun = new THREE.DirectionalLight(0xfff1d4, 2.0);
sun.position.set(-13, 30, 14);
sun.target.position.set(0, 0, 1.5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -27, right: 27, top: 27, bottom: -27, near: 2, far: 80 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);

const grassTex = makeGrassTexture();
grassTex.repeat.set(260 / 16, 260 / 16); // one tile covers 16 x 16 units
grassTex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshLambertMaterial({ map: grassTex }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
scene.add(ground);
// everything that belongs to the current level hangs off `world`, so a level can be swapped out whole
let world = new THREE.Group();
scene.add(world);

function resize() {
  W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight;
  renderer.setSize(W, H, false);
  camera.aspect = W / H;
  // keep about the same width of farm in view on any screen shape
  const half = Math.atan(Math.tan(THREE.MathUtils.degToRad(13.5)) / camera.aspect);
  camera.fov = THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(half * 2), 30, 62);
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);

// ================================================================ small helpers
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3();
const rand = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const d2 = (ax, az, bx, bz) => (ax - bx) * (ax - bx) + (az - bz) * (az - bz);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const floorY = (x, z) => (Math.abs(x) < 11.2 && z > L.marketZ0 - 0.2 && z < L.marketZ1 + 0.2 ? 0.06 : 0);
function lerpAngle(a, b, t) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

// ---------- labels: DOM tags pinned to points in the world
const labelRoot = $('labels');
const labels = new Set();
function addLabel(cls, x, y, z, html = '', anchor = '-50%,-100%') {
  const el = document.createElement('div');
  el.className = 'lb ' + cls; el.innerHTML = html; el.style.display = 'none';
  labelRoot.appendChild(el);
  const lb = {
    el, pos: new THREE.Vector3(x, y, z), html, show: true, vis: false, anchor, life: Infinity,
    set(h) { if (h !== this.html) { this.html = h; el.innerHTML = h; } },
    remove() { el.remove(); labels.delete(this); },
  };
  labels.add(lb);
  return lb;
}
function updateLabels(dt) {
  for (const lb of labels) {
    if ((lb.life -= dt) <= 0) { lb.remove(); continue; }
    _v1.copy(lb.pos).project(camera);
    const on = lb.show && _v1.z < 1 && Math.abs(_v1.x) < 1.2 && Math.abs(_v1.y) < 1.2;
    if (on !== lb.vis) { lb.el.style.display = on ? '' : 'none'; lb.vis = on; }
    if (on) lb.el.style.transform = `translate3d(${((_v1.x * 0.5 + 0.5) * W).toFixed(1)}px,${((-_v1.y * 0.5 + 0.5) * H).toFixed(1)}px,0) translate(${lb.anchor})`;
  }
}
function floatText(text, x, y, z, cls = '') {
  const lb = addLabel('rise ' + cls, x, y, z, `<span>${text}</span>`);
  lb.life = 1;
}

// ---------- tweens, confetti
const tweens = [];
function popIn(obj, dur = 0.45) {
  const to = obj.scale.clone();
  obj.scale.setScalar(0.001);
  tweens.push({ obj, to, t: 0, dur });
}
function updateTweens(dt) {
  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i];
    tw.t = Math.min(1, tw.t + dt / tw.dur);
    const c1 = 1.70158, c3 = c1 + 1, k = 1 + c3 * Math.pow(tw.t - 1, 3) + c1 * Math.pow(tw.t - 1, 2);
    tw.obj.scale.copy(tw.to).multiplyScalar(Math.max(0.001, k));
    if (tw.t >= 1) tweens.splice(i, 1);
  }
}
const confGeo = new THREE.BoxGeometry(0.16, 0.16, 0.04);
const confMats = [0xffd23a, 0xe5483c, 0x3f7fd6, 0xffffff, 0x58b86a].map(c => new THREE.MeshBasicMaterial({ color: c }));
const confetti = [];
function burst(x, y, z) {
  for (let i = 0; i < 26; i++) {
    const m = new THREE.Mesh(confGeo, confMats[i % confMats.length]);
    m.position.set(x, y, z);
    scene.add(m);
    confetti.push({ m, vx: rand(-3.5, 3.5), vy: rand(5, 9), vz: rand(-3.5, 3.5), life: rand(0.8, 1.2), spin: rand(-12, 12) });
  }
}
function updateConfetti(dt) {
  for (let i = confetti.length - 1; i >= 0; i--) {
    const p = confetti[i];
    p.vy -= 18 * dt; p.life -= dt;
    p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt;
    p.m.rotation.x += p.spin * dt; p.m.rotation.z += p.spin * dt * 0.7;
    if (p.life <= 0 || p.m.position.y < 0) { scene.remove(p.m); confetti.splice(i, 1); }
  }
}

// ================================================================ piles: any stack of items (basket, stall, trough...)
const flights = [];
class Pile {
  constructor(parent, cap, slot) { this.parent = parent; this.cap = cap; this.slot = slot; this.items = []; }
  get count() { return this.items.length; }
  get full() { return this.items.length >= this.cap; }
  has(type) { return this.items.some(it => it.type === type); }
  slotWorld(i, out) {
    const p = this.slot(i, this.items);
    return this.parent.localToWorld(out.set(p[0], p[1], p[2]));
  }
  add(type, from = null, value = 0) {
    const it = { type, mesh: makeItem(type), flying: false, gone: false, value };
    this.items.push(it);
    if (from) {
      it.flying = true; it.mesh.position.copy(from); scene.add(it.mesh);
      flights.push({ it, pile: this, from: from.clone(), t: 0, dur: 0.26 });
    } else { this.parent.add(it.mesh); this.layout(); }
    return it;
  }
  /** Remove the top-most item (of a type, if given). Returns where it was so it can fly on. */
  take(type) {
    let idx = -1;
    for (let i = this.items.length - 1; i >= 0; i--) if (!type || this.items[i].type === type) { idx = i; break; }
    if (idx < 0) return null;
    const it = this.items.splice(idx, 1)[0];
    const pos = new THREE.Vector3();
    if (it.flying) { pos.copy(it.mesh.position); it.gone = true; scene.remove(it.mesh); }
    else { it.mesh.getWorldPosition(pos); this.parent.remove(it.mesh); }
    this.layout();
    return { type: it.type, pos, value: it.value };
  }
  layout() {
    this.items.forEach((it, i) => {
      if (it.flying) return;
      const p = this.slot(i, this.items);
      it.mesh.position.set(p[0], p[1], p[2]);
    });
  }
  clear() {
    for (const it of this.items) { if (it.flying) { it.gone = true; scene.remove(it.mesh); } else this.parent.remove(it.mesh); }
    this.items.length = 0;
  }
  types() { return this.items.map(it => it.type); }
}
const stackSlot = (x, y0, z) => (i, items) => {
  let y = y0;
  for (let k = 0; k < i; k++) y += ITEM[items[k].type].h;
  return [x, y, z];
};
const gridSlot = (cols, rows, x0, dx, z0, dz, y) => (i, items) => {
  const per = cols * rows, layer = Math.floor(i / per), j = i % per;
  return [x0 + (j % cols) * dx, y + layer * ITEM[items[i].type].h, z0 + Math.floor(j / cols) * dz];
};
function move(from, to, type) {
  const t = from.take(type);
  if (!t) return false;
  to.add(t.type, t.pos, t.value);
  return true;
}
/** Purely visual flight of one item (cash to pocket, feed to an animal...). */
function flyFx(type, from, toFn, dur = 0.24, done = null) {
  const m = makeItem(type);
  m.position.copy(from); scene.add(m);
  flights.push({ fx: true, mesh: m, from: from.clone(), toFn, t: 0, dur, done });
}
function updateFlights(dt) {
  for (let i = flights.length - 1; i >= 0; i--) {
    const f = flights[i];
    f.t += dt / f.dur;
    const t = Math.min(1, f.t), arc = Math.sin(t * Math.PI) * 1.1;
    if (f.fx) {
      f.mesh.position.lerpVectors(f.from, f.toFn(_v1), t); f.mesh.position.y += arc;
      if (f.t >= 1) { scene.remove(f.mesh); f.done?.(); flights.splice(i, 1); }
      continue;
    }
    const it = f.it;
    if (it.gone) { flights.splice(i, 1); continue; }
    f.pile.slotWorld(f.pile.items.indexOf(it), _v1);
    it.mesh.position.lerpVectors(f.from, _v1, t); it.mesh.position.y += arc;
    if (f.t >= 1) {
      scene.remove(it.mesh); f.pile.parent.add(it.mesh); it.flying = false; f.pile.layout();
      flights.splice(i, 1);
    }
  }
}

// ================================================================ actors (farmer, customers, helpers)
const LOOKS = {
  farmer: { shirt: 0xf4d35e, pants: C.teal, hat: 'straw' },
  worker: { shirt: 0xffffff, pants: 0x41608f, hat: 'cap', hatColor: 0x58b86a, apron: 0x58b86a },
};
const randomLook = () => ({
  shirt: pick([0xe86a5c, 0x5aa9e6, 0xf2b134, 0x9b6fd1, 0x58b86a, 0xf08fb0]), pants: pick([0x4a5568, 0x6b4f3a, 0x35507a]),
  skin: pick([0xf3c9a0, 0xd9a273, 0xa8734a, 0x7a4f32]), hat: pick(['hair', 'hair', 'bun']), hatColor: pick([0x3a2a1f, 0x8a5a36, 0xe0b25a, 0x1f1f1f, 0xb5482f]),
});
/** One walking figure. Uses the animated model if it loaded, a hopping static model if not, a built-in figure last. */
function makeActor(model, look) {
  if (Assets.isRig(model)) {
    const c = Assets.spawnChar(model);
    return { group: c.group, update(dt, moving, speed = 1) { Assets.animateChar(c, dt, moving, speed); } };
  }
  if (Assets.has(model)) {
    const m = Assets.spawn(model), g = new THREE.Group();
    g.add(m);
    let t = Math.random() * 6, amp = 0;
    return {
      group: g,
      update(dt, moving) {
        amp += ((moving ? 1 : 0) - amp) * Math.min(1, dt * 12);
        t += dt * 13;
        m.position.y = Math.abs(Math.sin(t)) * 0.16 * amp;
        m.rotation.z = Math.sin(t) * 0.09 * amp;
      },
    };
  }
  const ch = makeCharacter(look);
  return { group: ch.group, update(dt, moving) { animateCharacter(ch, dt, moving, this.armsFront); } };
}
function walkTo(e, tx, tz, speed, dt) {
  const dx = tx - e.x, dz = tz - e.z, d = Math.hypot(dx, dz);
  if (d < 0.06) { e.moving = false; return true; }
  const step = Math.min(d, speed * dt);
  e.x += dx / d * step; e.z += dz / d * step;
  e.dir = Math.atan2(dx, dz); e.moving = true;
  return d - step < 0.06;
}
function placeActor(e, dt, speedScale = 1) {
  e.actor.group.position.set(e.x, floorY(e.x, e.z), e.z);
  e.actor.group.rotation.y = lerpAngle(e.actor.group.rotation.y, e.dir, Math.min(1, dt * 12));
  e.actor.update(dt, e.moving, speedScale);
}

// ================================================================ world state
const state = {
  money: 0, built: new Set(), paid: {}, flags: {}, running: false, paused: true, time: 0,
};
const colliders = [];
const fields = {}, stalls = {}, pens = {};
const pads = new Map();
const customers = [], queue = [], helpers = [];
let cashier = null, carry, cashPile, counterObj;
const player = { x: 0, z: -1, dir: Math.PI, speed: 5.2, moving: false, still: 0, actor: null, harvestT: 0, xferT: 0, cashT: 0, fullT: 0 };

function addCollider(x, z, w, d) { colliders.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 }); navDirty = true; }

// ---------- customers and helpers find their way around whatever is solid
const nav = new Nav();
let navDirty = true;
function navTo(e, tx, tz, speed, dt) {
  if (navDirty) { nav.rebuild(-20, 20, L.zMin - 2, L.zMax + 2, colliders); navDirty = false; }
  const n = e.nav || (e.nav = { tx: NaN, tz: NaN, path: [], i: 0, ver: -1 });
  if (n.ver !== nav.version || !(Math.abs(n.tx - tx) < 0.3 && Math.abs(n.tz - tz) < 0.3)) {
    n.tx = tx; n.tz = tz; n.ver = nav.version; n.path = nav.path(e.x, e.z, tx, tz); n.i = 0;
  }
  const lastI = n.path.length - 1;
  if (n.i > lastI) n.i = lastI;
  const last = n.i === lastI;
  // the final point is the live target, so small shifts (a queue moving up) need no new path
  const arrived = walkTo(e, last ? tx : n.path[n.i][0], last ? tz : n.path[n.i][1], speed, dt);
  if (arrived && !last) { n.i++; e.moving = true; return false; }
  return arrived;
}
function collide(p, r) {
  for (const b of colliders) {
    const cx = clamp(p.x, b.x0, b.x1), cz = clamp(p.z, b.z0, b.z1);
    const dx = p.x - cx, dz = p.z - cz, dd = dx * dx + dz * dz;
    if (dd >= r * r) continue;
    if (dd > 1e-8) { const d = Math.sqrt(dd); p.x = cx + dx / d * r; p.z = cz + dz / d * r; }
    else {
      const l = p.x - b.x0, rr = b.x1 - p.x, t = p.z - b.z0, bo = b.z1 - p.z, m = Math.min(l, rr, t, bo);
      if (m === l) p.x = b.x0 - r; else if (m === rr) p.x = b.x1 + r; else if (m === t) p.z = b.z0 - r; else p.z = b.z1 + r;
    }
  }
  p.x = clamp(p.x, -L.xMax, L.xMax); p.z = clamp(p.z, L.zMin, L.zMax);
}

// ---------- crops
const _dummy = new THREE.Object3D();
class CropField {
  constructor(type) {
    const def = FIELDS[type];
    this.type = type; this.def = def; this.plants = [];
    const w = def.cols * def.gap + 0.5, d = def.rows * def.gap + 0.5;
    this.halfW = w / 2 + 0.7; this.halfD = d / 2 + 0.7;
    this.group = new THREE.Group();
    this.group.position.set(def.x, 0, def.z);
    const soil = [P(box(w, 0.08, d), C.soil, [0, 0.04, 0])];
    for (let r = 0; r < def.rows; r++) soil.push(P(box(w - 0.3, 0.07, def.gap * 0.55), C.soilDark, [0, 0.075, (r - (def.rows - 1) / 2) * def.gap]));
    this.group.add(mesh(soil, { cast: false, receive: true }));
    const n = def.cols * def.rows;
    const model = Assets.parts(type + '_plant');
    this.minScale = model ? 0.22 : 0.001;
    if (model) {
      this.tops = model.map(p => new THREE.InstancedMesh(p.geometry, p.material, n));
    } else {
      this.tops = [new THREE.InstancedMesh(CROP[type].top, MAT, n)];
      const base = new THREE.InstancedMesh(CROP[type].base, MAT, n);
      this.bases = base;
    }
    let i = 0;
    for (let r = 0; r < def.rows; r++) for (let c = 0; c < def.cols; c++, i++) {
      const p = { x: (c - (def.cols - 1) / 2) * def.gap + rand(-0.06, 0.06), z: (r - (def.rows - 1) / 2) * def.gap + rand(-0.06, 0.06), rot: rand(0, 6.28), g: 1, s: rand(0.9, 1.1) };
      this.plants.push(p);
      if (this.bases) { _dummy.position.set(p.x, 0.07, p.z); _dummy.rotation.set(0, p.rot, 0); _dummy.scale.setScalar(1); _dummy.updateMatrix(); this.bases.setMatrixAt(i, _dummy.matrix); }
      this.setTop(i);
    }
    for (const m of this.tops.concat(this.bases || [])) { m.castShadow = true; m.frustumCulled = false; this.group.add(m); }
    world.add(this.group);
  }
  setTop(i) {
    const p = this.plants[i];
    const k = clamp((p.g - 0.15) / 0.85, 0, 1), e = k * k * (3 - 2 * k);
    _dummy.position.set(p.x, 0.07, p.z); _dummy.rotation.set(0, p.rot, 0);
    _dummy.scale.setScalar((this.minScale + (1 - this.minScale) * e) * p.s);
    _dummy.updateMatrix();
    for (const m of this.tops) { m.setMatrixAt(i, _dummy.matrix); m.instanceMatrix.needsUpdate = true; }
  }
  update(dt) {
    const step = dt / (this.def.regrow * mods.regrow);
    for (let i = 0; i < this.plants.length; i++) {
      const p = this.plants[i];
      if (p.g < 1) { p.g = Math.min(1, p.g + step); this.setTop(i); }
    }
  }
  near(x, z) { return Math.abs(x - this.def.x) < this.halfW && Math.abs(z - this.def.z) < this.halfD; }
  /** Index of the closest ripe plant within r (Infinity = anywhere), or -1. */
  ripe(x, z, r = Infinity) {
    let best = -1, bd = r * r;
    const lx = x - this.def.x, lz = z - this.def.z;
    for (let i = 0; i < this.plants.length; i++) {
      const p = this.plants[i];
      if (p.g < 1) continue;
      const dd = d2(lx, lz, p.x, p.z);
      if (dd < bd) { bd = dd; best = i; }
    }
    return best;
  }
  where(i, out) { const p = this.plants[i]; return out.set(this.def.x + p.x, 0.5, this.def.z + p.z); }
  harvest(i) { this.plants[i].g = 0; this.setTop(i); return this.where(i, new THREE.Vector3()); }
}
function addField(type) {
  const f = fields[type] = new CropField(type);
  return f.group;
}

// ---------- stalls
function addStall(type) {
  const pr = PRODUCTS[type];
  const table = Assets.has('stall') ? Assets.spawn('stall', { receive: true }) : null;
  const top = table ? Assets.size('stall').y : 0.79;
  const group = makeStall(type, pr.accent, table);
  group.position.set(pr.x, 0.06, pr.z);
  world.add(group);
  stalls[type] = {
    type, x: pr.x, z: pr.z, group, spots: [0, 0, 0, 0],
    pile: new Pile(group, mods.stallCap, gridSlot(5, 2, -1.0, 0.5, -0.2, 0.42, top)), // past ten, a second layer stacks on top
    label: addLabel('tag', pr.x, 3.0, pr.z - 0.66),
  };
  addCollider(pr.x, pr.z, 2.7, 1.15);
  return group;
}
function stallLabel(s) {
  s.label.set(`${ICON[s.type]}${s.pile.count}/${s.pile.cap}`);
  s.label.el.classList.toggle('low', s.pile.count === 0);
}

// ---------- stations: animal pens and workshops. Both take one product in and give another out.
const ANIMAL_FALLBACK = { chicken: makeChicken, cow: makeCow, sheep: makeCow };
function addPen(kind) {
  const def = PENS[kind], workshop = def.kind === 'workshop';
  // a pen is served from its far side; a workshop from the camera side, so the building never hides the crates
  const side = workshop ? 1 : -1;
  let group, body = null, w = PEN_W, depth = PEN_D;
  if (workshop) {
    group = new THREE.Group();
    if (Assets.has(def.building)) { body = Assets.spawn(def.building, { receive: true }); const sz = Assets.size(def.building); w = sz.x; depth = sz.z; }
    else { body = makeHut(PRODUCTS[def.product].accent); w = 3.4; depth = 2.8; }
    group.add(body);
  } else {
    const houseModel = Assets.has(def.house);
    group = makePen(kind, PEN_W, PEN_D, !houseModel);
    if (houseModel) {
      const h = Assets.spawn(def.house, { receive: true });
      h.position.set(-PEN_W / 2 + 1.0, 0.04, 0); h.rotation.y = Math.PI / 2;
      group.add(h);
    }
  }
  group.position.set(def.x, 0, def.z);
  const fx = def.x - 1.3, tx = def.x + 1.3, sz = def.z + side * (depth / 2 + 0.7);
  const trough = makeTrough(); trough.position.set(fx - def.x, 0, sz - def.z); group.add(trough);
  const tray = makeTray(PRODUCTS[def.product].accent); tray.position.set(tx - def.x, 0, sz - def.z); group.add(tray);
  world.add(group);
  const pen = pens[kind] = {
    kind, def, group, body, side, feed: def.feed, product: def.product, x: def.x, z: def.z, fx, fz: sz, tx, tz: sz, animals: [],
    feeder: new Pile(trough, 8, gridSlot(4, 2, -0.52, 0.35, -0.17, 0.34, 0.36)),
    tray: new Pile(tray, 8, gridSlot(4, 2, -0.54, 0.36, -0.2, 0.4, 0.55)),
    feedLabel: addLabel('tag', fx, 1.35, sz), trayLabel: addLabel('tag', tx, 1.5, sz),
  };
  for (let i = 0; i < def.n; i++) {
    // an animal that wanders its pen, or (m: null) one work slot inside a workshop
    const a = { m: null, x: rand(-0.3, 2.0), z: rand(-1, 1), tx: 0, tz: 0, wait: rand(0, 2), busy: 0, dir: rand(0, 6), t: rand(0, 6) };
    if (!workshop) {
      a.m = Assets.has(def.animal) ? Assets.spawn(def.animal) : (ANIMAL_FALLBACK[def.animal] || makeCow)();
      a.tx = a.x; a.tz = a.z;
      a.m.position.set(a.x, 0.04, a.z);
      group.add(a.m);
    }
    pen.animals.push(a);
  }
  addCollider(def.x, def.z, w, depth);
  addCollider(fx, sz, 1.6, 0.8); addCollider(tx, sz, 1.6, 0.9);
  return group;
}
function updatePens(dt) {
  for (const pen of Object.values(pens)) {
    let busy = 0;
    for (const a of pen.animals) if (a.busy > 0) busy++;
    for (const a of pen.animals) {
      a.t += dt;
      const at = a.m || pen.body, lift = a.m ? 0.5 : 1.3;
      if (a.busy > 0) {
        a.busy -= dt;
        if (a.m) a.m.position.y = 0.04 + Math.abs(Math.sin(a.t * 9)) * 0.07;
        if (a.busy <= 0) {
          at.getWorldPosition(_v2); _v2.y += lift;
          pen.tray.add(pen.product, _v2);
          busy--;
        }
        continue;
      }
      if (a.m) a.m.position.y = 0.04;
      if (pen.feeder.count > 0 && pen.tray.count + busy < pen.tray.cap) {
        const t = pen.feeder.take(pen.feed);
        flyFx(pen.feed, t.pos, v => { at.getWorldPosition(v); v.y += lift - 0.5; return v; }, 0.35);
        a.busy = pen.def.time; busy++;
        continue;
      }
      if (!a.m) continue;
      // wander
      if ((a.wait -= dt) <= 0) { a.tx = rand(-0.3, 2.0); a.tz = rand(-1, 1); a.wait = rand(2, 5); }
      const dx = a.tx - a.x, dz = a.tz - a.z, d = Math.hypot(dx, dz);
      if (d > 0.05) {
        const s = Math.min(d, 0.6 * dt);
        a.x += dx / d * s; a.z += dz / d * s; a.dir = Math.atan2(dx, dz);
        a.m.position.x = a.x; a.m.position.z = a.z;
        a.m.position.y = 0.04 + Math.abs(Math.sin(a.t * 8)) * 0.04;
      }
      a.m.rotation.y = lerpAngle(a.m.rotation.y, a.dir, Math.min(1, dt * 5));
    }
    // a working workshop puffs up and down a little
    if (pen.body) { const k = busy > 0 ? 1 + Math.abs(Math.sin(state.time * 7)) * 0.04 : 1; pen.body.scale.set(2 - k, k, 2 - k); }
    pen.feedLabel.set(`${ICON[pen.feed]}${pen.feeder.count}/${pen.feeder.cap}`);
    pen.feedLabel.el.classList.toggle('low', pen.feeder.count === 0);
    pen.trayLabel.set(`${ICON[pen.product]}${pen.tray.count}`);
    pen.trayLabel.show = pen.tray.count > 0;
  }
}

// ---------- pads
function createPad(def) {
  const { group, fill } = makePad(1.8);
  group.position.set(def.x, floorY(def.x, def.z) + 0.035, def.z);
  world.add(group); popIn(group);
  const pad = { def, group, fill, paid: state.paid[def.id] || 0, label: addLabel('pad', def.x, 0.3, def.z, '', '-50%,-50%'), dwell: 0, acc: 0, fxT: 0 };
  pads.set(def.id, pad);
  padLabel(pad);
}
function padLabel(pad) {
  const left = pad.def.cost - pad.paid, k = Math.max(0.001, pad.paid / pad.def.cost);
  pad.label.set(`<span class="name">${pad.def.name}</span><span class="cost">${ICON[pad.def.icon]}${left}</span>`);
  pad.fill.scale.set(k, 1, k);
}
function refreshPads() {
  for (const def of PADS) {
    if (!state.built.has(def.id) && !pads.has(def.id) && def.req.every(r => state.built.has(r))) createPad(def);
  }
}
/** Do what a pad is for. Returns the new object when there is one to pop in. */
function runPad(def) {
  if (def.field) return addField(def.field);
  if (def.stall) return addStall(def.stall);
  if (def.station) return addPen(def.station);
  if (def.hire) return def.hire.kind === 'cashier' ? addCashier() : addHelper(def.hire);
  const up = def.up || {};
  if (up.bag) carry.cap = Math.max(carry.cap, up.bag);
  if (up.speed) player.speed = Math.max(player.speed, up.speed);
  if (up.stallCap) { mods.stallCap = up.stallCap; for (const s of Object.values(stalls)) s.pile.cap = up.stallCap; }
  if (up.helperCap) { mods.helperCap = up.helperCap; for (const h of helpers) { h.cap = up.helperCap; h.pile.cap = up.helperCap; } }
  if (up.helperSpeed) mods.helperSpeed = up.helperSpeed;
  if (up.regrow) mods.regrow = up.regrow;
  if (up.price) mods.price = up.price;
  if (up.payCashier) mods.payCashier = up.payCashier;
  return null;
}
function build(def, quiet) {
  state.built.add(def.id);
  delete state.paid[def.id];
  const obj = runPad(def);
  if (quiet) return;
  if (obj && obj.isObject3D) popIn(obj);
  burst(def.x, 1.2, def.z);
  sfx.build();
  toast(def.done || def.name + (def.hire ? ' hired!' : def.up ? '!' : ' built!'), def.tip);
  profile.best[LV.id] = Math.max(profile.best[LV.id] || 0, progress(LV, { built: [...state.built] }).stars);
  if (state.built.size === PADS.length) levelComplete();
}

// ---------- customers
function queueSpot(i, out) { out.x = 0.4 - i * 1.05; out.z = COUNTER.z - 1.3; return out; }
const _spot = { x: 0, z: 0 };
class Customer {
  constructor(wants) {
    this.wants = wants; this.wi = 0; this.got = 0; this.t = 0; this.payT = 0; this.waited = 0;
    this.x = -17.5; this.z = L.laneZ + rand(-0.7, 0.7); this.dir = Math.PI / 2; this.moving = true;
    this.actor = makeActor(pick(['customer_a', 'customer_b', 'customer_c']), randomLook());
    this.actor.armsFront = true;
    world.add(this.actor.group);
    this.pile = new Pile(this.actor.group, 99, stackSlot(0, 0.5, 0.52));
    this.label = addLabel('bub', this.x, 2.2, this.z);
    this.state = 'toStall';
    this.takeSpot();
  }
  takeSpot() {
    const s = stalls[this.wants[this.wi].type];
    let best = 0;
    for (let i = 1; i < 4; i++) if (s.spots[i] < s.spots[best]) best = i;
    s.spots[best]++; this.spot = best; this.stall = s;
    this.tx = s.x - 0.96 + best * 0.64 + rand(-0.08, 0.08);
    this.tz = s.z + 1.55 + (s.spots[best] - 1) * 0.75;
  }
  leaveSpot() { this.stall.spots[this.spot]--; this.stall = null; }
  update(dt) {
    const want = this.wants[this.wi];
    if (this.state === 'toStall') {
      if (navTo(this, this.tx, this.tz, 3.1, dt)) { this.state = 'shop'; this.t = 0.2; }
    } else if (this.state === 'shop') {
      this.moving = false; this.dir = Math.PI;
      if ((this.t -= dt) <= 0 && this.stall.pile.has(want.type)) {
        move(this.stall.pile, this.pile, want.type);
        this.got++; this.t = 0.28;
        if (this.got >= want.n) {
          this.leaveSpot(); this.wi++; this.got = 0;
          if (this.wi < this.wants.length) { this.takeSpot(); this.state = 'toStall'; }
          else { queue.push(this); this.state = 'queue'; }
        }
      }
    } else if (this.state === 'queue') {
      const i = queue.indexOf(this);
      queueSpot(i, _spot);
      const there = navTo(this, _spot.x, _spot.z, 3.1, dt);
      if (there) { this.moving = false; this.dir = 0; }
      this.atTill = there && i === 0;
      if (this.atTill && attended()) {
        this.payT += dt;
        if (this.payT >= (cashier ? mods.payCashier : PAY_FARMER)) this.pay();
      }
    } else if (this.state === 'leave') {
      if (navTo(this, 18, this.lz, 3.4, dt)) this.dead = true;
    }
    placeActor(this, dt);
    const w = this.wants[this.wi];
    this.waited = this.state === 'shop' && !this.stall.pile.has(w.type) ? this.waited + dt : 0;
    if (LV.patience && this.waited > LV.patience) this.giveUp();
    this.label.show = this.waited > 0.5;
    this.label.el.classList.toggle('hurry', LV.patience > 0 && this.waited > LV.patience * 0.6);
    if (this.label.show) { this.label.pos.set(this.x, 2.0 + (this.spot % 2) * 0.55, this.z); this.label.set(`${ICON[w.type]}${this.got}/${w.n}`); }
  }
  /** Out of patience at an empty stall: skip that item. Pay for whatever is already in hand, or walk out. */
  giveUp() {
    floatText('Too slow!', this.x, 2.3, this.z, 'bad');
    sfx.full();
    this.leaveSpot(); this.wi++; this.got = 0; this.waited = 0;
    if (this.wi < this.wants.length) { this.takeSpot(); this.state = 'toStall'; }
    else if (this.pile.count) { queue.push(this); this.state = 'queue'; }
    else { this.state = 'leave'; this.lz = L.laneZ + rand(-0.6, 0.6); }
  }
  pay() {
    queue.shift();
    let total = 0;
    for (const t of this.pile.types()) total += Math.round(PRODUCTS[t].price * mods.price);
    const n = clamp(Math.ceil(total / 9), 1, 6);
    _v2.set(COUNTER.x + 0.4, 1.1, COUNTER.z);
    let left = total;
    for (let i = 0; i < n; i++) {
      const v = i === n - 1 ? left : Math.floor(total / n);
      left -= v;
      if (cashPile.count < 96) cashPile.add('cash', _v2, v);
      else cashPile.items[cashPile.count - 1].value += v;
    }
    floatText('+' + total, COUNTER.x + 0.4, 1.9, COUNTER.z);
    sfx.sale();
    state.flags.sold = true;
    this.state = 'leave'; this.lz = L.laneZ + rand(-0.6, 0.6); this.atTill = false;
  }
  remove() { this.pile.clear(); freeActor(this.actor.group); world.remove(this.actor.group); this.label.remove(); }
}
const PAY_FARMER = 0.8; // seconds for the farmer to ring up one customer (a cashier's time is in mods)
/** Animated characters each own a bone texture; release it when the character goes. */
function freeActor(group) { group.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); }); }
function attended() { return !!cashier || (Math.abs(player.x - TILL.x) < 1.7 && player.z > COUNTER.z + 0.3 && player.z < COUNTER.z + 2.3); }
let spawnT = 1.5;
function updateCustomers(dt) {
  const types = Object.keys(stalls);
  spawnT -= dt;
  const max = Math.min(LV.maxCustomers, 2 + types.length * 2), o = LV.orders;
  if (spawnT <= 0 && customers.length < max && queue.length < 8) {
    spawnT = Math.max(1.3, 3.4 - types.length * 0.35) * rand(0.8, 1.25);
    const open = types.filter(t => stalls[t].spots.reduce((a, b) => a + b, 0) < 4);
    if (open.length) {
      const first = pick(open), wants = [{ type: first, n: 1 + Math.floor(Math.random() * o.max) }];
      let others = open.filter(t => t !== first);
      if (others.length && Math.random() < o.second) {
        const second = pick(others);
        wants.push({ type: second, n: 1 + Math.floor(Math.random() * o.secondMax) });
        others = others.filter(t => t !== second);
        if (others.length && Math.random() < o.third) wants.push({ type: pick(others), n: 1 + Math.floor(Math.random() * 2) });
      }
      customers.push(new Customer(wants));
    }
  }
  for (let i = customers.length - 1; i >= 0; i--) {
    const c = customers[i];
    c.update(dt);
    if (c.dead) { c.remove(); customers.splice(i, 1); }
  }
}

// ---------- hired help
function addCashier() {
  const actor = makeActor('worker', LOOKS.worker);
  actor.group.position.set(TILL.x, 0.06, TILL.z - 0.25);
  actor.group.rotation.y = Math.PI;
  world.add(actor.group);
  cashier = { actor };
  return actor.group;
}
class Helper {
  constructor(job) {
    this.job = job;
    const home = job.kind === 'crop' ? FIELDS[job.type] : PENS[job.pen];
    this.x = home.x + (home.x < 0 ? 3 : -3); this.z = home.z; this.dir = 0; this.moving = false;
    this.actor = makeActor('worker', LOOKS.worker);
    this.actor.armsFront = true;
    world.add(this.actor.group);
    this.cap = mods.helperCap;
    this.pile = new Pile(this.actor.group, this.cap, stackSlot(0, 0.5, 0.52));
    this.mode = job.kind === 'crop' ? 'gather' : 'think';
    this.t = 0; this.idle = 0; this.side = rand(-0.8, 0.8);
  }
  /** Walk to a point, then hand over one item every 0.2 s while `step` keeps returning true. */
  work(dt, x, z, step) {
    if (!navTo(this, x, z, mods.helperSpeed, dt)) return;
    this.moving = false;
    if ((this.t -= dt) <= 0) { this.t = 0.2; step(); }
  }
  gather(dt, type, next) {
    const f = fields[type];
    if (this.pile.count >= this.cap) { this.mode = next; return; }
    const i = f.ripe(this.x, this.z);
    if (i < 0) {
      this.moving = false; this.idle += dt;
      if (this.pile.count > 0 && this.idle > 1.2) this.mode = next;
      return;
    }
    this.idle = 0;
    f.where(i, _v2);
    const px = _v2.x, pz = _v2.z; // (navTo may reuse the scratch vector)
    if (navTo(this, px, pz, mods.helperSpeed, dt) || d2(this.x, this.z, px, pz) < 0.2) {
      this.pile.add(type, f.harvest(i));
    }
  }
  update(dt) {
    const job = this.job;
    if (job.kind === 'crop') {
      const s = stalls[job.type];
      if (this.mode === 'gather') this.gather(dt, job.type, 'deliver');
      else this.work(dt, s.x + this.side, s.z + 1.3, () => {
        this.dir = Math.PI;
        if (!this.pile.count) this.mode = 'gather';
        else if (!s.pile.full) move(this.pile, s.pile, job.type);
      });
    } else {
      const pen = pens[job.pen], s = stalls[pen.product];
      if (this.mode === 'think') {
        this.moving = false;
        if (this.pile.has(pen.product) && s) this.mode = 'deliver';
        else if (this.pile.has(pen.feed)) this.mode = 'feed';
        else if (pen.tray.count >= 3 && s && !s.pile.full) this.mode = 'collect';
        else if (pen.feeder.count <= 4) this.mode = 'gather';
        else if (pen.tray.count > 0 && s && !s.pile.full) this.mode = 'collect';
      } else if (this.mode === 'gather') this.gather(dt, pen.feed, 'feed');
      else if (this.mode === 'feed') this.work(dt, pen.fx, pen.fz + pen.side * 0.95, () => {
        this.dir = pen.side < 0 ? 0 : Math.PI;
        if (!this.pile.has(pen.feed)) this.mode = 'think';
        else if (!pen.feeder.full) move(this.pile, pen.feeder, pen.feed);
        // trough is full: clear the tray to the stall first (carrying the wheat along), then come back
        else if (pen.tray.count && s && !s.pile.full) this.mode = 'collect';
      });
      else if (this.mode === 'collect') this.work(dt, pen.tx, pen.tz + pen.side * 0.95, () => {
        this.dir = pen.side < 0 ? 0 : Math.PI;
        const have = this.pile.items.reduce((n, it) => n + (it.type === pen.product), 0);
        if (have >= this.cap || pen.tray.count === 0) this.mode = have ? 'deliver' : 'think';
        else move(pen.tray, this.pile, pen.product);
      });
      else if (this.mode === 'deliver' && s) this.work(dt, s.x + this.side, s.z + 1.3, () => {
        this.dir = Math.PI;
        if (!this.pile.has(pen.product)) this.mode = 'think';
        else if (!s.pile.full) move(this.pile, s.pile, pen.product);
      });
    }
    placeActor(this, dt);
  }
}
function addHelper(job) {
  const h = new Helper(job);
  helpers.push(h);
  return h.actor.group;
}

// ================================================================ the farmer
function updatePlayer(dt) {
  let mx = joy.x + (keys.right - keys.left), mz = joy.y + (keys.down - keys.up);
  if (cut.on) mx = mz = 0; // cutscene: no walking until the camera is back
  const len = Math.hypot(mx, mz);
  player.moving = len > 0.12;
  if (player.moving) {
    const k = Math.min(1, len) / len;
    mx *= k; mz *= k;
    player.x += mx * player.speed * dt; player.z += mz * player.speed * dt;
    player.dir = Math.atan2(mx, mz);
    player.still = 0;
  } else player.still += dt;
  collide(player, 0.4);
  placeActor(player, dt, player.speed / 5.2);

  const px = player.x, pz = player.z;
  // harvest by walking through ripe crops
  player.harvestT -= dt; player.fullT -= dt;
  for (const f of Object.values(fields)) {
    if (!f.near(px, pz)) continue;
    const i = f.ripe(px, pz, 0.7);
    if (i < 0) continue;
    if (carry.full) { if (player.fullT <= 0) { sfx.full(); player.fullT = 1.4; } }
    else if (player.harvestT <= 0) {
      carry.add(f.type, f.harvest(i));
      sfx.pick(carry.count); state.flags.harvested = true; player.harvestT = 0.045;
    }
    break;
  }
  // hand items over / pick them up
  if ((player.xferT -= dt) <= 0 && transfer(px, pz)) player.xferT = 0.085;
  // cash
  if ((player.cashT -= dt) <= 0 && cashPile.count && d2(px, pz, CASH.x, CASH.z) < 1.8 * 1.8) {
    const n = cashPile.count > 40 ? 4 : cashPile.count > 15 ? 2 : 1;
    for (let i = 0; i < n && cashPile.count; i++) {
      const t = cashPile.take();
      state.money += t.value;
      flyFx('cash', t.pos, v => v.set(player.x, 1.1, player.z), 0.2);
    }
    sfx.coin(); player.cashT = 0.05; state.flags.collected = true;
  }
  // pay for whatever pad the farmer stands on
  for (const pad of [...pads.values()]) {
    const on = Math.abs(px - pad.def.x) < 0.95 && Math.abs(pz - pad.def.z) < 0.95;
    if (!on) { pad.dwell = 0; pad.acc = 0; continue; }
    pad.dwell += dt;
    if (pad.dwell < 0.3 || state.money <= 0) continue;
    pad.acc += Math.max(45, pad.def.cost * 0.9) * dt;
    const amt = Math.min(Math.floor(pad.acc), state.money, pad.def.cost - pad.paid);
    if (amt <= 0) continue;
    pad.acc -= amt; state.money -= amt; pad.paid += amt; state.paid[pad.def.id] = pad.paid;
    padLabel(pad);
    if ((pad.fxT -= dt) <= 0) {
      pad.fxT = 0.07; sfx.pay();
      const p = pad;
      flyFx('cash', _v2.set(px, 1.1, pz), v => v.set(p.def.x, 0.1, p.def.z), 0.22);
    }
    if (pad.paid >= pad.def.cost) {
      world.remove(pad.group); pad.label.remove(); pads.delete(pad.def.id);
      build(pad.def, false);
      refreshPads(); save();
    }
  }
}
function transfer(px, pz) {
  for (const s of Object.values(stalls)) {
    if (d2(px, pz, s.x, s.z + 0.4) < 2.1 * 2.1 && !s.pile.full && carry.has(s.type)) { move(carry, s.pile, s.type); sfx.drop(); state.flags.stocked = true; return true; }
  }
  for (const p of Object.values(pens)) {
    if (d2(px, pz, p.fx, p.fz) < 1.7 * 1.7 && !p.feeder.full && carry.has(p.feed)) { move(carry, p.feeder, p.feed); sfx.drop(); return true; }
    if (d2(px, pz, p.tx, p.tz) < 1.7 * 1.7 && p.tray.count && !carry.full) { move(p.tray, carry, p.product); sfx.pick(carry.count); return true; }
  }
  if (carry.count && player.still > 0.4 && d2(px, pz, COMPOST.x, COMPOST.z) < 1.6 * 1.6) {
    const t = carry.take();
    flyFx(t.type, t.pos, v => v.set(COMPOST.x, 1, COMPOST.z), 0.25);
    sfx.drop();
    return true;
  }
  return false;
}

// ================================================================ guidance
const arrow = makeArrow(), guide = makeGuide();
arrow.visible = guide.visible = false;
scene.add(arrow, guide);
let hint = { html: '', target: null, quiet: false }, hintT = 0, shownHint = '', goalId = null;
const at = (x, z, y = 2.6) => ({ x, z, y });
/** The one thing to save up for. It only changes once it has been bought. */
function currentGoal() {
  if (!pads.has(goalId)) {
    let best = null;
    for (const p of pads.values()) if (!best || p.def.cost - p.paid < best.def.cost - best.paid) best = p;
    goalId = best ? best.def.id : null;
  }
  return goalId ? pads.get(goalId) : null;
}
const tutorialDone = () => !LV.tutorial || !!state.flags.collected || state.built.size > 0;
function computeHint() {
  const f = state.flags;
  if (!tutorialDone()) {
    // first steps, each shown once and in order
    if (!f.harvested || (!f.stocked && !carry.has('wheat'))) return { html: 'Walk through the wheat to harvest it', target: at(FIELDS.wheat.x, FIELDS.wheat.z, 2.2) };
    if (!f.stocked) return { html: 'Carry it to the wheat stall', target: at(stalls.wheat.x, stalls.wheat.z, 3.8) };
    if (!f.sold) return { html: 'Stand behind the counter to ring up customers', target: at(TILL.x, TILL.z, 2.6) };
    return { html: 'Walk over the cash to collect it', target: at(CASH.x, CASH.z, 2) };
  }
  const goal = currentGoal();
  if (!goal) return { html: '', target: null };
  const left = goal.def.cost - goal.paid;
  if (state.money >= left) return { html: `Go to the pad: ${goal.def.name}`, target: at(goal.def.x, goal.def.z, 1.9) };
  return { goal: { name: goal.def.name, have: goal.paid + state.money, cost: goal.def.cost }, html: '', target: null, quiet: true };
}

// ---------- cutscene: when the goal becomes affordable, the camera glides to its pad and back
const cut = { on: false, t: 0, go: 1, x: 0, z: 0, fromX: 0, fromZ: 0, pad: null };
const CUT_HOLD = 1.2, CUT_BACK = 0.8;
function maybeCutscene() {
  if (cut.on || !tutorialDone()) return;
  const goal = currentGoal();
  if (!goal || state.money < goal.def.cost - goal.paid) return;
  const seen = state.flags.shown || (state.flags.shown = {});
  if (seen[goal.def.id]) return;
  seen[goal.def.id] = 1;
  const dist = Math.hypot(goal.def.x - player.x, goal.def.z - player.z);
  if (dist < 5) return; // already standing next to it
  Object.assign(cut, { on: true, t: 0, go: clamp(dist / 18, 0.8, 1.4), x: clamp(goal.def.x, -9, 9), z: goal.def.z + 1.2, fromX: camTarget.x, fromZ: camTarget.z, pad: goal });
  toast(`You can afford it: ${goal.def.name}!`);
  sfx.goal();
}
/** Moves the camera target during a cutscene. Returns false when no cutscene is running. */
function updateCutscene(dt) {
  if (!cut.on) return false;
  if (!state.paused) cut.t += dt;
  const ease = k => k * k * (3 - 2 * k);
  const t = cut.t, back = t - cut.go - CUT_HOLD;
  // out: from where the camera was when the cutscene began; back: to the (standing) farmer
  const out = t < cut.go, k = out ? ease(t / cut.go) : back < 0 ? 1 : 1 - ease(Math.min(1, back / CUT_BACK));
  const hx = out ? cut.fromX : clamp(player.x, -9, 9), hz = out ? cut.fromZ : player.z;
  camTarget.x = hx + (cut.x - hx) * k; camTarget.z = hz + (cut.z - hz) * k;
  if (pads.has(cut.pad.def.id)) cut.pad.group.scale.setScalar(back < 0 && t > cut.go ? 1 + Math.abs(Math.sin((t - cut.go) * 7)) * 0.12 : 1);
  if (back >= CUT_BACK) cut.on = false;
  return true;
}

function updateGuide(dt) {
  maybeCutscene();
  if ((hintT -= dt) <= 0) {
    hintT = 0.25;
    hint = computeHint();
    const el = $('hint');
    if (hint.goal) {
      // goal name on top, cash progress bar underneath
      const key = 'goal:' + hint.goal.name;
      if (shownHint !== key) { shownHint = key; el.innerHTML = `<span>Goal: ${hint.goal.name}</span><span class="gbar"><i></i><b></b></span>`; }
      el.querySelector('i').style.width = Math.min(100, hint.goal.have / hint.goal.cost * 100).toFixed(1) + '%';
      const text = `${hint.goal.have}/${hint.goal.cost}`, b = el.querySelector('b');
      if (b.dataset.t !== text) { b.dataset.t = text; b.innerHTML = ICON.cash + text; }
    } else if (shownHint !== hint.html) { shownHint = hint.html; el.innerHTML = hint.html; }
    el.classList.toggle('quiet', !!hint.quiet);
  }
  const t = hint.target;
  arrow.visible = !!t;
  guide.visible = false;
  if (!t) return;
  arrow.position.set(t.x, t.y + Math.sin(state.time * 5) * 0.25, t.z);
  arrow.rotation.y += dt * 2.5;
  const dx = t.x - player.x, dz = t.z - player.z, d = Math.hypot(dx, dz);
  if (d > 4 && !cut.on) {
    guide.visible = true;
    guide.position.set(player.x, floorY(player.x, player.z) + 0.13, player.z);
    guide.rotation.y = Math.atan2(-dx, -dz);
    guide.userData.head.position.z = -Math.abs(Math.sin(state.time * 5)) * 0.22; // the arrowhead nudges outward
  }
}

// ================================================================ HUD
let shownMoney = 0;
let fullLabel, ringLabel;
function updateHud(dt) {
  shownMoney += (state.money - shownMoney) * Math.min(1, dt * 12);
  if (Math.abs(state.money - shownMoney) < 0.6) shownMoney = state.money;
  const m = String(Math.round(shownMoney));
  if ($('money').textContent !== m) $('money').textContent = m;
  const l = `${carry.count}/${carry.cap}`;
  if ($('load').textContent !== l) { $('load').textContent = l; $('loadPill').classList.toggle('max', carry.full); }
  fullLabel.show = carry.full;
  let top = 0.5;
  for (const it of carry.items) top += ITEM[it.type].h;
  fullLabel.pos.set(player.x, Math.max(2.1, top + 0.5), player.z);
  for (const s of Object.values(stalls)) stallLabel(s);
  // checkout progress ring above the farmer while they ring someone up
  const front = queue[0];
  ringLabel.show = !cashier && !!front && front.atTill && attended();
  if (ringLabel.show) {
    ringLabel.pos.set(player.x, carry.full ? fullLabel.pos.y + 0.75 : 2.55, player.z);
    ringLabel.el.style.setProperty('--p', Math.min(1, front.payT / PAY_FARMER).toFixed(3));
  }
}
let toastT = 0;
function toast(text, sub = '') {
  const el = $('toast');
  el.textContent = text;
  if (sub) { const small = document.createElement('small'); small.textContent = sub; el.appendChild(small); }
  el.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => el.classList.remove('on'), sub ? 3200 : 1700);
}

// ================================================================ input
const joy = { on: false, id: null, ox: 0, oy: 0, x: 0, y: 0 };
const keys = { left: 0, right: 0, up: 0, down: 0 };
const JOY_R = 52;
const joyEl = $('joy'), knob = joyEl.firstElementChild;
function joyDraw(kx, ky) {
  joyEl.style.transform = `translate(${joy.ox}px,${joy.oy}px)`;
  knob.style.transform = `translate(${kx}px,${ky}px)`;
}
canvas.addEventListener('pointerdown', e => {
  audio.unlock();
  if (state.started && !bgm.playing) bgm.play(); // music can only start from a tap
  if (joy.on || state.paused) return;
  joy.on = true; joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; joy.x = joy.y = 0;
  try { canvas.setPointerCapture(e.pointerId); } catch { /* not capturable: moves still arrive */ }
  joyEl.style.display = 'block'; joyDraw(0, 0);
});
canvas.addEventListener('pointermove', e => {
  if (!joy.on || e.pointerId !== joy.id) return;
  let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy;
  const d = Math.hypot(dx, dy);
  if (d > JOY_R) {
    // the base follows the thumb so a long drag never runs out of room
    joy.ox += dx - dx / d * JOY_R; joy.oy += dy - dy / d * JOY_R;
    dx = dx / d * JOY_R; dy = dy / d * JOY_R;
  }
  joy.x = dx / JOY_R; joy.y = dy / JOY_R;
  joyDraw(dx, dy);
});
function joyEnd(e) {
  if (e && e.pointerId !== joy.id) return;
  joy.on = false; joy.x = joy.y = 0; joyEl.style.display = 'none';
}
canvas.addEventListener('pointerup', joyEnd);
canvas.addEventListener('pointercancel', joyEnd);
canvas.addEventListener('lostpointercapture', joyEnd);
const KEYMAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down' };
addEventListener('keydown', e => { const k = KEYMAP[e.code]; if (k) { keys[k] = 1; e.preventDefault(); } });
addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) keys[k] = 0; });
addEventListener('blur', () => { keys.left = keys.right = keys.up = keys.down = 0; joyEnd(); });
for (const ev of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(ev, e => e.preventDefault());
// stop the page itself from scrolling or bouncing, but let the level map scroll
document.addEventListener('touchmove', e => { if (!e.target.closest?.('#mapScroll')) e.preventDefault(); }, { passive: false });

// ================================================================ save / load
// One profile holds each level's own save, the highest level opened and the best stars per level.
let profile = { v: 2, levels: {}, unlocked: 1, best: {}, last: 1, muted: false, musicOff: false, dev: false };
let worldLevel = 0; // the level that is currently built (0 = none yet)
function serializeLevel() {
  const stock = {}, pen = {};
  for (const [k, s] of Object.entries(stalls)) stock[k] = s.pile.count;
  for (const [k, p] of Object.entries(pens)) pen[k] = [p.feeder.count, p.tray.count];
  let pile = 0;
  for (const it of cashPile.items) pile += it.value;
  return {
    money: state.money, built: [...state.built], paid: state.paid, flags: state.flags, stock, pen, pile,
    carry: carry.types(), x: +player.x.toFixed(2), z: +player.z.toFixed(2),
  };
}
function snapshot() {
  if (worldLevel && carry) { profile.levels[worldLevel] = serializeLevel(); profile.last = worldLevel; }
  profile.muted = audio.muted; profile.musicOff = !bgm.on;
  return profile;
}
function save() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(snapshot())); } catch { /* private mode: play on without saving */ }
}
function loadProfile(hot) {
  let d = hot && hot.v === 2 ? hot : null;
  try {
    if (!d) d = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (!d || d.v !== 2) {
      // the single-farm save from before there were levels becomes level 1
      const old = JSON.parse(localStorage.getItem(OLD_SAVE_KEY) || 'null');
      d = old && old.v === 1 ? { v: 2, levels: { 1: old }, last: 1, muted: !!old.muted, musicOff: !!old.musicOff } : null;
    }
  } catch { d = null; }
  if (d) {
    profile = { v: 2, levels: d.levels || {}, unlocked: d.unlocked || 1, best: d.best || {}, last: d.last || 1, muted: !!d.muted, musicOff: !!d.musicOff, dev: !!d.dev };
    LEVELS.forEach((def, i) => { // make stars and unlocks agree with what the saves show
      const pr = progress(def, profile.levels[def.id]);
      profile.best[def.id] = Math.max(profile.best[def.id] || 0, pr.stars);
      if (pr.done) profile.unlocked = Math.max(profile.unlocked, def.id + 1);
    });
  }
  audio.muted = profile.muted; bgm.on = !profile.musicOff;
}
const isUnlocked = n => n === 1 || profile.dev || n <= profile.unlocked;
function applySave(d) {
  state.money = d.money | 0; state.paid = d.paid || {}; state.flags = d.flags || {};
  for (const def of PADS) if ((d.built || []).includes(def.id)) build(def, true);
  for (const [k, n] of Object.entries(d.stock || {})) if (stalls[k]) for (let i = 0; i < Math.min(n, stalls[k].pile.cap); i++) stalls[k].pile.add(k);
  for (const [k, v] of Object.entries(d.pen || {})) if (pens[k]) {
    for (let i = 0; i < Math.min(v[0], 8); i++) pens[k].feeder.add(pens[k].feed);
    for (let i = 0; i < Math.min(v[1], 8); i++) pens[k].tray.add(pens[k].product);
  }
  for (const t of d.carry || []) if (PRODUCTS[t] && !carry.full) carry.add(t);
  let pile = d.pile | 0;
  while (pile > 0) { const v = Math.min(pile, 10); cashPile.add('cash', null, v); pile -= v; if (cashPile.count >= 96) { cashPile.items[95].value += pile; break; } }
  if (Number.isFinite(d.x) && Number.isFinite(d.z)) { player.x = d.x; player.z = d.z; }
}

// ================================================================ build and clear a level
/** Take the current level apart: every object, label and list, back to an empty lawn. */
function clearWorld() {
  carry = null; cashPile = null; worldLevel = 0;
  for (const lb of [...labels]) lb.remove();
  for (const f of flights) scene.remove(f.fx ? f.mesh : f.it.mesh);
  for (const c of confetti) scene.remove(c.m);
  flights.length = 0; tweens.length = 0; confetti.length = 0;
  world.traverse(o => {
    if (o.isSkinnedMesh) o.skeleton.dispose();
    if (o.isInstancedMesh) o.dispose();
    if (o.geometry && o.geometry.userData.own) o.geometry.dispose(); // (shared shapes simply re-upload when next drawn)
    if (o.material && o.material.userData.own) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
  });
  scene.remove(world);
  world = new THREE.Group();
  scene.add(world);
  colliders.length = 0; navDirty = true;
  for (const table of [fields, stalls, pens]) for (const k of Object.keys(table)) delete table[k];
  pads.clear(); customers.length = 0; queue.length = 0; helpers.length = 0; cashier = null;
  Object.assign(state, { money: 0, built: new Set(), paid: {}, flags: {}, time: 0 });
  Object.assign(player, { x: 0, z: -1, dir: Math.PI, speed: 5.2, moving: false, still: 0, actor: null, harvestT: 0, xferT: 0, cashT: 0, fullT: 0 });
  goalId = null; cut.on = false; shownHint = ''; hint = { html: '', target: null, quiet: false }; hintT = 0; spawnT = 1.5; shownMoney = 0;
  $('hint').innerHTML = '';
  arrow.visible = guide.visible = false;
}

function buildWorld() {
  // light and lawn for this level's size and mood
  const midZ = (L.zMin + L.zMax) / 2, reach = (L.zMax - L.zMin) / 2 + 9;
  sun.position.set(-13, 30, midZ + 12.5);
  sun.target.position.set(0, 0, midZ);
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach });
  sun.shadow.camera.updateProjectionMatrix();
  ground.material.color.setHex(LV.theme.ground);
  scene.background = new THREE.Color(C.grass).multiply(new THREE.Color(LV.theme.ground));

  // swap built-in item shapes for loaded models
  for (const type of Object.keys(PRODUCTS)) {
    const ps = Assets.parts('item_' + type);
    if (ps && ps.length === 1) setItemModel(type, ps[0].geometry, ps[0].material, Assets.size('item_' + type).y * 0.94);
  }
  const treeSpots = [];
  const haveTrees = Assets.has('tree') || Assets.has('pine');
  world.add(makeScenery(L, { trees: !haveTrees, barn: !Assets.has('barn'), treeSpots }));
  if (haveTrees) {
    const kinds = [Assets.has('tree') ? 'tree' : 'pine', Assets.has('pine') ? 'pine' : 'tree'];
    kinds.forEach((name, k) => {
      const spots = treeSpots.filter(s => s.kind === k);
      for (const p of Assets.parts(name)) {
        const im = new THREE.InstancedMesh(p.geometry, p.material, spots.length);
        spots.forEach((s, i) => {
          _dummy.position.set(s.x, 0, s.z); _dummy.rotation.set(0, s.ry, 0); _dummy.scale.setScalar(s.s * 0.85); _dummy.updateMatrix();
          im.setMatrixAt(i, _dummy.matrix);
        });
        im.castShadow = true; im.frustumCulled = false;
        world.add(im);
      }
    });
  }
  if (Assets.has('barn')) { const b = Assets.spawn('barn'); b.position.set(-18, 0, 14); b.rotation.y = Math.PI / 2; world.add(b); }
  if (Assets.has('scarecrow')) { const s = Assets.spawn('scarecrow'); s.position.set(-10.6, 0, 0.4); s.rotation.y = 0.5; world.add(s); }

  const floor = makeMarketFloor(22.5, L.marketZ1 - L.marketZ0, LV.theme.floor, LV.theme.curb);
  floor.position.set(0, 0, (L.marketZ0 + L.marketZ1) / 2);
  world.add(floor);

  // counter, till spot and cash pad
  const counterModel = Assets.has('counter');
  counterObj = counterModel ? Assets.spawn('counter', { receive: true }) : makeCounter();
  counterObj.position.set(COUNTER.x, 0.06, COUNTER.z);
  world.add(counterObj);
  const cs = counterModel ? Assets.size('counter') : { x: 3, z: 0.9 };
  addCollider(COUNTER.x, COUNTER.z, cs.x, Math.max(0.9, cs.z));
  const spot = mesh([P(box(1.5, 0.03, 1.0), 0x9fd7d0, [0, 0.015, 0]), P(box(1.2, 0.032, 0.7), 0xc9ebe6, [0, 0.018, 0])], { cast: false, receive: true });
  spot.position.set(TILL.x, 0.065, TILL.z); world.add(spot);
  const cashPad = makeCashPad();
  cashPad.position.set(CASH.x, 0.065, CASH.z); world.add(cashPad);
  cashPile = new Pile(cashPad, 999, gridSlot(3, 2, -0.45, 0.45, -0.14, 0.28, 0.06));

  const compost = Assets.has('compost') ? Assets.spawn('compost') : makeCompost();
  compost.position.set(COMPOST.x, 0, COMPOST.z); world.add(compost);
  addCollider(COMPOST.x, COMPOST.z, 1, 1);
  addLabel('tag', COMPOST.x, 1.6, COMPOST.z, 'Compost');

  // the farmer and the basket on their back
  player.actor = makeActor('farmer', LOOKS.farmer);
  world.add(player.actor.group);
  const rack = mesh([P(box(0.56, 0.06, 0.42), C.wood, [0, 0.36, -0.66]), P(box(0.06, 0.5, 0.06), C.woodDark, [-0.24, 0.58, -0.46]), P(box(0.06, 0.5, 0.06), C.woodDark, [0.24, 0.58, -0.46])]);
  player.actor.group.add(rack);
  carry = new Pile(player.actor.group, LV.start.basket, stackSlot(0, 0.4, -0.66));
  fullLabel = addLabel('full', 0, 2.4, 0, 'FULL');
  ringLabel = addLabel('ring', 0, 2.55, 0, ICON.cash);
  ringLabel.show = false;

  addField(LV.start.field);
  addStall(LV.start.stall);
}

// ================================================================ main loop
const camTarget = new THREE.Vector3(0, 0, -1);
/** For automated play-tests only: run the game faster, and get a call after every step. */
const hooks = { speed: 1, step: null };
function simulate(dt) {
  state.time += dt;
  updatePlayer(dt);
  for (const f of Object.values(fields)) f.update(dt);
  updatePens(dt);
  updateCustomers(dt);
  for (const h of helpers) h.update(dt);
  if (cashier) cashier.actor.update(dt, false);
  updateFlights(dt);
  updateTweens(dt);
  updateConfetti(dt);
  updateGuide(dt);
  updateHud(dt);
  if (hooks.step) hooks.step(dt);
}
function frame(dt) {
  if (!state.paused) {
    simulate(dt);
    for (let i = 1; i < hooks.speed && !state.paused; i++) simulate(0.05);
  }
  if (!updateCutscene(dt)) {
    camTarget.x += (clamp(player.x, -9, 9) - camTarget.x) * Math.min(1, dt * 6);
    camTarget.z += (player.z - camTarget.z) * Math.min(1, dt * 6);
  }
  camera.position.copy(camTarget).add(CAM_OFF);
  camera.lookAt(camTarget.x + CAM_LOOK.x, 0.6 + CAM_LOOK.y, camTarget.z - 1.2 + CAM_LOOK.z);
  updateLabels(state.paused ? 0 : dt);
  renderer.render(scene, camera);
}
let last = 0, saveT = 0, slowT = 0, fastT = 0, ratio = Math.min(window.devicePixelRatio || 1, 2);
function loop(now) {
  requestAnimationFrame(loop);
  const raw = (now - last) / 1000 || 0, dt = Math.min(0.05, raw);
  last = now;
  frame(dt);
  // if frames stay slow for a while, render at a lower resolution
  if (!state.paused && raw < 0.5) {
    if (raw > 0.03) slowT += raw; else fastT += raw;
    if (fastT > 4) slowT = fastT = 0;
    if (slowT > 2 && ratio > 1) { ratio = Math.max(1, ratio - 0.5); renderer.setPixelRatio(ratio); resize(); slowT = fastT = 0; }
  }
  if (!state.paused && (saveT += dt) > 4) { saveT = 0; save(); }
}

// ================================================================ menus, level map and boot
const show = (id, on) => {
  $(id).hidden = !on;
  // the main menu and the map cover the game, so its HUD and floating labels step aside
  document.body.classList.toggle('front', !$('home').hidden || !$('map').hidden);
};
function setPaused(p) { state.paused = p; if (p) joyEnd(); }
function setBar(id, k) { $(id).firstElementChild.style.width = Math.round(k * 100) + '%'; }

// ---------- sound and music switches (on the main menu and in the pause menu)
function soundLabels() {
  for (const id of ['soundBtn', 'homeSound']) $(id).textContent = 'Sound: ' + (audio.muted ? 'off' : 'on');
  for (const id of ['musicBtn', 'homeMusic']) $(id).textContent = 'Music: ' + (bgm.on ? 'on' : 'off');
}
for (const id of ['soundBtn', 'homeSound']) $(id).addEventListener('click', () => { audio.unlock(); audio.muted = !audio.muted; if (!audio.muted) sfx.pick(3); soundLabels(); save(); });
for (const id of ['musicBtn', 'homeMusic']) $(id).addEventListener('click', () => { bgm.on = !bgm.on; if (bgm.on) bgm.play(); else bgm.pause(); soundLabels(); save(); });

// ---------- level map
const levelProgress = n => {
  const pr = progress(LEVELS[n - 1], n === worldLevel && carry ? { built: [...state.built] } : profile.levels[n]);
  return { ...pr, stars: Math.max(pr.stars, profile.best[n] || 0) };
};
function mapStops() {
  return Array.from({ length: MAP_STOPS }, (_, i) => {
    const n = i + 1, def = LEVELS[i];
    if (!def) return { n, state: 'soon', stars: 0 };
    const pr = levelProgress(n);
    return { n, name: def.name, stars: pr.stars, state: !isUnlocked(n) ? 'locked' : pr.stars === 3 ? 'done' : 'open' };
  });
}
let picked = 0;
/** Where the map opens: the first farm that is open but not finished (or the last one, if all are). */
function nextLevel() {
  for (let n = 1; n <= LEVELS.length; n++) if (isUnlocked(n) && levelProgress(n).stars < 3) return n;
  return LEVELS.length;
}
function openMap(focus = nextLevel()) {
  save();
  setPaused(true);
  for (const id of ['home', 'menu', 'done', 'levelCard']) show(id, false);
  show('map', true);
  const stops = mapStops();
  renderMap($('mapScroll'), { stops, current: focus, face: 'icons/icon-192.png' }).scrollTo(focus);
  $('starTotal').textContent = `${stops.reduce((a, st) => a + st.stars, 0)}/${LEVELS.length * 3}`;
  pickLevel(focus, false);
}
function pickLevel(n, nudge = true) {
  const def = LEVELS[n - 1], open = def && isUnlocked(n);
  picked = open ? n : 0;
  $('cardNum').textContent = 'Level ' + n;
  $('cardName').textContent = def ? def.name : 'Coming soon';
  $('cardStars').hidden = $('cardBar').hidden = $('cardPlay').hidden = !open;
  if (!def) $('cardText').textContent = 'This farm is still being built. Check back later!';
  else if (!open) $('cardText').textContent = `Build everything on Level ${n - 1} to open this farm.`;
  else {
    const pr = levelProgress(n);
    $('cardText').textContent = def.blurb;
    $('cardStars').innerHTML = starsHtml(pr.stars, 46);
    $('cardBar').firstElementChild.style.width = (pr.built / pr.total * 100).toFixed(1) + '%';
    $('cardBar').lastElementChild.textContent = `${pr.built} of ${pr.total} built`;
    const d = profile.levels[n], begun = pr.built > 0 || (d && (d.money > 0 || d.flags?.harvested));
    $('cardPlay').textContent = pr.done ? 'Visit farm' : begun ? 'Continue' : 'Play';
  }
  if (nudge && !open) {
    const node = $('mapScroll').querySelector(`.node[data-level="${n}"]`);
    if (node) { node.classList.remove('shake'); void node.offsetWidth; node.classList.add('shake'); }
    audio.unlock(); sfx.full();
  }
  show('levelCard', true);
}
$('mapScroll').addEventListener('click', e => {
  const node = e.target.closest('.node');
  if (node) pickLevel(+node.dataset.level);
});
$('cardClose').addEventListener('click', () => show('levelCard', false));
$('cardPlay').addEventListener('click', () => { if (picked) enterLevel(picked); });
$('mapBack').addEventListener('click', () => { show('map', false); show('home', true); });
// tester's shortcut: tap the map title seven times to open every level
let titleTaps = 0;
$('mapTitle').addEventListener('click', () => {
  if (++titleTaps < 7 || profile.dev) return;
  profile.dev = true; save(); openMap(picked || 1);
  toast('All levels unlocked', 'Testing shortcut');
});

// ---------- entering a level
let entering = false;
async function enterLevel(n, fresh = false) {
  if (entering) return;
  entering = true;
  try {
    audio.unlock(); bgm.play(); state.started = true;
    const def = LEVELS[n - 1];
    if (worldLevel !== n || fresh) {
      if (!fresh) save();
      const missing = def.models.filter(m => !Assets.tried(m));
      if (missing.length) {
        $('loadingTitle').textContent = `Loading ${def.name}…`;
        setBar('lvlBar', 0); show('loading', true);
        await Assets.load(missing, k => setBar('lvlBar', k));
      }
      clearWorld();
      setupLevel(n);
      show('loading', false);
    }
    for (const id of ['map', 'home', 'menu', 'done', 'levelCard']) show(id, false);
    setPaused(false);
    if (LV.intro && !state.flags.intro) { state.flags.intro = 1; toast(LV.name, LV.intro); }
    save();
  } finally { entering = false; }
}
/** Build level n from its save (or fresh). Its models must already be loaded. */
function setupLevel(n) {
  useLevel(LEVELS[n - 1]);
  buildWorld();
  worldLevel = n;
  const d = profile.levels[n];
  if (d) applySave(d);
  refreshPads();
  placeActor(player, 1);
  camTarget.set(clamp(player.x, -9, 9), 0, player.z);
  updateHud(1);
}

// ---------- level complete
function levelComplete() {
  const n = LV.id, next = LEVELS[n];
  profile.unlocked = Math.max(profile.unlocked, n + 1);
  profile.best[n] = 3;
  save();
  setTimeout(() => {
    if (worldLevel !== n || !$('map').hidden) return;
    setPaused(true);
    $('doneNum').textContent = 'Level ' + n;
    $('doneTitle').textContent = `${LV.name} complete!`;
    $('doneStars').innerHTML = starsHtml(3, 46);
    $('doneText').textContent = next ? `Everything is built. ${next.name} is now open!` : 'Everything is built. More farms are on the way!';
    $('doneNext').hidden = !next;
    if (next) $('doneNext').textContent = `Play Level ${n + 1}`;
    show('done', true);
    sfx.build();
  }, 2400);
}
$('doneNext').addEventListener('click', () => enterLevel(worldLevel + 1));
$('doneMap').addEventListener('click', () => openMap());
$('doneStay').addEventListener('click', () => { show('done', false); setPaused(false); });

// ---------- pause menu
let resetArmed = false;
const resetLabel = () => { resetArmed = false; $('resetBtn').textContent = 'Restart this level'; };
$('menuBtn').addEventListener('click', () => {
  audio.unlock(); soundLabels(); resetLabel();
  $('menuTitle').textContent = `Level ${LV.id}: ${LV.name}`;
  show('menu', true); setPaused(true);
});
$('resumeBtn').addEventListener('click', () => { show('menu', false); setPaused(false); });
$('mapBtn').addEventListener('click', () => openMap());
$('resetBtn').addEventListener('click', () => {
  if (!resetArmed) { resetArmed = true; $('resetBtn').textContent = 'Tap again to erase this farm'; setTimeout(resetLabel, 3000); return; }
  resetLabel();
  delete profile.levels[worldLevel];
  enterLevel(worldLevel, true);
});

// ---------- main menu
$('playBtn').addEventListener('click', () => { audio.unlock(); bgm.play(); state.started = true; openMap(); });
addEventListener('visibilitychange', () => {
  if (document.hidden) { save(); bgm.pause(); } else if (state.started) bgm.play();
});
addEventListener('pagehide', save);

let booted = false;
async function boot(data) {
  if (booted) return;
  booted = true;
  loadProfile(data);
  soundLabels();
  const n = LEVELS[profile.last - 1] && isUnlocked(profile.last) ? profile.last : 1;
  await Assets.load(LEVELS[n - 1].models, k => setBar('loadBar', k));
  setupLevel(n); // the last farm played sits behind the menu
  const btn = $('playBtn');
  btn.disabled = false;
  btn.textContent = 'Play';
  show('loadBar', false);
  window.__game = {
    state, player, stalls, pens, fields, pads, customers, queue, helpers, colliders, nav, mods, joy, save, cut, camTarget, bgm, CAM_OFF, CAM_LOOK, LEVELS,
    get carry() { return carry; }, get cashPile() { return cashPile; }, get level() { return LV; }, get profile() { return profile; },
    enterLevel, openMap, hooks,
  };
}

resize();
requestAnimationFrame(loop);
{
  const hot = window.claude?.hot;
  try { hot?.snapshot?.(() => snapshot()); } catch { /* no host snapshot support */ }
  if (hot?.ready) {
    hot.ready(d => boot(d));
    setTimeout(() => boot(null), 1500);
  } else boot(hot?.data ?? null);
}

// offline support when installed as a PWA (not available inside previews)
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => { /* fine: plays online only */ });
}
