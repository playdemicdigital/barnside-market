// Shrink Tripo GLBs for mobile: smaller textures, drop unused data.
import { NodeIO } from '@gltf-transform/core';
import { textureCompress, prune, dedup, resample } from '@gltf-transform/functions';
import sharp from 'sharp';
import fs from 'fs';
const SRC = process.argv[2], DST = process.argv[3];
const SIZE = { farmer: 512, customer_a: 512, customer_b: 512, customer_c: 512, worker: 512, cow: 512, chicken: 256, stall: 512, counter: 512, coop: 512, cowshed: 512, barn: 512, scarecrow: 256, tree: 256, pine: 128, compost: 256 };
const io = new NodeIO();
fs.mkdirSync(DST, { recursive: true });
const names = process.argv.slice(4);
let total = 0;
for (const name of names) {
  const anim = `${SRC}/anim_${name}.glb`;
  const src = fs.existsSync(anim) ? anim : `${SRC}/${name}.glb`;
  if (!fs.existsSync(src)) { console.log('missing', name); continue; }
  const doc = await io.read(src);
  const px = SIZE[name] || 256;
  await doc.transform(dedup(), resample(), textureCompress({ encoder: sharp, targetFormat: 'jpeg', resize: [px, px], quality: 86 }), prune());
  const out = `${DST}/${name}.glb`;
  await io.write(out, doc);
  const kb = fs.statSync(out).size / 1024; total += kb;
  console.log(name.padEnd(14), src.includes('anim_') ? 'rigged' : 'static', kb.toFixed(0) + ' KB');
}
console.log('total', (total / 1024).toFixed(2), 'MB');
