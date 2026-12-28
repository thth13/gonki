'use strict';
// Аркадная физика: скорость в мировых осях, боковое сцепление, занос, прыжки, стенки, удары
const UPG = { engine: ['Мотор', .05, .09], tires: ['Шины', .055, 0], nitro: ['Нитро', .22, 0], gear: ['Трансмиссия', .07, .02] };

class Car {
  constructor(spec, o = {}) {
    this.spec = spec; this.name = o.name || spec.name; this.col = o.col || M.lin(spec.col || 0x888888); this.matte = o.matte || 0; this.glow = o.glow || null; this.rim = o.rim || 0;
    const u = o.upg || {}; const e = u.engine || 0, t = u.tires || 0, g = u.gear || 0;
    this.vmax = spec.v * (1 + .035 * e + .02 * g); this.acc = spec.a * (1 + .06 * e + .06 * g); this.grip = spec.g * (1 + .055 * t); this.nitroK = 1 + .22 * (u.nitro || 0);
    this.x = this.y = this.z = this.h = this.vx = this.vz = this.vy = this.w = 0; this.s = this.d = this.i = 0; this.lap = -1;
    this.steer = 0; this.nitro = .5; this.boost = 0; this.drift = false; this.slip = 0; this.driftT = 0; this.roll = this.pitch = 0; this.spin = 0; this.air = 0; this.brake = 0; this.thr = 0; this.rpm = 0; this.gear = 1; this.shift = 0; this.lx = this.lz = 0;
    this.mass = spec.heavy ? 4 : spec.police ? 1.25 : 1; this.hitT = 0; this.up = [0, 1, 0]; this.gh = null; this.inp = { steer: 0, thr: 0, brk: 0, hb: 0, nit: 0 }; this.skidP = [null, null]; this.limit = 1; this.fx = {};
  }
  place(T, s, d, h) { const p = T.pos(s, d); this.x = p.x; this.z = p.z; this.y = p.y; this.h = h == null ? p.h : h; const q = T.project(p.x, p.z); this.i = q.i; this.s = q.s; this.d = q.d; this.vx = this.vz = this.vy = this.w = 0; this.gh = null; this.up = T.up(p.p); this.skidP = [null, null]; }
  get speed() { return Math.hypot(this.vx, this.vz); }
  get prog() { return this.lap * 1e5 + this.s; }
  step(T, dt, ev) {
    const I = this.inp, f0 = Math.sin(this.h), f1 = Math.cos(this.h), r0 = -f1, r1 = f0; // вперёд и вправо
    let vf = this.vx * f0 + this.vz * f1, vr = this.vx * r0 + this.vz * r1; const v = Math.hypot(vf, vr), ground = this.air < .12;
    const sr = I.steer !== 0 && Math.sign(I.steer) === Math.sign(this.steer) || this.steer === 0 ? 5.2 : 9; this.steer += M.clamp(I.steer - this.steer, -sr * dt, sr * dt);
    this.boost = I.nit && this.nitro > .001 && vf > 4 ? Math.min(1, this.boost + dt * 5) : Math.max(0, this.boost - dt * 3);
    if (I.nit && this.nitro > 0 && vf > 4) this.nitro = Math.max(0, this.nitro - dt * .30 / this.nitroK);
    // тяга
    const vm = this.vmax * this.limit * (1 + .20 * this.boost), a0 = this.acc * (1 + .75 * this.boost) * (this.drift ? .8 : 1); let ax = 0;
    if (ground) {
      if (I.thr > 0) { const q = M.clamp(vf / vm, -1, 1.5); ax += I.thr * a0 * (this.man ? this.tq || 1 : 1) * (1 - Math.pow(Math.max(0, q), 1.9)) * (this.shift > 0 ? .45 : 1) * (vf < 22 ? .72 + vf * .0127 : 1); }
      if (I.brk > 0) ax += vf > 1 ? -I.brk * 21 : (vf > -14 ? -I.brk * 9 : 0);
      ax -= (I.thr > .1 ? 0 : 1.6 + Math.abs(vf) * .022) * Math.sign(vf) * Math.min(1, Math.abs(vf)); if (vf > vm) ax -= (vf - vm) * .8;
      ax -= 9.8 * .62 * T.gy[this.i] * Math.sign(f0 * T.tx[this.i] + f1 * T.tz[this.i] || 1);
      if (I.hb) ax -= Math.sign(vf) * Math.min(Math.abs(vf), 1) * 5.5;
    }
    // занос
    const slipA = v > 4 ? Math.atan2(vr, Math.abs(vf)) : 0; this.slip = slipA; const dr = this.spec.dr;
    if (ground && !this.drift && v > 13 && ((I.hb && Math.abs(this.steer) > .25) || (I.brk > .5 && Math.abs(this.steer) > .7 && v > 24) || Math.abs(slipA) > .30)) { this.drift = true; this.driftT = 0; }
    if (this.drift) { this.driftT += dt; if (v < 9 || (!I.hb && this.driftT > .35 && Math.abs(slipA) < .075)) this.drift = false; }
    const gr = this.grip * (T.def.gripK ? (this.spec.rally ? .97 : T.def.gripK) : this.spec.rally ? 1 : T.def.env.wet ? .93 : 1), yMax = gr * 1.04 / Math.max(v, 7), kin = Math.abs(vf) / 5.2;
    let yT = -this.steer * Math.min(kin, yMax, 1.9) * (vf < -.5 ? -1 : 1), yk = 9;
    if (this.drift) {
      const ex = slipA * Math.sign(vf); // угол заноса, >0 — корму несёт влево
      const lim = .55 + dr * .28; yT = -this.steer * Math.min(1.75, yMax * 1.75 + .25); if (I.hb) yT *= 1.22;
      const over = Math.abs(ex) - lim; if (over > 0 && Math.sign(yT) === Math.sign(ex)) yT *= Math.max(0, 1 - over * 4); yT -= ex * (I.hb ? .35 : 1.5 - .5 * dr) * (Math.abs(this.steer) > .15 && Math.sign(this.steer) === -Math.sign(ex) ? .45 : 1.25); yk = 6;
    }
    if (ground) this.w = M.damp(this.w, yT, yk, dt); else this.w *= Math.exp(-dt * .8);
    if (this.hitT > 0) { this.hitT -= dt; }
    this.h = M.wrapPi(this.h + this.w * dt);
    if (ground) {
      const hold = this.drift ? gr * (I.hb ? .34 : .60 - .08 * dr) : gr * 1.12, dv = M.clamp(-vr * (this.drift ? 3.4 : 14) * dt, -hold * dt, hold * dt); vr += dv;
      if (this.drift && vf > 0) { vf += Math.abs(dv) * (I.thr > .1 ? .36 : .10); }
      vf += ax * dt;
    }
    this.vx = f0 * vf + r0 * vr; this.vz = f1 * vf + r1 * vr; this.x += this.vx * dt; this.z += this.vz * dt; this.vf = vf; this.vr = vr;
    // привязка к трассе и высота
    const q = T.project(this.x, this.z, this.i), ds = q.s - this.s; if (ds < -T.len / 2) { this.lap++; this.crossed = true; } else if (ds > T.len / 2) { this.lap--; } this.s = q.s; this.i = q.i; this.d = q.d;
    const lim = T.edge - this.spec.W * (.9 + .9 * Math.abs(Math.sin(this.h - Math.atan2(T.tx[q.i], T.tz[q.i]))));
    if (Math.abs(this.d) > lim) this.wall(T, lim, dt, ev);
    const p = T.at(this.s), gy = p.y - this.d * p.bank;
    if (this.gh == null) { this.gh = gy; this.y = gy; } const gv = M.clamp((gy - this.gh) / dt, -30, 30); this.gh = gy; this.vy -= 21 * dt; let ny = this.y + this.vy * dt;
    if (ny <= gy + .004) { const imp = gv - this.vy; if (this.airT > .28 && ev) ev('land', this, { t: this.airT, imp }); if (imp > 3) this.pitchV = -imp * .02; ny = gy; this.vy = gv; this.airT = 0; this.air = 0; } else { this.air = ny - gy; if (this.air > .12) this.airT = (this.airT || 0) + dt; }
    this.y = ny;
    const U = T.up(p), k = this.air > .12 ? 1.2 : 13; for (let j = 0; j < 3; j++) this.up[j] = M.damp(this.up[j], U[j], k, dt); this.up = M.norm(this.up);
    // подвеска
    const latA = this.w * vf; this.roll = M.damp(this.roll, M.clamp(latA * .0030 + (this.drift ? vr * .004 : 0), -.09, .09), 7, dt); this.pitch = M.damp(this.pitch, M.clamp(-ax * .0024 - this.boost * .012, -.05, .055) + (this.air > .12 ? .05 : 0), 6, dt);
    this.spin += vf / this.spec.wr * dt; this.brake = I.brk > .1 && vf > 1 ? 1 : 0; this.thr = I.thr;
    // коробка передач (для звука и тахометра)
    const G = 6, sp = Math.max(0, vf) / this.vmax, gU = [.17, .32, .48, .65, .83, 9], gD = [0, .13, .27, .42, .58, .76]; this.shift = Math.max(0, this.shift - dt);
    if (this.man) { const q = this.shq || 0; this.shq = 0; if (q > 0 && this.gear < G || q < 0 && this.gear > 1 && sp < gU[this.gear - 2] * 1.04) { this.gear += q; this.shift = .10; if (ev) ev('shift', this); } if (vf < 1) this.gear = 1; } else if (sp > gU[this.gear - 1] && this.gear < G) { this.gear++; this.shift = .13; if (ev) ev('shift', this); } else if (this.gear > 1 && sp < gD[this.gear - 1]) { this.gear--; }
    const lo = this.gear > 1 ? gD[this.gear - 1] * .62 : 0, hi = this.gear < G ? gU[this.gear - 1] : 1.1; const rp = M.clamp(.22 + .78 * (sp - lo) / (hi - lo), .16, 1.04); if (this.man) this.tq = this.gear < G && rp > 1.02 ? 0 : rp < .5 ? .45 + rp * 1.1 : rp > .72 ? 1.07 : 1; this.rpm = M.damp(this.rpm, this.drift && I.thr ? Math.max(rp, .82) : rp, 14, dt);
  }
  wall(T, lim, dt, ev) {
    const sd = Math.sign(this.d), tx = T.tx[this.i], tz = T.tz[this.i], nx = -tz * sd, nz = tx * sd, over = Math.abs(this.d) - lim; this.x -= nx * over; this.z -= nz * over; this.d = sd * lim;
    const vn = this.vx * nx + this.vz * nz; if (vn <= 0) return; const vt = this.vx * tx + this.vz * tz, dir = Math.sign(vt) || 1; const loss = Math.min(Math.abs(vt), vn * .42 + 5 * dt);
    this.vx = tx * (vt - dir * loss) - nx * vn * .28; this.vz = tz * (vt - dir * loss) - nz * vn * .28;
    const ta = Math.atan2(tx * dir, tz * dir), f = Math.cos(this.h - Math.atan2(tx, tz)); if (f * dir > -.2) { const e = M.wrapPi(ta - this.h); this.h += e * Math.min(1, .10 + vn * .018); this.w *= .3; }
    if (vn > 5) this.drift = false; if (ev) ev('wall', this, { v: vn, x: this.x + nx * this.spec.W, z: this.z + nz * this.spec.W, nx, nz });
  }
}

function collide(a, b, ev) {
  if (Math.abs(a.x - b.x) > 8 || Math.abs(a.z - b.z) > 8 || Math.abs(a.y - b.y) > 2.2) return;
  let best = null, pen = 0; const ca = circ(a), cb = circ(b), rr = a.spec.W * 1.04 + b.spec.W * 1.04;
  for (const p of ca) for (const q of cb) { const dx = q[0] - p[0], dz = q[1] - p[1], d = Math.hypot(dx, dz); if (rr - d > pen) { pen = rr - d; best = [dx / (d || 1), dz / (d || 1), (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, p[2], q[2]]; } }
  if (!best) return; const [nx, nz, px, pz, oa, ob] = best, im = 1 / a.mass, jm = 1 / b.mass, S = im + jm; a.x -= nx * pen * im / S; a.z -= nz * pen * im / S; b.x += nx * pen * jm / S; b.z += nz * pen * jm / S;
  const rv = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz; if (rv >= 0) return; const j = -rv * 1.28 / S; a.vx -= j * im * nx; a.vz -= j * im * nz; b.vx += j * jm * nx; b.vz += j * jm * nz;
  const tw = (c, o, sx, m) => { const f0 = Math.sin(c.h), f1 = Math.cos(c.h); c.w += M.clamp((f1 * sx[0] - f0 * sx[1]) * o * j * m * .055, -1.6, 1.6); }; tw(a, oa, [-nx, -nz], im); tw(b, ob, [nx, nz], jm); if (ev) ev('crash', a, { b, v: -rv, x: px, z: pz, nx, nz });
}
const circ = c => { const f0 = Math.sin(c.h), f1 = Math.cos(c.h), k = c.spec.L - c.spec.W; return [-1, 0, 1].map(o => [c.x + f0 * k * o, c.z + f1 * k * o, o]); };

// Управление соперником
function aiDrive(c, G, dt) {
  const T = G.track, A = c.ai, v = c.speed, look = 8 + v * (A.lk || .33); let off = T.line[Math.floor((c.s + look) / T.ds) % T.N] * .92;
  // объезд
  A.av = M.damp(A.av || 0, 0, .9, dt); for (const o of G.solid) { if (o === c) continue; let ds = o.s - c.s; if (ds < -T.len / 2) ds += T.len; if (ds > T.len / 2) ds -= T.len; const ov = o.vx * Math.sin(c.h) + o.vz * Math.cos(c.h), cl = v - ov; if (ds > 0 && ds < 9 + cl * 1.5 && cl > .5 && Math.abs(o.d - (c.d + (off + A.av - c.d) * Math.min(1, ds / 30))) < 2.7) { const side = o.d > 0 && o.d - 3.2 > -T.hw + 1 ? -1 : o.d <= 0 ? 1 : (c.d > o.d ? 1 : -1); A.av = M.damp(A.av, o.d + side * 3.5 - off, 5, dt); } }
  off = A.fix != null ? A.fix : M.clamp(off + A.av + (A.lane || 0), -T.hw + 1.4, T.hw - 1.4); let tx, tz, vt = A.prof[Math.floor((c.s + v * .34) / T.ds) % T.N] * A.skill;
  if (A.chase) { // полиция: идёт на таран, когда рядом
    const P = A.chase; let ds = P.s - c.s; if (ds < -T.len / 2) ds += T.len; if (ds > T.len / 2) ds -= T.len;
    if (Math.abs(ds) < 45) { const q = T.pos(P.s + M.clamp(P.speed * .22, 0, 9) + (ds < 0 ? 4 : 0), M.clamp(P.d, -T.hw, T.hw)); tx = q.x; tz = q.z; vt = Math.min(vt * 1.12, P.speed + (ds > 0 ? 5 + ds * .35 : ds > -5 ? 1 : -8)); } else vt *= 1.1;
    if (ds < -60) vt = Math.min(vt, P.speed * .75);
  }
  if (tx === undefined) { const q = T.pos(c.s + look, off); tx = q.x; tz = q.z; }
  const e = M.wrapPi(Math.atan2(tx - c.x, tz - c.z) - c.h), I = c.inp; { // угловая скорость, нужная для дуги через целевую точку, в долях доступной
    const L = Math.max(6, Math.hypot(tx - c.x, tz - c.z)), gr = c.grip * (T.def.gripK || (T.def.env.wet ? .93 : 1)), can = Math.min(Math.max(v, 3) / 5.2, gr * 1.04 / Math.max(v, 7), 1.9); I.steer = M.clamp(-(2 * Math.max(v, 4) * Math.sin(M.clamp(e, -1.5, 1.5)) / L) * 1.12 / can, -1, 1); } I.thr = v < vt ? 1 : 0; I.brk = v > vt + 1 ? Math.min(1, (v - vt) * .3) : 0; I.hb = 0;
  I.nit = A.nit && c.nitro > .25 && Math.abs(e) < .06 && vt > c.vmax * .95 && c.nitro > (c.boost > 0 ? .02 : .6) ? 1 : c.boost > .3 && c.nitro > .03 && Math.abs(e) < .1 ? 1 : 0; c.nitro = Math.min(1, c.nitro + dt * .035);
  // выбраться, если застрял
  if (v < 2.5 && G.time > 2) A.stuck = (A.stuck || 0) + dt; else A.stuck = Math.max(0, (A.stuck || 0) - dt * 2); if (A.stuck > 1.6) { A.rev = 1.1; A.stuck = 0; } if (A.rev > 0) { A.rev -= dt; I.thr = 0; I.brk = 1; I.steer = -I.steer; }
}
