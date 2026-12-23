// The level map: a dirt road that winds up the screen with one numbered stop per level.
// Pure DOM and inline SVG; the game tells it what is unlocked and listens for taps.

const INK = '#3a2a1f';
export const STAR = (on, size = 22) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><path d="M12 2.2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8-6.1-3.5-6.1 3.5 1.400-6.800-5.100-4.700 6.900-.8z" fill="${on ? '#ffd23a' : '#e9e1cf'}" stroke="${INK}" stroke-width="1.7" stroke-linejoin="round"/></svg>`;
const LOCK = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.500" width="14" height="10" rx="2.500" fill="#f1ebdd" stroke="#6b6257" stroke-width="2"/><path d="M8.500 10.500V8a3.500 3.500 0 0 1 7 0v2.500" fill="none" stroke="#6b6257" stroke-width="2.200" stroke-linecap="round"/></svg>`;

/** Built count, total, stars (one per third built) and whether the level is finished. */
export function progress(def, save) {
  const total = def.pads.length, built = Math.min(total, save?.built?.length || 0);
  return { built, total, stars: built >= total ? 3 : built >= total * 2 / 3 ? 2 : built >= total / 3 ? 1 : 0, done: built >= total };
}
export const starsHtml = (n, size) => [0, 1, 2].map(i => STAR(i < n, size)).join('');

// little pieces of scenery, each drawn with its bottom centre at the anchor point
const DECO = {
  tree: `<svg width="58" height="70" viewBox="0 0 58 70"><rect x="24" y="44" width="10" height="24" rx="3" fill="#9c6a3a" stroke="${INK}" stroke-width="2.500"/><circle cx="20" cy="32" r="15" fill="#55b356" stroke="${INK}" stroke-width="2.500"/><circle cx="39" cy="33" r="14" fill="#4aa855" stroke="${INK}" stroke-width="2.500"/><circle cx="29" cy="19" r="16" fill="#66c263" stroke="${INK}" stroke-width="2.500"/></svg>`,
  pine: `<svg width="46" height="74" viewBox="0 0 46 74"><rect x="19" y="54" width="8" height="18" rx="2" fill="#9c6a3a" stroke="${INK}" stroke-width="2.500"/><path d="M23 4l17 26H6z" fill="#66c263" stroke="${INK}" stroke-width="2.500" stroke-linejoin="round"/><path d="M23 22l20 34H3z" fill="#4aa855" stroke="${INK}" stroke-width="2.500" stroke-linejoin="round"/></svg>`,
  hay: `<svg width="50" height="34" viewBox="0 0 50 34"><rect x="2" y="4" width="46" height="28" rx="7" fill="#f1bd3a" stroke="${INK}" stroke-width="2.500"/><path d="M16 4v28M34 4v28" stroke="#b97f14" stroke-width="3"/></svg>`,
  barn: `<svg width="76" height="72" viewBox="0 0 76 72"><path d="M8 34l10-20 20-10 20 10 10 20v36H8z" fill="#d9534a" stroke="${INK}" stroke-width="2.500" stroke-linejoin="round"/><path d="M4 35l12-23 22-11 22 11 12 23" fill="none" stroke="#7c3b32" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><rect x="26" y="42" width="24" height="28" fill="#fff6e3" stroke="${INK}" stroke-width="2.500"/><path d="M26 42l24 28M50 42L26 70" stroke="${INK}" stroke-width="2"/><rect x="31" y="22" width="14" height="11" fill="#fff6e3" stroke="${INK}" stroke-width="2.200"/></svg>`,
  wheat: `<svg width="56" height="40" viewBox="0 0 56 40"><rect x="2" y="26" width="52" height="12" rx="4" fill="#7a5236" stroke="${INK}" stroke-width="2.500"/><g stroke="#e3b840" stroke-width="4" stroke-linecap="round"><path d="M10 28V10M19 28V6M28 28V9M37 28V5M46 28V11"/></g><g fill="#f1bd3a" stroke="${INK}" stroke-width="1.500"><ellipse cx="10" cy="9" rx="3.500" ry="6"/><ellipse cx="19" cy="6" rx="3.500" ry="6"/><ellipse cx="28" cy="8" rx="3.500" ry="6"/><ellipse cx="37" cy="5" rx="3.500" ry="6"/><ellipse cx="46" cy="10" rx="3.500" ry="6"/></g></svg>`,
  pond: `<svg width="74" height="38" viewBox="0 0 74 38"><ellipse cx="37" cy="20" rx="34" ry="15" fill="#8fd3ee" stroke="${INK}" stroke-width="2.500"/><path d="M20 18c5-3 9-3 14 0M40 24c5-3 9-3 14 0" fill="none" stroke="#fff" stroke-width="2.500" stroke-linecap="round"/></svg>`,
  flowers: `<svg width="44" height="26" viewBox="0 0 44 26"><g stroke="#3c8c33" stroke-width="2.500" stroke-linecap="round"><path d="M9 24V12M22 24V8M35 24V13"/></g><circle cx="9" cy="10" r="5" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="22" cy="6" r="5" fill="#ffd23a" stroke="${INK}" stroke-width="2"/><circle cx="35" cy="11" r="5" fill="#ff9fb5" stroke="${INK}" stroke-width="2"/></svg>`,
  fence: `<svg width="66" height="30" viewBox="0 0 66 30"><path d="M2 12h62M2 21h62" stroke="#fff" stroke-width="4"/><g fill="#fff" stroke="${INK}" stroke-width="2"><path d="M6 28V8l4-5 4 5v20zM28 28V8l4-5 4 5v20zM50 28V8l4-5 4 5v20z"/></g></svg>`,
  pumpkin: `<svg width="40" height="34" viewBox="0 0 40 34"><ellipse cx="20" cy="20" rx="17" ry="12" fill="#e8792b" stroke="${INK}" stroke-width="2.500"/><path d="M20 8c-6 4-6 20 0 24M20 8c6 4 6 20 0 24" fill="none" stroke="#b85a18" stroke-width="2"/><path d="M20 9V3" stroke="#3c8c33" stroke-width="4" stroke-linecap="round"/></svg>`,
  hive: `<svg width="40" height="46" viewBox="0 0 40 46"><path d="M6 44V20l14-14 14 14v24z" fill="#f4c430" stroke="${INK}" stroke-width="2.500" stroke-linejoin="round"/><path d="M8 28h24M8 36h24" stroke="#c9961a" stroke-width="2.500"/><circle cx="20" cy="24" r="3.500" fill="${INK}"/></svg>`,
};
const DECO_SETS = [
  ['tree', 'wheat', 'hay', 'flowers', 'fence', 'barn', 'pine'],       // around the first farm
  ['pumpkin', 'hive', 'tree', 'flowers', 'pond', 'fence', 'barn'],    // around the second
  ['pine', 'tree', 'pond', 'flowers', 'pine', 'hay', 'tree'],         // the road ahead
];

function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

/**
 * Draw the map into `root`.
 * stops: [{ n, state: 'done' | 'open' | 'locked' | 'soon', stars, name }], `current` = the stop to mark.
 * Returns { scrollTo(n) }.
 */
export function renderMap(root, { stops, current, face }) {
  // extra room under the first stop, so it can sit clear of the level card at the bottom of the screen
  const W = Math.min(root.clientWidth || 390, 460), GAP = 132, FOOT = 400, H = stops.length * GAP + 120 + FOOT;
  const amp = W * 0.27, cx = W / 2;
  const pos = stops.map((s, i) => ({ x: cx + Math.sin(i * 0.95 + 0.5) * amp, y: H - FOOT - i * GAP }));
  // road: a smooth curve through every stop, running off both ends of the map
  const pts = [{ x: cx - amp * 0.2, y: H + 30 }, { x: cx - amp * 0.75, y: H - FOOT * 0.5 }, ...pos, { x: cx, y: -30 }];
  let d = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1x = p1.x + (p2.x - p0.x) / 6, c1y = p1.y + (p2.y - p0.y) / 6, c2x = p2.x - (p3.x - p1.x) / 6, c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  const r = rng(42);
  let deco = '';
  stops.forEach((s, i) => {
    const set = DECO_SETS[Math.min(i, DECO_SETS.length - 1)];
    // two or three pieces per stop, on the side the road is not on
    const side = pos[i].x > cx ? -1 : 1;
    const picks = [[side, 0.72, -6], [side, 0.34, 46], [-side, 0.9, 60]];
    picks.forEach(([sd, far, dy], k) => {
      const kind = set[Math.floor(r() * set.length)];
      const x = cx + sd * (amp * far + 34 + r() * 22), y = pos[i].y + dy + r() * 14;
      if (x < 30 || x > W - 30) return;
      if (Math.abs(x - pos[i].x) < 74 && Math.abs(y - pos[i].y) < 70) return;
      deco += `<div class="deco" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;z-index:${Math.round(y)}">${DECO[kind]}</div>`;
    });
  });
  const zones = stops.map((s, i) => (s.name ? `<div class="zone" style="left:${(pos[i].x > cx ? pos[i].x - 104 : pos[i].x + 104).toFixed(0)}px;top:${(pos[i].y + 4).toFixed(0)}px">${s.name}</div>` : '')).join('');
  const nodes = stops.map((s, i) => {
    const locked = s.state === 'locked' || s.state === 'soon';
    const stars = locked ? '' : `<span class="stars">${starsHtml(s.stars)}</span>`;
    const label = `Level ${s.n}${s.name ? ', ' + s.name : ''}${s.state === 'soon' ? ', coming soon' : s.state === 'locked' ? ', locked' : ''}`;
    return `<button type="button" class="node ${s.state}${s.n === current ? ' current' : ''}" data-level="${s.n}" aria-label="${label}" style="left:${pos[i].x.toFixed(0)}px;top:${pos[i].y.toFixed(0)}px;z-index:${Math.round(pos[i].y) + 40}">${stars}${locked ? LOCK : s.n}</button>`;
  }).join('');
  const ci = stops.findIndex(s => s.n === current);
  const you = ci >= 0 ? `<div class="you" style="left:${pos[ci].x.toFixed(0)}px;top:${pos[ci].y.toFixed(0)}px;z-index:${Math.round(pos[ci].y) + 60};background-image:url(${face})"></div>` : '';
  root.innerHTML = `<div class="map-inner" style="height:${H}px">
    <svg class="road" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
      <path d="${d}" fill="none" stroke="#a9793f" stroke-width="50" stroke-linecap="round"/>
      <path d="${d}" fill="none" stroke="#e2c08d" stroke-width="42" stroke-linecap="round"/>
      <path d="${d}" fill="none" stroke="#f3dcb4" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 22"/>
    </svg>${deco}${zones}${nodes}${you}
    <div class="zone" style="left:50%;top:34px">More farms coming soon</div>
    <div class="deco" style="left:${(cx + amp * 0.55).toFixed(0)}px;top:${H - FOOT * 0.42}px">${DECO.barn}</div>
    <div class="deco" style="left:${(cx + amp * 0.95).toFixed(0)}px;top:${H - FOOT * 0.36}px">${DECO.fence}</div>
    <div class="deco" style="left:${(cx - amp * 0.1).toFixed(0)}px;top:${H - FOOT * 0.2}px">${DECO.wheat}</div>
    <div class="deco" style="left:${(cx + amp * 0.5).toFixed(0)}px;top:${H - FOOT * 0.12}px">${DECO.tree}</div></div>`;
  const scrollTo = n => {
    const i = stops.findIndex(s => s.n === n);
    if (i >= 0) root.scrollTop = Math.max(0, pos[i].y - root.clientHeight * 0.34);
  };
  return { scrollTo };
}
