// GLB -> plain, readable mesh JSON (numbers only, no embedded binary) + a JPG texture beside it.
import { NodeIO } from '@gltf-transform/core';
import fs from 'fs';
const [SRC, DST] = process.argv.slice(2);
const io = new NodeIO();
const r = (v, d = 5) => +(+v).toFixed(d);
const KEEP = { idle: 3, walk: 2 }; // keep every n-th animation key
fs.rmSync(DST, { recursive: true, force: true }); fs.mkdirSync(DST, { recursive: true });
let total = 0;
for (const f of fs.readdirSync(SRC).filter(f => f.endsWith('.glb')).sort()) {
  const name = f.replace('.glb', '');
  const doc = await io.read(`${SRC}/${f}`);
  const root = doc.getRoot();
  const nodes = root.listNodes();
  const meshNode = nodes.find(n => n.getMesh());
  const prim = meshNode.getMesh().listPrimitives()[0];
  const skin = meshNode.getSkin();
  const pos = Array.from(prim.getAttribute('POSITION').getArray());
  const nor = Array.from(prim.getAttribute('NORMAL').getArray());
  const uv = Array.from(prim.getAttribute('TEXCOORD_0').getArray());
  if (!skin) { // bake the node transform into static meshes
    const m = meshNode.getWorldMatrix();
    for (let i = 0; i < pos.length; i += 3) {
      const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]], [a, b, c] = [nor[i], nor[i + 1], nor[i + 2]];
      pos[i] = m[0] * x + m[4] * y + m[8] * z + m[12]; pos[i + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]; pos[i + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
      const nx = m[0] * a + m[4] * b + m[8] * c, ny = m[1] * a + m[5] * b + m[9] * c, nz = m[2] * a + m[6] * b + m[10] * c, l = Math.hypot(nx, ny, nz) || 1;
      nor[i] = nx / l; nor[i + 1] = ny / l; nor[i + 2] = nz / l;
    }
  }
  const pmax = pos.reduce((a, v) => Math.max(a, Math.abs(v)), 0), ps = pmax / 32767;
  const out = {
    format: 'barnside-mesh', version: 1, name, texture: `${name}.jpg`,
    positionScale: ps, position: pos.map(v => Math.round(v / ps)),
    normal: nor.map(v => Math.round(v * 127)),
    uv: uv.map(v => Math.round(v * 8192)),
    index: Array.from(prim.getIndices().getArray()),
  };
  if (skin) {
    out.nodes = nodes.map(n => ({ parent: nodes.indexOf(n.getParentNode()), t: n.getTranslation().map(v => r(v, 6)), q: n.getRotation().map(v => r(v, 6)), s: n.getScale().map(v => r(v, 6)) }));
    out.joints = skin.listJoints().map(j => nodes.indexOf(j));
    out.inverseBind = Array.from(skin.getInverseBindMatrices().getArray()).map(v => r(v, 6));
    out.skinIndex = Array.from(prim.getAttribute('JOINTS_0').getArray());
    const w = prim.getAttribute('WEIGHTS_0'); const wa = Array.from(w.getArray());
    const wmax = wa.reduce((a, v) => Math.max(a, v), 0);
    out.skinWeight = wa.map(v => Math.round(v / wmax * 255));
    out.clips = root.listAnimations().map(an => {
      const step = KEEP[an.getName()] || 1;
      return {
        name: an.getName(),
        tracks: an.listChannels().map(ch => {
          const s = ch.getSampler(), times = Array.from(s.getInput().getArray()), vals = Array.from(s.getOutput().getArray());
          const n = vals.length / times.length, t2 = [], v2 = [];
          for (let i = 0; i < times.length; i++) {
            if (i % step && i !== times.length - 1) continue;
            t2.push(r(times[i], 4)); for (let k = 0; k < n; k++) v2.push(r(vals[i * n + k], 5));
          }
          return { node: nodes.indexOf(ch.getTargetNode()), path: ch.getTargetPath(), step: s.getInterpolation() === 'STEP', times: t2, values: v2 };
        }),
      };
    });
  }
  const tex = prim.getMaterial().getBaseColorTexture();
  fs.writeFileSync(`${DST}/${name}.jpg`, tex.getImage()); total += tex.getImage().length;
  const text = JSON.stringify(out);
  fs.writeFileSync(`${DST}/${name}.json`, text); total += text.length;
  console.log(name.padEnd(14), (text.length / 1024).toFixed(0) + ' KB', skin ? `rig ${out.joints.length} joints, clips ${out.clips.map(c => c.name + ':' + c.tracks.length)}` : '', 'interp', skin ? [...new Set(root.listAnimations().flatMap(a => a.listChannels().map(c => c.getSampler().getInterpolation())))] : '');
}
console.log('total MB', (total / 1048576).toFixed(2));
