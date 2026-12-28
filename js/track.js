'use strict';
// Описание трасс: контрольные точки [x, z, y], атмосфера, наполнение
const TRACKS = [
  {
    id: 'bay', name: 'Набережная', sub: 'Закат, пальмы, длинные прямые', hw: 10, kind: 'coast', seed: 11,
    pts: [[0, 0, 6], [40, 220, 6], [60, 430, 7], [170, 590, 10], [350, 640, 15], [470, 530, 22], [450, 370, 26], [540, 240, 24], [720, 230, 20], [860, 330, 24], [1010, 420, 30], [1170, 350, 26], [1200, 170, 18], [1090, 20, 13], [920, -30, 10], [800, -140, 9], [760, -300, 8], [610, -390, 7], [430, -350, 6], [300, -430, 6], [140, -420, 6], [20, -260, 6]],
    env: { sun: [-.80, .17, .34], night: .30, sunC: [4.2, 1.95, .82], disk: 16, zenith: [.10, .17, .42], stars: .15, horizon: [.95, .42, .22], clouds: .75, glow: [1.5, .52, .16], wet: 0, amb: [.44, .36, .47], windows: .34, fog: [.60, .32, .25], fogD: .00062, terA: [.20, .145, .085], terB: [.062, .085, .024], terC: [.17, .12, .085], snow: 9999, lampC: [1, .62, .28], lamp: .55, exposure: .92, rain: 0 },
    tunnels: [], traffic: 16,
  },
  {
    id: 'city', name: 'Неоновый квартал', sub: 'Ночной ливень, узкие улицы', hw: 9, kind: 'city', seed: 23,
    pts: [[0, 0, 4], [0, 200, 4], [0, 370, 4], [70, 460, 4], [210, 470, 6], [330, 480, 10], [410, 560, 12], [420, 700, 10], [500, 790, 7], [650, 790, 4], [760, 720, 4], [780, 580, 4], [770, 430, 4], [690, 340, 4], [560, 310, 4], [480, 220, 3], [500, 90, 2], [610, 20, 2], [760, 30, 3], [860, -60, 4], [840, -210, 5], [710, -270, 5], [540, -250, 4], [370, -260, 4], [240, -330, 4], [90, -300, 4], [10, -180, 4]],
    env: { sun: [.35, .62, -.45], night: 1, sunC: [.10, .14, .24], disk: 0, zenith: [.010, .014, .032], stars: 0, horizon: [.085, .055, .095], clouds: 1, glow: [.05, .02, .06], wet: 1, amb: [.052, .056, .088], windows: .42, fog: [.060, .042, .072], fogD: .0021, terA: [.035, .036, .04], terB: [.03, .032, .034], terC: [.05, .05, .055], snow: 9999, lampC: [1, .56, .22], lamp: 1.35, exposure: 1.25, rain: 1 },
    tunnels: [[.30, .37]], traffic: 14,
  },
  {
    id: 'pass', name: 'Седой перевал', sub: 'Рассвет, серпантин, трамплины', hw: 8.5, kind: 'mount', seed: 37,
    pts: [[0, 0, 40], [30, 190, 44], [130, 330, 56], [300, 370, 72], [440, 300, 86], [560, 380, 100], [560, 540, 116], [440, 640, 130], [440, 790, 142], [580, 880, 150], [760, 850, 146], [850, 710, 134], [810, 550, 124], [890, 420, 112], [1060, 400, 100], [1150, 270, 92], [1080, 120, 84], [920, 90, 74], [800, 170, 70], [660, 130, 66], [620, -30, 58], [700, -180, 50], [640, -330, 44], [470, -360, 40], [330, -270, 40], [180, -300, 38], [40, -190, 38]],
    env: { sun: [.62, .33, .55], night: .0, sunC: [3.7, 2.75, 1.85], disk: 14, zenith: [.13, .27, .60], stars: 0, horizon: [.70, .66, .66], clouds: .55, glow: [.62, .40, .20], wet: 0, amb: [.62, .72, .90], windows: 0, fog: [.56, .60, .70], fogD: .00072, terA: [.085, .105, .035], terB: [.045, .070, .022], terC: [.20, .185, .17], snow: 175, lampC: [1, .7, .4], lamp: 0, exposure: .82, rain: 0 },
    tunnels: [[.615, .665]], traffic: 9,
  },
  {
    id: 'salt', name: 'Соляной тракт', sub: 'Полдень, пыль, максималка', hw: 11, kind: 'desert', seed: 53, cover: 2,
    pts: [[0, 0, 12], [0, 260, 12], [40, 520, 16], [180, 690, 24], [400, 720, 30], [600, 640, 28], [720, 470, 22], [900, 380, 20], [1120, 430, 26], [1280, 330, 34], [1300, 110, 36], [1170, -60, 30], [960, -110, 22], [800, -20, 18], [620, 60, 16], [470, -40, 15], [440, -230, 14], [300, -370, 13], [110, -330, 12], [10, -180, 12]], jumps: [.30, .56, .72],
    env: { sun: [-.42, .66, .38], night: 0, sunC: [3.3, 2.75, 2.0], disk: 16, zenith: [.07, .22, .60], stars: 0, horizon: [.66, .60, .52], clouds: .22, glow: [.45, .34, .20], wet: 0, amb: [.46, .47, .52], windows: 0, fog: [.62, .50, .37], fogD: .00062, terA: [.34, .215, .115], terB: [.42, .30, .185], terC: [.36, .165, .085], snow: 9999, lampC: [1, .7, .4], lamp: 0, exposure: .70, rain: 0 },
    tunnels: [], traffic: 10,
  },
  {
    id: 'polar', name: 'Полярная ночь', sub: 'Сияние, снег, скользко', hw: 9, kind: 'snow', seed: 71, cover: 1, gripK: .84, aurora: 1,
    pts: [[0, 0, 20], [20, 180, 22], [120, 320, 28], [90, 490, 36], [200, 630, 42], [380, 620, 44], [470, 480, 40], [620, 420, 34], [760, 520, 32], [920, 560, 36], [1060, 450, 42], [1040, 270, 46], [900, 180, 44], [870, 20, 38], [980, -120, 34], [900, -280, 30], [720, -300, 28], [590, -190, 28], [480, -40, 30], [330, -20, 30], [250, -160, 26], [280, -330, 22], [150, -430, 20], [10, -340, 19], [-20, -160, 19]], jumps: [.40],
    env: { sun: [.42, .50, -.55], night: .85, sunC: [.30, .42, .62], disk: 0, zenith: [.010, .022, .055], stars: 1, horizon: [.040, .095, .125], clouds: .12, glow: [.02, .06, .07], wet: 0, amb: [.085, .125, .19], windows: .5, fog: [.050, .095, .13], fogD: .0014, terA: [.56, .64, .76], terB: [.70, .77, .86], terC: [.13, .14, .17], snow: 9999, lampC: [1, .60, .27], lamp: 1.1, exposure: 1.15, rain: 0 },
    tunnels: [[.70, .735]], traffic: 9,
  },
  {
    id: 'port', name: 'Грузовой порт', sub: 'Туман, шпильки, контейнеры', hw: 8.5, kind: 'port', seed: 97,
    pts: [[0, 0, 4], [0, 150, 4], [10, 290, 4], [80, 360, 4], [170, 330, 4], [200, 230, 4], [260, 160, 5], [345, 200, 6], [360, 310, 7], [430, 390, 7], [540, 380, 6], [600, 300, 5], [590, 190, 4], [500, 120, 4], [470, 20, 4], [540, -60, 4], [650, -70, 4], [700, -160, 4], [640, -250, 4], [520, -250, 4], [420, -200, 4], [320, -130, 5], [230, -160, 5], [190, -260, 4], [90, -290, 4], [15, -220, 4], [0, -100, 4]],
    env: { sun: [-.55, .30, -.40], night: .62, sunC: [.42, .46, .60], disk: 0, zenith: [.030, .050, .085], stars: 0, horizon: [.17, .185, .20], clouds: .9, glow: [.10, .08, .07], wet: .55, amb: [.15, .17, .21], windows: .4, fog: [.135, .15, .165], fogD: .0030, terA: [.075, .075, .078], terB: [.06, .06, .064], terC: [.08, .08, .085], snow: 9999, lampC: [1, .74, .42], lamp: 1.25, exposure: 1.12, rain: 0 },
    tunnels: [], traffic: 7,
  },
  {
    id: 'lava', name: 'Чёрный пепел', sub: 'Извержение, лава, пепел', hw: 9.5, kind: 'lava', seed: 131, cover: 3, gripK: .95,
    pts: [[0, 0, 30], [10, 180, 32], [60, 340, 38], [190, 420, 46], [330, 370, 52], [400, 240, 50], [510, 150, 44], [650, 190, 40], [710, 330, 46], [690, 480, 56], [780, 600, 64], [930, 610, 66], [1030, 500, 58], [1010, 350, 48], [900, 240, 40], [870, 100, 34], [960, -20, 30], [940, -170, 28], [800, -240, 28], [650, -180, 30], [540, -60, 32], [400, -50, 34], [300, -150, 32], [180, -240, 30], [50, -180, 29]], jumps: [.24, .61],
    env: { sun: [-.05, .34, .94], night: .80, sunC: [.95, .30, .10], disk: 0, zenith: [.022, .018, .024], stars: .1, horizon: [.24, .070, .035], clouds: .9, glow: [.55, .15, .04], wet: 0, amb: [.15, .105, .115], windows: .3, fog: [.135, .050, .035], fogD: .0011, terA: [.040, .036, .036], terB: [.026, .024, .025], terC: [.060, .050, .048], snow: 9999, lampC: [1, .52, .20], lamp: .8, exposure: 1.2, rain: 0 },
    tunnels: [[.455, .485]], traffic: 9,
  },
  {
    id: 'maple', name: 'Кленовая долина', sub: 'Осень, листопад, деревня', hw: 8.5, kind: 'vale', seed: 151, cover: 4,
    pts: [[0, 0, 22], [0, 200, 24], [50, 370, 30], [190, 480, 38], [370, 460, 44], [490, 560, 50], [640, 630, 52], [800, 580, 46], [870, 430, 40], [780, 300, 36], [630, 270, 32], [560, 140, 26], [670, 30, 22], [850, 60, 20], [1010, 0, 18], [1040, -170, 17], [920, -290, 16], [740, -280, 16], [600, -180, 18], [440, -150, 20], [320, -270, 20], [170, -320, 20], [40, -200, 21]], jumps: [.36, .58],
    env: { sun: [.52, .27, -.62], night: 0, sunC: [3.5, 2.35, 1.25], disk: 15, zenith: [.12, .24, .50], stars: 0, horizon: [.78, .62, .46], clouds: .5, glow: [.95, .55, .22], wet: 0, amb: [.50, .50, .58], windows: 0, fog: [.60, .48, .35], fogD: .00085, terA: [.165, .125, .032], terB: [.085, .088, .026], terC: [.15, .125, .09], snow: 9999, lampC: [1, .7, .4], lamp: 0, exposure: .76, rain: 0 },
    tunnels: [], traffic: 9,
  },
];

class Track {
  constructor(def) {
    this.def = def; this.hw = def.hw; this.edge = def.hw + 1.4; // стенка
    const P = def.pts, n = P.length, raw = [];
    const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    for (let i = 0; i < n; i++) for (let k = 0; k < 40; k++) {
      const a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n], d = P[(i + 2) % n], t = k / 40;
      raw.push([cr(a[0], b[0], c[0], d[0], t), cr(a[2], b[2], c[2], d[2], t), cr(a[1], b[1], c[1], d[1], t)]);
    }
    let L = 0; const acc = [0]; for (let i = 0; i < raw.length; i++) { const a = raw[i], b = raw[(i + 1) % raw.length]; L += Math.hypot(b[0] - a[0], b[2] - a[2]); acc.push(L); }
    const N = this.N = Math.round(L / 5); this.len = L; this.ds = L / N;
    this.x = new Float32Array(N); this.y = new Float32Array(N); this.z = new Float32Array(N);
    for (let i = 0, j = 0; i < N; i++) {
      const s = i * this.ds; while (acc[j + 1] < s) j++; const t = (s - acc[j]) / (acc[j + 1] - acc[j]), a = raw[j], b = raw[(j + 1) % raw.length];
      this.x[i] = M.lerp(a[0], b[0], t); this.y[i] = M.lerp(a[1], b[1], t); this.z[i] = M.lerp(a[2], b[2], t);
    }
    const sm = (A, it) => { for (let k = 0; k < it; k++) { const B = A.slice(); for (let i = 0; i < N; i++) A[i] = (B[(i + N - 1) % N] + 2 * B[i] + B[(i + 1) % N]) / 4; } };
    sm(this.x, 10); sm(this.z, 10); sm(this.y, 14);
    // трамплины на перевале
    for (const f of def.jumps || (def.kind === 'mount' ? [.055, .46, .83] : [])) { const c = Math.round(f * N); for (let k = -9; k <= 9; k++) this.y[(c + k + N) % N] += 2.1 * Math.pow(Math.cos(k / 9 * Math.PI / 2), 2); }
    this.tx = new Float32Array(N); this.tz = new Float32Array(N); this.k = new Float32Array(N); this.gy = new Float32Array(N); this.bank = new Float32Array(N);
    for (let i = 0; i < N; i++) { const a = (i + N - 1) % N, b = (i + 1) % N, dx = this.x[b] - this.x[a], dz = this.z[b] - this.z[a], l = Math.hypot(dx, dz); this.tx[i] = dx / l; this.tz[i] = dz / l; this.gy[i] = (this.y[b] - this.y[a]) / l; }
    // кривизна: > 0 — поворот вправо
    for (let i = 0; i < N; i++) { const a = (i + N - 1) % N, b = (i + 1) % N; this.k[i] = (this.tx[a] * -this.tz[b] + this.tz[a] * this.tx[b]) / (2 * this.ds); }
    sm(this.k, 4); for (let i = 0; i < N; i++) this.bank[i] = M.clamp(this.k[i] * 7, -.09, .09); sm(this.bank, 8);
    this.lampStep = L / (2 * Math.round(L / 84));
    this.buildLine();
  }
  // Гоночная траектория: выпрямляем линию в пределах дороги
  buildLine() {
    const N = this.N, o = new Float32Array(N), lim = this.hw - 2.9;
    for (const st of [16, 8, 4, 2, 1]) for (let it = 0; it < 70; it++) for (let i = 0; i < N; i++) {
      const a = (i + N - st) % N, b = (i + st) % N, rx = -this.tz[i], rz = this.tx[i];
      const mx = (this.x[a] - this.tz[a] * o[a] + this.x[b] - this.tz[b] * o[b]) / 2, mz = (this.z[a] + this.tx[a] * o[a] + this.z[b] + this.tx[b] * o[b]) / 2;
      o[i] = M.clamp(M.lerp(o[i], (mx - this.x[i]) * rx + (mz - this.z[i]) * rz, .5), -lim, lim);
    }
    this.line = o; const lk = this.lineK = new Float32Array(N), q = i => { i = (i + N) % N; return [this.x[i] - this.tz[i] * o[i], this.z[i] + this.tx[i] * o[i]]; };
    for (let i = 0; i < N; i++) { const a = q(i - 2), b = q(i), c = q(i + 2), A = Math.hypot(b[0] - a[0], b[1] - a[1]), B = Math.hypot(c[0] - b[0], c[1] - b[1]), C = Math.hypot(c[0] - a[0], c[1] - a[1]); lk[i] = 2 * Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / (A * B * C); }
  }
  speedProfile(grip, brake, vmax) {
    const N = this.N, v = new Float32Array(N); grip *= this.def.gripK || (this.def.env.wet ? .93 : 1); for (let i = 0; i < N; i++) v[i] = Math.min(vmax, Math.sqrt(grip / Math.max(this.lineK[i], 1e-4)));
    for (let i = 2 * N; i >= 0; i--) { const a = i % N, b = (i + 1) % N; v[a] = Math.min(v[a], Math.sqrt(v[b] * v[b] + 2 * brake * this.ds)); }
    return v;
  }
  // Положение на трассе: s вдоль, d вбок (+ вправо)
  project(x, z, hint) {
    const N = this.N; let best = 1e18, bi = 0;
    if (hint == null) { for (let i = 0; i < N; i++) { const a = x - this.x[i], b = z - this.z[i], q = a * a + b * b; if (q < best) { best = q; bi = i; } } }
    else for (let k = -10; k <= 10; k++) { const i = (hint + k + N) % N, a = x - this.x[i], b = z - this.z[i], q = a * a + b * b; if (q < best) { best = q; bi = i; } }
    const f = (x - this.x[bi]) * this.tx[bi] + (z - this.z[bi]) * this.tz[bi]; let s = bi * this.ds + f; s = (s % this.len + this.len) % this.len;
    const p = this.at(s); return { i: bi, s, d: (x - p.x) * -p.tz + (z - p.z) * p.tx };
  }
  at(s) {
    const N = this.N; s = (s % this.len + this.len) % this.len; const q = s / this.ds, i = Math.floor(q) % N, j = (i + 1) % N, t = q - Math.floor(q), L = M.lerp;
    let tx = L(this.tx[i], this.tx[j], t), tz = L(this.tz[i], this.tz[j], t); const l = Math.hypot(tx, tz); tx /= l; tz /= l;
    return { i, t, x: L(this.x[i], this.x[j], t), y: L(this.y[i], this.y[j], t), z: L(this.z[i], this.z[j], t), tx, tz, gy: L(this.gy[i], this.gy[j], t), bank: L(this.bank[i], this.bank[j], t), k: L(this.k[i], this.k[j], t) };
  }
  pos(s, d) { const p = this.at(s); return { x: p.x - p.tz * d, y: p.y - d * p.bank, z: p.z + p.tx * d, h: Math.atan2(p.tx, p.tz), p }; }
  up(p) { return M.norm([-p.gy * p.tx - p.tz * p.bank, 1, -p.gy * p.tz + p.tx * p.bank]); }
  inTunnel(s) { const f = s / this.len; return this.def.tunnels.some(t => f > t[0] && f < t[1]); }
  minDist(x, z) { let b = 1e18; for (let i = 0; i < this.N; i += 2) { const a = x - this.x[i], c = z - this.z[i], q = a * a + c * c; if (q < b) b = q; } return Math.sqrt(b); }
}

// Вариант трассы: другая погода и обратное направление
const SKIES = { own: 'Родная', sunset: 'Закат', rain: 'Ночной ливень', day: 'Ясный день', dawn: 'Рассвет' };
function trackDef(id, sky = 'own', rev = false) {
  const d = TRACKS.find(t => t.id === id), key = id + sky + (rev ? 'r' : ''); if (sky === 'own' && !rev) return { ...d, key };
  const o = { ...d, key, env: { ...d.env } }, src = { sunset: 'bay', rain: 'city', day: 'salt', dawn: 'pass' }[sky];
  if (src) {
    const e = TRACKS.find(t => t.id === src).env, k = { terA: d.env.terA, terB: d.env.terB, terC: d.env.terC, snow: d.env.snow }; o.env = { ...e, ...k };
    if (sky === 'rain') { const dim = d.kind === 'snow' ? .8 : .7; for (const t of ['terA', 'terB', 'terC']) o.env[t] = k[t].map(c => c * dim); if (d.cover) { o.cover = d.cover === 2 ? 0 : d.cover; if (d.cover === 1) { o.env.wet = 0; o.env.rain = 0; } } }
    if (d.kind === 'city' && sky !== 'rain') o.env.windows = .3; if (sky === 'day' && d.kind === 'snow') { o.env.exposure = .52; } if (sky !== 'rain') o.aurora = 0;
  }
  if (rev) { o.pts = [d.pts[0], ...d.pts.slice(1).reverse()]; o.tunnels = d.tunnels.map(([a, b]) => [1 - b, 1 - a]); o.jumps = (d.jumps || (d.kind === 'mount' ? [.055, .46, .83] : [])).map(f => 1 - f); }
  return o;
}
