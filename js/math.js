'use strict';
// Общая математика. Система координат: Y вверх, вперёд = (sin h, 0, cos h), вправо = (-cos h, 0, sin h).
const M = {
  clamp: (x, a, b) => x < a ? a : x > b ? b : x,
  lerp: (a, b, t) => a + (b - a) * t,
  sat: x => x < 0 ? 0 : x > 1 ? 1 : x,
  smooth: (a, b, x) => { const t = M.sat((x - a) / (b - a)); return t * t * (3 - 2 * t); },
  damp: (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt),
  wrapPi: a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; },
  rng(seed) { let s = seed >>> 0 || 1; return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; },
  hex: h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255],
  // sRGB hex -> линейный цвет
  lin: h => M.hex(h).map(c => Math.pow(c, 2.2)),

  mul(a, b, o = new Float32Array(16)) {
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  },
  persp(fov, asp, n, f) {
    const t = 1 / Math.tan(fov / 2), o = new Float32Array(16);
    o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o;
  },
  ortho(w, h, n, f) {
    const o = new Float32Array(16);
    o[0] = 2 / w; o[5] = 2 / h; o[10] = -2 / (f - n); o[14] = -(f + n) / (f - n); o[15] = 1; return o;
  },
  look(e, t, u) {
    const z = M.norm([e[0] - t[0], e[1] - t[1], e[2] - t[2]]), x = M.norm(M.cross(u, z)), y = M.cross(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0,
      -M.dot(x, e), -M.dot(y, e), -M.dot(z, e), 1]);
  },
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  // Матрица из базиса: x = влево, y = вверх, z = вперёд
  basis(x, y, z, p) { return [x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, p[0], p[1], p[2], 1]; },
  // Поворот вокруг Y + масштаб
  trs(x, y, z, h, sx = 1, sy = sx, sz = sx) {
    const s = Math.sin(h), c = Math.cos(h);
    return [c * sx, 0, -s * sx, 0, 0, sy, 0, 0, s * sz, 0, c * sz, 0, x, y, z, 1];
  },
  frustum(m) {
    const p = [];
    for (let i = 0; i < 3; i++) for (const s of [1, -1]) {
      const a = m[3] + s * m[i], b = m[7] + s * m[4 + i], c = m[11] + s * m[8 + i], d = m[15] + s * m[12 + i], l = Math.hypot(a, b, c);
      p.push(a / l, b / l, c / l, d / l);
    }
    return p;
  },
  inFrustum(p, x, y, z, r) {
    for (let i = 0; i < 24; i += 4) if (p[i] * x + p[i + 1] * y + p[i + 2] * z + p[i + 3] < -r) return false;
    return true;
  },
  // Гладкий шум и fbm для рельефа
  hash2(x, y) { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; },
  noise(x, y) {
    const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j;
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    return M.lerp(M.lerp(M.hash2(i, j), M.hash2(i + 1, j), u), M.lerp(M.hash2(i, j + 1), M.hash2(i + 1, j + 1), u), v);
  },
  fbm(x, y, n = 4) { let a = .5, s = 0; for (let i = 0; i < n; i++) { s += a * M.noise(x, y); x = x * 2.03 + 17; y = y * 2.03 + 31; a *= .5; } return s; },
};

// Построитель сеток. Вершина: pos3f, nrm i8x4, col u8x4 (a = свечение), mat u8x4 (шерох., металл, id, доп.), uv2f = 32 байта
class Mesh {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = []; this.u = []; this.i = []; }
  get count() { return this.p.length / 3; }
  v(p, n, c, m, u) {
    this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]);
    this.c.push(c[0], c[1], c[2], c[3] || 0); this.m.push(m[0], m[1], m[2], m[3] || 0);
    this.u.push(u ? u[0] : 0, u ? u[1] : 0); return this.count - 1;
  }
  quad(a, b, c, d, col, mat, uv) {
    const n = M.norm(M.cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [d[0] - a[0], d[1] - a[1], d[2] - a[2]]));
    const u = uv || [0, 0, 1, 1];
    const i = this.v(a, n, col, mat, [u[0], u[1]]); this.v(b, n, col, mat, [u[2], u[1]]);
    this.v(c, n, col, mat, [u[2], u[3]]); this.v(d, n, col, mat, [u[0], u[3]]);
    this.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  tri(a, b, c, col, mat) {
    const n = M.norm(M.cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]));
    const i = this.v(a, n, col, mat); this.v(b, n, col, mat); this.v(c, n, col, mat); this.i.push(i, i + 1, i + 2);
  }
  // Ящик; tx/tz — сужение верха
  box(x, y, z, w, h, d, col, mat, tx = 1, tz = 1) {
    const a = w / 2, b = d / 2, p = (sx, t, sz) => [x + sx * a * (t ? tx : 1), y + (t ? h : 0), z + sz * b * (t ? tz : 1)];
    this.quad(p(-1, 0, 1), p(1, 0, 1), p(1, 1, 1), p(-1, 1, 1), col, mat);
    this.quad(p(1, 0, -1), p(-1, 0, -1), p(-1, 1, -1), p(1, 1, -1), col, mat);
    this.quad(p(1, 0, 1), p(1, 0, -1), p(1, 1, -1), p(1, 1, 1), col, mat);
    this.quad(p(-1, 0, -1), p(-1, 0, 1), p(-1, 1, 1), p(-1, 1, -1), col, mat);
    this.quad(p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1), col, mat);
    this.quad(p(-1, 0, -1), p(1, 0, -1), p(1, 0, 1), p(-1, 0, 1), col, mat);
  }
  // Сетка rows x cols из точек с гладкими нормалями
  grid(pts, col, mat, uvf) {
    const R = pts.length, C = pts[0].length, base = this.count, N = [];
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      const a = pts[Math.max(r - 1, 0)][c], b = pts[Math.min(r + 1, R - 1)][c], d = pts[r][Math.max(c - 1, 0)], e = pts[r][Math.min(c + 1, C - 1)];
      N.push(M.norm(M.cross([e[0] - d[0], e[1] - d[1], e[2] - d[2]], [b[0] - a[0], b[1] - a[1], b[2] - a[2]])));
    }
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++)
      this.v(pts[r][c], N[r * C + c], typeof col === 'function' ? col(r, c) : col, typeof mat === 'function' ? mat(r, c) : mat, uvf ? uvf(r, c) : null);
    for (let r = 0; r < R - 1; r++) for (let c = 0; c < C - 1; c++) {
      const i = base + r * C + c; this.i.push(i, i + 1, i + C + 1, i, i + C + 1, i + C);
    }
  }
  // Цилиндр вдоль оси X (колёса) или Y (столбы)
  cyl(x, y, z, r0, r1, h, seg, axis, col, mat, cap = true) {
    const pt = (a, r, t) => axis === 'x' ? [x + (t - .5) * h, y + Math.sin(a) * r, z + Math.cos(a) * r] : [x + Math.cos(a) * r, y + t * h, z + Math.sin(a) * r];
    for (let i = 0; i < seg; i++) {
      const a = i / seg * 2 * Math.PI, b = (i + 1) / seg * 2 * Math.PI, na = axis === 'x' ? [0, Math.sin(a), Math.cos(a)] : [Math.cos(a), 0, Math.sin(a)], nb = axis === 'x' ? [0, Math.sin(b), Math.cos(b)] : [Math.cos(b), 0, Math.sin(b)];
      const k = this.v(pt(a, r0, 0), na, col, mat); this.v(pt(b, r0, 0), nb, col, mat); this.v(pt(b, r1, 1), nb, col, mat); this.v(pt(a, r1, 1), na, col, mat);
      this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
      if (cap) for (const t of [0, 1]) {
        const s = t ? 1 : -1, n = axis === 'x' ? [s, 0, 0] : [0, s, 0], r = t ? r1 : r0;
        const c = this.v(axis === 'x' ? [x + (t - .5) * h, y, z] : [x, y + t * h, z], n, col, mat);
        this.v(pt(a, r, t), n, col, mat); this.v(pt(b, r, t), n, col, mat); this.i.push(c, c + 1, c + 2);
      }
    }
  }
  pack() {
    const n = this.count, buf = new ArrayBuffer(n * 32), f = new Float32Array(buf), i8 = new Int8Array(buf), u8 = new Uint8Array(buf);
    const q = x => M.clamp(Math.round(x * 255), 0, 255);
    let r = 0, mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 3; k++) { const a = this.p[i * 3 + k]; f[i * 8 + k] = a; mn[k] = Math.min(mn[k], a); mx[k] = Math.max(mx[k], a); i8[i * 32 + 12 + k] = Math.round(M.clamp(this.n[i * 3 + k], -1, 1) * 127); }
      // цвет хранится с кодированием sqrt, чтобы не терять тёмные тона
      for (let k = 0; k < 3; k++) u8[i * 32 + 16 + k] = q(Math.sqrt(Math.max(0, this.c[i * 4 + k])));
      u8[i * 32 + 19] = q(this.c[i * 4 + 3]);
      u8[i * 32 + 20] = q(this.m[i * 4]); u8[i * 32 + 21] = q(this.m[i * 4 + 1]); u8[i * 32 + 22] = this.m[i * 4 + 2]; u8[i * 32 + 23] = q(this.m[i * 4 + 3]);
      f[i * 8 + 6] = this.u[i * 2]; f[i * 8 + 7] = this.u[i * 2 + 1];
    }
    const c = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2];
    r = Math.hypot(mx[0] - c[0], mx[1] - c[1], mx[2] - c[2]);
    return { data: buf, idx: new Uint32Array(this.i), center: c, radius: r };
  }
}
