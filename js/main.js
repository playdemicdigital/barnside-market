// Barnside Market: harvest, stock stalls, ring up customers, build out the farm.
import * as THREE from '../vendor/three.module.min.js';
import {
  MAT, C, ITEM, CROP, P, box, mesh, makeItem, setItemModel, makeCharacter, animateCharacter, makeChicken, makeCow,
  makeStall, makeCounter, makeCashPad, makePen, makeTrough, makeTray, makePad, makeCompost, makeScenery,
  makeMarketFloor, makeArrow, makeGuide, makeGrassTexture,
} from './build.js';
import * as Assets from './assets.js';
import { audio, sfx, bgm } from './audio.js';

// ================================================================ data
const SAVE_KEY = 'barnside-market-v1';
const L = { xMax: 12.5, zMin: -16.5, zMax: 22.5, marketZ0: -15.2, marketZ1: -3.5, laneZ: -9.5 };
const STALL_Z = -13.2;

const PRODUCTS = {
  wheat: { name: 'Wheat', price: 4, accent: 0xe8a820, x: -8.75 },
  tomato: { name: 'Tomatoes', price: 7, accent: 0xe5483c, x: -5.25 },
  egg: { name: 'Eggs', price: 12, accent: 0xf2a65a, x: -1.75 },
  milk: { name: 'Milk', price: 20, accent: 0x4b8fe0, x: 1.75 },
  corn: { name: 'Corn', price: 15, accent: 0x58b86a, x: 5.25 },
  berry: { name: 'Berries', price: 24, accent: 0xe23a75, x: 8.75 },
};
const FIELDS = {
  wheat: { x: -6, z: 3, cols: 6, rows: 6, gap: 0.75, regrow: 5 },
  tomato: { x: 6, z: 3, cols: 4, rows: 4, gap: 1.05, regrow: 7 },
  corn: { x: -6, z: 19, cols: 5, rows: 5, gap: 0.9, regrow: 8 },
  berry: { x: 6, z: 19, cols: 4, rows: 4, gap: 1.05, regrow: 9 },
};
const PENS = {
  coop: { x: -6.5, z: 11.5, product: 'egg', n: 3, time: 4, animal: 'chicken', house: 'coop', feedName: 'Chickens' },
  cow: { x: 6.5, z: 11.5, product: 'milk', n: 3, time: 5.5, animal: 'cow', house: 'cowshed', feedName: 'Cows' },
};
const PEN_W = 5.4, PEN_D = 3.4;
const COUNTER = { x: 0, z: -6.2 }, TILL = { x: 0, z: -4.75 }, CASH = { x: 2.9, z: -4.85 }, COMPOST = { x: 11, z: -1.2 };

const stallPad = (type, cost, req) => ({ id: type + 'Stall', name: PRODUCTS[type].name + ' stall', cost, x: PRODUCTS[type].x, z: STALL_Z + 0.2, icon: type, req });
const PADS = [
  { id: 'tomatoPatch', name: 'Tomato patch', cost: 30, x: 6, z: 3, icon: 'tomato', req: [] },
  stallPad('tomato', 20, ['tomatoPatch']),
  { id: 'bag1', name: 'Bigger basket', cost: 50, x: -8, z: -4.85, icon: 'bag', req: ['tomatoStall'] },
  { id: 'cashier', name: 'Hire a cashier', cost: 120, x: 6, z: -4.85, icon: 'person', req: ['tomatoStall'] },
  { id: 'coop', name: 'Chicken coop', cost: 150, x: -6.5, z: 11.5, icon: 'egg', req: ['tomatoStall'] },
  stallPad('egg', 60, ['coop']),
  { id: 'handWheat', name: 'Wheat farmhand', cost: 200, x: -2.5, z: 3, icon: 'person', req: ['coop'] },
  { id: 'boots', name: 'Faster boots', cost: 180, x: -5.2, z: -4.85, icon: 'boot', req: ['eggStall'] },
  { id: 'cowPen', name: 'Cow barn', cost: 400, x: 6.5, z: 11.5, icon: 'milk', req: ['eggStall'] },
  stallPad('milk', 120, ['cowPen']),
  { id: 'handTomato', name: 'Tomato farmhand', cost: 350, x: 2.5, z: 3, icon: 'person', req: ['cowPen'] },
  { id: 'bag2', name: 'Huge basket', cost: 400, x: -8, z: -4.85, icon: 'bag', req: ['milkStall', 'bag1'] },
  { id: 'cornField', name: 'Corn field', cost: 600, x: -6, z: 19, icon: 'corn', req: ['milkStall'] },
  stallPad('corn', 150, ['cornField']),
  { id: 'handCoop', name: 'Coop keeper', cost: 500, x: -2.6, z: 11.5, icon: 'person', req: ['cornField'] },
  { id: 'berryPatch', name: 'Berry patch', cost: 900, x: 6, z: 19, icon: 'berry', req: ['cornStall'] },
  stallPad('berry', 250, ['berryPatch']),
  { id: 'handCow', name: 'Barn keeper', cost: 700, x: 2.6, z: 11.5, icon: 'person', req: ['berryPatch'] },
  { id: 'handCorn', name: 'Corn farmhand', cost: 800, x: -2.5, z: 19, icon: 'person', req: ['berryStall'] },
  { id: 'handBerry', name: 'Berry farmhand', cost: 1000, x: 2.5, z: 19, icon: 'person', req: ['berryStall'] },
];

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
  walk: svg('<circle cx="12" cy="12" r="9" fill="#fff6e3" stroke="#3a2a1f" stroke-width="1.600"/><circle cx="12" cy="12" r="3.600" fill="#ffd23a" stroke="#3a2a1f" stroke-width="1.600"/>'),
};
document.querySelectorAll('[data-ic]').forEach(el => { el.innerHTML = ICON[el.dataset.ic]; });
document.getElementById('moneyIc').innerHTML = ICON.cash;
document.getElementById('loadIc').innerHTML = ICON.bag;

// ================================================================ renderer and scene
const $ = id => document.getElementById(id);
const canvas = $('game');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (err) {
  $('startBtn').textContent = 'This device could not start 3D graphics';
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
function floatText(text, x, y, z) {
  const lb = addLabel('rise', x, y, z, `<span>${text}</span>`);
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

function addCollider(x, z, w, d) { colliders.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 }); }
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
    scene.add(this.group);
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
    const step = dt / this.def.regrow;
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
  group.position.set(pr.x, 0.06, STALL_Z);
  scene.add(group);
  const s = stalls[type] = {
    type, x: pr.x, z: STALL_Z, group, spots: [0, 0, 0, 0],
    pile: new Pile(group, 10, gridSlot(5, 2, -1.0, 0.5, -0.2, 0.42, top)),
    label: addLabel('tag', pr.x, 3.0, STALL_Z - 0.66),
  };
  addCollider(pr.x, STALL_Z, 2.7, 1.15);
  return group;
}
function stallLabel(s) {
  s.label.set(`${ICON[s.type]}${s.pile.count}/${s.pile.cap}`);
  s.label.el.classList.toggle('low', s.pile.count === 0);
}

// ---------- animal pens
function addPen(kind) {
  const def = PENS[kind];
  const houseModel = Assets.has(def.house);
  const group = makePen(kind, PEN_W, PEN_D, !houseModel);
  group.position.set(def.x, 0, def.z);
  if (houseModel) {
    const h = Assets.spawn(def.house, { receive: true });
    h.position.set(-PEN_W / 2 + 1.0, 0.04, 0); h.rotation.y = Math.PI / 2;
    group.add(h);
  }
  const fx = def.x - 1.3, tx = def.x + 1.3, sz = def.z - PEN_D / 2 - 0.7;
  const trough = makeTrough(); trough.position.set(fx - def.x, 0, sz - def.z); group.add(trough);
  const tray = makeTray(PRODUCTS[def.product].accent); tray.position.set(tx - def.x, 0, sz - def.z); group.add(tray);
  scene.add(group);
  const pen = pens[kind] = {
    kind, def, group, product: def.product, x: def.x, z: def.z, fx, fz: sz, tx, tz: sz, animals: [],
    feeder: new Pile(trough, 8, gridSlot(4, 2, -0.52, 0.35, -0.17, 0.34, 0.36)),
    tray: new Pile(tray, 8, gridSlot(4, 2, -0.54, 0.36, -0.2, 0.4, 0.55)),
    feedLabel: addLabel('tag', fx, 1.35, sz), trayLabel: addLabel('tag', tx, 1.5, sz),
  };
  for (let i = 0; i < def.n; i++) {
    const m = Assets.has(def.animal) ? Assets.spawn(def.animal) : (kind === 'coop' ? makeChicken() : makeCow());
    const a = { m, x: rand(-0.3, 2.0), z: rand(-1, 1), tx: 0, tz: 0, wait: rand(0, 2), busy: 0, dir: rand(0, 6), t: rand(0, 6) };
    a.tx = a.x; a.tz = a.z;
    m.position.set(a.x, 0.04, a.z);
    group.add(m); pen.animals.push(a);
  }
  addCollider(def.x, def.z, PEN_W, PEN_D);
  addCollider(fx, sz, 1.6, 0.8); addCollider(tx, sz, 1.6, 0.9);
  return group;
}
function updatePens(dt) {
  for (const pen of Object.values(pens)) {
    let busy = 0;
    for (const a of pen.animals) if (a.busy > 0) busy++;
    for (const a of pen.animals) {
      a.t += dt;
      if (a.busy > 0) {
        a.busy -= dt;
        a.m.position.y = 0.04 + Math.abs(Math.sin(a.t * 9)) * 0.07;
        if (a.busy <= 0) {
          a.m.getWorldPosition(_v2); _v2.y += 0.5;
          pen.tray.add(pen.product, _v2);
          busy--;
        }
        continue;
      }
      a.m.position.y = 0.04;
      if (pen.feeder.count > 0 && pen.tray.count + busy < pen.tray.cap) {
        const t = pen.feeder.take('wheat');
        const target = a.m;
        flyFx('wheat', t.pos, v => target.getWorldPosition(v), 0.35);
        a.busy = pen.def.time; busy++;
        continue;
      }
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
    pen.feedLabel.set(`${ICON.wheat}${pen.feeder.count}/${pen.feeder.cap}`);
    pen.feedLabel.el.classList.toggle('low', pen.feeder.count === 0);
    pen.trayLabel.set(`${ICON[pen.product]}${pen.tray.count}`);
    pen.trayLabel.show = pen.tray.count > 0;
  }
}

// ---------- pads
function createPad(def) {
  const { group, fill } = makePad(1.8);
  group.position.set(def.x, floorY(def.x, def.z) + 0.035, def.z);
  scene.add(group); popIn(group);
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
const BUILD = {
  tomatoPatch: () => addField('tomato'), cornField: () => addField('corn'), berryPatch: () => addField('berry'),
  tomatoStall: () => addStall('tomato'), eggStall: () => addStall('egg'), milkStall: () => addStall('milk'),
  cornStall: () => addStall('corn'), berryStall: () => addStall('berry'),
  coop: () => addPen('coop'), cowPen: () => addPen('cow'),
  bag1: () => { carry.cap = Math.max(carry.cap, 9); }, bag2: () => { carry.cap = 13; },
  boots: () => { player.speed = 6.4; },
  cashier: () => addCashier(),
  handWheat: () => addHelper({ kind: 'crop', type: 'wheat' }), handTomato: () => addHelper({ kind: 'crop', type: 'tomato' }),
  handCorn: () => addHelper({ kind: 'crop', type: 'corn' }), handBerry: () => addHelper({ kind: 'crop', type: 'berry' }),
  handCoop: () => addHelper({ kind: 'ranch', pen: 'coop' }), handCow: () => addHelper({ kind: 'ranch', pen: 'cow' }),
};
function build(def, quiet) {
  state.built.add(def.id);
  delete state.paid[def.id];
  const obj = BUILD[def.id]();
  if (quiet) return;
  if (obj && obj.isObject3D) popIn(obj);
  burst(def.x, 1.2, def.z);
  sfx.build();
  toast(def.name + (def.icon === 'person' ? ' hired!' : def.id.startsWith('bag') || def.id === 'boots' ? '!' : ' built!'));
  if (state.built.size === PADS.length) setTimeout(() => toast('The whole market is yours!'), 2200);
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
    scene.add(this.actor.group);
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
      if (walkTo(this, this.tx, this.tz, 3.1, dt)) { this.state = 'shop'; this.t = 0.2; }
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
      const there = walkTo(this, _spot.x, _spot.z, 3.1, dt);
      if (there) { this.moving = false; this.dir = 0; }
      this.atTill = there && i === 0;
      if (this.atTill && attended()) {
        this.payT += dt;
        if (this.payT >= (cashier ? PAY_CASHIER : PAY_FARMER)) this.pay();
      }
    } else if (this.state === 'leave') {
      if (walkTo(this, 18, this.lz, 3.4, dt)) this.dead = true;
    }
    placeActor(this, dt);
    const w = this.wants[this.wi];
    this.waited = this.state === 'shop' && !this.stall.pile.has(w.type) ? this.waited + dt : 0;
    this.label.show = this.waited > 0.5;
    if (this.label.show) { this.label.pos.set(this.x, 2.0 + (this.spot % 2) * 0.55, this.z); this.label.set(`${ICON[w.type]}${this.got}/${w.n}`); }
  }
  pay() {
    queue.shift();
    let total = 0;
    for (const t of this.pile.types()) total += PRODUCTS[t].price;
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
  remove() { this.pile.clear(); scene.remove(this.actor.group); this.label.remove(); }
}
const PAY_CASHIER = 0.55, PAY_FARMER = 0.8; // seconds to ring up one customer
function attended() { return !!cashier || (Math.abs(player.x - TILL.x) < 1.7 && player.z > COUNTER.z + 0.3 && player.z < COUNTER.z + 2.3); }
let spawnT = 1.5;
function updateCustomers(dt) {
  const types = Object.keys(stalls);
  spawnT -= dt;
  const max = Math.min(12, 2 + types.length * 2);
  if (spawnT <= 0 && customers.length < max && queue.length < 8) {
    spawnT = Math.max(1.3, 3.4 - types.length * 0.35) * rand(0.8, 1.25);
    const open = types.filter(t => stalls[t].spots.reduce((a, b) => a + b, 0) < 4);
    if (open.length) {
      const first = pick(open), wants = [{ type: first, n: 1 + Math.floor(Math.random() * 3) }];
      const others = open.filter(t => t !== first);
      if (others.length && Math.random() < 0.35) wants.push({ type: pick(others), n: 1 + Math.floor(Math.random() * 2) });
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
  scene.add(actor.group);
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
    scene.add(this.actor.group);
    this.cap = 4;
    this.pile = new Pile(this.actor.group, this.cap, stackSlot(0, 0.5, 0.52));
    this.mode = job.kind === 'crop' ? 'gather' : 'think';
    this.t = 0; this.idle = 0; this.side = rand(-0.8, 0.8);
  }
  /** Walk to a point, then hand over one item every 0.2 s while `step` keeps returning true. */
  work(dt, x, z, step) {
    if (!walkTo(this, x, z, 3.7, dt)) return;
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
    if (walkTo(this, _v2.x, _v2.z, 3.7, dt) || d2(this.x, this.z, _v2.x, _v2.z) < 0.2) {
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
        if (this.pile.has(pen.product)) this.mode = 'deliver';
        else if (this.pile.has('wheat')) this.mode = 'feed';
        else if (pen.tray.count >= 3 && s && !s.pile.full) this.mode = 'collect';
        else if (pen.feeder.count <= 4) this.mode = 'gather';
        else if (pen.tray.count > 0 && s && !s.pile.full) this.mode = 'collect';
      } else if (this.mode === 'gather') this.gather(dt, 'wheat', 'feed');
      else if (this.mode === 'feed') this.work(dt, pen.fx, pen.fz - 0.95, () => {
        this.dir = 0;
        if (!this.pile.has('wheat')) this.mode = 'think';
        else if (!pen.feeder.full) move(this.pile, pen.feeder, 'wheat');
        // trough is full: clear the tray to the stall first (carrying the wheat along), then come back
        else if (pen.tray.count && s && !s.pile.full) this.mode = 'collect';
      });
      else if (this.mode === 'collect') this.work(dt, pen.tx, pen.tz - 0.95, () => {
        this.dir = 0;
        const have = this.pile.items.reduce((n, it) => n + (it.type === pen.product), 0);
        if (have >= this.cap || pen.tray.count === 0) this.mode = have ? 'deliver' : 'think';
        else move(pen.tray, this.pile, pen.product);
      });
      else if (this.mode === 'deliver') this.work(dt, s.x + this.side, s.z + 1.3, () => {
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
      scene.remove(pad.group); pad.label.remove(); pads.delete(pad.def.id);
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
    if (d2(px, pz, p.fx, p.fz) < 1.7 * 1.7 && !p.feeder.full && carry.has('wheat')) { move(carry, p.feeder, 'wheat'); sfx.drop(); return true; }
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
const tutorialDone = () => !!state.flags.collected || state.built.size > 0;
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
function toast(text) {
  const el = $('toast');
  el.textContent = text; el.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => el.classList.remove('on'), 1700);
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
document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });

// ================================================================ save / load
let wiped = false;
function serialize() {
  if (wiped) return {};
  const stock = {}, pen = {};
  for (const [k, s] of Object.entries(stalls)) stock[k] = s.pile.count;
  for (const [k, p] of Object.entries(pens)) pen[k] = [p.feeder.count, p.tray.count];
  let pile = 0;
  for (const it of cashPile.items) pile += it.value;
  return {
    v: 1, money: state.money, built: [...state.built], paid: state.paid, flags: state.flags, stock, pen, pile,
    carry: carry.types(), muted: audio.muted, musicOff: !bgm.on, x: +player.x.toFixed(2), z: +player.z.toFixed(2),
  };
}
function save() {
  if (!carry || wiped) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(serialize())); } catch { /* private mode: play on without saving */ }
}
function loadLocal() {
  try { const d = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); return d && d.v === 1 ? d : null; } catch { return null; }
}
function applySave(d) {
  state.money = d.money | 0; state.paid = d.paid || {}; state.flags = d.flags || {};
  for (const def of PADS) if ((d.built || []).includes(def.id)) build(def, true);
  for (const [k, n] of Object.entries(d.stock || {})) if (stalls[k]) for (let i = 0; i < Math.min(n, 10); i++) stalls[k].pile.add(k);
  for (const [k, v] of Object.entries(d.pen || {})) if (pens[k]) {
    for (let i = 0; i < Math.min(v[0], 8); i++) pens[k].feeder.add('wheat');
    for (let i = 0; i < Math.min(v[1], 8); i++) pens[k].tray.add(pens[k].product);
  }
  for (const t of d.carry || []) if (ITEM[t] && !carry.full) carry.add(t);
  let pile = d.pile | 0;
  while (pile > 0) { const v = Math.min(pile, 10); cashPile.add('cash', null, v); pile -= v; if (cashPile.count >= 96) { cashPile.items[95].value += pile; break; } }
  audio.muted = !!d.muted; bgm.on = !d.musicOff;
  if (Number.isFinite(d.x) && Number.isFinite(d.z)) { player.x = d.x; player.z = d.z; }
}

// ================================================================ build the starting world
function buildWorld() {
  // swap built-in item shapes for loaded models
  for (const type of Object.keys(PRODUCTS)) {
    const ps = Assets.parts('item_' + type);
    if (ps && ps.length === 1) setItemModel(type, ps[0].geometry, ps[0].material, Assets.size('item_' + type).y * 0.94);
  }
  const treeSpots = [];
  const haveTrees = Assets.has('tree') || Assets.has('pine');
  scene.add(makeScenery(L, { trees: !haveTrees, barn: !Assets.has('barn'), treeSpots }));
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
        scene.add(im);
      }
    });
  }
  if (Assets.has('barn')) { const b = Assets.spawn('barn'); b.position.set(-18, 0, 14); b.rotation.y = Math.PI / 2; scene.add(b); }
  if (Assets.has('scarecrow')) { const s = Assets.spawn('scarecrow'); s.position.set(-10.6, 0, 0.4); s.rotation.y = 0.5; scene.add(s); }

  const floor = makeMarketFloor(22.5, L.marketZ1 - L.marketZ0);
  floor.position.set(0, 0, (L.marketZ0 + L.marketZ1) / 2);
  scene.add(floor);

  // counter, till spot and cash pad
  const counterModel = Assets.has('counter');
  counterObj = counterModel ? Assets.spawn('counter', { receive: true }) : makeCounter();
  counterObj.position.set(COUNTER.x, 0.06, COUNTER.z);
  scene.add(counterObj);
  const cs = counterModel ? Assets.size('counter') : { x: 3, z: 0.9 };
  addCollider(COUNTER.x, COUNTER.z, cs.x, Math.max(0.9, cs.z));
  const spot = mesh([P(box(1.5, 0.03, 1.0), 0x9fd7d0, [0, 0.015, 0]), P(box(1.2, 0.032, 0.7), 0xc9ebe6, [0, 0.018, 0])], { cast: false, receive: true });
  spot.position.set(TILL.x, 0.065, TILL.z); scene.add(spot);
  const cashPad = makeCashPad();
  cashPad.position.set(CASH.x, 0.065, CASH.z); scene.add(cashPad);
  cashPile = new Pile(cashPad, 999, gridSlot(3, 2, -0.45, 0.45, -0.14, 0.28, 0.06));

  const compost = Assets.has('compost') ? Assets.spawn('compost') : makeCompost();
  compost.position.set(COMPOST.x, 0, COMPOST.z); scene.add(compost);
  addCollider(COMPOST.x, COMPOST.z, 1, 1);
  addLabel('tag', COMPOST.x, 1.6, COMPOST.z, 'Compost');

  // the farmer and the basket on their back
  player.actor = makeActor('farmer', LOOKS.farmer);
  scene.add(player.actor.group);
  const rack = mesh([P(box(0.56, 0.06, 0.42), C.wood, [0, 0.36, -0.66]), P(box(0.06, 0.5, 0.06), C.woodDark, [-0.24, 0.58, -0.46]), P(box(0.06, 0.5, 0.06), C.woodDark, [0.24, 0.58, -0.46])]);
  player.actor.group.add(rack);
  carry = new Pile(player.actor.group, 6, stackSlot(0, 0.4, -0.66));
  fullLabel = addLabel('full', 0, 2.4, 0, 'FULL');
  ringLabel = addLabel('ring', 0, 2.55, 0, ICON.cash);
  ringLabel.show = false;

  addField('wheat');
  addStall('wheat');
}

// ================================================================ main loop
const camTarget = new THREE.Vector3(0, 0, -1);
function frame(dt) {
  if (!state.paused) {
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

// ================================================================ menus and boot
function setPaused(p) { state.paused = p; if (p) joyEnd(); }
const soundLabel = () => { $('soundBtn').textContent = 'Sound: ' + (audio.muted ? 'off' : 'on'); $('musicBtn').textContent = 'Music: ' + (bgm.on ? 'on' : 'off'); };
$('musicBtn').addEventListener('click', () => { bgm.on = !bgm.on; if (bgm.on) bgm.play(); else bgm.pause(); soundLabel(); save(); });
$('menuBtn').addEventListener('click', () => { audio.unlock(); soundLabel(); $('resetBtn').textContent = 'Start over'; $('menu').hidden = false; setPaused(true); });
$('resumeBtn').addEventListener('click', () => { $('menu').hidden = true; setPaused(false); });
$('soundBtn').addEventListener('click', () => { audio.muted = !audio.muted; soundLabel(); save(); });
let resetArmed = false;
$('resetBtn').addEventListener('click', () => {
  if (!resetArmed) { resetArmed = true; $('resetBtn').textContent = 'Tap again to erase your farm'; setTimeout(() => { resetArmed = false; $('resetBtn').textContent = 'Start over'; }, 3000); return; }
  wiped = true;
  try { localStorage.removeItem(SAVE_KEY); } catch { /* nothing stored */ }
  location.reload();
});
$('startBtn').addEventListener('click', () => {
  audio.unlock();
  bgm.play();
  state.started = true;
  $('start').hidden = true;
  setPaused(false);
});
addEventListener('visibilitychange', () => {
  if (document.hidden) { save(); bgm.pause(); } else if (state.started) bgm.play();
});
addEventListener('pagehide', save);

let booted = false;
function boot(data) {
  if (booted) return;
  booted = true;
  buildWorld();
  const d = data && data.v === 1 ? data : loadLocal();
  if (d) applySave(d);
  refreshPads();
  placeActor(player, 1);
  camTarget.set(clamp(player.x, -9, 9), 0, player.z);
  updateHud(1);
  const btn = $('startBtn');
  btn.disabled = false;
  btn.textContent = d && (d.built?.length || d.money) ? 'Keep farming' : 'Start farming';
  $('loadBar').hidden = true;
  window.__game = { state, player, stalls, pens, fields, pads, customers, queue, helpers, get carry() { return carry; }, get cashPile() { return cashPile; }, joy, save, serialize, CAM_OFF, CAM_LOOK, cut, camTarget, bgm };
}

resize();
requestAnimationFrame(loop);
const bar = $('loadBar').firstElementChild;
Assets.loadAll(p => { bar.style.width = Math.round(p * 100) + '%'; }).then(() => {
  const hot = window.claude?.hot;
  try { hot?.snapshot?.(() => serialize()); } catch { /* no host snapshot support */ }
  if (hot?.ready) {
    hot.ready(d => boot(d));
    setTimeout(() => boot(null), 1500);
  } else boot(hot?.data ?? null);
});

// offline support when installed as a PWA (not available inside previews)
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => { /* fine: plays online only */ });
}
