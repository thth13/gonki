'use strict';
// Процедурные кузова. Кривые заданы парами [доля длины -1..1 (корма..нос), значение]
const curve = (pts, t) => { let i = 0; while (i < pts.length - 2 && pts[i + 1][0] < t) i++; const a = pts[i], b = pts[i + 1], k = M.sat((t - a[0]) / (b[0] - a[0])); return M.lerp(a[1], b[1], k * k * (3 - 2 * k) * .55 + k * .45); };

const CARS = [
  { id: 'iskra', name: 'Искра Т', cls: 'Хэтчбек', price: 0, col: 0xd8361f, v: 58, a: 13.5, g: 22, dr: .55, desc: 'Лёгкая и послушная. Прощает ошибки.',
    L: 2.02, W: .89, wr: .33, ww: .24, wf: 1.27, wb: -1.24, sill: .20, w: [[-1, .84], [-.85, .97], [-.5, 1], [.4, 1], [.8, .95], [1, .74]], sh: [[-1, .86], [-.6, .90], [.2, .84], [.7, .73], [1, .56]], ch: [[-1, .92], [-.6, .96], [.25, .93], [.7, .82], [1, .60]], cab: [-.97, -.72, .06, .52], roof: 1.40, rw: .60, spoiler: 'lip', lights: 'round' },
  { id: 'vektor', name: 'Вектор С', cls: 'Купе', price: 14000, col: 0x2166d1, v: 63, a: 14.5, g: 23.5, dr: .75, desc: 'Задний привод. Создан для дрифта.',
    L: 2.2, W: .91, wr: .335, ww: .26, wf: 1.36, wb: -1.28, sill: .18, w: [[-1, .82], [-.85, .96], [-.55, 1.02], [.35, .98], [.75, .97], [1, .70]], sh: [[-1, .84], [-.6, .87], [.2, .78], [.7, .70], [1, .53]], ch: [[-1, .90], [-.6, .91], [.25, .86], [.7, .77], [1, .57]], cab: [-.74, -.32, .06, .46], roof: 1.26, rw: .56, spoiler: 'wing', lights: 'slim' },
  { id: 'vihr', name: 'Вихрь РС', cls: 'Раллийный', price: 22000, col: 0x2f8f6a, v: 64.5, a: 16.5, g: 25, dr: .8, stripe: 0xf2efe6, desc: 'Полный привод. Любит снег, песок и грязь.', rally: true,
    L: 2.16, W: .92, wr: .345, ww: .26, wf: 1.33, wb: -1.28, sill: .25, w: [[-1, .88], [-.85, .99], [-.5, 1.03], [.35, 1.0], [.8, .98], [1, .80]], sh: [[-1, .92], [-.6, .95], [.2, .88], [.7, .79], [1, .62]], ch: [[-1, .98], [-.6, .99], [.25, .96], [.7, .87], [1, .66]], cab: [-.76, -.46, .06, .44], roof: 1.42, rw: .60, spoiler: 'big', lights: 'quad' },
  { id: 'bars', name: 'Барс 500', cls: 'Маслкар', price: 30000, col: 0xe09a12, v: 67, a: 17, g: 21.5, dr: .85, stripe: 0x111111, desc: 'Дикий разгон, тяжёлый характер.',
    L: 2.38, W: .97, wr: .355, ww: .29, wf: 1.48, wb: -1.36, sill: .21, w: [[-1, .88], [-.88, .97], [-.5, 1.02], [.35, .98], [.85, .98], [1, .86]], sh: [[-1, .86], [-.55, .92], [.2, .84], [.8, .80], [1, .68]], ch: [[-1, .90], [-.55, .95], [.2, .96], [.8, .90], [1, .72]], cab: [-.70, -.34, -.02, .30], roof: 1.32, rw: .58, spoiler: 'lip', lights: 'quad' },
  { id: 'kometa', name: 'Комета Р', cls: 'Спорткар', price: 62000, col: 0xeceae4, v: 73, a: 18, g: 26, dr: .6, desc: 'Цепкая и точная на любой скорости.',
    L: 2.22, W: .95, wr: .35, ww: .30, wf: 1.34, wb: -1.27, sill: .15, w: [[-1, .86], [-.85, .99], [-.55, 1.04], [.2, .95], [.65, .99], [1, .66]], sh: [[-1, .82], [-.6, .88], [.15, .73], [.62, .72], [1, .44]], ch: [[-1, .86], [-.6, .90], [.2, .80], [.62, .69], [1, .47]], cab: [-.86, -.26, .06, .46], roof: 1.22, rw: .52, spoiler: 'duck', lights: 'round' },
  { id: 'fantom', name: 'Фантом', cls: 'Суперкар', price: 115000, col: 0x1b7a4b, v: 81, a: 20.5, g: 27.5, dr: .6, desc: 'Среднемоторный клин. Рвёт с места.',
    L: 2.24, W: 1.0, wr: .355, ww: .33, wf: 1.36, wb: -1.30, sill: .12, w: [[-1, .90], [-.85, 1.0], [-.5, 1.04], [.15, .93], [.65, .98], [1, .62]], sh: [[-1, .84], [-.55, .88], [.1, .68], [.62, .69], [1, .36]], ch: [[-1, .88], [-.55, .92], [.25, .74], [.62, .62], [1, .39]], cab: [-.70, -.14, .14, .62], roof: 1.12, rw: .48, spoiler: 'wing', lights: 'slim' },
  { id: 'nol', name: 'Абсолют Ноль', cls: 'Гиперкар', price: 220000, col: 0x16181c, v: 91, a: 23.5, g: 30, dr: .65, stripe: 0xff4628, desc: 'Предел. Дальше только взлёт.',
    L: 2.32, W: 1.03, wr: .36, ww: .35, wf: 1.42, wb: -1.34, sill: .10, w: [[-1, .88], [-.85, 1.0], [-.5, 1.05], [.1, .88], [.65, 1.0], [1, .58]], sh: [[-1, .82], [-.55, .87], [.05, .62], [.62, .70], [1, .31]], ch: [[-1, .84], [-.5, .94], [.25, .68], [.62, .56], [1, .34]], cab: [-.78, -.12, .18, .66], roof: 1.06, rw: .44, spoiler: 'big', lights: 'slim', fin: true },
  { id: 'polnoch', name: 'Полуночник', cls: 'Единственный экземпляр', price: 0, trophy: true, col: 0x3a1f6e, v: 94, a: 24.5, g: 31, dr: .8, stripe: 0x4fd8ff, desc: 'Машина Полночи. Не продаётся, только выигрывается.',
    L: 2.36, W: 1.02, wr: .365, ww: .35, wf: 1.46, wb: -1.36, sill: .11, w: [[-1, .92], [-.85, 1.02], [-.52, 1.07], [.1, .90], [.62, 1.02], [.9, .86], [1, .60]], sh: [[-1, .88], [-.55, .92], [.05, .66], [.62, .74], [1, .33]], ch: [[-1, .92], [-.5, .98], [.25, .76], [.62, .60], [1, .36]], cab: [-.96, -.20, .06, .50], roof: 1.13, rw: .46, spoiler: 'duck', lights: 'slim', fin: true },
];
const TRAFFIC = [
  { id: 'sedan', L: 2.25, W: .89, wr: .32, ww: .21, wf: 1.36, wb: -1.30, sill: .22, w: [[-1, .86], [-.85, .97], [0, 1], [.8, .96], [1, .80]], sh: [[-1, .90], [-.6, .93], [.3, .88], [.7, .80], [1, .62]], ch: [[-1, .98], [-.6, 1.0], [.3, .97], [.7, .90], [1, .67]], cab: [-.72, -.42, .10, .46], roof: 1.43, rw: .60, lights: 'round' },
  { id: 'wagon', L: 2.3, W: .94, wr: .37, ww: .24, wf: 1.40, wb: -1.36, sill: .32, w: [[-1, .92], [-.85, .99], [0, 1], [.8, .97], [1, .86]], sh: [[-1, 1.04], [-.6, 1.06], [.3, 1.02], [.7, .96], [1, .78]], ch: [[-1, 1.10], [-.6, 1.12], [.3, 1.12], [.7, 1.06], [1, .82]], cab: [-.98, -.86, .10, .42], roof: 1.72, rw: .68, lights: 'quad' },
  { id: 'van', L: 2.6, W: .98, wr: .36, ww: .24, wf: 1.62, wb: -1.55, sill: .30, w: [[-1, .96], [-.9, 1], [0, 1], [.85, .98], [1, .88]], sh: [[-1, 1.15], [.3, 1.15], [.8, 1.06], [1, .80]], ch: [[-1, 1.2], [.3, 1.2], [.8, 1.12], [1, .84]], cab: [-.995, -.98, .50, .84], roof: 2.12, rw: .84, lights: 'quad', panel: true },
];
const POLICE = { ...TRAFFIC[0], id: 'police', police: true, v: 78, a: 19, g: 26, dr: .5, col: 0xf0f0ee, spoiler: 'lip' };

function buildCar(c) {
  const m = new Mesh(), W = c.W, paint = [.35, 0, MAT.PAINT], dark = [.012, .012, .014, 0], std = [.6, .1, MAT.STD], wh = [1, 1, 1, 0], stripe = c.stripe != null ? [...M.lin(c.stripe), 0] : null;
  // сетка с материалом на ячейку и гладкими нормалями
  const cells = (pts, fn) => {
    const R = pts.length, C = pts[0].length, nr = (r, q) => { const a = pts[Math.max(r - 1, 0)][q], b = pts[Math.min(r + 1, R - 1)][q], d = pts[r][Math.max(q - 1, 0)], e = pts[r][Math.min(q + 1, C - 1)]; return M.norm(M.cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [e[0] - d[0], e[1] - d[1], e[2] - d[2]])); };
    const N = pts.map((row, r) => row.map((_, q) => { let n = nr(r, q); if (n[1] < -.4) n = n.map(x => -x); if (n[0] * pts[r][q][0] < -.05) n = [-n[0], n[1], n[2]]; return n; }));
    for (let r = 0; r < R - 1; r++) for (let q = 0; q < C - 1; q++) { const f = fn(r, q); if (!f) continue; const i = m.count; for (const [a, b] of [[r, q], [r + 1, q], [r + 1, q + 1], [r, q + 1]]) m.v(pts[a][b], N[a][b], f[0], f[1], f[2] ? f[2](a, b) : null); m.i.push(i, i + 1, i + 2, i, i + 2, i + 3); }
  };
  const arch = z => { let b = c.sill; for (const w of [c.wf, c.wb]) { const d = Math.abs(z - w), ra = c.wr * 1.16; if (d < ra) b = Math.max(b, c.wr + Math.sqrt(ra * ra - d * d) * .98); } return b; };
  const zs = []; for (let i = 0; i <= 36; i++) zs.push(M.lerp(-c.L, c.L, i / 36)); for (const w of [c.wf, c.wb]) for (let i = -9; i <= 9; i++) zs.push(w + Math.sin(i / 9 * Math.PI / 2) * c.wr * 1.17); zs.sort((a, b) => a - b);
  const Z = zs.filter((z, i) => z >= -c.L && z <= c.L && (i === 0 || z - zs[i - 1] > .004)), sec = Z.map(z => {
    const t = z / c.L, w = W * curve(c.w, t) + .022 * (Math.exp(-Math.pow((z - c.wf) / .42, 2)) + Math.exp(-Math.pow((z - c.wb) / .46, 2))), s0 = curve(c.sh, t), h = curve(c.ch, t), fw = Math.max(Math.exp(-Math.pow((z - c.wf) / .44, 4)), Math.exp(-Math.pow((z - c.wb) / .44, 4))), s = Math.max(s0, M.lerp(s0, c.wr * 2 + .085, fw)), hump = s > s0 + .002 ? fw : 0, b = Math.min(arch(z), s - .05), endK = M.smooth(.9, 1, Math.abs(t));
    const mid = M.lerp(b, s, .55), half = [[w * .955, b], [w * .985, b + (mid - b) * .35], [w * 1.0, mid], [w * .985, s - (s - mid) * .32], [w * .94, s - .012], [w * .80, M.lerp(s, h, .55 - .48 * hump) + .008], [w * .42, h - .004], [0, h]];
    if (endK > 0) for (const p of half) p[1] = M.lerp(p[1], M.lerp(b, h, (p[1] - b) / Math.max(.01, h - b)) , endK);
    return [...half.map(p => [p[0], p[1], z]), ...half.slice(0, 7).reverse().map(p => [-p[0], p[1], z])];
  });
  // швы: у боковин uv = (доля двери, высота), у капота uv = (вдоль, поперёк)
  const side = [.35, 0, MAT.PAINT, 1], hood = [.35, 0, MAT.PAINT, .5], d0 = Math.min(c.cab[2] * c.L + .42, c.wf - c.wr * 1.3), d1 = Math.max(c.cab[2] * c.L - .82, c.wb + c.wr * 1.25);
  const duv = (a, b) => [(d0 - sec[a][b][2]) / (d0 - d1), (sec[a][b][1] - c.sill) / (curve(c.sh, 0) - c.sill)], huv = (a, b) => [(sec[a][b][2] - c.cab[3] * c.L) / (c.L * (.93 - c.cab[3])), Math.abs(sec[a][b][0]) / W];
  cells(sec, (r, q) => { const k = q > 6 ? 13 - q : q; if (k === 0 && arch((Z[r] + Z[r + 1]) / 2) <= c.sill + .001) return [dark, std]; if (stripe && k === 6) return [stripe, paint]; if (k < 4) return [wh, side, duv]; return [wh, k > 4 && Z[r] > c.cab[3] * c.L ? hood : paint, huv]; });
  // торцы
  for (const e of [0, sec.length - 1]) { const s = sec[e], f = e ? 1 : -1, cy = s.reduce((a, p) => a + p[1], 0) / s.length, z = s[0][2]; const ce = [0, cy, z + f * .035]; for (let i = 0; i < s.length - 1; i++) { const a = s[i], b = s[i + 1], n = p => M.norm([p[0] * .5, (p[1] - cy) * .4, f]); const j = m.v(a, n(a), wh, paint); m.v(b, n(b), wh, paint); m.v(ce, [0, 0, f], wh, paint); m.i.push(j, j + 1, j + 2); } { const a = s[0], b = s[s.length - 1], n = p => M.norm([p[0] * .5, (p[1] - cy) * .4, f]), j = m.v(a, n(a), wh, paint); m.v(ce, [0, 0, f], wh, paint); m.v(b, n(b), wh, paint); m.i.push(j, j + 1, j + 2); } }
  // тёмное днище и ниши колёс
  { const g = Z.filter(z => Math.abs(z) < c.L * .96).map(z => { const t = z / c.L, x = Math.min(W - c.ww - .07, W * curve(c.w, t) * .84), y = Math.min(curve(c.sh, t), curve(c.ch, t)) - .05; return [[x, c.sill - .01, z], [x, y, z], [-x, y, z], [-x, c.sill - .01, z]]; }); cells(g, () => [dark, std]); }
  m.box(0, c.sill - .03, 0, W * 1.88, .06, (c.wf - c.wb) - c.wr * 2.4, dark, std);
  // Кабина
  const [zRB, zRT, zFT, zFB] = c.cab.map(t => t * c.L), yb = z => Math.min(curve(c.ch, z / c.L), curve(c.sh, z / c.L) + .02) - .02, zc = [], RW = c.rw, YR = c.roof;
  for (let i = 0; i <= 6; i++) zc.push([M.lerp(zRB, zRT, i / 6), Math.sin(i / 6 * Math.PI / 2) ** .92]); for (let i = 1; i <= 6; i++) zc.push([M.lerp(zRT, zFT, i / 6), 1]); for (let i = 1; i <= 6; i++) zc.push([M.lerp(zFT, zFB, i / 6), Math.cos(i / 6 * Math.PI / 2) ** .92]);
  const cs = zc.map(([z, k]) => {
    const b = yb(z), hc = curve(c.ch, z / c.L) - .01, t = z / c.L, bw = W * curve(c.w, t) * .87, mid = (zRT + zFT) / 2, y = b + (YR - .012 * Math.pow((z - mid) / .8, 2) - b) * k, rw = M.lerp(bw * .86, RW, k), H = Math.max(y, hc);
    const half = [[bw, b], [M.lerp(bw, rw, .30), M.lerp(b, y, .34)], [M.lerp(bw, rw, .82), M.lerp(b, y, .86)], [rw * .97, M.lerp(b, y, .965)], [rw * .62, H + .012 * k], [0, H + .028 * k]];
    return [...half.map(p => [p[0], p[1], z]), ...half.slice(0, 5).reverse().map(p => [-p[0], p[1], z])];
  });
  const glass = [.05, 0, MAT.GLASS], gc = [0, 0, 0, 0];
  cells(cs, (r, q) => { const k = q > 4 ? 9 - q : q, slope = r < 6 ? 'r' : r >= 12 ? 'f' : ''; if (k === 2) return [wh, paint]; if (k < 2) { if (c.panel && r < 10) return [wh, paint]; if (r === 7 || (r <= 2 && !c.panel)) return [wh, paint]; return [gc, glass]; } if (slope) return [gc, glass]; return [stripe && k === 4 ? stripe : wh, paint]; });
  // Свет: на носу и корме
  const at = (t) => { const z = t * c.L; return { z, w: W * curve(c.w, t), s: curve(c.sh, t), h: curve(c.ch, t) }; };
  const F = at(.945), F2 = at(1), hl = [1, 1, 1, 0], hm = [.1, 0, MAT.HEAD], tm = [.2, 0, MAT.TAIL], hy = F2.h - .035;
  for (const s of [-1, 1]) {
    if (c.lights === 'slim') { m.box(s * F.w * .70, hy - .035, c.L * .965, F.w * .40, .05, .16, dark, std); m.box(s * F.w * .70, hy - .02, c.L * .972, F.w * .37, .026, .16, hl, hm); }
    else if (c.lights === 'round') { for (const [r, mt, cl, o] of [[.125, std, dark, 0], [.10, hm, hl, .012]]) { const cx = s * F.w * .70, cy = hy - .06, z = c.L * .972 + o, S = 14; for (let i = 0; i < S; i++) { const a = i / S * 6.283, b = (i + 1) / S * 6.283; m.tri([cx, cy, z + .075], [cx + Math.cos(a) * r, cy + Math.sin(a) * r * .85, z + .045], [cx + Math.cos(b) * r, cy + Math.sin(b) * r * .85, z + .045], cl, mt); } } }
    else for (const o of [.80, .56]) { m.box(s * F2.w * o, hy - .14, c.L - .02, .20, .13, .07, dark, std); m.box(s * F2.w * o, hy - .125, c.L - .005, .16, .10, .07, hl, hm); }
    const B = at(-1), ty = B.s - .13; if (s > 0) { // корма: ниша фонарей, кромка бампера
      if (c.lights === 'slim') m.box(0, ty - .035, -c.L - .012, B.w * 1.84, .105, .05, dark, std); else m.box(0, ty - .045, -c.L - .012, B.w * 1.80, .15, .05, dark, std); const by = c.sill + (B.s - c.sill) * .40; m.box(0, by, -c.L - .03, B.w * 1.86, .022, .06, dark, std); }
    if (c.lights === 'round') { for (const o of [.80, .56]) { const cx = s * B.w * o, cy = ty + .025, z = -c.L - .04; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, b = (i + 1) / 16 * 6.283, P = (q, r, d) => [cx + Math.cos(q) * r, cy + Math.sin(q) * r, z - d]; m.quad(P(b, .062, .012), P(a, .062, .012), P(a, .034, .03), P(b, .034, .03), [1, 0, 0, 0], tm); m.tri(P(b, .026, .018), P(a, .026, .018), [cx, cy, z - .03], [.5, .5, .5, 0], [.2, .6, MAT.STD]); } } } else if (c.lights === 'quad') for (const o of [.86, .66, .46]) m.box(s * B.w * o, ty - .02, -c.L - .02, B.w * .15, .12, .08, [1, 0, 0, 0], tm);
    else m.box(s * B.w * .52, ty, -c.L - .02, B.w * .80, .035, .08, [1, 0, 0, 0], tm);
    // зеркала, выхлоп
    const mz = c.cab[3] * c.L * .62 + c.cab[2] * c.L * .38, my = yb(mz); m.box(s * (W * curve(c.w, mz / c.L) * .98), my + .06, mz, .22, .11, .10, wh, paint, .9, .6);
    m.cyl(0, 0, 0, 0, 0, 0, 3, 'x', dark, std, false); for (const e of [.56, .42]) { const ex = s * W * e; const ey = c.sill + .055, R = .052; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, b = (i + 1) / 14 * 6.283, P = (q, r, z) => [ex + Math.cos(q) * r, ey + Math.sin(q) * r, z], ch = [.34, .34, .36, 0], cm = [.2, .9, MAT.STD]; m.quad(P(a, R, -c.L + .1), P(b, R, -c.L + .1), P(b, R, -c.L - .12), P(a, R, -c.L - .12), ch, cm); m.quad(P(a, R, -c.L - .12), P(b, R, -c.L - .12), P(b, R * .78, -c.L - .125), P(a, R * .78, -c.L - .125), ch, cm); m.tri(P(a, R * .78, -c.L - .10), P(b, R * .78, -c.L - .10), [ex, ey, -c.L - .09], dark, std); } }
    // боковые юбки
    m.box(s * W * .955, c.sill - .05, (c.wf + c.wb) / 2, .07, .09, (c.wf - c.wb) - c.wr * 2.5, dark, std);
  }
  // решётка, сплиттер, диффузор, номер
  const gy = c.sill + .06, gh = Math.max(.08, F2.h - c.sill - .20); m.box(0, gy, c.L - .015, F2.w * 1.15, gh * .62, .07, dark, std);
  if (!c.police) { const n = Math.max(2, Math.round(gh * .62 / .05)); for (let i = 1; i < n; i++) m.box(0, gy + gh * .62 * i / n - .005, c.L + .015, F2.w * 1.10, .009, .02, [.10, .10, .11, 0], [.3, .7, MAT.STD]); const ly = Math.min(F2.h - .055, gy + gh * .62 + .05); m.box(0, ly - .016, c.L + .014, .11, .034, .03, [.5, .5, .52, 0], [.2, .9, MAT.STD], .8, .6); for (const s of [-1, 1]) m.box(s * F2.w * .78, gy + gh * .16, c.L + .006, F2.w * .14, .022, .02, [.8, .8, .75, .10], [.3, 0, MAT.STD]); }
  for (const s of [-1, 1]) { const z = c.cab[3] * c.L * .4 + c.wf * .1 - .1, zv = c.wb + c.wr * 1.55; if (c.fin || c.spoiler === 'wing' && !c.police) { const x = s * (W * curve(c.w, zv / c.L) * .99 + .01), y = c.sill + (curve(c.sh, 0) - c.sill) * .52; m.box(x, y, zv, .03, .17, .20, dark, std, 1, .5); } } for (const s of [-1, 1]) m.box(s * F2.w * .78, gy, c.L - .02, F2.w * .22, gh * .5, .06, dark, std);
  m.box(0, c.sill - .04, c.L - .16, W * curve(c.w, .93) * 1.92, .035, .42, dark, std); m.box(0, c.sill - .02, -c.L + .06, W * 1.45, .16, .24, dark, std); for (let i = -2; i <= 2; i++) m.box(i * .2, c.sill - .06, -c.L + .02, .025, .16, .26, dark, std);
  const py = curve(c.sh, -1) - .27; m.quad([.24, py, -c.L - .045], [-.24, py, -c.L - .045], [-.24, py + .12, -c.L - .045], [.24, py + .12, -c.L - .045], [1, 1, 1, .06], [.5, 0, MAT.SIGN, .5], cellUV(c.own ? 24 : [18, 25, 26, 27][(c.id.charCodeAt(0) + c.id.length) % 4]));
  if (c.hood) { const z = c.L * .60, y = curve(c.ch, .60); if (c.hood === 1) { m.box(0, y - .03, z - .06, .56, .115, .62, wh, paint, .9, .72); m.box(0, y + .005, z + .235, .46, .055, .05, dark, std); } else for (const s of [-1, 1]) for (let i = 0; i < 4; i++) m.box(s * W * .27, curve(c.ch, .5 + i * .06) - .012, c.L * (.5 + i * .06), .30, .028, .055, dark, std, .95, .5); }
  // Антикрыло
  const dk = curve(c.ch, -.9); if (c.spoiler === 'lip') m.box(0, dk - .02, -c.L * .955, W * 1.62, .055, .20, wh, paint, .98, .5);
  if (c.spoiler === 'duck') m.box(0, dk - .03, -c.L * .93, W * 1.66, .13, .30, wh, paint, .97, .15);
  if (c.spoiler === 'swan') { const w = W * 1.95; m.box(0, dk + .36, -c.L * .97, w, .035, .30, dark, [.35, .3, MAT.STD]); m.box(0, dk + .41, -c.L * 1.045, w, .03, .12, wh, paint); for (const s of [-1, 1]) { m.box(s * w * .22, dk - .04, -c.L * .86, .03, .46, .13, dark, std); m.box(s * w * .22, dk + .39, -c.L * .915, .03, .05, .34, dark, std); m.box(s * w * .5, dk + .24, -c.L * .985, .02, .24, .42, wh, paint, 1, .8); } }
  if (c.spoiler === 'wing' || c.spoiler === 'big') { const h = c.spoiler === 'big' ? .30 : .20, w = W * (c.spoiler === 'big' ? 2.02 : 1.76); m.box(0, dk + h, -c.L * .93, w, .035, .34, dark, [.35, .3, MAT.STD]); for (const s of [-1, 1]) { m.box(s * w * .28, dk - .06, -c.L * .91, .035, h + .07, .20, dark, std); m.box(s * w * .5, dk + h - .07, -c.L * .93, .025, .16, .36, wh, paint); } }
  if (c.fin) { m.tri([0, YR + .02, zRT + .2], [0, dk + .28, -c.L * .86], [0, dk, -c.L * .86], wh, paint); m.tri([0, YR + .02, zRT + .2], [0, dk, -c.L * .86], [0, dk, zRT + .2], wh, paint); }
  if (c.police) {
    m.box(0, YR + .02, (zRT + zFT) / 2, 1.05, .05, .26, dark, std); for (const s of [-1, 1]) m.box(s * .30, YR + .06, (zRT + zFT) / 2, .44, .10, .22, [s > 0 ? 1 : 0, 0, s > 0 ? 0 : 1, 0], [.2, 0, MAT.BEACON], .92, .8);
    for (const s of [-1, 1]) { const x = s * (W + .012), y0 = .36, y1 = .70; m.quad([x, y0, .75], [x, y0, -.65], [x, y1, -.65], [x, y1, .75], [.02, .06, .28, 0], [.4, 0, MAT.STD, .4]); const x2 = s * (W + .02), uv = cellUV(19); m.quad([x2, .40, s > 0 ? .50 : -.30], [x2, .40, s > 0 ? -.30 : .50], [x2, .68, s > 0 ? -.30 : .50], [x2, .68, s > 0 ? .50 : -.30], [1, 1, 1, .12], [.4, 0, MAT.SIGN, .5], uv); }
    m.box(0, .34, c.L + .06, 1.1, .32, .06, dark, std);
  }
  return m;
}
function buildWheel(style = 0) { // радиус 1, ширина 1; лицом к +X
  const m = new Mesh(), ty = [.018, .018, .019, 0], tm = [.92, 0, MAT.STD], al = [.62, .63, .65, 0], rm = [.25, .9, MAT.RIM], dk = [.02, .02, .022, 0];
  m.cyl(0, 0, 0, 1, 1, .84, 28, 'x', ty, tm, false); for (const s of [-1, 1]) { const S = 28; for (let i = 0; i < S; i++) { const a = i / S * 6.283, b = (i + 1) / S * 6.283, P = (q, r, x) => [s * x, Math.sin(q) * r, Math.cos(q) * r]; m.quad(P(a, 1, .42), P(b, 1, .42), P(b, .93, .5), P(a, .93, .5), ty, tm); m.quad(P(a, .93, .5), P(b, .93, .5), P(b, .74, .5), P(a, .74, .5), ty, tm); m.quad(P(a, .74, .5), P(b, .74, .5), P(b, .70, .44), P(a, .70, .44), al, rm); m.quad(P(a, .70, .44), P(b, .70, .44), P(b, .68, .05), P(a, .68, .05), [.2, .2, .21, 0], rm); } }
  m.cyl(.02, 0, 0, .70, .70, .04, 20, 'x', dk, tm); m.cyl(.10, 0, 0, .50, .50, .06, 20, 'x', [.35, .33, .32, 0], [.35, .8, MAT.STD]);
  const n = [5, 10, 6, 7, 16][style], w = [.17, .075, .24, .13, .05][style], tw = [0, 0, 0, .34, .5][style];
  for (let i = 0; i < n; i++) { const a = i / n * 6.283, c = Math.cos(a), s = Math.sin(a), P = (r, t, x) => { const k = tw * r * r, c2 = Math.cos(a + k), s2 = Math.sin(a + k); return [x, s2 * r + c2 * t, c2 * r - s2 * t]; }, q = (r0, w0, x0, r1, w1, x1) => { m.quad(P(r0, -w0, x0), P(r0, w0, x0), P(r1, w1, x1), P(r1, -w1, x1), al, rm); for (const g of [-1, 1]) m.quad(P(r0, g * w0, x0), P(r1, g * w1, x1), P(r1, g * w1, x1 - .22), P(r0, g * w0, x0 - .22), [.25, .25, .26, 0], rm); }; if (tw) for (let j = 0; j < 4; j++) q(.08 + j * .1575, w * (.7 + j * .1), .40 + j * .0125, .08 + (j + 1) * .1575, w * (.8 + j * .1), .4125 + j * .0125); else q(.08, w * .7, .40, .71, w * (style === 2 ? .4 : .62), .45); }
  m.cyl(.36, 0, 0, .16, .13, .14, 12, 'x', al, rm); return m;
}
// Грузовик собран из ящиков
function buildTruck() {
  const m = new Mesh(), p = [.4, 0, MAT.PAINT], w = [1, 1, 1, 0], dk = [.02, .02, .022, 0], s = [.7, .1, MAT.STD];
  const gl = [.05, 0, MAT.GLASS], ch = [.5, .5, .52, 0], cm = [.2, .95, MAT.STD], pl = [.6, 0, MAT.STD], bk = [.012, .012, .013, 0];
  for (const k of [-1, 1]) m.box(k * .42, .52, -.2, .12, .24, 7.4, dk, s);
  // кабина: профиль сбоку, скруглённая по ширине
  const pf = [[3.98, .42], [4.02, .75], [4.0, 1.30], [3.90, 1.62], [3.52, 2.55], [3.30, 2.78], [2.55, 2.86], [2.02, 2.80], [2.0, .50]], X = [-1.10, -1.08, -.98, -.6, 0, .6, .98, 1.08, 1.10];
  m.grid(pf.map(([z, y], i) => X.map((x, j) => { const e = Math.abs(j - 4) / 4, c = e > .74 ? (e - .74) / .26 : 0; return [x * (y > 1.6 ? 1 - (y - 1.6) * .06 : 1), y - (i > 3 && i < 8 ? c * c * .10 : 0), z - (i < 6 ? c * c * .16 : 0)]; })), w, p);
  for (const k of [-1, 1]) { const S = pf.map(([z, y]) => [k * 1.10 * (y > 1.6 ? 1 - (y - 1.6) * .06 : 1), y - (y > 2.5 ? .10 : 0), z - (z > 3.2 ? .16 : 0)]), c0 = [k * 1.09, 1.5, 2.9]; for (let i = 0; i < S.length - 1; i++) k > 0 ? m.tri(c0, S[i + 1], S[i], w, p) : m.tri(c0, S[i], S[i + 1], w, p); const g = [[3.55, 1.62], [3.28, 2.42], [2.40, 2.46], [2.40, 1.62]].map(([z, y]) => [k * (1.115 - Math.max(0, y - 1.6) * .06), y, z]); k > 0 ? m.quad(g[1], g[2], g[3], g[0], bk, gl) : m.quad(g[2], g[1], g[0], g[3], bk, gl); m.box(k * 1.34, 1.72, 3.62, .20, .52, .10, bk, pl, .9, .9); m.box(k * 1.2, 1.9, 3.55, .22, .04, .04, bk, pl); m.box(k * 1.12, .40, 2.75, .10, .45, 1.15, bk, pl); m.box(k * 1.115, 1.42, 2.5, .03, .05, .20, ch, cm); }
  m.quad([-.96, 1.66, 3.915], [.96, 1.66, 3.915], [.90, 2.50, 3.575], [-.90, 2.50, 3.575], bk, gl); m.box(0, 2.62, 3.52, 1.9, .06, .34, bk, pl); for (const x of [-.7, -.35, 0, .35, .7]) m.box(x, 2.84, 3.25, .14, .06, .08, [1, .5, .08, .12], [.3, 0, MAT.STD]);
  m.box(0, .86, 4.0, 1.5, .52, .05, bk, pl); for (let i = 0; i < 5; i++) m.box(0, .90 + i * .10, 4.03, 1.44, .028, .03, ch, cm); m.box(0, .36, 3.98, 2.16, .34, .20, [.03, .03, .032, 0], pl, .98, .8); for (const k of [-1, 1]) { m.box(k * .92, .80, 3.93, .30, .20, .12, [.9, .9, .95, 0], [.1, 0, MAT.HEAD]); m.box(k * .92, 1.02, 3.92, .30, .05, .11, [1, .4, .03, .10], [.3, 0, MAT.STD]); }
  // фургон: рёбра, окантовка, двери, отбойник
  m.box(0, .82, -1.15, 2.44, 2.72, 5.7, [.60, .60, .59, 0], [.45, .1, MAT.STD]); m.box(0, 3.50, -1.15, 2.50, .09, 5.76, ch, [.35, .8, MAT.STD]); m.box(0, .76, -1.15, 2.50, .12, 5.76, ch, [.35, .8, MAT.STD]); for (const k of [-1, 1]) { for (const z of [-4.0, 1.7]) m.box(k * 1.225, .82, z, .07, 2.7, .07, ch, [.35, .8, MAT.STD]); m.box(k * .31, 1.0, -4.02, .04, 2.3, .05, ch, cm); m.box(k * .85, .18, -3.55, .42, .50, .03, bk, pl); m.box(k * 1.15, .45, .55, .06, .34, 1.9, [.35, .35, .36, 0], pl); for (let i = 0; i < 6; i++) m.box(k * 1.235, .80, -3.7 + i * 1.02, .02, .05, .30, [1, .45, .03, .02], [.4, 0, MAT.STD, .5]); }
  m.box(0, .95, -4.02, .02, 2.5, .03, bk, pl); m.box(0, .38, -3.95, 2.1, .12, .10, [.7, .7, .68, 0], pl); m.cyl(-.75, .62, .7, .30, .30, 1.0, 12, 'x', ch, cm);
  for (const k of [-1, 1]) { const x = k * 1.232; m.quad([x, 1.25, k * 1.35], [x, 1.25, k * -3.65], [x, 3.25, k * -3.65], [x, 3.25, k * 1.35], [1, 1, 1, .12], [.5, 0, MAT.SIGN, .3], cellUV(k > 0 ? 6 : 12)); m.box(k * .98, .56, -4.02, .34, .16, .06, [1, 0, 0, 0], [.2, 0, MAT.TAIL]); }
  return m;
}
const TRUCK = { id: 'truck', L: 4.0, W: 1.22, wr: .48, ww: .34, wf: 2.7, wb: -2.6, heavy: true };

function buildHeli() { // вертолёт, нос в +Z
  const m = new Mesh(), b = [.05, .07, .13, 0], w = [.75, .76, .78, 0], t = [.4, .1, MAT.STD], pts = [];
  for (const [z, r, y] of [[-2.6, .22, 1.9], [-1.4, .75, 1.55], [0, 1.05, 1.35], [1.3, .95, 1.25], [2.2, .55, 1.05], [2.55, .1, .95]]) pts.push(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * 6.283; return [Math.sin(a) * r, y - Math.cos(a) * r * .92, z]; }));
  m.grid(pts, r => r > 2 ? [.01, .012, .02, 0] : b, t); m.box(0, 1.75, -5, .3, .34, 5.2, w, t, .8); m.box(0, 1.8, -7.4, .1, 1.5, .8, b, t, 1, .5); for (const s of [-1, 1]) { m.box(s * .95, 0, .1, .1, .1, 3.6, b, t); for (const z of [-.9, 1]) m.box(s * .8, .08, z, .07, .6, .07, b, t); } m.box(0, 2.2, 0, .2, .55, .2, b, t); m.box(0, .22, 1.7, .5, .3, .5, [1, 1, .95, 1], [.2, 0, MAT.STD]); return m;
}
function buildRotor() { const m = new Mesh(); for (let i = 0; i < 2; i++) m.box(0, 0, 0, i ? .26 : 11, .05, i ? 11 : .26, [.03, .03, .035, 0], [.7, 0, MAT.STD]); return m; }
function buildSpikes(w) { const m = new Mesh(); m.box(0, .01, 0, w, .05, .5, [.6, .45, .02, 0], [.8, 0, MAT.STD]); for (let i = 0; i < w * 5; i++) for (const z of [-.13, .13]) m.box(-w / 2 + .1 + i / 5, .05, z, .06, .13, .06, [.55, .56, .6, .05], [.3, .7, MAT.STD], .1, .1); return m; }

function buildPanel(k) { const m = new Mesh(), t = [.35, 0, MAT.PAINT], w = [1, 1, 1, 0], d = [.02, .02, .022, 0]; if (k) { m.box(0, 0, 0, 1.3, .16, .10, w, t, .92, .7); m.box(0, .02, -.06, 1.1, .07, .04, d, [.8, 0, MAT.STD]); } else { m.box(0, 0, 0, .62, .035, .48, w, t, .85, .8); m.box(0, -.01, 0, .55, .012, .42, d, [.8, 0, MAT.STD]); } return m; }
function buildPerson(seed) { const m = new Mesh(), R = M.rng(seed * 7 + 3), w = [1, 1, 1, 0], pn = [.05, .055, .075, 0], t = [.85, 0, MAT.STD, .1]; fan(m, R, 0, 0, 0, [1, 1, 1], { k: 1.72, w: seed % 2 ? 0 : 1 }); if (seed % 2) { m.cyl(.36, 1.30, .1, .015, .015, .8, 5, 'y', pn, t); m.cyl(.30, 2.02, .1, .62, .04, .22, 9, 'y', w, [.85, 0, MAT.STD]); } return m; }
function buildCone() { const m = new Mesh(), t = [.7, 0, MAT.STD]; m.box(0, 0, 0, .46, .05, .46, [.03, .03, .03, 0], t); m.cyl(0, .05, 0, .17, .11, .26, 10, 'y', [.85, .16, .02, 0], t); m.cyl(0, .31, 0, .11, .085, .14, 10, 'y', [.8, .8, .78, .02], t); m.cyl(0, .45, 0, .085, .035, .26, 10, 'y', [.85, .16, .02, 0], t); return m; }
function buildCrate() { const m = new Mesh(), t = [.8, 0, MAT.STD]; for (const s of [-1, 1]) m.box(s * .8, 0, 0, .08, 1, .4, [.5, .5, .5, 0], t, 1, .2); for (const y of [.35, .72]) for (let i = 0; i < 6; i++) m.box(-.875 + i * .35, y, 0, .35, .22, .06, i % 2 ? [.75, .06, .03, .02] : [.8, .8, .78, .02], t); return m; }
