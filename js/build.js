// Geometry helpers and model factories. Everything is built from primitives and
// merged into single vertex-coloured meshes so the whole world stays cheap to draw.
import * as THREE from '../vendor/three.module.min.js';

export const MAT = new THREE.MeshLambertMaterial({ vertexColors: true });

export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cyl = (rt, rb, h, seg = 10) => new THREE.CylinderGeometry(rt, rb, h, seg);
export const sph = (r, ws = 12, hs = 8) => new THREE.SphereGeometry(r, ws, hs);
export const cone = (r, h, seg = 8) => new THREE.ConeGeometry(r, h, seg);

/** One coloured piece of a merged model. */
export const P = (geo, color, pos = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1]) => ({ geo, color, pos, rot, scl });

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
const _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

export function merge(parts) {
  const geos = [];
  let total = 0;
  for (const p of parts) {
    const g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
    _m.compose(_p.set(...p.pos), _q.setFromEuler(_e.set(...p.rot)), _s.set(...p.scl));
    g.applyMatrix4(_m);
    geos.push(g);
    total += g.attributes.position.count;
  }
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), col = new Float32Array(total * 3);
  let o = 0;
  geos.forEach((g, i) => {
    const n = g.attributes.position.count;
    pos.set(g.attributes.position.array, o * 3);
    nor.set(g.attributes.normal.array, o * 3);
    _c.set(parts[i].color);
    for (let k = 0; k < n; k++) {
      col[(o + k) * 3] = _c.r; col[(o + k) * 3 + 1] = _c.g; col[(o + k) * 3 + 2] = _c.b;
    }
    o += n;
    g.dispose();
  });
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.userData.own = true; // built here (not a loaded model), so a level can free it when it is cleared
  return out;
}

export function mesh(parts, { cast = true, receive = false } = {}) {
  const m = new THREE.Mesh(Array.isArray(parts) ? merge(parts) : parts, MAT);
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

// ---------------------------------------------------------------- palette
export const C = {
  grass: 0x8fcf5f, grassDark: 0x7fc054, dirt: 0xe2c08d, soil: 0x7a5236, soilDark: 0x694630,
  wood: 0xc98f52, woodDark: 0x9c6a3a, white: 0xfdf8ee, cream: 0xf6ead2,
  gold: 0xf1bd3a, goldDark: 0xcf9520, red: 0xe5483c, redDark: 0xb8332b, leaf: 0x4faa3c, leafDark: 0x3c8c33,
  corn: 0xf7d44a, berry: 0xe23a55, milk: 0xfafafa, milkCap: 0x4b8fe0, egg: 0xfff3dd,
  cash: 0x58b86a, cashLight: 0xbfe8c4, skin: 0xf3c9a0, ink: 0x3a2a1f, stone: 0xe9dccb, pad: 0xdfe7ee,
  teal: 0x2f9e94, blue: 0x3f7fd6, pink: 0xf2a3b3, black: 0x2b2622,
};

// ---------------------------------------------------------------- items (things that get stacked and sold)
function itemGeo(type) {
  switch (type) {
    case 'wheat': return merge([
      P(box(0.5, 0.25, 0.34), C.gold), P(box(0.09, 0.26, 0.35), C.goldDark, [-0.12, 0, 0]),
      P(box(0.09, 0.26, 0.35), C.goldDark, [0.12, 0, 0]),
    ]);
    case 'tomato': return merge([
      P(sph(0.19), C.red, [0, 0, 0], [0, 0, 0], [1, 0.85, 1]),
      P(cyl(0.02, 0.03, 0.08, 5), C.leafDark, [0, 0.17, 0]),
      P(cone(0.09, 0.04, 5), C.leaf, [0, 0.15, 0], [Math.PI, 0, 0]),
    ]);
    case 'egg': return merge([
      P(box(0.46, 0.1, 0.32), 0xb9a184),
      P(sph(0.1, 8, 6), C.egg, [-0.12, 0.1, 0], [0, 0, 0], [1, 1.25, 1]),
      P(sph(0.1, 8, 6), C.egg, [0.12, 0.1, 0], [0, 0, 0], [1, 1.25, 1]),
    ]);
    case 'milk': return merge([
      P(cyl(0.13, 0.14, 0.3, 10), C.milk), P(cyl(0.07, 0.12, 0.09, 10), C.milk, [0, 0.19, 0]),
      P(cyl(0.075, 0.075, 0.05, 10), C.milkCap, [0, 0.255, 0]), P(box(0.2, 0.12, 0.02), C.milkCap, [0, 0, 0.135]),
    ]);
    case 'corn': return merge([
      P(cyl(0.07, 0.11, 0.46, 8), C.corn, [0, 0, 0], [0, 0, Math.PI / 2]),
      P(cone(0.13, 0.26, 6), C.leaf, [0.2, 0, 0], [0, 0, Math.PI / 2]),
    ]);
    case 'berry': return merge([
      P(box(0.44, 0.12, 0.32), 0xd9b98a),
      P(cone(0.1, 0.2, 7), C.berry, [-0.11, 0.14, 0], [Math.PI, 0, 0]),
      P(cone(0.1, 0.2, 7), C.berry, [0.11, 0.14, 0], [Math.PI, 0, 0]),
      P(cone(0.08, 0.04, 5), C.leaf, [-0.11, 0.25, 0]), P(cone(0.08, 0.04, 5), C.leaf, [0.11, 0.25, 0]),
    ]);
    case 'cash': return merge([
      P(box(0.42, 0.06, 0.24), C.cash), P(box(0.12, 0.062, 0.245), C.cashLight),
    ]);
    // plain stand-ins for the second farm's goods (normally replaced by loaded models)
    case 'carrot': return merge([P(cone(0.1, 0.44, 7), 0xf08a2e, [0, 0, 0], [0, 0, Math.PI / 2]), P(cone(0.1, 0.18, 5), C.leaf, [0.28, 0, 0], [0, 0, -Math.PI / 2])]);
    case 'pumpkin': return merge([P(sph(0.21), 0xe8792b, [0, 0, 0], [0, 0, 0], [1, 0.8, 1]), P(cyl(0.03, 0.04, 0.1, 5), C.leafDark, [0, 0.19, 0])]);
    case 'sunflower': return merge([P(cyl(0.2, 0.2, 0.06, 10), 0xf4c430), P(cyl(0.1, 0.1, 0.08, 8), 0x7a4a22)]);
    case 'wool': return merge([P(sph(0.2), C.white, [0, 0, 0], [0, 0, 0], [1, 0.85, 1])]);
    case 'honey': return merge([P(cyl(0.14, 0.14, 0.3, 10), 0xf2b632), P(cyl(0.15, 0.15, 0.06, 10), C.red, [0, 0.18, 0])]);
    case 'bread': return merge([P(box(0.46, 0.2, 0.26), 0xc98a45), P(box(0.4, 0.06, 0.22), 0xdba463, [0, 0.12, 0])]);
    case 'pie': return merge([P(cyl(0.22, 0.18, 0.12, 12), 0xc9cdd3), P(cyl(0.2, 0.2, 0.06, 12), 0xe79a3c, [0, 0.08, 0])]);
  }
}

/** Stack height each item takes up, and its geometry (shared between all copies). */
export const ITEM = {
  wheat: { h: 0.26 }, tomato: { h: 0.33 }, egg: { h: 0.27 }, milk: { h: 0.44 },
  corn: { h: 0.23 }, berry: { h: 0.3 }, cash: { h: 0.065 },
  carrot: { h: 0.21 }, pumpkin: { h: 0.36 }, sunflower: { h: 0.1 }, wool: { h: 0.34 }, honey: { h: 0.38 }, bread: { h: 0.27 }, pie: { h: 0.18 },
};
// how far each built-in shape's centre sits above its base
const ITEM_LIFT = { wheat: 0.125, tomato: 0.16, egg: 0.05, milk: 0.15, corn: 0.11, berry: 0.06, cash: 0.03, carrot: 0.1, pumpkin: 0.17, sunflower: 0.03, wool: 0.17, honey: 0.15, bread: 0.1, pie: 0.06 };
for (const k of Object.keys(ITEM)) {
  ITEM[k].geo = itemGeo(k);
  ITEM[k].geo.translate(0, ITEM_LIFT[k], 0); // every item rests on y = 0
  ITEM[k].mat = MAT;
}

/** Swap an item's built-in shape for a loaded model (geometry already resting on y = 0). */
export function setItemModel(type, geo, mat, h) { ITEM[type].geo = geo; ITEM[type].mat = mat; ITEM[type].h = h; }

export function makeItem(type) {
  const m = new THREE.Mesh(ITEM[type].geo, ITEM[type].mat);
  m.castShadow = type !== 'cash';
  return m;
}

// ---------------------------------------------------------------- characters
export function makeCharacter({ shirt, pants, skin = C.skin, hat = null, hatColor = C.gold, apron = null }) {
  const group = new THREE.Group();
  const bp = [
    P(cyl(0.26, 0.31, 0.52, 10), shirt, [0, 0.8, 0]),
    P(cyl(0.315, 0.29, 0.2, 10), pants, [0, 0.58, 0]),
    P(sph(0.29), skin, [0, 1.34, 0]),
    P(sph(0.04, 6, 5), C.ink, [-0.1, 1.38, 0.265]), P(sph(0.04, 6, 5), C.ink, [0.1, 1.38, 0.265]),
  ];
  if (apron) bp.push(P(box(0.34, 0.4, 0.06), apron, [0, 0.76, 0.27]));
  else bp.push(P(box(0.3, 0.26, 0.06), pants, [0, 0.82, 0.26]));
  if (hat === 'straw') {
    bp.push(P(cyl(0.5, 0.5, 0.04, 14), hatColor, [0, 1.55, 0]), P(cyl(0.22, 0.27, 0.2, 12), hatColor, [0, 1.66, 0]),
      P(cyl(0.275, 0.275, 0.06, 12), C.red, [0, 1.6, 0]));
  } else if (hat === 'cap') {
    bp.push(P(sph(0.3, 12, 6), hatColor, [0, 1.42, 0], [0, 0, 0], [1, 0.75, 1]),
      P(box(0.34, 0.04, 0.22), hatColor, [0, 1.46, 0.3]));
  } else if (hat === 'hair') {
    bp.push(P(sph(0.305, 12, 6), hatColor, [0, 1.4, -0.04], [0, 0, 0], [1, 0.8, 1]));
  } else if (hat === 'bun') {
    bp.push(P(sph(0.305, 12, 6), hatColor, [0, 1.4, -0.04], [0, 0, 0], [1, 0.8, 1]),
      P(sph(0.13, 8, 6), hatColor, [0, 1.68, -0.08]));
  }
  const body = mesh(bp);
  const legGeo = merge([P(cyl(0.1, 0.1, 0.42, 8), pants, [0, -0.21, 0]), P(box(0.2, 0.1, 0.3), 0x5a3b22, [0, -0.43, 0.05])]);
  const armGeo = merge([P(cyl(0.08, 0.075, 0.4, 8), shirt, [0, -0.2, 0]), P(sph(0.09, 8, 6), skin, [0, -0.43, 0])]);
  const limb = (geo, x, y, rz = 0) => {
    const m = new THREE.Mesh(geo, MAT); m.castShadow = true; m.position.set(x, y, 0); m.rotation.z = rz; return m;
  };
  const legL = limb(legGeo, -0.14, 0.48), legR = limb(legGeo, 0.14, 0.48);
  const armL = limb(armGeo, -0.36, 1.0, -0.12), armR = limb(armGeo, 0.36, 1.0, 0.12);
  group.add(body, legL, legR, armL, armR);
  return { group, body, legL, legR, armL, armR, phase: Math.random() * 6, amp: 0 };
}

export function animateCharacter(ch, dt, moving, armsFront = false) {
  ch.amp += ((moving ? 1 : 0) - ch.amp) * Math.min(1, dt * 12);
  if (moving) ch.phase += dt * 12;
  const s = Math.sin(ch.phase) * 0.85 * ch.amp;
  ch.legL.rotation.x = s; ch.legR.rotation.x = -s;
  if (armsFront) { ch.armL.rotation.x = ch.armR.rotation.x = -1.3; }
  else { ch.armL.rotation.x = -s; ch.armR.rotation.x = s; }
  ch.body.position.y = Math.abs(Math.sin(ch.phase)) * 0.06 * ch.amp;
}

// ---------------------------------------------------------------- animals
export function makeChicken() {
  return mesh([
    P(sph(0.26, 10, 8), C.white, [0, 0.36, 0], [0, 0, 0], [1, 0.95, 1.2]),
    P(sph(0.16, 8, 6), C.white, [0, 0.66, 0.2]),
    P(cone(0.06, 0.14, 5), 0xf39a2b, [0, 0.64, 0.38], [Math.PI / 2, 0, 0]),
    P(box(0.05, 0.12, 0.16), C.red, [0, 0.82, 0.2]),
    P(sph(0.025, 5, 4), C.ink, [-0.09, 0.7, 0.31]), P(sph(0.025, 5, 4), C.ink, [0.09, 0.7, 0.31]),
    P(cone(0.12, 0.26, 5), C.white, [0, 0.5, -0.3], [-0.9, 0, 0]),
    P(cyl(0.025, 0.025, 0.16, 5), 0xf39a2b, [-0.09, 0.08, 0]), P(cyl(0.025, 0.025, 0.16, 5), 0xf39a2b, [0.09, 0.08, 0]),
  ]);
}

export function makeCow() {
  return mesh([
    P(box(0.62, 0.52, 1.0), C.white, [0, 0.66, 0]),
    P(box(0.63, 0.3, 0.34), C.black, [0, 0.76, -0.16]), P(box(0.3, 0.2, 0.3), C.black, [0.17, 0.6, 0.28]),
    P(box(0.44, 0.4, 0.4), C.white, [0, 0.92, 0.62]),
    P(box(0.34, 0.2, 0.14), C.pink, [0, 0.82, 0.86]),
    P(box(0.12, 0.14, 0.2), C.black, [-0.2, 1.02, 0.6]),
    P(sph(0.035, 5, 4), C.ink, [-0.13, 0.98, 0.83]), P(sph(0.035, 5, 4), C.ink, [0.13, 0.98, 0.83]),
    P(cone(0.05, 0.14, 5), C.cream, [-0.18, 1.18, 0.6]), P(cone(0.05, 0.14, 5), C.cream, [0.18, 1.18, 0.6]),
    P(box(0.14, 0.42, 0.14), C.white, [-0.2, 0.21, 0.36]), P(box(0.14, 0.42, 0.14), C.white, [0.2, 0.21, 0.36]),
    P(box(0.14, 0.42, 0.14), C.white, [-0.2, 0.21, -0.36]), P(box(0.14, 0.42, 0.14), C.black, [0.2, 0.21, -0.36]),
    P(box(0.24, 0.12, 0.26), C.pink, [0, 0.38, -0.12]),
  ]);
}

// ---------------------------------------------------------------- crops (instanced: base stays, top is what you harvest)
export const CROP = {
  wheat: {
    base: merge([
      P(box(0.05, 0.14, 0.05), 0xcaa24a, [-0.12, 0.07, 0.06]), P(box(0.05, 0.12, 0.05), 0xcaa24a, [0.1, 0.06, -0.08]),
      P(box(0.05, 0.1, 0.05), 0xcaa24a, [0.02, 0.05, 0.14]),
    ]),
    top: merge([-0.22, -0.08, 0.07, 0.2].flatMap((x, i) => {
      const z = [0.12, -0.16, 0.18, -0.06][i], lean = [0.08, -0.06, 0.1, -0.09][i], h = [0.74, 0.86, 0.7, 0.8][i];
      return [
        P(box(0.05, h, 0.05), 0xe3b840, [x, h / 2, z], [lean, 0, lean]),
        P(box(0.13, 0.3, 0.13), C.gold, [x + lean * 0.4, h + 0.1, z + lean * 0.4], [lean, 0.6, lean]),
      ];
    })),
  },
  tomato: {
    base: merge([
      P(cyl(0.03, 0.03, 0.9, 5), C.woodDark, [0, 0.45, 0]),
      P(sph(0.26, 8, 6), C.leaf, [0, 0.36, 0]), P(sph(0.2, 8, 6), C.leafDark, [0.08, 0.62, 0.02]),
    ]),
    top: merge([
      P(sph(0.13, 8, 6), C.red, [0.22, 0.4, 0.14]), P(sph(0.12, 8, 6), C.red, [-0.2, 0.34, 0.16]),
      P(sph(0.11, 8, 6), C.red, [0.04, 0.66, 0.2]), P(sph(0.11, 8, 6), C.red, [-0.02, 0.44, -0.26]),
    ]),
  },
  corn: {
    base: merge([
      P(cyl(0.04, 0.05, 1.2, 6), C.leaf, [0, 0.6, 0]),
      P(box(0.5, 0.03, 0.12), C.leafDark, [0.2, 0.5, 0], [0, 0, 0.6]), P(box(0.5, 0.03, 0.12), C.leafDark, [-0.2, 0.75, 0], [0, 0, -0.6]),
      P(box(0.12, 0.03, 0.44), C.leaf, [0, 0.95, 0.18], [-0.6, 0, 0]),
    ]),
    top: merge([
      P(cyl(0.06, 0.1, 0.36, 7), C.corn, [0.13, 0.72, 0.06], [0, 0, -0.35]),
      P(cyl(0.06, 0.1, 0.36, 7), C.corn, [-0.13, 0.98, -0.04], [0, 0, 0.35]),
      P(cone(0.06, 0.14, 5), 0xf3ecc0, [0, 1.27, 0]),
    ]),
  },
  berry: {
    base: merge([
      P(sph(0.3, 8, 6), C.leaf, [0, 0.12, 0], [0, 0, 0], [1, 0.55, 1]),
      P(sph(0.18, 8, 6), C.leafDark, [0.14, 0.2, -0.1], [0, 0, 0], [1, 0.6, 1]),
    ]),
    top: merge([
      P(cone(0.09, 0.18, 6), C.berry, [0.24, 0.16, 0.14], [Math.PI, 0, 0]), P(cone(0.09, 0.18, 6), C.berry, [-0.22, 0.14, 0.18], [Math.PI, 0, 0]),
      P(cone(0.08, 0.16, 6), C.berry, [0.02, 0.2, -0.28], [Math.PI, 0, 0]), P(cone(0.08, 0.16, 6), C.berry, [-0.04, 0.3, 0.06], [Math.PI, 0, 0]),
      P(sph(0.05, 5, 4), C.white, [0.16, 0.3, -0.06]),
    ]),
  },
  // stand-ins for the second farm's crops (normally replaced by loaded models)
  carrot: {
    base: merge([P(box(0.34, 0.06, 0.34), C.soilDark, [0, 0.03, 0])]),
    top: merge([P(cone(0.09, 0.2, 6), 0xf08a2e, [0, 0.08, 0], [Math.PI, 0, 0]), P(sph(0.2, 7, 5), C.leaf, [0, 0.36, 0], [0, 0, 0], [1, 1.2, 1])]),
  },
  pumpkin: {
    base: merge([P(sph(0.3, 8, 6), C.leaf, [0, 0.08, 0], [0, 0, 0], [1.3, 0.3, 1.3])]),
    top: merge([P(sph(0.3, 9, 7), 0xe8792b, [0, 0.26, 0], [0, 0, 0], [1, 0.8, 1]), P(cyl(0.04, 0.05, 0.14, 5), C.leafDark, [0, 0.54, 0])]),
  },
  sunflower: {
    base: merge([P(cyl(0.04, 0.05, 1.1, 6), C.leaf, [0, 0.55, 0]), P(box(0.4, 0.03, 0.14), C.leafDark, [0.16, 0.5, 0], [0, 0, 0.5])]),
    top: merge([P(cyl(0.26, 0.26, 0.06, 10), 0xf4c430, [0, 1.15, 0.05], [Math.PI / 2.4, 0, 0]), P(cyl(0.12, 0.12, 0.08, 8), 0x7a4a22, [0, 1.16, 0.08], [Math.PI / 2.4, 0, 0])]),
  },
};

// ---------------------------------------------------------------- structures
/** Market stall: a table with a tall signpost showing what it sells. Faces +z (south). */
export function makeStall(type, accent, table = null) {
  const g = new THREE.Group();
  if (table) g.add(table);
  else g.add(mesh([
    P(box(2.7, 0.14, 1.15), C.wood, [0, 0.72, 0]),
    P(box(2.5, 0.5, 0.9), C.woodDark, [0, 0.4, 0]),
    P(box(2.74, 0.1, 0.1), accent, [0, 0.74, 0.56]),
    P(box(0.14, 0.72, 0.14), C.woodDark, [-1.22, 0.36, 0.42]), P(box(0.14, 0.72, 0.14), C.woodDark, [1.22, 0.36, 0.42]),
    P(box(0.14, 0.72, 0.14), C.woodDark, [-1.22, 0.36, -0.42]), P(box(0.14, 0.72, 0.14), C.woodDark, [1.22, 0.36, -0.42]),
  ], { receive: true }));
  g.add(mesh([
    // signpost at the back
    P(box(0.12, 2.0, 0.12), C.woodDark, [0, 1.0, -0.66]),
    P(box(1.05, 0.9, 0.1), C.cream, [0, 2.15, -0.66]),
    P(box(1.17, 0.08, 0.12), accent, [0, 2.62, -0.66]), P(box(1.17, 0.08, 0.12), accent, [0, 1.68, -0.66]),
  ]));
  const icon = new THREE.Mesh(ITEM[type].geo, ITEM[type].mat);
  const k = 0.62 / Math.max(ITEM[type].h, 0.3);
  icon.scale.setScalar(Math.min(1.7, k)); icon.position.set(0, 1.86, -0.5);
  g.add(icon);
  return g;
}

export function makeCounter() {
  return mesh([
    P(box(3.0, 0.86, 0.9), C.wood, [0, 0.43, 0]),
    P(box(3.1, 0.1, 1.0), C.cream, [0, 0.9, 0]),
    P(box(3.02, 0.14, 0.04), C.teal, [0, 0.62, -0.46]), P(box(3.02, 0.14, 0.04), C.teal, [0, 0.3, -0.46]),
    // till
    P(box(0.62, 0.3, 0.5), C.teal, [-0.85, 1.1, 0.06]),
    P(box(0.5, 0.26, 0.06), C.cream, [-0.85, 1.36, -0.12], [0.35, 0, 0]),
    P(box(0.5, 0.04, 0.22), C.ink, [-0.85, 1.26, 0.12]),
    // scale + paper bags
    P(cyl(0.2, 0.2, 0.06, 10), C.stone, [0.95, 0.98, 0]), P(box(0.26, 0.34, 0.18), 0xd8b98a, [0.3, 1.12, -0.1]),
  ], { receive: true });
}

/** Flat pad where bills pile up. */
export function makeCashPad() {
  return mesh([
    P(box(1.5, 0.05, 1.1), C.cash, [0, 0.025, 0]), P(box(1.3, 0.052, 0.9), C.cashLight, [0, 0.03, 0]),
  ], { cast: false, receive: true });
}

function fenceParts(w, d, color = C.white, h = 0.62) {
  const parts = [];
  const rail = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0);
    for (const y of [h * 0.42, h * 0.82]) parts.push(P(box(len, 0.08, 0.06), color, [(x0 + x1) / 2, y, (z0 + z1) / 2], [0, ry, 0]));
    const n = Math.max(1, Math.round(len / 1.15));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      parts.push(P(box(0.12, h, 0.12), color, [x0 + (x1 - x0) * t, h / 2, z0 + (z1 - z0) * t]));
    }
  };
  rail(-w / 2, -d / 2, w / 2, -d / 2); rail(w / 2, -d / 2, w / 2, d / 2);
  rail(w / 2, d / 2, -w / 2, d / 2); rail(-w / 2, d / 2, -w / 2, -d / 2);
  return parts;
}

/** Animal pen: fenced yard, small shelter on the west end, feed trough and output table on the north side. */
export function makePen(kind, w, d, shelter = true) {
  const g = new THREE.Group();
  const roof = kind === 'coop' ? C.red : C.teal, wall = kind === 'coop' ? C.cream : 0xd9534a;
  const parts = [
    P(box(w, 0.04, d), kind === 'coop' ? 0xe9d39a : 0xd8c79c, [0, 0.02, 0]),
    ...fenceParts(w, d, C.woodDark),
  ];
  if (shelter) parts.push(
    P(box(1.2, 1.1, d - 0.5), wall, [-w / 2 + 0.75, 0.55, 0]),
    P(box(1.5, 0.12, d - 0.2), roof, [-w / 2 + 0.75, 1.22, 0], [0, 0, 0.18]),
    P(box(0.06, 0.6, 0.5), C.ink, [-w / 2 + 1.36, 0.3, 0]),
  );
  // straw tufts
  for (let i = 0; i < 6; i++) parts.push(P(box(0.4, 0.05, 0.3), C.gold, [-w / 2 + 1.9 + (i % 3) * 0.9, 0.05, -d / 2 + 0.7 + Math.floor(i / 3) * 1.4], [0, i, 0]));
  g.add(mesh(parts, { receive: true }));
  return g;
}

/** Stand-in workshop (used only if its model fails to load): a small hut with a coloured roof. */
export function makeHut(accent) {
  return mesh([
    P(box(3.0, 1.6, 2.4), C.cream, [0, 0.8, 0]),
    P(box(3.4, 0.16, 1.7), accent, [0, 1.95, 0.62], [0.5, 0, 0]), P(box(3.4, 0.16, 1.7), accent, [0, 1.95, -0.62], [-0.5, 0, 0]),
    P(box(0.7, 1.1, 0.06), C.woodDark, [0, 0.55, 1.22]), P(box(0.4, 0.9, 0.4), 0x8a8a8a, [0.9, 2.3, -0.3]),
  ], { receive: true });
}

export function makeTrough() {
  return mesh([
    P(box(1.5, 0.1, 0.8), C.woodDark, [0, 0.3, 0]),
    P(box(1.6, 0.36, 0.08), C.wood, [0, 0.42, 0.4]), P(box(1.6, 0.36, 0.08), C.wood, [0, 0.42, -0.4]),
    P(box(0.08, 0.36, 0.8), C.wood, [0.78, 0.42, 0]), P(box(0.08, 0.36, 0.8), C.wood, [-0.78, 0.42, 0]),
    P(box(0.1, 0.3, 0.1), C.woodDark, [-0.65, 0.15, 0.3]), P(box(0.1, 0.3, 0.1), C.woodDark, [0.65, 0.15, 0.3]),
    P(box(0.1, 0.3, 0.1), C.woodDark, [-0.65, 0.15, -0.3]), P(box(0.1, 0.3, 0.1), C.woodDark, [0.65, 0.15, -0.3]),
  ], { receive: true });
}

export function makeTray(accent) {
  return mesh([
    P(box(1.6, 0.1, 0.9), C.cream, [0, 0.5, 0]), P(box(1.64, 0.06, 0.06), accent, [0, 0.52, 0.46]),
    P(box(0.1, 0.5, 0.1), C.woodDark, [-0.7, 0.25, 0.35]), P(box(0.1, 0.5, 0.1), C.woodDark, [0.7, 0.25, 0.35]),
    P(box(0.1, 0.5, 0.1), C.woodDark, [-0.7, 0.25, -0.35]), P(box(0.1, 0.5, 0.1), C.woodDark, [0.7, 0.25, -0.35]),
  ], { receive: true });
}

/** Build pad: pale plate with white corner brackets. The fill plate grows as you pay. */
export function makePad(size = 1.8) {
  const g = new THREE.Group();
  const s = size / 2, b = 0.5, t = 0.1;
  const parts = [P(box(size, 0.04, size), C.pad, [0, 0.02, 0])];
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    parts.push(P(box(b, 0.06, t), C.white, [sx * (s - b / 2), 0.04, sz * (s - t / 2)]));
    parts.push(P(box(t, 0.06, b), C.white, [sx * (s - t / 2), 0.04, sz * (s - b / 2)]));
  }
  g.add(mesh(parts, { cast: false, receive: true }));
  const fill = mesh([P(box(size - 0.3, 0.03, size - 0.3), 0x8fd88a, [0, 0.05, 0])], { cast: false });
  fill.scale.set(0.001, 1, 0.001);
  g.add(fill);
  return { group: g, fill };
}

export function makeCompost() {
  return mesh([
    P(box(1.0, 0.8, 1.0), C.leafDark, [0, 0.4, 0]),
    P(box(1.1, 0.1, 1.1), C.leaf, [0, 0.84, 0]),
    P(box(0.5, 0.04, 0.5), C.ink, [0, 0.9, 0]),
    P(box(1.02, 0.1, 1.02), C.cream, [0, 0.5, 0]),
  ], { receive: true });
}

// ---------------------------------------------------------------- scenery
function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

export function makeScenery(L, { trees = true, barn = true, treeSpots = [] } = {}) {
  const g = new THREE.Group();
  const r = rng(7);
  const flat = [];
  // paths and soil patches (kept slightly above the grass)
  flat.push(P(box(2.6, 0.03, L.zMax - L.marketZ1 + 1), C.dirt, [0, 0.015, (L.zMax + L.marketZ1) / 2 - 0.5]));
  flat.push(P(box(60, 0.03, 2.8), C.dirt, [0, 0.012, L.laneZ]));
  for (const z of L.rows) flat.push(P(box(9, 0.03, 1.4), C.dirt, [0, 0.014, z]));
  for (let i = 0; i < 46; i++) {
    r(); r(); r(); // (the lawn texture replaced the old dark patches; keep the random sequence so trees stay put)
  }
  g.add(mesh(flat, { cast: false, receive: true }));

  // trees and bushes outside the fence
  const deco = [];
  const tree = (x, z, s) => {
    const dark = r() > 0.5;
    deco.push(P(cyl(0.14 * s, 0.2 * s, 0.9 * s, 6), 0x8a5a36, [x, 0.45 * s, z]));
    deco.push(P(cone(0.95 * s, 1.5 * s, 7), dark ? 0x3f9a4a : 0x55b356, [x, 1.5 * s, z]));
    deco.push(P(cone(0.7 * s, 1.2 * s, 7), dark ? 0x4aa855 : 0x66c263, [x, 2.35 * s, z]));
  };
  // a band of trees all the way round; bigger farms get proportionally more
  const z0 = Math.min(-34, L.zMin - 17), span = Math.max(72, L.zMax + 16 - z0);
  for (let i = 0; i < Math.round(90 * span / 72); i++) {
    const x = (r() - 0.5) * 64, z = z0 + r() * span;
    const inside = Math.abs(x) < L.xMax + 1.6 && z > L.zMin - 2.2 && z < L.zMax + 1.8;
    const onLane = Math.abs(z - L.laneZ) < 2.6;
    if (inside || onLane) continue;
    if (Math.abs(x + 17.5) < 4.5 && Math.abs(z - 14) < 5) continue; // keep the barn clear
    if (z > L.zMax && z < L.zMax + 11 && Math.abs(x) < L.xMax + 4) continue; // nothing tall between the camera and the last row
    const s = 0.9 + r() * 0.8;
    treeSpots.push({ x, z, s, kind: r() > 0.5 ? 0 : 1, ry: r() * 6.28 });
    if (trees) tree(x, z, s);
  }
  for (let i = 0; i < 26; i++) {
    const x = (r() - 0.5) * 2 * (L.xMax - 0.8), z = L.marketZ1 + 1 + r() * (L.zMax - L.marketZ1 - 2);
    if (Math.abs(x) < 10.2) continue; // only along the edges of the farm
    deco.push(P(sph(0.4 + r() * 0.25, 7, 5), r() > 0.5 ? C.leaf : 0x66c263, [x, 0.25, z], [0, 0, 0], [1, 0.8, 1]));
  }
  // hay bales, barrels and flowers for a lived-in look
  deco.push(P(cyl(0.5, 0.5, 0.7, 10), C.gold, [-11.2, 0.5, 7.2], [0, 0, Math.PI / 2]), P(cyl(0.5, 0.5, 0.7, 10), C.gold, [-11.2, 0.5, 8.4], [0, 0.3, Math.PI / 2]));
  deco.push(P(cyl(0.38, 0.34, 0.8, 9), C.woodDark, [11.2, 0.4, 15.6]), P(cyl(0.38, 0.34, 0.8, 9), C.wood, [11.5, 0.4, 16.5]));
  for (let i = 0; i < 40; i++) {
    const x = (r() - 0.5) * 24, z = L.marketZ1 + 1 + r() * (L.zMax - L.marketZ1 - 1);
    if (Math.abs(x) < 9.6 && Math.abs(x) > 1.2) continue;
    if (Math.abs(x) <= 1.5) continue;
    deco.push(P(sph(0.07, 5, 4), [0xffffff, 0xffd84d, 0xff9fb5][i % 3], [x, 0.12, z]));
    deco.push(P(cyl(0.012, 0.012, 0.12, 4), C.leafDark, [x, 0.06, z]));
  }
  // white picket fence around the farm, open where the lane crosses and along the market
  const fence = [];
  const run = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.round(len / 0.55), ry = Math.atan2(-(z1 - z0), x1 - x0);
    fence.push(P(box(len, 0.07, 0.05), C.white, [(x0 + x1) / 2, 0.42, (z0 + z1) / 2], [0, ry, 0]));
    fence.push(P(box(len, 0.07, 0.05), C.white, [(x0 + x1) / 2, 0.2, (z0 + z1) / 2], [0, ry, 0]));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      fence.push(P(box(0.14, 0.62, 0.06), C.white, [x0 + (x1 - x0) * t, 0.31, z0 + (z1 - z0) * t], [0, ry, 0]));
    }
  };
  const X = L.xMax + 0.6, Z0 = L.zMin - 0.6, Z1 = L.zMax + 0.6;
  run(-X, Z1, X, Z1); run(-X, Z0, X, Z0);
  for (const sx of [-1, 1]) { run(sx * X, Z0, sx * X, L.laneZ - 1.7); run(sx * X, L.laneZ + 1.7, sx * X, Z1); }
  g.add(mesh(deco.concat(fence)));

  // a red barn in the far south-west corner, just outside the fence
  const bx = -17.5, bz = 14;
  if (barn) g.add(mesh([
    P(box(5, 3, 6), 0xd9534a, [bx, 1.5, bz]),
    P(box(3.7, 0.2, 6.4), 0x7c3b32, [bx - 1.3, 3.55, bz], [0, 0, 0.62]), P(box(3.7, 0.2, 6.4), 0x7c3b32, [bx + 1.3, 3.55, bz], [0, 0, -0.62]),
    P(box(0.08, 2.0, 1.8), C.cream, [bx + 2.52, 1.0, bz]),
    P(box(0.1, 0.12, 6.02), C.cream, [bx + 2.5, 2.95, bz]),
  ]));
  return g;
}

/** Checker-tiled floor for the market square. */
export function makeMarketFloor(w, d, tiles = ['#efe1cd', '#e7d6be'], curbColor = 0xd6c0a2) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const c = cv.getContext('2d');
  c.fillStyle = tiles[0]; c.fillRect(0, 0, 64, 64);
  c.fillStyle = tiles[1]; c.fillRect(0, 0, 32, 32); c.fillRect(32, 32, 32, 32);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(w / 4, d / 4);
  tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter;
  const g = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), new THREE.MeshLambertMaterial({ map: tex }));
  floor.geometry.userData.own = floor.material.userData.own = true;
  floor.position.y = 0.03; floor.receiveShadow = true;
  const curb = mesh([P(box(w + 0.5, 0.05, d + 0.5), curbColor, [0, 0.022, 0])], { cast: false, receive: true });
  g.add(curb, floor);
  return g;
}

const ARROW_GREEN = 0x0fae4b;

/** Bouncing arrow that points down at the next thing to do. Unlit green with a white outline. */
export function makeArrow() {
  const geo = merge([
    P(cone(0.42, 0.62, 4), 0xffffff, [0, 0, 0], [Math.PI, Math.PI / 4, 0]),
    P(box(0.3, 0.52, 0.3), 0xffffff, [0, 0.55, 0]),
  ]);
  geo.translate(0, -0.25, 0); // centre it so the outline grows evenly
  const g = new THREE.Group();
  const outline = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.BackSide }));
  outline.scale.setScalar(1.32);
  const body = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: ARROW_GREEN }));
  g.add(outline, body);
  g.traverse(o => { o.renderOrder = 3; });
  return g;
}

/**
 * Direction marker on the ground: a ring around the farmer's feet with an arrowhead on it that
 * points toward a far-away goal (tip toward -z; turn the group to aim it).
 */
export function makeGuide() {
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff }), green = new THREE.MeshBasicMaterial({ color: ARROW_GREEN });
  const flat = geo => { geo.rotateX(-Math.PI / 2); return geo; };
  const g = new THREE.Group();
  const ringRim = new THREE.Mesh(flat(new THREE.RingGeometry(0.98, 1.3, 56)), white);
  const ring = new THREE.Mesh(flat(new THREE.RingGeometry(1.05, 1.23, 56)), green);
  ring.position.y = 0.012;
  // a notched dart, so the pointing end is unmistakable from any angle
  const dart = (tip, base, half, notch) => {
    const sh = new THREE.Shape();
    sh.moveTo(0, tip); sh.lineTo(half, base); sh.lineTo(0, notch); sh.lineTo(-half, base); sh.closePath();
    return flat(new THREE.ShapeGeometry(sh));
  };
  const head = new THREE.Group();
  const headRim = new THREE.Mesh(dart(2.5, 1.22, 0.66, 1.56), white);
  const headFill = new THREE.Mesh(dart(2.3, 1.36, 0.5, 1.66), green);
  headFill.position.y = 0.012;
  head.add(headRim, headFill);
  g.add(ringRim, ring, head);
  g.traverse(o => { o.renderOrder = 2; });
  g.userData.head = head;
  return g;
}

/** Tileable lawn texture: a soft mown checker with scattered light and dark tufts. */
export function makeGrassTexture() {
  const S = 512, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const c = cv.getContext('2d'), r = rng(11);
  c.fillStyle = '#8fcf5f'; c.fillRect(0, 0, S, S);
  c.fillStyle = 'rgba(255, 255, 255, 0.06)';
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2 === 0) c.fillRect(i * S / 4, j * S / 4, S / 4, S / 4);
  // draw everything nine times so shapes that cross an edge wrap around
  const wrapped = draw => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) draw(ox, oy); };
  for (let i = 0; i < 16; i++) { // broad soft patches
    const x = r() * S, y = r() * S, rad = 26 + r() * 44, dark = r() > 0.45;
    c.fillStyle = dark ? 'rgba(86, 160, 62, 0.09)' : 'rgba(205, 240, 150, 0.1)';
    wrapped((ox, oy) => { c.beginPath(); c.ellipse(x + ox, y + oy, rad, rad * (0.6 + r() * 0.3), 0, 0, 6.3); c.fill(); });
  }
  c.lineCap = 'round'; c.lineWidth = 3;
  for (let i = 0; i < 170; i++) { // tufts of three blades
    const x = r() * S, y = r() * S, h = 7 + r() * 6, light = r() > 0.5;
    c.strokeStyle = light ? 'rgba(196, 238, 140, 0.6)' : 'rgba(92, 166, 64, 0.5)';
    wrapped((ox, oy) => {
      c.beginPath();
      c.moveTo(x + ox, y + oy); c.lineTo(x + ox - 4, y + oy - h * 0.8);
      c.moveTo(x + ox, y + oy); c.lineTo(x + ox + 1, y + oy - h);
      c.moveTo(x + ox, y + oy); c.lineTo(x + ox + 5, y + oy - h * 0.7);
      c.stroke();
    });
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
