// Grid pathfinding, so customers and helpers walk around stalls, counters, pens and buildings
// instead of straight through them. The farmer does not use it (the player steers).
const CELL = 0.5;
const SQRT2 = Math.SQRT2;

export class Nav {
  constructor() { this.version = 0; this.cols = this.rows = 0; this.blocked = new Uint8Array(0); }

  /** Rebuild the grid for an area and a list of solid boxes ({x0, x1, z0, z1}), grown by `pad`. */
  rebuild(x0, x1, z0, z1, boxes, pad = 0.42) {
    this.x0 = x0; this.z0 = z0;
    this.cols = Math.ceil((x1 - x0) / CELL); this.rows = Math.ceil((z1 - z0) / CELL);
    const n = this.cols * this.rows;
    this.blocked = new Uint8Array(n);
    this.g = new Float32Array(n); this.from = new Int32Array(n); this.mark = new Uint32Array(n); this.stamp = 0;
    for (const b of boxes) {
      const c0 = Math.max(0, Math.floor((b.x0 - pad - x0) / CELL)), c1 = Math.min(this.cols - 1, Math.floor((b.x1 + pad - x0) / CELL));
      const r0 = Math.max(0, Math.floor((b.z0 - pad - z0) / CELL)), r1 = Math.min(this.rows - 1, Math.floor((b.z1 + pad - z0) / CELL));
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        const cx = x0 + (c + 0.5) * CELL, cz = z0 + (r + 0.5) * CELL;
        if (cx > b.x0 - pad && cx < b.x1 + pad && cz > b.z0 - pad && cz < b.z1 + pad) this.blocked[r * this.cols + c] = 1;
      }
    }
    this.version++;
  }

  cell(x, z) {
    const c = Math.min(this.cols - 1, Math.max(0, Math.floor((x - this.x0) / CELL)));
    const r = Math.min(this.rows - 1, Math.max(0, Math.floor((z - this.z0) / CELL)));
    return r * this.cols + c;
  }
  isFree(x, z) { return !this.blocked[this.cell(x, z)]; }

  /** True when nothing solid lies on the straight line between two points. */
  clear(ax, az, bx, bz) {
    const d = Math.hypot(bx - ax, bz - az), steps = Math.max(1, Math.ceil(d / 0.2));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      if (this.blocked[this.cell(ax + (bx - ax) * t, az + (bz - az) * t)]) return false;
    }
    return true;
  }

  /** The closest free cell to a cell (itself if free), searching outward in rings. */
  nearestFree(idx) {
    if (!this.blocked[idx]) return idx;
    const c0 = idx % this.cols, r0 = (idx - c0) / this.cols;
    for (let ring = 1; ring < 14; ring++) {
      let best = -1, bd = Infinity;
      for (let dr = -ring; dr <= ring; dr++) for (let dc = -ring; dc <= ring; dc++) {
        if (Math.max(Math.abs(dr), Math.abs(dc)) !== ring) continue;
        const r = r0 + dr, c = c0 + dc;
        if (r < 0 || c < 0 || r >= this.rows || c >= this.cols || this.blocked[r * this.cols + c]) continue;
        const d = dr * dr + dc * dc;
        if (d < bd) { bd = d; best = r * this.cols + c; }
      }
      if (best >= 0) return best;
    }
    return idx;
  }

  /** Waypoints from a to b as [[x, z], ...]; the last one is always b itself. */
  path(ax, az, bx, bz) {
    if (!this.cols || this.clear(ax, az, bx, bz)) return [[bx, bz]];
    const cols = this.cols, rows = this.rows, blocked = this.blocked, g = this.g, from = this.from, mark = this.mark;
    const start = this.nearestFree(this.cell(ax, az)), goal = this.nearestFree(this.cell(bx, bz));
    const stamp = ++this.stamp, gc = goal % cols, gr = (goal - gc) / cols;
    const h = i => { const dc = Math.abs(i % cols - gc), dr = Math.abs(((i / cols) | 0) - gr); return (dc + dr) + (SQRT2 - 2) * Math.min(dc, dr); };
    // binary heap of [f, index]
    const heapF = [], heapI = [];
    const push = (f, i) => {
      let k = heapF.length; heapF.push(f); heapI.push(i);
      while (k > 0) { const p = (k - 1) >> 1; if (heapF[p] <= f) break; heapF[k] = heapF[p]; heapI[k] = heapI[p]; k = p; }
      heapF[k] = f; heapI[k] = i;
    };
    const pop = () => {
      const top = heapI[0], f = heapF.pop(), i = heapI.pop(), n = heapF.length;
      if (n) {
        let k = 0;
        for (;;) {
          let c = 2 * k + 1; if (c >= n) break;
          if (c + 1 < n && heapF[c + 1] < heapF[c]) c++;
          if (heapF[c] >= f) break;
          heapF[k] = heapF[c]; heapI[k] = heapI[c]; k = c;
        }
        heapF[k] = f; heapI[k] = i;
      }
      return top;
    };
    g[start] = 0; from[start] = -1; mark[start] = stamp; push(h(start), start);
    let found = false, guard = 0;
    while (heapF.length && guard++ < 30000) {
      const cur = pop();
      if (cur === goal) { found = true; break; }
      const c = cur % cols, r = (cur - c) / cols, gcur = g[cur];
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const nr = r + dr, nc = c + dc;
        if (nr < 0 || nc < 0 || nr >= rows || nc >= cols) continue;
        const ni = nr * cols + nc;
        if (blocked[ni]) continue;
        if (dr && dc && (blocked[r * cols + nc] || blocked[nr * cols + c])) continue; // no cutting corners
        const ng = gcur + (dr && dc ? SQRT2 : 1);
        if (mark[ni] === stamp && ng >= g[ni]) continue;
        mark[ni] = stamp; g[ni] = ng; from[ni] = cur; push(ng + h(ni), ni);
      }
    }
    if (!found) return [[bx, bz]];
    const cells = [];
    for (let i = goal; i !== -1; i = from[i]) cells.push(i);
    cells.reverse();
    const pts = cells.map(i => [this.x0 + (i % cols + 0.5) * CELL, this.z0 + (((i / cols) | 0) + 0.5) * CELL]);
    // keep only the corners: from each kept point, jump to the farthest one in plain sight
    const out = [];
    let px = ax, pz = az, i = 0;
    if (!this.clear(ax, az, pts[0][0], pts[0][1])) { out.push(pts[0]); px = pts[0][0]; pz = pts[0][1]; }
    while (i < pts.length - 1) {
      let j = pts.length - 1;
      while (j > i + 1 && !this.clear(px, pz, pts[j][0], pts[j][1])) j--;
      out.push(pts[j]); px = pts[j][0]; pz = pts[j][1]; i = j;
    }
    if (out.length && this.clear(out.length > 1 ? out[out.length - 2][0] : ax, out.length > 1 ? out[out.length - 2][1] : az, bx, bz)) out.pop();
    out.push([bx, bz]);
    return out;
  }
}
