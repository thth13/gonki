'use strict';
// Наполнение мира: дорога, рельеф, застройка, растительность
const SIGNS = [
  ['КАФЕ «ФАРА»', '#ff5a36', '#14070a'], ['НОЧНОЙ РЕМОНТ', '#ffe14d', '#1d1330'], ['ШИНЫ ГРОМ', '#ffffff', '#c3192b'], ['РАДИО 88.8', '#6ff0ff', '#0b1f3a'],
  ['ОТЕЛЬ «ЮГ»', '#ff7bd0', '#210a26'], ['ЛАПША 24', '#fff2c4', '#b3261e'], ['ТУРБО-СОК', '#1c2b00', '#c8f04a'], ['КИНО «ЛУНА»', '#d9d4ff', '#2a1f6b'],
  ['ДЕТЕЙЛИНГ', '#0b0b0b', '#f2f2ee'], ['МОТОР-КЛУБ', '#ffb03a', '#101820'], ['ВОЛНА FM', '#ffffff', '#0f6e8c'], ['АПТЕКА', '#7dffb0', '#06251a'],
  ['ПОЛНЫЙ БАК', '#ffffff', '#e8571c'], ['ТАНЦЫ', '#ff4f8b', '#19061a'], ['БАНЯ №1', '#ffe9c9', '#5a2413'], ['ГОРЫ ЗОВУТ', '#ffffff', '#35506b'],
];
function makeAtlas(plate = 'Н88Р') {
  const c = document.createElement('canvas'); c.width = c.height = 2048; const x = c.getContext('2d');
  // 4 x 8 ячеек по 512x256
  const cell = (i, f) => { x.save(); x.beginPath(); x.rect(i % 4 * 512, (i >> 2) * 256, 512, 256); x.clip(); x.translate(i % 4 * 512, (i >> 2) * 256); f(); x.restore(); };
  SIGNS.forEach(([t, a, b], i) => cell(i, () => {
    x.fillStyle = b; x.fillRect(0, 0, 512, 256); x.strokeStyle = a; x.lineWidth = 10; x.strokeRect(20, 20, 472, 216);
    if (i % 3 === 0) { x.globalAlpha = .22; x.fillStyle = a; for (let k = -2; k < 8; k++) { x.beginPath(); x.moveTo(k * 90, 256); x.lineTo(k * 90 + 45, 256); x.lineTo(k * 90 + 145, 0); x.lineTo(k * 90 + 100, 0); x.fill(); } x.globalAlpha = 1; }
    x.fillStyle = a; x.textAlign = 'center'; x.textBaseline = 'middle'; let s = 110; do { x.font = `italic 900 ${s}px "Sofia Sans Extra Condensed","Arial Narrow",Impact,sans-serif`; s -= 4; } while (x.measureText(t).width > 430); x.fillText(t, 256, 132);
  }));
  cell(16, () => { x.fillStyle = '#e5331f'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#fff'; for (let k = 0; k < 4; k++) { x.beginPath(); const o = k * 128 + 24; x.moveTo(o, 20); x.lineTo(o + 45, 20); x.lineTo(o + 95, 128); x.lineTo(o + 45, 236); x.lineTo(o, 236); x.lineTo(o + 50, 128); x.fill(); } });
  cell(17, () => { x.fillStyle = '#101113'; x.fillRect(0, 0, 512, 256); for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#fff' : '#111'; x.fillRect(i * 32, j * 32, 32, 32); x.fillRect(i * 32, 192 + j * 32, 32, 32); } x.fillStyle = '#fff'; x.font = 'italic 900 118px "Sofia Sans Extra Condensed","Arial Narrow",Impact,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('СТАРТ', 256, 132); });
  [['ПОРТ  4', 'МАЯК  9'], ['ЦЕНТР  2', 'МОСТЫ  6'], ['ПЕРЕВАЛ  12', 'ОЗЕРО  5'], ['СОЛЬ  31', 'КАНЬОН  8']].forEach((t, i) => cell(20 + i, () => { x.fillStyle = i === 1 ? '#123f86' : '#0f6146'; x.fillRect(0, 0, 512, 256); x.strokeStyle = '#fff'; x.lineWidth = 7; x.strokeRect(14, 14, 484, 228); x.fillStyle = '#fff'; x.font = '800 92px "Sofia Sans Extra Condensed","Arial Narrow",Arial,sans-serif'; x.textBaseline = 'middle'; x.fillText('↑  ' + t[0], 44, 80); x.fillText('↗  ' + t[1], 44, 178); }));
  [[18, 'Н88Р'], [24, plate], [25, 'К71Т'], [26, 'М04О'], [27, 'Е52А']].forEach(([i, t]) => cell(i, () => { x.fillStyle = '#e8e8e2'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#1a1a1a'; let s = 194; x.textAlign = 'center'; x.textBaseline = 'middle'; do { s -= 4; x.font = `900 ${s}px "Arial Narrow",Arial,sans-serif`; } while (x.measureText(t).width > 470); x.fillText(t, 256, 140); }));
  cell(19, () => { x.fillStyle = '#0d4f9e'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#fff'; x.font = '900 120px Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ДПС', 256, 132); });
  return c;
}
const cellUV = i => { const a = i % 4 / 4, b = (i >> 2) / 8; return [a + .002, b + .125 - .002, a + .25 - .002, b + .002]; };

// Крона из карточек с листьями: нормали смотрят наружу от центра, поэтому свет ложится мягко
const crown = (m, R, blobs, per, size, col) => {
  let C = [0, 0, 0], W = 0; for (const [x, y, z, r] of blobs) { C[0] += x * r; C[1] += y * r; C[2] += z * r; W += r; } C = C.map(v => v / W);
  for (const [cx, cy, cz, r] of blobs) {
    { const g = []; for (let a = 0; a <= 4; a++) { const q = [], t = a / 4 * Math.PI; for (let b = 0; b <= 6; b++) { const u = b / 6 * 6.2832; q.push([cx + Math.sin(t) * Math.cos(u) * r * .72, cy + Math.cos(t) * r * .62, cz + Math.sin(t) * Math.sin(u) * r * .72]); } g.push(q); } const k = col.map(v => v * .32); m.grid(g, [...k, 0], [.9, 0, MAT.LEAF, .3]); }
    for (let i = 0; i < per; i++) {
      const y = 1 - 2 * (i + .5) / per, q = Math.sqrt(1 - y * y), a = i * 2.39996 + R() * .5, d = [Math.cos(a) * q, y, Math.sin(a) * q], k = r * (.74 + R() * .24), p = [cx + d[0] * k, cy + d[1] * k * .85, cz + d[2] * k], n = M.norm([d[0] + (R() - .5) * .9, d[1] + (R() - .5) * .9, d[2] + (R() - .5) * .9]), u0 = M.norm(M.cross(n, Math.abs(n[1]) > .8 ? [1, 0, 0] : [0, 1, 0])), v0 = M.cross(n, u0), t = R() * 6.28, u = u0.map((v, j) => (v * Math.cos(t) + v0[j] * Math.sin(t)) * size), w = v0.map((v, j) => (v * Math.cos(t) - u0[j] * Math.sin(t)) * size), N = M.norm([p[0] - C[0], (p[1] - C[1]) * 1.2 + .5, p[2] - C[2]]), sh = (.62 + .38 * d[1]) * (.8 + R() * .4) + .12, c = [...col.map(v => v * sh), 0], o = R() * 8 | 0;
      const V = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => m.v([0, 1, 2].map(j => p[j] + u[j] * a + w[j] * b), N, c, [.74, 0, MAT.LEAF, .45], [a + o * 4, b])); m.i.push(V[0], V[1], V[2], V[0], V[2], V[3]);
    }
  }
  // дальняя версия: рваные шары
  const F = m.far = new Mesh(); m.trunk && m.trunk(F); for (const [cx, cy, cz, r] of blobs) { const g = []; for (let a = 0; a <= 5; a++) { const q = [], t = a / 5 * Math.PI; for (let b = 0; b <= 8; b++) { const u = b / 8 * 6.2832, w = r * (.92 + .22 * M.hash2(a * 7 + cx * 9 | 0, b % 8)); q.push([cx + Math.sin(t) * Math.cos(u) * w, cy + Math.cos(t) * w * .87, cz + Math.sin(t) * Math.sin(u) * w]); } g.push(q); } m.far.grid(g, p => { const s = .38 + .62 * (1 - p / 5); return [...col.map(v => v * s), 0]; }, [.9, 0, MAT.LEAF, .4]); }
  return m;
};
// Болельщик: ноги, торс, голова, руки; подпрыгивает в шейдере
const fan = (m, R, x, y, z, q, o = {}) => {
  const ph = R() * 6.28, uv = () => [o.w ?? 1, ph], mt = [.85, .02, MAT.STD], m2 = [.85, .02, MAT.STD, .1], sk = [[.46, .29, .20, 0], [.30, .17, .10, 0], [.55, .38, .28, 0]][R() * 3 | 0], hr = [[.03, .02, .015, 0], [.16, .09, .04, 0], [.35, .25, .10, 0]][R() * 3 | 0], n0 = m.count, up = R() < .45, H = (.9 + R() * .18) * (o.k ? o.k / 1.12 : 1);
  const lim = (a, b, r0, r1, c) => { const d = M.norm([0, 1, 2].map(i => b[i] - a[i])), u = M.norm(M.cross(d, [1, 0, .01])), v = M.cross(d, u), g = []; for (const [p, r] of [[a, r0], [b, r1]]) { const o = []; for (let j = 0; j <= 5; j++) { const t = -j / 5 * 6.2832; o.push([0, 1, 2].map(k => p[k] + (u[k] * Math.cos(t) + v[k] * Math.sin(t)) * r)); } g.push(o); } m.grid(g, c, c === cl ? mt : m2, uv); }, cl = [...q, 0], c = cl;
  lim([x, y, z - .08], [x, y + .42 * H, z - .07], .07, .09, [.05, .06, .10, 0]); lim([x, y, z + .08], [x, y + .42 * H, z + .07], .07, .09, [.05, .06, .10, 0]); lim([x, y + .38 * H, z], [x, y + .62 * H, z], .15, .17, c); lim([x, y + .62 * H, z], [x, y + .88 * H, z], .17, .07, c);
  for (const s of [-1, 1]) lim([x, y + .80 * H, z + s * .15], up ? [x + .08, y + 1.25 * H, z + s * .26] : [x + .16, y + .50 * H, z + s * .19], .055, .04, up || R() < .5 ? sk : c);
  const g = []; for (let a = 0; a <= 4; a++) { const o = [], t = a / 4 * Math.PI; for (let b = 0; b <= 6; b++) { const u = b / 6 * 6.2832; o.push([x + Math.sin(t) * Math.cos(u) * .10, y + 1.02 * H + Math.cos(t) * .125, z + Math.sin(t) * Math.sin(u) * .10]); } g.push(o); } m.grid(g, (r, b) => r < 2 && !(r === 1 && (b < 1 || b > 5)) ? hr : sk, m2, uv);
};
const Props = {
  cube() { const m = new Mesh(); m.box(0, 0, 0, 1, 1, 1, [1, 1, 1, 0], [.9, 0, MAT.FACADE]); return m; },
  slab() { const m = new Mesh(); m.box(0, 0, 0, 1, 1, 1, [1, 1, 1, 0], [.85, 0, MAT.STD]); return m; },
  lamp() { // стойка у края, лампа над дорогой в сторону +X
    const m = new Mesh(), c = [.10, .10, .11, 0], t = [.5, .4, MAT.STD]; m.cyl(0, 0, 0, .13, .08, 8.2, 8, 'y', c, t); m.box(1.5, 8.1, 0, 3.2, .12, .14, c, t); m.box(3, 8.02, 0, 1.1, .1, .34, c, t);
    m.box(3, 7.97, 0, .95, .06, .26, [1, 1, 1, .9], [.4, 0, MAT.GLOW]); return m;
  },
  palm() {
    const m = new Mesh(), R = M.rng(5), H = 8.1, X = t => 1.1 * t * t, g = []; for (let i = 0; i <= 22; i++) { const t = i / 22, r = (.24 - .10 * t + .10 * Math.pow(1 - t, 8)) * (i % 2 ? 1.07 : .95), q = []; for (let j = 0; j <= 9; j++) { const u = -j / 9 * 6.2832; q.push([X(t) + Math.cos(u) * r, t * H, Math.sin(u) * r]); } g.push(q); } m.grid(g, r => r % 2 ? [.20, .145, .095, 0] : [.12, .085, .055, 0], [.95, 0, MAT.STD]);
    const x = X(1); for (let i = 0; i < 5; i++) m.cyl(x + Math.cos(i * 1.3) * .2, H - .32, Math.sin(i * 1.3) * .2, .06, .11, .2, 6, 'y', [.10, .07, .03, 0], [.7, 0, MAT.STD]);
    for (let i = 0; i < 21; i++) {
      const dry = i > 17, a = i * 2.4 + R() * .3, len = dry ? 1.7 : 2.7 + R() * 1.1, up = dry ? -.5 : 1.5 * (1 - i / 18) + .15, dr = dry ? 1.6 : 1.5 + i * .07, pts = [], dx = Math.cos(a), dz = Math.sin(a);
      for (let k = 0; k <= 8; k++) { const t = k / 8, r = len * (t - .12 * t * t), y = H + .05 + up * Math.sin(t * 1.9) - t * t * dr, w = (dry ? .3 : .62) * Math.pow(Math.sin(Math.min(1, t * .93 + .07) * Math.PI), .6) + .02; pts.push([-1, -.5, 0, .5, 1].map(q => [x + dx * r - dz * w * q, y - Math.abs(q) * w * .42 + .03, dz * r + dx * w * q])); }
      m.grid(pts, dry ? [.16, .11, .05, 0] : (r, c) => { const k = .75 + .5 * (r / 8); return [.075 * k, .15 * k, .035 * k, 0]; }, r => [.77, 0, MAT.LEAF, r / 8], (r, c) => [c / 2 - 1, r / 8 * len]);
    } return m;
  },
  pine(seed) {
    const m = new Mesh(), R = M.rng(seed), tk = q => q.cyl(0, 0, 0, .2, .04, 9.4, 7, 'y', [.09, .06, .04, 0], [.95, 0, MAT.STD], false); tk(m);
    for (let i = 0; i < 13; i++) { const u = i / 12, y = 1.3 + u * 7.7, len = 2.35 * Math.pow(1 - u, .85) + .28, S = Math.round(9 - u * 4), ph = R() * 6; for (let k = 0; k < S; k++) { const a = ph + (k + R() * .4) / S * 6.283, l = len * (.8 + R() * .35), dx = Math.cos(a), dz = Math.sin(a), pts = [], dr = .28 + .22 * (1 - u); for (let q = 0; q <= 3; q++) { const t = q / 3, w = .52 * (1 - t * .8) * (.5 + .5 * l / 2.4) * (q ? 1 : .5), yy = y - dr * l * t + .16 * l * t * t; pts.push([-1, 0, 1].map(e => [dx * l * t - dz * w * e, yy - Math.abs(e) * w * .35, dz * l * t + dx * w * e])); } const sh = .75 + R() * .5; m.grid(pts, r => { const g = sh * (.55 + .28 * r); return [.024 * g, .056 * g, .026 * g, 0]; }, r => [.77, 0, MAT.LEAF, .1 + r * .12], (r, c) => [c - 1, r / 3 * l]); } }
    { const F = m.far = new Mesh(); tk(F); for (let i = 0; i < 6; i++) { const y = 1.2 + i * 1.25, r = 2.2 * (1 - i / 6.6) + .2, S = 9, ph = R() * 6; for (let k = 0; k < S; k++) { const a = ph + k / S * 6.283, b = ph + (k + 1) / S * 6.283, ra = r * (.8 + R() * .35), q = .5 + R() * .3; F.tri([Math.cos(a) * ra, y - q, Math.sin(a) * ra], [Math.cos(b) * ra, y - q + .25, Math.sin(b) * ra], [0, y + 2, 0], [.024, .052, .023, 0], [.9, 0, MAT.LEAF, i / 9]); } } }
    return m;
  },
  tree(seed) {
    const m = new Mesh(), R = M.rng(seed); m.trunk = q => q.cyl(0, 0, 0, .19, .11, 3, 7, 'y', [.10, .07, .05, 0], [.95, 0, MAT.STD], false); m.trunk(m);
const bl = []; for (let i = 0; i < 5; i++) { const a = i * 2.4 + R(), d = i ? .9 + R() * .5 : 0; bl.push([Math.cos(a) * d, 3.7 + R() * 1.6 + (i ? 0 : .8), Math.sin(a) * d, 1.25 + R() * .45]); } return crown(m, R, bl, 34, .58, [.085, .135, .04]);
  },
  cactus(seed) {
    const m = new Mesh(), R = M.rng(seed), c = [.055, .10, .04, 0], t = [.9, 0, MAT.STD]; m.cyl(0, 0, 0, .30, .26, 4.2, 9, 'y', c, t); m.cyl(0, 4.2, 0, .26, .05, .28, 9, 'y', c, t);
    for (let i = 0; i < 3; i++) { const a = i * 2.2 + R(), y = 1.3 + R() * 1.1, dx = Math.cos(a), dz = Math.sin(a); for (let k = 0; k < 4; k++) { const f = k / 3, r = .3 + f * .65; m.box(dx * r, y + f * f * .3, dz * r, .34, .34, .34, c, t); } m.cyl(dx * .95, y + .3, dz * .95, .19, .16, 1.3 + R(), 8, 'y', c, t); } return m;
  },
  mesa(seed) { // столовая гора с полосами пород
    const m = new Mesh(), S = 26, L = [[1.5, 0], [1.22, .22], [1.02, .34], [1.0, .55], [.93, .57], [.91, .93], [.84, 1], [0, 1.02]], pts = L.map(([r, y], j) => Array.from({ length: S + 1 }, (_, i) => { const a = i / S * 6.283, w = r * (.78 + .34 * M.noise(Math.cos(a) * 2.2 + seed * 7, Math.sin(a) * 2.2 + 5) + .16 * M.noise(Math.cos(a) * 7 + seed, Math.sin(a) * 7)); return [Math.cos(a) * w, y, Math.sin(a) * w]; }));
    for (let j = 0; j < L.length - 1; j++) m.grid([pts[j], pts[j + 1]], [[.36, .17, .09, 0], [.42, .22, .12, 0], [.34, .13, .07, 0], [.45, .25, .14, 0], [.30, .115, .06, 0], [.40, .19, .10, 0], [.42, .27, .17, 0]][j], [.95, 0, MAT.STD]); return m;
  },
  stand() { // трибуна со зрителями, лицом к +X
    const m = new Mesh(), R = M.rng(4), c = [.20, .20, .22, 0], t = [.8, 0, MAT.STD]; for (let r = 0; r < 6; r++) { m.box(-r * 1.1, 0, 0, 1.1, 1 + r * .62, 26, c, t); for (let i = 0; i < 38; i++) if (R() < .8) { const z = -12.4 + i * .67, y = 1 + r * .62, q = M.lin([0xe04a2a, 0xe8c12c, 0x2f6fd0, 0xf0f0f0, 0x2a2d33, 0x3aa06a, 0xb03a86][R() * 7 | 0]); fan(m, R, -r * 1.1, y, z, q); } }
    for (const z of [-12, 0, 12]) m.box(-6.4, 0, z, .2, 8.2, .2, c, t); m.box(-3.2, 8, 0, 7.6, .16, 27, [.62, .08, .05, 0], t); m.box(.56, 7.9, 0, .1, .32, 27, [1, .95, .85, .12], t); return m;
  },
  vneon() { // рама и светящиеся символы столбиком, высота 10
    const m = new Mesh(), g = [.4, 0, MAT.GLOW], w = [1, 1, 1, .30], R = M.rng(12); m.box(0, 0, 0, 1.15, 10, .22, [.02, .02, .025, 0], [.6, .2, MAT.STD]); for (const s of [-1, 1]) for (const x of [-.56, .56]) m.box(x, 0, s * .13, .05, 10, .05, w, g);
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const y = .5 + i * 1.55, z = s * .13; m.box(0, y + .95, z, .72, .1, .05, w, g); if (i % 2) m.box(0, y, z, .72, .1, .05, w, g); for (const x of [-.31, .31]) if ((i * 3 + (x > 0 ? 1 : 0)) % 4) m.box(x, y, z, .1, 1.05, .05, w, g); if (i % 3 === 0) m.box(0, y + .48, z, .6, .1, .05, w, g); } return m;
  },
  tuft(seed, col) { // пучок травы: узкие лезвия
    const m = new Mesh(), R = M.rng(seed); for (let i = 0; i < 9; i++) { const a = R() * 6.283, r = R() * .35, x = Math.cos(a) * r, z = Math.sin(a) * r, h = .35 + R() * .45, b = R() * 6.283, w = .05, lx = (R() - .5) * .35, lz = (R() - .5) * .35; m.tri([x - Math.cos(b) * w, 0, z - Math.sin(b) * w], [x + Math.cos(b) * w, 0, z + Math.sin(b) * w], [x + lx, h, z + lz], [...col, 0], [.9, 0, MAT.LEAF, .3]); } return m;
  },
  bush(seed, col) {
    const m = new Mesh(), R = M.rng(seed), bl = []; for (let i = 0; i < 3; i++) bl.push([(R() - .5) * 1.1, .32, (R() - .5) * 1.1, .5 + R() * .3]); return crown(m, R, bl, 20, .34, col.map(v => v * 1.15));
  },
  volcano() { // конус с кратером и потоками лавы по склонам
    const m = new Mesh(), S = 72, L = 30, H = 430, pts = [], gl = []; for (let j = 0; j <= L; j++) { const t = j / L, row = [], g = []; for (let i = 0; i <= S; i++) { const a = i / S * 6.2832, n = M.fbm(Math.cos(a) * 3 + 9, Math.sin(a) * 3 + t * 2 + 4, 4), rd = Math.abs(Math.sin(a * 11 + n * 5)), r = M.lerp(560, 74, Math.pow(t, .62)) * (.90 + n * .22) - rd * 16 * (1 - t); row.push([Math.cos(a) * r, -20 + t * H * (.95 + n * .10), Math.sin(a) * r]); let q = 0; for (const [c, w, e] of [[4.35, .075, .02], [4.95, .05, .30], [5.35, .06, .12], [3.7, .05, .45], [1.2, .06, .3], [2.4, .05, .2]]) { const d = Math.abs(M.wrapPi(a - c - .16 * Math.sin(t * 9 + c * 3) * (1 - t))); if (t > e) q = Math.max(q, 1 - d / (w * (1.5 - t))); } g.push(Math.max(q, t > .985 ? 1 : 0)); } pts.push(row); gl.push(g); }
    m.grid(pts, (r, q) => { const k = M.sat(gl[r][q] * 1.6); return k > .15 ? [1, .20 + .07 * k, .025, .10 + .15 * k] : [.035 + .02 * (r % 3) / 3, .030, .031, 0]; }, [.95, 0, MAT.STD]); const top = pts[L], c = [0, H * .90, 0]; for (let i = 0; i < S; i++) m.tri(top[i], top[i + 1], c, [1, .36, .06, .9], [.9, 0, MAT.STD]); return m;
  },
  basalt(seed) {
    const m = new Mesh(), R = M.rng(seed); for (let i = 0; i < 26; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * 4.4, h = (9 - r * 1.3) * (.6 + R() * .6) + 1; m.cyl(Math.cos(a) * r, 0, Math.sin(a) * r, .85, .82, h, 6, 'y', [.05 + R() * .03, .045 + R() * .02, .048 + R() * .02, 0], [.85, 0, MAT.STD]); } return m;
  },
  snag(seed) { // обгоревший ствол
    const m = new Mesh(), R = M.rng(seed), c = [.020, .017, .016, 0], t = [.95, 0, MAT.STD]; m.cyl(0, 0, 0, .20, .05, 5.5, 6, 'y', c, t, false); for (let i = 0; i < 9; i++) { const y = 1.6 + i * .42, a = R() * 6.28, l = 1.5 - i * .1 + R() * .5, w = .05, u = [Math.cos(a), Math.sin(a)]; m.tri([-u[1] * w, y, u[0] * w], [u[1] * w, y, -u[0] * w], [u[0] * l, y + .5 + R() * .7, u[1] * l], c, t); m.tri([0, y - w, 0], [0, y + w, 0], [u[0] * l, y + .5 + R() * .5, u[1] * l], c, t); } return m;
  },
  balloon(k) { // воздушный шар
    const m = new Mesh(), C = [[[.6, .06, .04], [.62, .58, .5]], [[.04, .16, .42], [.65, .45, .06]], [[.10, .32, .16], [.62, .6, .55]]][k], pts = [], S = 20; for (let j = 0; j <= 10; j++) { const t = j / 10, r = t < .35 ? M.lerp(1.1, 7.2, Math.sin(t / .35 * Math.PI / 2)) : 7.6 * Math.sqrt(Math.max(0, 1 - Math.pow((t - .42) / .58, 2))), row = []; for (let i = 0; i <= S; i++) { const a = i / S * 6.2832; row.push([Math.cos(a) * r, 4 + t * 16.5, Math.sin(a) * r]); } pts.push(row); }
    m.grid(pts, (r, q) => [...C[(q >> 1) % 2].map(v => v * .55), 0], [.95, 0, MAT.STD]); m.box(0, 0, 0, 1.6, 1.1, 1.6, [.22, .13, .06, 0], [.9, 0, MAT.STD]); for (const x of [-1, 1]) for (const z of [-1, 1]) m.box(x * .75, 1, z * .75, .05, 3.2, .05, [.05, .05, .05, 0], [.9, 0, MAT.STD]); m.box(0, 2.6, 0, .3, .7, .3, [1, .6, .2, .25], [.5, 0, MAT.STD]); return m;
  },
  blimp() { // дирижабль с рекламой, нос в +Z
    const m = new Mesh(), pts = [], S = 18; for (let j = 0; j <= 16; j++) { const t = j / 16, r = 5.2 * Math.pow(Math.sin(Math.PI * Math.pow(t, .82)), .62), row = []; for (let i = 0; i <= S; i++) { const a = i / S * 6.2832; row.push([Math.sin(a) * r, Math.cos(a) * r, -20 + t * 40]); } pts.push(row); }
    m.grid(pts, (r, q) => r < 3 ? [.55, .05, .03, 0] : [.42, .43, .46, 0], [.45, .2, MAT.STD]); for (const [x, y, w, h] of [[0, 3, .3, 5], [0, -7, .3, 4], [4.6, -.2, 5, .3], [-4.6, -.2, 5, .3]]) m.box(x, y, -16.5, w, h, 5, [.55, .05, .03, 0], [.5, 0, MAT.STD], 1, .6); m.box(0, -6.4, 2, 1.8, 1.6, 6, [.10, .10, .11, 0], [.4, .2, MAT.STD]);
    for (const s of [-1, 1]) { const x = s * 5.25; m.quad([x, -2.2, s > 0 ? 9 : -9], [x, -2.2, s > 0 ? -9 : 9], [x, 2.6, s > 0 ? -9 : 9], [x, 2.6, s > 0 ? 9 : -9], [1, 1, 1, .8], [.5, 0, MAT.SIGN, .5], cellUV(9)); } return m;
  },
  gull(up) { const m = new Mesh(), c = [.62, .63, .65, 0], t = [.8, 0, MAT.STD], y = up ? .22 : -.12; m.box(0, 0, 0, .12, .10, .5, c, t, .7, .5); for (const s of [-1, 1]) { m.tri([0, .06, .12], [0, .06, -.12], [s * .42, .06 + y, -.02], c, t); m.tri([s * .42, .06 + y, .06], [s * .42, .06 + y, -.08], [s * .95, .04 + y * .2, -.14], [.25, .25, .27, 0], t); } return m; },
  tram() { // вагон монорельса, вдоль Z
    const m = new Mesh(), t = [.35, .3, MAT.STD]; m.box(0, 0, 0, 2.7, 3, 15.4, [.42, .43, .46, 0], t, .92, .97); for (const s of [-1, 1]) { for (let i = 0; i < 7; i++) m.box(s * 1.32, 1.15, -6 + i * 2, .08, 1.05, 1.65, [1, .82, .55, .055], [.3, 0, MAT.STD], 1, 1); m.box(s * 1.36, .5, 0, .06, .28, 15.2, [.7, .07, .04, .10], t); } for (const s of [-1, 1]) m.box(0, .7, s * 7.62, 1.9, 1.3, .1, [.02, .02, .03, 0], [.1, 0, MAT.STD]); return m;
  },
  container() { // 12 x 2.6 x 2.44, вдоль Z, гофрированные стенки
    const m = new Mesh(), t = [.6, .15, MAT.STD], w = [1, 1, 1, 0], L = 6, W = 1.22; for (const s of [-1, 1]) { const g = []; for (let i = 0; i <= 40; i++) { const x = s * (W - (i % 4 < 2 ? 0 : .06)), z = -L + i * L / 20; g.push([[x, .1, z], [x, 2.5, z]]); } for (let i = 0; i < 40; i++) m.quad(g[i][0], g[i + 1][0], g[i + 1][1], g[i][1], w, t); for (const x of [-1, 1]) m.box(x * W * .97, 0, s * L * .99, .16, 2.6, .16, [.7, .7, .7, 0], t); m.quad([-W, .1, s * L], [W, .1, s * L], [W, 2.5, s * L], [-W, 2.5, s * L], [.85, .85, .85, 0], t); for (const x of [-.7, -.25, .25, .7]) m.box(x, .15, s * (L + .03), .05, 2.3, .06, [.45, .45, .45, 0], t); }
    m.box(0, 2.48, 0, W * 2, .1, L * 2, [.8, .8, .8, 0], t); m.box(0, 0, 0, W * 2, .12, L * 2, [.3, .3, .3, 0], t); return m;
  },
  crane() { // козловой кран, стрела в сторону -X (к воде)
    const m = new Mesh(), c = [.62, .20, .03, 0], t = [.55, .3, MAT.STD], d = [.12, .12, .13, 0]; for (const x of [-9, 9]) for (const z of [-8, 8]) { m.box(x, 0, z, 1.3, 36, 1.3, c, t, .8, .8); m.box(x, 0, z, 2.2, 1.6, 3.2, d, t); } for (const z of [-8, 8]) { m.box(0, 13, z, 18, 1.1, 1, c, t); m.box(0, 35, z, 19, 1.4, 1.2, c, t); } for (const x of [-9, 9]) { m.box(x, 13, 0, 1, 1, 16, c, t); m.box(x, 35, 0, 1.2, 1.4, 17, c, t); }
    for (const z of [-2.4, 2.4]) m.box(-17, 36.4, z, 78, 1.5, .8, c, t); for (let i = 0; i < 16; i++) m.box(-53 + i * 4.8, 36.6, 0, .4, .5, 5, c, t); for (const s of [-1, 1]) m.box(s * 3, 36, 0, .8, 17, .8, c, t, .6, .6); for (const q of [-1, 1]) for (let k = 0; k < 14; k++) m.box(q * (4 + k * (q < 0 ? 3.1 : 1.1)), 52 - k * 1.1, 0, .9, .16, .16, d, t); m.box(-22, 33, 0, 4, 3, 4.4, [.6, .6, .58, 0], t); m.box(-24.1, 33.7, 0, .12, 1.4, 3.4, [1, .8, .5, .5], [.3, 0, MAT.STD]); m.box(-55, 38, 0, .7, .7, .7, [1, .06, .03, 1], [.3, 0, MAT.GLOW]); m.box(0, 53, 0, .7, .7, .7, [1, .06, .03, 1], [.3, 0, MAT.GLOW]); return m;
  },
  ship() {
    const m = new Mesh(), t = [.7, .1, MAT.STD], pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24, z = -85 + u * 170, w = 13 * Math.pow(Math.min(1, (1 - u) * 4.2), .6) * M.smooth(-.12, .10, u), h = 15 + 5 * M.smooth(.8, 1, u); pts.push([[-w, h, z], [-w * .96, 4, z], [-w * .5, 0, z], [w * .5, 0, z], [w * .96, 4, z], [w, h, z]]); }
    m.grid(pts, (r, q) => q > 0 && q < 5 ? [.24, .03, .025, 0] : [.02, .035, .06, 0], t); for (let i = 0; i < 24; i++) m.quad(pts[i][0], pts[i][5], pts[i + 1][5], pts[i + 1][0], [.10, .10, .10, 0], t); const R = M.rng(6), C = [[.40, .06, .04], [.05, .16, .34], [.06, .24, .15], [.46, .25, .05], [.32, .32, .31]]; for (let z = -46; z < 58; z += 13) for (let x = -3; x <= 3; x++) { const n = 2 + (R() * 4 | 0); for (let k = 0; k < n; k++) m.box(x * 2.7, 15 + k * 2.65, z, 2.5, 2.6, 12, [...C[R() * 5 | 0], 0], t); }
    m.box(0, 15, -66, 20, 19, 12, [.62, .62, .60, 0], t); for (let k = 0; k < 5; k++) m.box(0, 17.5 + k * 3.3, -59.9, 17, 1.1, .2, [1, .78, .45, k % 2 ? .25 : .5], [.3, 0, MAT.STD]); m.box(0, 34, -69, 5, 7, 5, [.45, .06, .04, 0], t); return m;
  },
  maple(seed) { // лиственное дерево, цвет кроны задаёт оттенок
    const m = new Mesh(), R = M.rng(seed), tk = [.16, .13, .11, 0], st = [.95, 0, MAT.STD]; m.trunk = q => q.cyl(0, 0, 0, .26, .15, 3.4, 7, 'y', tk, st, false); m.trunk(m);
    for (let i = 0; i < 4; i++) { const a = i * 1.6 + R(), l = 1.8 + R(); m.tri([Math.cos(a + .5) * .12, 2.6, Math.sin(a + .5) * .12], [Math.cos(a - .5) * .12, 2.6, Math.sin(a - .5) * .12], [Math.cos(a) * l, 4.4, Math.sin(a) * l], tk, st); }
    const bl = []; for (let i = 0; i < 7; i++) { const a = i * 2.4 + R(), u = i / 6, w = (1 - u) * 1.8 + .2; bl.push([Math.cos(a) * w, 3.8 + u * 3.1 + R() * .4, Math.sin(a) * w, 1.6 - u * .5 + R() * .3]); } return crown(m, R, bl, 34, .66, [.95, .95, .95]);
  },
  house(k) { // деревенский дом: сруб или штукатурка, двускатная крыша, труба
    const m = new Mesh(), W = 4.2 + k * .6, D = 5.5 + k, H = 3.1 + (k === 1 ? 2.6 : 0), wl = [[.33, .27, .20], [.38, .34, .28], [.17, .095, .05]][k], rf = [[.30, .085, .05], [.12, .12, .135], [.20, .16, .12]][k], t = [.9, 0, MAT.STD], c = [...wl, 0], r = [...rf, 0], tr = [.55, .52, .46, 0]; m.box(0, -1.2, 0, W * 2 + .3, 1.5, D * 2 + .3, [.17, .16, .15, 0], t); m.box(0, .3, 0, W * 2, H, D * 2, c, t);
    const y = H + .3, h = 3.1, o = .7; for (const s of [-1, 1]) { m.tri([-W * s, y, D * s], [W * s, y, D * s], [0, y + h, D * s], c, t); const A = [s * (W + o), y - o * h / W, -D - o], B = [s * (W + o), y - o * h / W, D + o], C0 = [0, y + h, D + o], E = [0, y + h, -D - o]; s > 0 ? m.quad(B, A, E, C0, r, t) : m.quad(A, B, C0, E, r, t); const q = p => [p[0], p[1] - .22, p[2]]; s > 0 ? m.quad(q(A), q(B), q(C0), q(E), tr, t) : m.quad(q(B), q(A), q(E), q(C0), tr, t); s > 0 ? m.quad(q(B), q(A), A, B, tr, t) : m.quad(q(A), q(B), B, A, tr, t); }
    m.box(W * .45, y + .9, -D * .35, .9, 3.1, .9, [.26, .10, .07, 0], t); const win = (x, yy, z, ax) => { if (ax) { m.box(x, yy - .12, z, .10, 1.55, 1.35, tr, t); m.box(x * 1.004, yy, z, .12, 1.3, 1.1, [1, .72, .36, .012], [.15, 0, MAT.STD]); } else { m.box(x, yy - .12, z, 1.35, 1.55, .10, tr, t); m.box(x, yy, z * 1.004, 1.1, 1.3, .12, [1, .72, .36, .012], [.15, 0, MAT.STD]); } };
    for (let f = 0; f < (k === 1 ? 2 : 1); f++) for (const s of [-1, 1]) { for (const z of [-D * .55, 0, D * .55]) win(s * W, 1.35 + f * 2.6, z, 1); for (const x of [-W * .5, W * .5]) win(x, 1.35 + f * 2.6, s * D, 0); } m.box(0, .3, D, 1.2, 2.2, .14, [.16, .05, .03, 0], t); m.box(0, -.6, D + .8, 2, .9, 1.6, [.2, .19, .18, 0], t); m.box(0, y + .9, D + .02, .8, .8, .1, [1, .72, .36, .012], [.15, 0, MAT.STD]); return m;
  },
  church() {
    const m = new Mesh(), t = [.9, 0, MAT.STD], w = [.38, .36, .32, 0], r = [.10, .105, .12, 0], g = [1, .75, .4, .04]; m.box(0, -1, 0, 11, 9, 20, w, t); for (const s of [-1, 1]) { m.tri([-5.5 * s, 8, 10 * s], [5.5 * s, 8, 10 * s], [0, 14, 10 * s], w, t); const A = [s * 6.2, 7.3, -10.5], B = [s * 6.2, 7.3, 10.5], C0 = [0, 14.2, 10.5], E = [0, 14.2, -10.5]; s > 0 ? m.quad(B, A, E, C0, r, t) : m.quad(A, B, C0, E, r, t); for (let i = 0; i < 4; i++) m.box(s * 5.5, 2.5, -7 + i * 4.6, .12, 3.6, 1.1, g, [.2, 0, MAT.STD]); }
    m.box(0, -1, 12.5, 6, 20, 6, w, t); m.box(0, 18.8, 12.5, 6.8, .6, 6.8, r, t); for (const [x, z] of [[-3.4, 15.9], [3.4, 15.9], [3.4, 9.1], [-3.4, 9.1]].map((q, i, a) => q)) { } const Q = [[-3.3, 9.2], [3.3, 9.2], [3.3, 15.8], [-3.3, 15.8]]; for (let i = 0; i < 4; i++) { const a = Q[i], b = Q[(i + 1) % 4]; m.tri([b[0], 19.4, b[1]], [a[0], 19.4, a[1]], [0, 33, 12.5], r, t); } m.box(0, 33, 12.5, .16, 2.4, .16, [.8, .55, .15, 0], [.3, .9, MAT.STD]); m.box(0, 34.2, 12.5, 1.2, .16, .16, [.8, .55, .15, 0], [.3, .9, MAT.STD]);
    for (const [x, z, a, b] of [[0, 15.55, 1.6, .14], [0, 9.45, 1.6, .14], [3.05, 12.5, .14, 1.6], [-3.05, 12.5, .14, 1.6]]) m.box(x, 14, z, a, 3, b, [.04, .04, .05, 0], t); m.box(0, 0, 15.6, 1.9, 3.2, .16, [.15, .06, .03, 0], t); return m;
  },
  mill() { const m = new Mesh(), t = [.9, 0, MAT.STD]; m.cyl(0, -1.5, 0, 4.4, 2.8, 14.5, 12, 'y', [.38, .35, .30, 0], t, false); m.cyl(0, 13, 0, 3.2, .5, 3, 12, 'y', [.20, .07, .04, 0], t); m.box(0, 13.4, 3, .5, .5, 2.4, [.12, .08, .05, 0], t); m.box(0, 0, 4.1, 1.4, 2.4, .5, [.16, .06, .03, 0], t); for (const [y, r] of [[4, 3.85], [8.5, 3.3]]) for (const a of [.8, 2.4, 4]) m.box(Math.sin(a) * r, y, Math.cos(a) * r, .9, 1.2, .9, [1, .75, .4, .03], [.2, 0, MAT.STD]); return m; },
  sails() { const m = new Mesh(), t = [.9, 0, MAT.STD], w = [.12, .08, .05, 0], c = [.36, .32, .25, 0]; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, u = [Math.sin(a), Math.cos(a)], v = [u[1], -u[0]], P = (r, s, z) => [u[0] * r + v[0] * s, u[1] * r + v[1] * s, z], q = (r0, r1, s0, s1, z, col) => { m.quad(P(r0, s0, z), P(r0, s1, z), P(r1, s1, z), P(r1, s0, z), col, t); m.quad(P(r0, s1, z - .05), P(r0, s0, z - .05), P(r1, s0, z - .05), P(r1, s1, z - .05), col, t); }; q(0, 10.5, -.14, .14, .1, w); q(2, 10.2, .14, 1.9, .05, c); for (let i = 0; i < 6; i++) q(2 + i * 1.6, 2.12 + i * 1.6, .1, 1.95, .1, w); } m.box(0, -.4, 0, .8, .8, .5, w, t); return m; },
  bale() { const m = new Mesh(); m.cyl(0, .85, 0, .85, .85, 1.3, 12, 'x', [.46, .33, .11, 0], [.95, 0, MAT.STD]); return m; },
  fence() { const m = new Mesh(), t = [.95, 0, MAT.STD], c = [.20, .15, .10, 0]; for (const z of [-2.5, 0]) m.box(0, -.4, z, .16, 1.6, .16, c, t); for (const y of [.35, .8]) m.box(0, y, 0, .07, .16, 5, c, t); return m; },
  hangar() {
    const m = new Mesh(), t = [.75, .1, MAT.STD], w = [1, 1, 1, 0]; m.box(0, 0, 0, 22, 7.5, 38, w, t); const g = []; for (const z of [-19, 19]) g.push(Array.from({ length: 11 }, (_, i) => { const a = i / 10 * Math.PI; return [Math.cos(a) * 11, 7.5 + Math.sin(a) * 4, z]; })); m.grid(g, [.7, .7, .7, 0], t); for (const s of [-1, 1]) { for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI, b = (i + 1) / 10 * Math.PI; m.tri([0, 7.5, s * 19], [Math.cos(a) * 11, 7.5 + Math.sin(a) * 4, s * 19], [Math.cos(b) * 11, 7.5 + Math.sin(b) * 4, s * 19], w, t); } m.box(0, 0, s * 19.05, 9, 6, .12, [.22, .22, .23, 0], t); m.box(0, 6.4, s * 19.2, 1.6, .3, .4, [1, .85, .6, .9], [.3, 0, MAT.STD]); m.box(s * 11.05, 5.2, 0, .1, .9, 32, [1, .8, .5, .10], [.3, 0, MAT.STD]); } return m;
  },
  gantry(hw, i) {
    const m = new Mesh(), c = [.22, .23, .24, 0], t = [.5, .5, MAT.STD], w = hw + 2.4; m.box(w, 0, 0, .34, 7.4, .34, c, t); m.box(-w, 0, 0, .34, 7.4, .34, c, t); m.box(0, 7.1, 0, w * 2, .3, .3, c, t); m.box(0, 8.3, 0, w * 2, .16, .16, c, t);
    m.quad([-1.4, 6.2, -.3], [-9 + 1, 6.2, -.3], [-8, 9.2, -.3], [-1.4, 9.2, -.3], [1, 1, 1, .22], [.4, 0, MAT.SIGN, 1], cellUV(20 + i)); m.box(-4.7, 6.1, -.1, 6.8, 3.2, .16, c, t); return m;
  },
  rock(seed) {
    const m = new Mesh(), pts = []; for (let a = 0; a <= 6; a++) { const row = [], t = a / 6 * Math.PI; for (let b = 0; b <= 9; b++) { const q = b / 9 * 6.283, w = .75 + .5 * M.hash2(a + seed * 9, b % 9 + seed); row.push([Math.sin(t) * Math.cos(q) * w * 1.2, Math.cos(t) * w * .8 + .2, Math.sin(t) * Math.sin(q) * w]); } pts.push(row); }
    m.grid(pts, [.17, .155, .14, 0], [.95, 0, MAT.STD]); return m;
  },
  sign(i, w, h, legs) { // щит лицом к -Z
    const m = new Mesh(), c = [.09, .09, .1, 0]; const y = legs; m.quad([w / 2, y, -.12], [-w / 2, y, -.12], [-w / 2, y + h, -.12], [w / 2, y + h, -.12], [1, 1, 1, 1], [.4, 0, MAT.SIGN, 1], cellUV(i)); 
    m.box(0, y - .1, .02, w + .2, h + .2, .24, c, [.6, .3, MAT.STD]); if (legs > 0) for (const s of [-1, 1]) m.box(s * w * .3, 0, .05, .22, legs, .22, c, [.6, .3, MAT.STD]); return m;
  },
  gate(hw) {
    const m = new Mesh(), c = [.07, .07, .08, 0], t = [.5, .4, MAT.STD], w = hw + 2.6; for (const s of [-1, 1]) { m.box(s * w, 0, 0, .9, 8.2, .9, c, t); m.box(s * w, 0, -.5, .16, 8, .06, [1, .16, .08, .7], [.4, 0, MAT.STD]); }
    m.box(0, 7, 0, w * 2, 1.9, .7, c, t); for (let i = -1; i <= 1; i++) m.quad([i * 6 + 3, 7.1, -.4], [i * 6 - 3, 7.1, -.4], [i * 6 - 3, 8.8, -.4], [i * 6 + 3, 8.8, -.4], [1, 1, 1, .9], [.4, 0, MAT.SIGN, 1], cellUV(17)); return m;
  },
};

class World {
  constructor(R, def) {
    this.R = R; this.track = new Track(def); this.def = def; this.key = def.key; this.env = def.env; this.chunks = []; this.inst = []; this.lampPos = []; this.rnd = M.rng(def.seed);
    this.buildRoad(); this.buildTerrain(); this.buildProps(); this.buildMovers();
    this.idArr = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0]);
  }
  free() { for (const c of this.chunks) this.R.free(c); for (const b of this.inst) { this.R.free(b.mesh); if (b.far) this.R.free(b.far); } for (const v of this.mov) this.R.free(v.g); }
  addChunk(m, shadow) { if (!m.i.length) return; const g = this.R.mesh(m); g.shadow = shadow; this.chunks.push(g); }
  buildRoad() {
    const T = this.track, N = T.N, E = T.edge, X = [-E, -T.hw, -T.hw * .5, 0, T.hw * .5, T.hw, E], city = this.def.kind === 'city' || this.def.kind === 'port', C = 14;
    const P = (i, d, dy = 0) => { i = (i + N) % N; return [T.x[i] - T.tz[i] * d, T.y[i] - d * T.bank[i] + dy, T.z[i] + T.tx[i] * d]; };
    for (let c = 0; c < N; c += C) {
      const m = new Mesh(), w = new Mesh(), n = Math.min(C, N - c), rows = [], sL = [], sR = [];
      for (let k = 0; k <= n; k++) { const i = c + k; rows.push(X.map(d => P(i, d))); sL.push([P(i, -E - 16, -2.6), P(i, -E - 5, -.55), P(i, -E, -.02)]); sR.push([P(i, E, -.02), P(i, E + 5, -.55), P(i, E + 16, -2.6)]); }
      const curv = Math.max(...Array.from({ length: n + 1 }, (_, k) => Math.abs(T.k[(c + k) % N]))) > .009 ? 1 : 0;
      m.grid(rows, [1, 1, 1, 0], [.9, 0, MAT.ROAD, curv], (r, k) => [X[k], (c + r) * T.ds]);
      for (const s of [sL, sR]) m.grid(s, [city ? 1 : 0, 0, 0, 0], city ? [.9, 0, MAT.TERRAIN] : [.95, 0, MAT.TERRAIN]);
      this.addChunk(m, false);
      // Ограждения
      for (const s of [-1, 1]) {
        const tun = i => T.inTunnel(((i + N) % N) * T.ds);
        if (city || this.def.kind === 'coast') {
          const pr = [[0, 0], [.12, .28], [.2, .92], [.42, .92], [.5, 0]], g = []; for (let k = 0; k <= n; k++) g.push(pr.map(q => P(c + k, s * (E + q[0]), q[1])));
          w.grid(g, (r, q) => q > 1 && q < 4 ? [.30, .29, .28, 0] : [.19, .185, .18, 0], [.85, 0, MAT.STD]);
          for (let k = 0; k < n; k++) if ((c + k) % 2 === 0) { const a = P(c + k, s * (E + .13), .5), b = P(c + k + .0, s * (E + .13), .72), a2 = P(c + k + 1, s * (E + .13), .5), t = .12; const L = q => [M.lerp(a[0], a2[0], q), M.lerp(a[1], a2[1], q), M.lerp(a[2], a2[2], q)], x = L(0), y = L(t); w.quad(x, y, [y[0], y[1] + .16, y[2]], [x[0], x[1] + .16, x[2]], s > 0 ? [1, .25, .08, .10] : [1, 1, .9, .10], [.3, 0, MAT.STD, 1]); }
        } else {
          const pr = [[0, .42], [.07, .5], [0, .58], [.07, .66], [0, .76]], g = []; for (let k = 0; k <= n; k++) g.push(pr.map(q => P(c + k, s * (E + q[0]), q[1])));
          w.grid(g, [.42, .43, .45, 0], [.45, .55, MAT.STD]); for (let k = 0; k < n; k++) { const p = P(c + k, s * (E + .16)); w.box(p[0], p[1] - .3, p[2], .12, 1.05, .12, [.25, .25, .26, 0], [.6, .4, MAT.STD]); }
        }
        // Тоннель: стена, свод и световая полоса
        for (let k = 0; k < n; k++) if (tun(c + k)) {
          const H = 6.4, ar = [[E + .5, 0], [E + .5, 4.2], [E - .6, 5.5], [E * .62, H], [0, H + .25]], g = []; for (const j of [c + k, c + k + 1]) g.push(ar.map(q => P(j, s * q[0], q[1])));
          w.grid(g, (r, q) => q < 2 ? [.33, .30, .25, 0] : [.16, .15, .14, 0], [.55, 0, MAT.STD]);
          const o = []; for (const j of [c + k, c + k + 1]) o.push([P(j, s * (E + 1.4), 0), P(j, s * (E + 1.4), 6.2), P(j, 0, 7.4)]); w.grid(o, [.15, .145, .14, 0], [.9, 0, MAT.STD]);
          const a = P(c + k, s * E * .6, H - .1), b = P(c + k + 1, s * E * .6, H - .1), q = .55, u = [M.lerp(a[0], b[0], q), M.lerp(a[1], b[1], q), M.lerp(a[2], b[2], q)], d = .22 * s, i = (c + k) % N;
          w.quad(a, u, [u[0] + T.tz[i] * d, u[1], u[2] - T.tx[i] * d], [a[0] + T.tz[i] * d, a[1], a[2] - T.tx[i] * d], [1, .82, .5, 1], [.5, 0, MAT.STD]);
        }
      }
      this.addChunk(w, true);
    }
    // шевроны на крутых поворотах
    this.chev = []; for (let i = 0; i < N; i += 3) { const k = T.k[i]; if (Math.abs(k) > .0085 && !T.inTunnel(i * T.ds)) this.chev.push([i, k > 0 ? -1 : 1]); }
  }
  baseH(x, z) {
    const K = this.def.kind, n = M.fbm(x * .004 + 9, z * .004 + 3, 4);
    if (K === 'city') return 1 + n * 3; if (K === 'port') return M.lerp(2.6, -9, M.smooth(60, 110, Math.max(-60 - x, z - 440))); if (K === 'lava') { const r = 1 - Math.abs(2 * M.fbm(x * .0036 + 7, z * .0036 + 2, 4) - 1); return -6 + r * r * 62 + n * 26 + 90 * M.smooth(700, 1600, Math.hypot(x - 500, z - 150)) * r; } if (K === 'desert') return 6 + n * 34 + 26 * M.smooth(.52, .60, M.fbm(x * .0032 + 40, z * .0032, 3)); if (K === 'snow') { const r = 1 - Math.abs(2 * M.fbm(x * .0024 + 3, z * .0024 + 1, 4) - 1); return 2 + r * r * 95 + n * 24 + 190 * M.smooth(700, 1700, Math.hypot(x - 520, z - 120)) * r; }
    if (K === 'vale') { const D = Math.hypot(x - 520, z - 140), l = Math.exp(-(((x - 300) / 190) ** 2 + ((z - 110) / 200) ** 2) * 1.3); return 8 + n * 52 - l * 48 + 210 * M.smooth(620, 1700, D) * (.35 + n); }
    if (K === 'coast') { const sea = M.smooth(-60, 40, x + 25 * Math.sin(z * .006) + Math.max(0, -z - 330) * -1.3); return M.lerp(-14, 5 + n * 26 + 75 * M.smooth(500, 1500, x + z * .6) * n * 1.7 + 120 * M.smooth(900, 1700, z + x * .2) * n, sea); }
    const r = 1 - Math.abs(2 * M.fbm(x * .0021 + 5, z * .0021 + 8, 5) - 1); return -10 + r * r * 235 + n * 30 + 160 * M.smooth(650, 1700, Math.hypot(x - 580, z - 260)) * r;
  }
  groundH(x, z) { // высота из сетки рельефа
    const g = this.ter, u = M.clamp((x - g.x0) / g.st, 0, g.nx - 1.001), v = M.clamp((z - g.z0) / g.st, 0, g.nz - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, H = g.h, n = g.nx;
    return M.lerp(M.lerp(H[j * n + i], H[j * n + i + 1], a), M.lerp(H[(j + 1) * n + i], H[(j + 1) * n + i + 1], a), b);
  }
  buildTerrain() {
    const T = this.track; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < T.N; i++) { x0 = Math.min(x0, T.x[i]); x1 = Math.max(x1, T.x[i]); z0 = Math.min(z0, T.z[i]); z1 = Math.max(z1, T.z[i]); }
    const pad = this.def.kind === 'city' ? 500 : 900, st = 12; x0 -= pad; z0 -= pad; const nx = Math.ceil((x1 + pad - x0) / st) + 1, nz = Math.ceil((z1 + pad - z0) / st) + 1, h = new Float32Array(nx * nz);
    this.bounds = [x0 + pad, z0 + pad, x1, z1];
    const bl = this.def.kind === 'mount' ? 95 : 60;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = x0 + i * st, z = z0 + j * st; let b = 1e18, bi = 0; for (let k = 0; k < T.N; k += 2) { const a = x - T.x[k], c = z - T.z[k], q = a * a + c * c; if (q < b) { b = q; bi = k; } }
      const d = Math.sqrt(b), w = M.smooth(T.edge + 12, T.edge + 12 + bl, d); h[j * nx + i] = M.lerp(T.y[bi] - 1.9, this.baseH(x, z), w);
    }
    this.ter = { x0, z0, st, nx, nz, h };
    const B = 22; for (let J = 0; J < nz - 1; J += B) for (let I = 0; I < nx - 1; I += B) {
      const m = new Mesh(), rows = []; for (let j = J; j <= Math.min(J + B, nz - 1); j++) { const r = []; for (let i = I; i <= Math.min(I + B, nx - 1); i++) r.push([x0 + i * st, h[j * nx + i], z0 + j * st]); rows.push(r); }
      m.grid(rows, [this.def.kind === 'city' || this.def.kind === 'port' ? 1 : 0, 0, 0, 0], [.95, 0, MAT.TERRAIN]); this.addChunk(m, false);
    }
    if (this.def.kind === 'coast' || this.def.kind === 'port') { const m = new Mesh(), S = 3600; m.quad([-S, 0, -S], [S, 0, -S], [S, 0, S], [-S, 0, S], [0, .05, .06, 0], [.1, 0, MAT.WATER]); this.addChunk(m, false); }
    if (this.def.kind === 'vale') { const m = new Mesh(), y = 11.5; m.quad([-60, y, -260], [640, y, -260], [640, y, 440], [-60, y, 440], [0, .05, .06, 0], [.1, 0, MAT.WATER]); this.addChunk(m, false); }
    if (this.def.kind === 'lava') { const m = new Mesh(), S = 2600, y = 11; m.quad([-S, y, -S], [S, y, -S], [S, y, S], [-S, y, S], [1, 0, 0, 0], [.8, 0, MAT.WATER]); this.addChunk(m, false); this.neon = []; for (let i = 0; i < T.N; i += 9) for (const s of [-1, 1]) { const p = T.pos(i * T.ds, s * (T.edge + 13)), q = T.pos(i * T.ds, s * (T.edge + 34)); if (this.groundH(q.x, q.z) < 12 && !T.inTunnel(i * T.ds)) this.neon.push({ x: p.x, y: p.y + 2, z: p.z, c: [1.3, .34, .05] }); } }
  }
  batch(mesh, maxD, shadow) { const g = this.R.mesh(mesh), b = { mesh: g, arr: [], rad: g.radius + Math.hypot(...g.center), maxD, shadow, far: mesh.far ? this.R.mesh(mesh.far) : null }; this.inst.push(b); return b; }
  put(b, m, tint = [1, 1, 1], par = [0, 0, 0, 0], rs = 1) { b.arr.push({ m, d: [...m, tint[0], tint[1], tint[2], 1, ...par], x: m[12], y: m[13], z: m[14], r: b.rad * rs }); }
  buildProps() {
    const T = this.track, K = this.def.kind, R = this.rnd, N = T.N, hOf = (tx, tz) => Math.atan2(tx, tz);
    // Фонари
    if (this.env.lamp > 0) { const L = this.batch(Props.lamp(), 900, false), n = Math.round(T.len / T.lampStep); for (let i = 0; i < n; i++) { const s = i * T.lampStep; if (T.inTunnel(s)) continue; const side = i % 2 ? 1 : -1, q = T.pos(s, side * (T.edge + .9)), g = T.pos(s, side * (T.hw - 1.6)); const h = q.h + (side > 0 ? 0 : Math.PI); this.put(L, M.trs(q.x, q.y - .2, q.z, h), this.env.lampC.map(c => c * 1.3)); this.lampPos.push({ x: g.x, y: g.y + 7.7, z: g.z, s }); } }
    { const G = this.batch(Props.gate(T.hw), 900, true), q = T.pos(0, 0); this.put(G, M.trs(q.x, q.y - .1, q.z, q.h)); }
    { const C = this.batch(Props.sign(16, 3, 1.4, .9), 420, false); for (const [i, s] of this.chev) { const p = T.pos(i * T.ds, s * (T.edge + 1.3)); this.put(C, M.trs(p.x, p.y, p.z, p.h + s * .5)); } }
    // Здания. Проверяем углы, чтобы не перекрыть дорогу
    if (K === 'city') { this.rail = []; for (const f of [.13, .56, .83]) { const s = f * T.len; if (T.inTunnel(s)) continue; const q = T.pos(s, 0); this.rail.push({ x: q.x, y: q.y + 11.5, z: q.z, h: q.h + Math.PI / 2 }); } }
    const placed = []; const free = (x, z, r, gap) => { if (T.minDist(x, z) < T.edge + gap + r) return false; if (this.rail) for (const l of this.rail) if (Math.abs((x - l.x) * Math.cos(l.h) - (z - l.z) * Math.sin(l.h)) < r + 2.6 && Math.abs((x - l.x) * Math.sin(l.h) + (z - l.z) * Math.cos(l.h)) < 425 + r) return false; for (const p of placed) if (Math.abs(p[0] - x) < 60 && Math.hypot(p[0] - x, p[1] - z) < (p[2] + r) * .82) return false; return true; };
    const wallN = [[.10, .10, .115], [.13, .11, .10], [.07, .08, .10], [.15, .135, .12], [.06, .06, .07]], wallS = [[.55, .47, .40], [.62, .55, .50], [.50, .36, .28], [.42, .44, .47], [.60, .42, .32]];
    if (K === 'city' || K === 'coast') {
      const B = this.batch(Props.cube(), 2600, true), roof = this.batch(Props.slab(), 700, false), sg = SIGNS.map((_, i) => this.batch(Props.sign(i, 9, 4.5, 0), 900, false));
      const rowsN = K === 'city' ? 5 : 2;
      for (let row = 0; row < rowsN; row++) for (const side of [-1, 1]) for (let i = 0; i < N; i += 2) {
        const near = row === 0; if (K === 'coast' && (R() < .45)) continue; const w = near ? 14 + R() * 12 : 20 + R() * 18, d = near ? 13 + R() * 8 : 20 + R() * 16;
        const off = T.edge + (K === 'city' ? 5 : 16) + d / 2 + row * (K === 'city' ? 34 : 40), p = T.pos(i * T.ds, side * off), r = Math.hypot(w, d) / 2;
        if (!free(p.x, p.z, r * .86, K === 'city' ? 2.5 : 8)) continue; const gy = this.groundH(p.x, p.z); if (K === 'coast' && this.baseH(p.x, p.z) < 2) continue;
        let H = K === 'city' ? (near ? 12 + R() * 26 : 22 + R() * R() * 120 + row * 7) : 7 + R() * R() * 34; const tint = (K === 'city' ? wallN : wallS)[R() * 5 | 0], seed = R(); placed.push([p.x, p.z, r]);
        this.put(B, M.trs(p.x, gy - 3, p.z, p.h, w, H + 3, d), tint, [seed, 0, 0, 0], Math.max(w, H, d));
        if (H > 40 && R() < .75) { const h2 = H * (.25 + R() * .35), k = .55 + R() * .2; this.put(B, M.trs(p.x, gy + H, p.z, p.h, w * k, h2, d * k), tint, [seed, 0, 0, 0], Math.max(w, h2)); H += h2; }
        else { this.put(roof, M.trs(p.x, gy + H, p.z, p.h, w * .3, 2.2, d * .35), [.12, .12, .13], [0, 0, 0, 0], w); }
        if (near && K === 'city' && R() < .45) { // вертикальный неон на углу
          const c = [[1, .12, .30], [.10, .75, 1], [1, .55, .08], [.45, 1, .25], [.75, .22, 1]][R() * 5 | 0], vh = Math.min(H * .7, 8 + R() * 12), q = T.pos(i * T.ds + w * .42, side * (off - d / 2 - .7)); this.put(this.vneon || (this.vneon = this.batch(Props.vneon(), 700, false)), M.trs(q.x, gy + 5, q.z, p.h, 1, vh / 10, 1), c, [0, 0, 0, 0], vh / 6); (this.neon = this.neon || []).push({ x: q.x, y: gy + 5 + vh * .4, z: q.z, c }); }
        if (near && R() < (K === 'city' ? .5 : .14)) { const k = R() * SIGNS.length | 0, f = side * (off - d / 2 - .25), y = 4.6 + R() * Math.max(0, H - 13) * .6, q = T.pos(i * T.ds, f); this.put(sg[k], M.trs(q.x, gy + y, q.z, p.h + (side > 0 ? Math.PI / 2 : -Math.PI / 2) + Math.PI, Math.min(1, w / 12)), [1, 1, 1]); this.neon = this.neon || []; this.neon.push({ x: q.x, y: gy + y + 2, z: q.z, c: M.lin(parseInt((SIGNS[k][1] === '#1c2b00' || SIGNS[k][1] === '#0b0b0b' ? SIGNS[k][2] : SIGNS[k][1]).slice(1), 16)) }); }
      }
    }
    // Припаркованные машины и прохожие на тротуарах
    if (K === 'city' || K === 'coast') {
      const pc = TRAFFIC.slice(0, 2).map(c => [c, this.batch(modelCar(c, 2), 340, true), this.batch(modelWheel(1, 1), 200, false)]), pp = [1, 2, 3].map(s => this.batch(buildPerson(s), 170, true)), rain = this.env.rain, PC = [[.35, .36, .38], [.04, .045, .055], [.28, .05, .04], [.05, .12, .22], [.5, .48, .42], [.10, .16, .10]], CC = [[.55, .10, .06], [.08, .18, .42], [.6, .5, .1], [.5, .5, .48], [.05, .05, .06], [.10, .35, .22], [.42, .12, .35]];
      const ok = (x, z, r) => T.minDist(x, z) > T.edge + r && !placed.some(q => Math.abs(q[0] - x) < 40 && Math.hypot(q[0] - x, q[1] - z) < q[2] * .82 + r * .4);
      for (let i = 8; i < N; i += 3) for (const sd of [-1, 1]) { const s = i * T.ds; if (T.inTunnel(s) || T.inTunnel(s + 12) || R() < .55) continue; const p = T.pos(s, sd * (T.edge + 2.6)), y = T.at(s).y - .32; if (!ok(p.x, p.z, 1.9)) continue; const [c, b, w] = pc[R() * 2 | 0], h = p.h + (R() < .5 ? 0 : Math.PI); this.put(b, M.trs(p.x, y, p.z, h), PC[R() * PC.length | 0], [0, 0, 0, 0]); const f = [Math.sin(h), Math.cos(h)]; for (const zw of [c.wf, c.wb]) for (const g of [-1, 1]) { const o = g * (c.W - c.ww * .5), m = M.trs(p.x + f[0] * zw + f[1] * o, y + c.wr, p.z + f[1] * zw - f[0] * o, h, 1); for (let q = 0; q < 3; q++) { m[q] *= c.ww * g; m[4 + q] *= c.wr * g; m[8 + q] *= c.wr; } this.put(w, m); } }
      for (let i = 0; i < 520; i++) { const s = R() * T.len, p = T.pos(s, (R() < .5 ? -1 : 1) * (T.edge + 1.3 + R() * 2.6)); if (T.inTunnel(s) || !ok(p.x, p.z, .9)) continue; const g = R(), h = p.h + (R() < .5 ? 0 : Math.PI) + (R() - .5) * .6, k = rain ? (R() < .75 ? R() < .5 ? 0 : 2 : 1) : 1; this.put(pp[k], M.trs(p.x, T.at(s).y - .30, p.z, h, .95 + g * .12), CC[R() * CC.length | 0]); }
    }
    // Рекламные щиты
    const bb = [2, 6, 10, 12, 15, 9].map(i => this.batch(Props.sign(i, 11, 5.5, 5), 1100, true));
    for (let i = 20; i < N; i += K === 'mount' || K === 'snow' ? 97 : 61) { const s = i % 2 ? 1 : -1, p = T.pos(i * T.ds, s * (T.edge + (K === 'city' ? 3.4 : 9))); if (T.minDist(p.x, p.z) < T.edge + 2.6 || T.inTunnel(i * T.ds) || placed.some(q => Math.hypot(q[0] - p.x, q[1] - p.z) < q[2] + 1)) continue; this.put(bb[R() * bb.length | 0], M.trs(p.x, this.groundH(p.x, p.z) - .5, p.z, p.h - s * .35)); }
    // Растения
    const veg = K === 'coast' ? [Props.palm(), Props.tree(3), Props.tree(9)] : K === 'mount' || K === 'snow' ? [Props.pine(2), Props.pine(7), Props.tree(4)] : K === 'desert' ? [Props.cactus(1), Props.cactus(4)] : [Props.tree(3), Props.tree(8)], vb = veg.map(m => this.batch(m, K === 'mount' || K === 'snow' ? 620 : 520, true));
    const plant = (b, x, z, s) => { const y = this.groundH(x, z), q = .8 + R() * .4; this.put(vb[b], M.trs(x, y - .3, z, R() * 6.28, s), K === 'snow' ? [q * 5.5, q * 3.4, q * 7.5] : [q, q * (.9 + R() * .2), q], [0, 0, 0, 0], s); };
    if (K === 'coast') for (let i = 0; i < N; i += 4) for (const s of [-1, 1]) { const p = T.pos(i * T.ds, s * (T.edge + 4.5)); if (T.minDist(p.x, p.z) > T.edge + 3.5 && !placed.some(q => Math.hypot(q[0] - p.x, q[1] - p.z) < q[2])) plant(0, p.x, p.z, .85 + R() * .45); }
    if (K === 'city') for (let i = 0; i < N; i += 5) for (const s of [-1, 1]) { const p = T.pos(i * T.ds, s * (T.edge + 3)); if (T.minDist(p.x, p.z) > T.edge + 2.4 && !T.inTunnel(i * T.ds) && !placed.some(q => Math.hypot(q[0] - p.x, q[1] - p.z) < q[2] * .9)) plant(R() * 2 | 0, p.x, p.z, .7 + R() * .3); }
    const cnt = K === 'mount' ? 5200 : K === 'snow' ? 4200 : K === 'desert' ? 700 : K === 'coast' ? 900 : 0; for (let i = 0; i < cnt; i++) {
      const s = R() * T.len, d = (R() < .5 ? -1 : 1) * (T.edge + 5 + R() * R() * 170), p = T.pos(s, d); if (T.minDist(p.x, p.z) < T.edge + 5) continue; const y = this.groundH(p.x, p.z); if (y < 3 || (K === 'mount' && y > 178 + R() * 30)) continue;
      const sl = Math.abs(this.groundH(p.x + 6, p.z) - y) + Math.abs(this.groundH(p.x, p.z + 6) - y); if (sl > 9 || placed.some(q => Math.abs(q[0] - p.x) < 30 && Math.hypot(q[0] - p.x, q[1] - p.z) < q[2])) continue;
      plant(K === 'desert' || K === 'snow' ? R() * 2 | 0 : K === 'mount' ? (R() < .93 ? R() * 2 | 0 : 2) : 1 + (R() * 2 | 0), p.x, p.z, (K === 'mount' || K === 'snow' ? .8 : .7) + R() * .9);
    }
    if (K === 'lava') this.buildLava(placed); if (K === 'vale') this.buildVale(placed, free);
    if (K !== 'city' && K !== 'port') { const rb = [1, 2].map(s => this.batch(Props.rock(s), 420, true)); for (let i = 0; i < 380; i++) { const p = T.pos(R() * T.len, (R() < .5 ? -1 : 1) * (T.edge + 3.5 + R() * 50)); if (T.minDist(p.x, p.z) < T.edge + 3) continue; const s = .4 + R() * R() * 3; this.put(rb[i % 2], M.trs(p.x, this.groundH(p.x, p.z) - .1, p.z, R() * 6, s), K === 'lava' ? [.32, .28, .30] : K === 'desert' ? [2, 1.15, .75] : K === 'snow' ? [1.2, 1.4, 1.8] : [1, 1, 1], [0, 0, 0, 0], s); } }
    if (K === 'port') this.buildPort(placed, free);
    if (K !== 'city' && K !== 'port' && K !== 'lava') { // трава и кусты у дороги
      const gc = { coast: [.10, .105, .035], mount: [.07, .115, .03], desert: [.26, .19, .09], snow: [.30, .27, .20], vale: [.21, .15, .04] }[K], bc = { coast: [.045, .075, .025], mount: [.035, .065, .022], desert: [.13, .12, .055], snow: [.40, .45, .52], vale: [.20, .075, .02] }[K];
      const tb = [3, 8].map(s => this.batch(Props.tuft(s, gc), 95, false)), bs = [2, 6].map(s => this.batch(Props.bush(s, bc), 300, true)), n = { coast: 3600, mount: 5200, desert: 1500, snow: 1300, vale: 4600 }[K];
      for (let i = 0; i < n; i++) { const s = R() * T.len, p = T.pos(s, (R() < .5 ? -1 : 1) * (T.edge + 1.6 + R() * R() * 26)); if (T.inTunnel(s) || T.minDist(p.x, p.z) < T.edge + 1.2) continue; const d = Math.abs(T.project(p.x, p.z).d), y = d < T.edge + 14 ? T.at(s).y - .15 - (d - T.edge) * .16 : this.groundH(p.x, p.z); if (y < 1) continue; const q = .75 + R() * .5, z = .8 + R() * .9; this.put(tb[i % 2], M.trs(p.x, Math.max(y, this.groundH(p.x, p.z)) - .06, p.z, R() * 6.28, z), [q, q, q], [0, 0, 0, 0], z); }
      for (let i = 0; i < 420; i++) { const s = R() * T.len, p = T.pos(s, (R() < .5 ? -1 : 1) * (T.edge + 4 + R() * 40)); if (T.minDist(p.x, p.z) < T.edge + 3.5) continue; const y = this.groundH(p.x, p.z); if (y < 2.5) continue; const z = .7 + R() * 1.1, q = .8 + R() * .4; this.put(bs[i % 2], M.trs(p.x, y - .1, p.z, R() * 6.28, z), [q, q, q], [0, 0, 0, 0], z); } }
    if (K === 'desert') { const mb = [1, 2, 3].map(s => this.batch(Props.mesa(s), 3200, true)); for (let i = 0, n = 0; i < 900 && n < 46; i++) { const s = R() * T.len, p = T.pos(s, (R() < .5 ? -1 : 1) * (90 + R() * 620)), w = 24 + R() * 75; if (T.minDist(p.x, p.z) < w * 1.75 + T.edge + 6 || placed.some(q => Math.hypot(q[0] - p.x, q[1] - p.z) < (q[2] + w) * 1.1)) continue; n++; placed.push([p.x, p.z, w]); const h = 28 + R() * 85; this.put(mb[n % 3], M.trs(p.x, this.groundH(p.x, p.z) - 6, p.z, R() * 6, w, h, w), [1, 1, 1], [0, 0, 0, 0], Math.max(w, h)); } }
    { const st = this.batch(Props.stand(), 500, true); for (const [s, d] of [[-34, 1], [-4, -1], [26, 1]]) { const q = T.pos(s, d * (T.edge + 3.2)); if (placed.some(p => Math.hypot(p[0] - q.x, p[1] - q.z) < p[2] + 6) && K !== 'mount' && K !== 'snow') continue; this.put(st, M.trs(q.x, q.y - .5, q.z, q.h + (d > 0 ? 0 : Math.PI)), [1, 1, 1]); } }
    { const g = this.batch(Props.gantry(T.hw, { coast: 0, city: 1, desert: 3 }[K] ?? 2), 800, true); for (const f of [.17, .42, .66, .88]) { const s = f * T.len; if (T.inTunnel(s) || T.inTunnel(s + 20) || T.inTunnel(s - 20)) continue; const q = T.pos(s, 0); this.put(g, M.trs(q.x, q.y - .2, q.z, q.h)); } }
    for (const b of this.inst) { b.data = new Float32Array(b.arr.length * 24); b.sdata = new Float32Array(b.shadow ? b.arr.length * 24 : 0); for (const a of b.arr) a.d = new Float32Array(a.d); }
  }
  // Деревня, мельницы, стога и клёны
  buildVale(placed, free) {
    const T = this.track, R = this.rnd, hs = [0, 1, 2].map(k => this.batch(Props.house(k), 1100, true)), warm = [[1, 1, 1], [1.05, .95, .85], [.9, .95, 1], [1, .9, .75]], H = (x, z) => this.groundH(x, z);
    const V = this.village = [.06, .40, .74]; const ch = this.batch(Props.church(), 1800, true); { const f = [.105, .43]; for (const u of f) for (const sd of [1, -1]) { const p = T.pos(u * T.len, sd * (T.edge + 24)); if (!free(p.x, p.z, 13, 4) || H(p.x, p.z) < 13) continue; placed.push([p.x, p.z, 16]); this.put(ch, M.trs(p.x, H(p.x, p.z), p.z, p.h + (sd > 0 ? Math.PI / 2 : -Math.PI / 2)), [1, 1, 1]); break; } }
    for (const v of V) for (let i = 0; i < 90; i++) { const s = (v + (R() - .5) * .10) * T.len, sd = R() < .5 ? -1 : 1, row = R() * 3 | 0, k = R() * 3 | 0, p = T.pos(s, sd * (T.edge + 13 + row * 19 + R() * 4)), y = H(p.x, p.z); if (y < 13.5 || !free(p.x, p.z, 7.5, 2)) continue; placed.push([p.x, p.z, 8.5]); this.put(hs[k], M.trs(p.x, y + .1, p.z, p.h + (sd > 0 ? -Math.PI / 2 : Math.PI / 2) + (R() - .5) * .3), warm[R() * 4 | 0]); }
    this.mills = []; const ml = this.batch(Props.mill(), 1800, true); for (let i = 0; i < 200 && this.mills.length < 7; i++) { const p = T.pos(R() * T.len, (R() < .5 ? -1 : 1) * (T.edge + 30 + R() * 60)), y = H(p.x, p.z); if (y < 15 || !free(p.x, p.z, 10, 6) || this.mills.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 170)) continue; placed.push([p.x, p.z, 11]); const h = p.h + R() * 6.28; this.put(ml, M.trs(p.x, y, p.z, h), [1, 1, 1]); this.mills.push({ x: p.x + Math.sin(h) * 4.3, y: y + 13.65, z: p.z + Math.cos(h) * 4.3, h, v: .5 + R() * .35 }); }
    const tr = [1, 4, 9].map(s => this.batch(Props.maple(s), 760, true)), col = [[.50, .13, .014], [.40, .032, .012], [.50, .25, .020], [.50, .18, .016], [.13, .13, .028]], near = (x, z, r) => placed.some(q => Math.abs(q[0] - x) < 30 && Math.hypot(q[0] - x, q[1] - z) < q[2] + r), tree = (x, z, s) => { const y = H(x, z); if (y < 12.4) return; const c = col[M.fbm(x * .011, z * .011, 2) * 4 + R() * 2.2 | 0] || col[0], q = .8 + R() * .4; this.put(tr[R() * 3 | 0], M.trs(x, y - .3, z, R() * 6.28, s, s * (.9 + R() * .3), s), c.map(v => v * q), [0, 0, 0, 0], s * 1.2); };
    for (const [a, b] of [[.15, .23], [.50, .57], [.80, .90]]) for (let s = a * T.len; s < b * T.len; s += 7) for (const sd of [-1, 1]) { const p = T.pos(s + R() * 3, sd * (T.edge + 3.6 + R() * 1.5)); if (T.minDist(p.x, p.z) > T.edge + 3 && !near(p.x, p.z, 1)) tree(p.x, p.z, 1.45 + R() * .4); } // аллеи
    for (let i = 0; i < 3400; i++) { const p = T.pos(R() * T.len, (R() < .5 ? -1 : 1) * (T.edge + 6 + R() * R() * 190)); if (T.minDist(p.x, p.z) < T.edge + 5 || M.fbm(p.x * .009 + 3, p.z * .009, 2) < .44 || near(p.x, p.z, 1.5)) continue; tree(p.x, p.z, .8 + R() * .9); }
    const bl = this.batch(Props.bale(), 420, true), fn = this.batch(Props.fence(), 260, true); for (let i = 0; i < 700; i++) { const p = T.pos(R() * T.len, (R() < .5 ? -1 : 1) * (T.edge + 8 + R() * 70)), y = H(p.x, p.z); if (y < 13 || T.minDist(p.x, p.z) < T.edge + 7 || M.fbm(p.x * .009 + 3, p.z * .009, 2) > .43 || near(p.x, p.z, 2)) continue; this.put(bl, M.trs(p.x, y - .1, p.z, R() * 6.28), [1, 1, 1]); }
    for (let s = 0; s < T.len; s += 5) for (const sd of [-1, 1]) { const u = s / T.len, p = T.pos(s, sd * (T.edge + 6.2)); if (Math.sin(u * 40 + sd) < .1 || T.minDist(p.x, p.z) < T.edge + 5.6 || near(p.x, p.z, 0)) continue; this.put(fn, M.trs(p.x, H(p.x, p.z) + .1, p.z, p.h), [1, 1, 1]); }
  }
  // Вулкан, базальтовые столбы, обгоревшие стволы
  buildLava(placed) {
    const T = this.track, R = this.rnd, V = this.volcano = { x: 330, z: 1080, h: 430 }; this.put(this.batch(Props.volcano(), 4200, false), M.trs(V.x, 0, V.z, 0), [1, 1, 1]);
    const bs = [1, 2].map(s => this.batch(Props.basalt(s), 900, true)), dt = [1, 2].map(s => this.batch(Props.snag(s), 420, true));
    for (let i = 0; i < 150; i++) { const p = T.pos(R() * T.len, (R() < .5 ? -1 : 1) * (T.edge + 9 + R() * 90)), s = .7 + R() * 1.5; if (T.minDist(p.x, p.z) < T.edge + 5 + 5 * s || placed.some(q => Math.hypot(q[0] - p.x, q[1] - p.z) < q[2] + 5 * s)) continue; placed.push([p.x, p.z, 5 * s]); this.put(bs[i % 2], M.trs(p.x, this.groundH(p.x, p.z) - 1.5, p.z, R() * 6.28, s), [1, 1, 1], [0, 0, 0, 0], s); }
    for (let i = 0; i < 700; i++) { const p = T.pos(R() * T.len, (R() < .5 ? -1 : 1) * (T.edge + 4 + R() * 80)), y = this.groundH(p.x, p.z); if (y < 13 || T.minDist(p.x, p.z) < T.edge + 4) continue; const s = .7 + R() * .8; this.put(dt[i % 2], M.trs(p.x, y - .3, p.z, R() * 6.28, s), [1, 1, 1], [0, 0, 0, 0], s); }
  }
  // Порт: штабеля контейнеров, козловые краны, суда у причала, склады
  buildPort(placed, free) {
    const T = this.track, R = this.rnd, cols = [[.42, .06, .04], [.05, .16, .34], [.06, .26, .16], [.50, .26, .04], [.34, .34, .33], [.30, .05, .16], [.05, .27, .32]], box = this.batch(Props.container(), 900, true);
    const stack = (x, z, h, n) => { for (let k = 0; k < n; k++) this.put(box, M.trs(x, this.groundH(x, z) + k * 2.62, z, h + (R() - .5) * .025), cols[R() * cols.length | 0]); };
    for (let i = 0; i < T.N; i += 3) for (const sd of [-1, 1]) for (let row = 0; row < 4; row++) { if (R() < .22) continue; const off = T.edge + 4.6 + row * 3.2, p = T.pos(i * T.ds, sd * off); if (T.minDist(p.x, p.z) < T.edge + 3.4 || p.x < -52 || p.z > 432) continue; if (placed.some(q => Math.hypot(q[0] - p.x, q[1] - p.z) < (q[3] || q[2]) + 4.5)) continue; const n = 1 + (R() * (row ? 5 : 3) | 0); placed.push([p.x, p.z, 3, 2]); stack(p.x, p.z, p.h, n); }
    const cr = this.batch(Props.crane(), 2200, true); for (const [x, z, h] of [[-44, 40, 0], [-44, 150, 0], [-44, -130, 0], [-44, 250, 0], [250, 428, Math.PI / 2], [330, 428, Math.PI / 2], [480, 440, Math.PI / 2]]) { if (T.minDist(x, z) < T.edge + 15) continue; this.put(cr, M.trs(x, this.groundH(x, z), z, h), [1, 1, 1]); }
    const sh = this.batch(Props.ship(), 2600, true); for (const [x, z, h] of [[-128, 90, 0], [-134, -150, Math.PI], [330, 520, Math.PI / 2]]) this.put(sh, M.trs(x, -1, z, h), [1, 1, 1]);
    const hg = this.batch(Props.hangar(), 1200, true); for (let i = 0; i < 260; i++) { const s = R() * T.len, p = T.pos(s, (R() < .5 ? -1 : 1) * (T.edge + 34 + R() * 60)); if (p.x < -20 || p.z > 400 || !free(p.x, p.z, 24, 6)) continue; placed.push([p.x, p.z, 24]); this.put(hg, M.trs(p.x, this.groundH(p.x, p.z) - .3, p.z, p.h), cols[R() * cols.length | 0].map(c => c * .8 + .08)); }
  }
  // Живой фон: шары, дирижабль, чайки, монорельс
  buildMovers() {
    const K = this.def.kind, R = this.R, T = this.track, b = this.bounds, cx = (b[0] + b[2]) / 2, cz = (b[1] + b[3]) / 2; this.mov = []; const night = this.env.night > .5, rain = this.env.rain, add = (mesh, n, f) => { const g = R.mesh(mesh); this.mov.push({ g, n, f }); }, id = [1, 1, 1, 1, 0, 0, 0, 0];
    if (this.mills) add(Props.sails(), this.mills.length, (i, t) => { const q = this.mills[i], m = M.trs(q.x, q.y, q.z, q.h), a = t * q.v + i, c = Math.cos(a), s = Math.sin(a); for (let k = 0; k < 3; k++) { const X = m[k], Y = m[4 + k]; m[k] = X * c + Y * s; m[4 + k] = Y * c - X * s; } return m; });
    if ((K === 'mount' || K === 'desert' || K === 'vale') && !night) for (let k = 0; k < 3; k++) add(Props.balloon(k), 3, (i, t) => { const j = k * 3 + i, q = T.pos(T.len * (j + .3) / 9, (j % 2 ? 1 : -1) * (70 + M.hash2(j, 3) * 130)); return M.trs(q.x + Math.sin(t * .03 + j) * 25, Math.max(q.y, 0) + 60 + M.hash2(j, 5) * 60 + Math.sin(t * .2 + j * 2) * 4, q.z + Math.cos(t * .025 + j) * 25, j + t * .02, 1.5); });
    if (K === 'city' || K === 'coast' || K === 'port') add(Props.blimp(), 1, (i, t) => { const a = t * .021 + 1, r = Math.max(b[2] - b[0], b[3] - b[1]) * .30; return M.trs(cx + Math.sin(a) * r, 118 + Math.sin(t * .13) * 4, cz + Math.cos(a) * r, a + Math.PI / 2, 1.5); });
    if ((K === 'coast' || K === 'port') && !rain) for (const u of [0, 1]) add(Props.gull(u), 26, (i, t) => { const j = i, f = Math.sin(t * 7 + j * 1.7) > 0 ? 1 : 0; if (f !== u) return null; const fl = j / 5 | 0, q = T.pos(T.len * (fl + .5) / 6, (fl % 2 ? 1 : -1) * 22), a = t * (.35 + M.hash2(j, 2) * .25) + j * 1.9, r = 9 + M.hash2(j, 3) * 16; return M.trs(q.x + Math.sin(a) * r, q.y + 11 + M.hash2(j, 4) * 9 + Math.sin(t + j) * 1.2, q.z + Math.cos(a) * r, a + Math.PI / 2, 1.5); });
    if (K === 'city') { // эстакада поперёк трассы: опоры ставим вне дороги
      const S = this.rail;
      const m = new Mesh(); for (const r of S) { const u = [Math.sin(r.h), Math.cos(r.h)], w = [u[1], -u[0]], P = (a, y, c) => [r.x + u[0] * a + w[0] * c, r.y + y, r.z + u[1] * a + w[1] * c], L = 420, t = [.8, .1, MAT.STD], c = [.16, .16, .17, 0]; for (const [y0, y1, s] of [[-1.5, 0, .7]]) { m.quad(P(-L, y1, -s), P(L, y1, -s), P(L, y1, s), P(-L, y1, s), c, t); m.quad(P(-L, y0, s), P(L, y0, s), P(L, y0, -s), P(-L, y0, -s), c, t); for (const g of [-1, 1]) m.quad(P(-L, y0, g * s), P(L, y0, g * s), P(L, y1, g * s), P(-L, y1, g * s), c, t); }
        for (let a = -L; a <= L; a += 28) { const p = P(a, 0, 0); if (T.minDist(p[0], p[2]) < T.edge + 2) continue; const g = this.groundH(p[0], p[2]) - 2; m.box(p[0], g, p[2], 1.5, r.y - 1.4 - g, 1.5, [.20, .20, .21, 0], t, .8, .8); } }
      this.addChunk(m, true); add(Props.tram(), S.length * 3, (i, t) => { const r = S[i / 3 | 0], d = ((t * 26 + (i / 3 | 0) * 260) % 1500) - 750 - (i % 3) * 16; if (Math.abs(d) > 412) return null; return M.trs(r.x + Math.sin(r.h) * d, r.y, r.z + Math.cos(r.h) * d, r.h); }); }
    this.movT = id;
  }
  movers(t, eye, main, shadow) { for (const v of this.mov) { const d = new Float32Array(v.n * 24); let n = 0; for (let i = 0; i < v.n; i++) { const m = v.f(i, t); if (!m || Math.hypot(m[12] - eye[0], m[14] - eye[2]) > 1900) continue; d.set(m, n * 24); d.set(this.movT, n * 24 + 16); n++; } if (n) main.push({ mesh: v.g, data: d, n }); } }
  // Упрощённый набор для карты отражений: крупное и близкое
  collectEnv(fr, eye, out) {
    for (const c of this.chunks) if (Math.hypot(c.center[0] - eye[0], c.center[2] - eye[2]) < 420 + c.radius && M.inFrustum(fr, c.center[0], c.center[1], c.center[2], c.radius)) out.push({ mesh: c, data: this.idArr, n: 1 });
    for (const b of this.inst) { const D = Math.min(b.maxD, 170); let n = 0; for (const a of b.arr) { if (a.r < 1.4) continue; const dx = a.x - eye[0], dz = a.z - eye[2]; if (dx * dx + dz * dz < D * D && M.inFrustum(fr, a.x, a.y, a.z, a.r)) b.data.set(a.d, n++ * 24); } if (n) out.push({ mesh: b.far || b.mesh, data: b.data.slice(0, n * 24), n }); }
  }
  collect(fr, lf, eye, main, shadow) {
    for (const c of this.chunks) { if (M.inFrustum(fr, c.center[0], c.center[1], c.center[2], c.radius)) main.push({ mesh: c, data: this.idArr, n: 1 }); if (c.shadow && M.inFrustum(lf, c.center[0], c.center[1], c.center[2], c.radius)) shadow.push({ mesh: c, data: this.idArr, n: 1 }); }
    for (const b of this.inst) {
      let n = 0, m = 0, k = 0; const L2 = this.R.quality > 1 ? 58 * 58 : 34 * 34; if (b.far && !b.fdata) b.fdata = new Float32Array(b.data.length); for (const a of b.arr) {
        const dx = a.x - eye[0], dz = a.z - eye[2], d2 = dx * dx + dz * dz; if (d2 > b.maxD * b.maxD) continue;
        if (M.inFrustum(fr, a.x, a.y, a.z, a.r)) { if (b.far && d2 > L2) b.fdata.set(a.d, k++ * 24); else b.data.set(a.d, n++ * 24); }
        if (b.shadow && d2 < 250 * 250 && M.inFrustum(lf, a.x, a.y, a.z, a.r)) b.sdata.set(a.d, m++ * 24);
      }
      if (n) main.push({ mesh: b.mesh, data: b.data, n }); if (k) main.push({ mesh: b.far, data: b.fdata, n: k }); if (m) shadow.push({ mesh: b.far || b.mesh, data: b.sdata, n: m });
    }
  }
}
