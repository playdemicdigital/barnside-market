// Loads the 3D models in /models and normalises them (size, facing, resting on the ground).
// Each model is a plain JSON file of numbers (vertices, triangles, and for characters the
// skeleton and animation keys) with a JPG texture beside it.
// Every model is optional: if one fails to load, the game falls back to a built-in shape.
import * as THREE from '../vendor/three.module.min.js';
import { clone as cloneSkinned } from '../vendor/addons/utils/SkeletonUtils.js';

// h = target height, w = target width (x), fit = longest side, box = stretch to [w, h, d].
// The generated models face +x; FRONT turns them to face +z (toward the camera). rx/ry/rz override that.
const FRONT = -Math.PI / 2;
export const MANIFEST = {
  farmer: { rig: true, h: 1.6 },
  customer_a: { rig: true, h: 1.5 },
  customer_b: { rig: true, h: 1.5 },
  customer_c: { rig: true, h: 1.5 },
  worker: { rig: true, h: 1.5 },
  chicken: { h: 0.78 },
  cow: { h: 1.0 },
  stall: { box: [2.7, 0.85, 1.2] },
  counter: { box: [3.1, 1.4, 1.05] },
  coop: { h: 1.7 },
  cowshed: { h: 2.1, ry: 0 },
  barn: { h: 5.2 },
  wheat_plant: { h: 1.0 },
  tomato_plant: { h: 1.1 },
  corn_plant: { h: 1.6 },
  berry_plant: { fit: 0.85 },
  item_wheat: { w: 0.56 },
  item_tomato: { fit: 0.38 },
  item_egg: { w: 0.46 },
  item_milk: { h: 0.46 },
  item_corn: { fit: 0.5, rz: Math.PI / 2, ry: 0 },
  item_berry: { h: 0.36 },
  tree: { h: 3.4 },
  pine: { h: 3.6 },
  scarecrow: { h: 2.3 },
  compost: { h: 1.05 },
  // second farm
  sheep: { h: 0.95 },
  beehive: { w: 3.4 },
  bakery: { w: 3.6 },
  pie_kitchen: { w: 3.6 },
  carrot_plant: { h: 0.62 },
  pumpkin_plant: { fit: 0.95 },
  sunflower_plant: { h: 1.55 },
  item_carrot: { fit: 0.5, rz: Math.PI / 2, ry: 0 },
  item_pumpkin: { fit: 0.4 },
  item_sunflower: { fit: 0.5, rz: Math.PI / 2, ry: 0 },
  item_wool: { fit: 0.38 },
  item_honey: { h: 0.4 },
  item_bread: { w: 0.5 },
  item_pie: { fit: 0.46 },
};

const store = {};
const _v = new THREE.Vector3();

function lambert(src) {
  const m = new THREE.MeshLambertMaterial({ map: src.map || null });
  if (!src.map && src.color) m.color.copy(src.color);
  return m;
}

function bakeStatic(model, def) {
  const root = model.scene;
  root.updateMatrixWorld(true);
  const c = new THREE.Box3().setFromObject(root).getCenter(new THREE.Vector3());
  const R = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(def.rx || 0, def.ry ?? FRONT, def.rz || 0, 'YXZ'));
  const parts = [];
  root.traverse(o => {
    if (!o.isMesh) return;
    const g = o.geometry.clone();
    g.applyMatrix4(o.matrixWorld);
    g.translate(-c.x, -c.y, -c.z);
    g.applyMatrix4(R);
    parts.push({ geometry: g, material: lambert(o.material) });
  });
  const b = new THREE.Box3();
  for (const p of parts) { p.geometry.computeBoundingBox(); b.union(p.geometry.boundingBox); }
  const s = b.getSize(new THREE.Vector3());
  const k = def.h ? def.h / s.y : def.w ? def.w / s.x : def.fit ? def.fit / Math.max(s.x, s.y, s.z) : 1;
  const sc = def.box ? new THREE.Vector3(def.box[0] / s.x, def.box[1] / s.y, def.box[2] / s.z) : new THREE.Vector3(k, k, k);
  for (const p of parts) {
    p.geometry.scale(sc.x, sc.y, sc.z);
    p.geometry.translate(0, -b.min.y * sc.y, 0);
    p.geometry.computeBoundingBox(); p.geometry.computeBoundingSphere();
  }
  return { parts, size: s.multiply(sc) };
}

function prepRig(model, def) {
  const root = model.scene;
  root.updateMatrixWorld(true);
  root.traverse(o => {
    if (o.isMesh) { o.material = lambert(o.material); o.castShadow = true; o.frustumCulled = false; }
  });
  const b = new THREE.Box3().setFromObject(root, true);
  const s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
  const clips = {};
  for (const clip of model.animations) {
    const n = clip.name.toLowerCase();
    if (n.includes('walk')) clips.walk = clip; else if (n.includes('idle')) clips.idle = clip;
  }
  if (!clips.idle && model.animations[0]) clips.idle = model.animations[0];
  if (!clips.walk && model.animations[1]) clips.walk = model.animations[1];
  return { rig: true, scene: root, clips, k: def.h / s.y, minY: b.min.y, cx: c.x, cz: c.z, size: s.multiplyScalar(def.h / s.y), ry: def.ry ?? FRONT };
}

const textures = new THREE.TextureLoader();
const scaled = (ints, k, Type = Float32Array) => { const out = new Type(ints.length); for (let i = 0; i < ints.length; i++) out[i] = ints[i] * k; return out; };

/**
 * The walk clip moves the hips forward and jumps back when it loops, which pulls the body away from
 * whatever the character carries. Remove that steady drift so the walk plays on the spot; the game
 * moves the character itself. The bobbing within a step is kept.
 */
function inPlace(times, values) {
  const n = times.length, last = (n - 1) * 3, span = times[n - 1] - times[0];
  if (n < 2 || span <= 0) return values;
  const out = values.slice();
  for (let k = 0; k < 3; k++) {
    const drift = values[last + k] - values[k];
    for (let i = 0; i < n; i++) out[i * 3 + k] -= drift * (times[i] - times[0]) / span;
  }
  return out;
}

/** Fetch models/<name>.json and build { scene, animations } from its numbers. */
async function loadModel(name) {
  const res = await fetch(`models/${name}.json`);
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const d = await res.json();
  const map = await textures.loadAsync(`models/${d.texture}`);
  map.flipY = false; map.colorSpace = THREE.SRGBColorSpace;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(scaled(d.position, d.positionScale), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(scaled(d.normal, 1 / 127), 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(scaled(d.uv, 1 / 8192), 2));
  geo.setIndex(new THREE.BufferAttribute(d.position.length / 3 > 65535 ? new Uint32Array(d.index) : new Uint16Array(d.index), 1));
  const material = new THREE.MeshLambertMaterial({ map });
  const scene = new THREE.Group();
  if (!d.nodes) { scene.add(new THREE.Mesh(geo, material)); return { scene, animations: [] }; }

  // rigged character: rebuild the skeleton, bind the mesh, and turn the key lists into clips
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(d.skinIndex), 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(scaled(d.skinWeight, 1 / 255), 4));
  const nodes = d.nodes.map((n, i) => {
    const b = new THREE.Bone();
    b.name = 'n' + i;
    b.position.fromArray(n.t); b.quaternion.fromArray(n.q); b.scale.fromArray(n.s);
    return b;
  });
  d.nodes.forEach((n, i) => (n.parent < 0 ? scene : nodes[n.parent]).add(nodes[i]));
  const inverses = d.joints.map((_, i) => new THREE.Matrix4().fromArray(d.inverseBind, i * 16));
  const skinned = new THREE.SkinnedMesh(geo, material);
  skinned.normalizeSkinWeights();
  scene.add(skinned);
  scene.updateMatrixWorld(true);
  skinned.bind(new THREE.Skeleton(d.joints.map(j => nodes[j]), inverses), new THREE.Matrix4());
  const TRACK = { translation: ['position', THREE.VectorKeyframeTrack], rotation: ['quaternion', THREE.QuaternionKeyframeTrack], scale: ['scale', THREE.VectorKeyframeTrack] };
  const animations = d.clips.map(c => new THREE.AnimationClip(c.name, -1, c.tracks.map(t => {
    const [prop, Track] = TRACK[t.path];
    const values = c.name === 'walk' && t.path === 'translation' ? inPlace(t.times, t.values) : t.values;
    return new Track(`n${t.node}.${prop}`, t.times, values, t.step ? THREE.InterpolateDiscrete : THREE.InterpolateLinear);
  })));
  return { scene, animations };
}

const asked = new Set();
/** True once a model has been requested, whether or not it loaded. */
export const tried = name => asked.has(name);

/** Load the named models that have not been requested yet (each level lists the ones it needs). */
export async function load(wanted, onProgress) {
  const names = wanted.filter(n => MANIFEST[n] && !asked.has(n));
  for (const n of names) asked.add(n);
  if (!names.length) { onProgress?.(1); return; }
  let done = 0;
  await Promise.all(names.map(async name => {
    try {
      const model = await loadModel(name);
      const def = MANIFEST[name];
      const rigged = def.rig && model.animations.length > 0;
      store[name] = rigged ? prepRig(model, def) : bakeStatic(model, def);
    } catch (err) {
      console.warn('model not loaded, using built-in shape:', name, err && err.message);
    }
    onProgress?.(++done / names.length);
  }));
}

export const has = name => !!store[name];
export const isRig = name => !!store[name]?.rig;
export const size = name => store[name]?.size;
export const parts = name => store[name]?.parts;

/** A static copy of a model. Geometry and material are shared, so copies are cheap. */
export function spawn(name, { cast = true, receive = false } = {}) {
  const ps = store[name].parts;
  const make = p => { const m = new THREE.Mesh(p.geometry, p.material); m.castShadow = cast; m.receiveShadow = receive; return m; };
  if (ps.length === 1) return make(ps[0]);
  const g = new THREE.Group();
  for (const p of ps) g.add(make(p));
  return g;
}

/** An animated copy of a rigged character. */
export function spawnChar(name) {
  const st = store[name];
  const inner = cloneSkinned(st.scene);
  inner.scale.setScalar(st.k);
  inner.position.set(-st.cx * st.k, -st.minY * st.k, -st.cz * st.k);
  const turn = new THREE.Group();
  turn.rotation.y = st.ry;
  turn.add(inner);
  const group = new THREE.Group();
  group.add(turn);
  const mixer = new THREE.AnimationMixer(inner);
  const idle = st.clips.idle ? mixer.clipAction(st.clips.idle) : null;
  const walk = st.clips.walk ? mixer.clipAction(st.clips.walk) : null;
  idle?.play(); walk?.play();
  walk?.setEffectiveWeight(0);
  return { group, mixer, idle, walk, w: 0 };
}

export function animateChar(c, dt, moving, speed = 1) {
  c.w += ((moving ? 1 : 0) - c.w) * Math.min(1, dt * 10);
  if (c.walk) { c.walk.setEffectiveWeight(c.w); c.walk.timeScale = speed; }
  if (c.idle) c.idle.setEffectiveWeight(c.walk ? 1 - c.w : 1);
  c.mixer.update(dt);
}
