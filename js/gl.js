'use strict';
// Рендер WebGL2: HDR + MSAA, тени, bloom, инстансинг
class Renderer {
  constructor(canvas) {
    this.cv = canvas;
    const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) throw new Error('Нужен браузер с поддержкой WebGL2');
    this.hdr = !!gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear');
    this.scale = 1; this.quality = 2; this.first = true;
    const P = (v, f) => this.program(v, f);
    this.pMain = P(VS_MAIN, FS_MAIN); this.pShadow = P(VS_SHADOW, FS_EMPTY); this.pSky = P(VS_FULL, FS_SKY); this.pPart = P(VS_PART, FS_PART);
    this.pSkid = P(VS_SKID, FS_SKID); this.pDown = P(VS_FULL, FS_DOWN); this.pUp = P(VS_FULL, FS_UP); this.pFinal = P(VS_FULL, FS_FINAL);
    this.frame = new Float32Array(48 + 15 * 4 + NLIGHTS * 8);
    this.ubo = gl.createBuffer(); gl.bindBuffer(gl.UNIFORM_BUFFER, this.ubo); gl.bufferData(gl.UNIFORM_BUFFER, this.frame.byteLength, gl.DYNAMIC_DRAW);
    gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, this.ubo);
    this.vaoEmpty = gl.createVertexArray();
    this.instBuf = gl.createBuffer(); this.instCap = 0;
    this.noiseTex = this.makeNoise();
    // Тени
    this.shTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.shTex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 2048, 2048);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.shFbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.shFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.shTex, 0); gl.drawBuffers([gl.NONE]);
    // Частицы
    this.maxPart = 6000; this.partData = new Float32Array(this.maxPart * 12); this.nPart = 0;
    this.partVao = gl.createVertexArray(); gl.bindVertexArray(this.partVao);
    const q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.partBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.partBuf); gl.bufferData(gl.ARRAY_BUFFER, this.partData.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(1 + i); gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(1 + i, 1); }
    // Следы шин: кольцевой буфер
    this.skidMax = 3000; this.skidN = 0; this.skidVao = gl.createVertexArray(); gl.bindVertexArray(this.skidVao);
    this.skidBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.skidBuf); gl.bufferData(gl.ARRAY_BUFFER, this.skidMax * 96, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
    this.atlas = null; this.w = 0; this.initEnv();
  }
  // Кубическая карта окружения для отражений в кузове: одна грань за кадр
  initEnv() {
    const gl = this.gl, mk = (n, f) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_CUBE_MAP, t); gl.texStorage2D(gl.TEXTURE_CUBE_MAP, Math.log2(n) + 1 | 0, f, n, n); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_CUBE_MAP, k, v); return t; };
    const N = this.envN = 256; this.envNo = mk(1, gl.RGBA8); gl.useProgram(this.pMain); gl.uniform1i(this.pMain.u.uCube, 4); this.envI = 0; this.envOk = 0; if (!this.hdr) return;
    this.envTex = mk(N, gl.RGBA16F); this.envFb = gl.createFramebuffer(); const d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, N, N); gl.bindFramebuffer(gl.FRAMEBUFFER, this.envFb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  bindCube(t, k) { const gl = this.gl; gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_CUBE_MAP, t); gl.useProgram(this.pMain); gl.uniform1f(this.pMain.u.uEnvK, k); }
  envFace(S, F) {
    const gl = this.gl, i = this.envI, N = this.envN, D = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]][i], U = [[0, -1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0], [0, -1, 0]][i], E = S.envAt, VP = M.mul(M.persp(Math.PI / 2, 1, .3, 3000), M.look(E, [E[0] + D[0], E[1] + D[1], E[2] + D[2]], U)), Q = this.envF || (this.envF = new Float32Array(F.length));
    Q.set(F); Q.set(VP, 0); Q.set(VP, 16); Q.set(this.LVP0 || F.subarray(32, 48), 32); Q[48] = E[0]; Q[49] = E[1]; Q[50] = E[2]; Q[96] = Q[97] = N; Q[98] = 0; gl.bindBuffer(gl.UNIFORM_BUFFER, this.ubo); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, Q);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.envFb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, this.envTex, 0); gl.viewport(0, 0, N, N); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 1000); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    this.bindCube(this.envNo, 0); let p = this.pMain; this.tex(0, this.shTex, p, 'uShadow'); this.tex(1, this.noiseTex, p, 'uNoise'); this.tex(2, this.atlas, p, 'uAtlas'); this.tex(3, this.noiseTex, p, 'uPrev'); const L = []; S.collectEnv(M.frustum(VP), E, L); this.drawBatches(L);
    p = this.pSky; gl.useProgram(p); gl.uniformMatrix4fv(p.u.uInv, false, this.invert(VP)); this.tex(1, this.noiseTex, p, 'uNoise'); gl.bindVertexArray(this.vaoEmpty); gl.drawArrays(gl.TRIANGLES, 0, 3); this.envI = (i + 1) % 6;
  }
  program(vs, fs) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h);
      if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error('Шейдер: ' + gl.getShaderInfoLog(h));
      gl.attachShader(p, h);
    }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Программа: ' + gl.getProgramInfoLog(p));
    const b = gl.getUniformBlockIndex(p, 'Frame'); if (b !== gl.INVALID_INDEX) gl.uniformBlockBinding(p, b, 0);
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    p.u = u; return p;
  }
  makeNoise() {
    // Бесшовный fbm: четыре независимых канала
    const S = 256, d = new Uint8Array(S * S * 4), R = M.rng(77);
    for (let ch = 0; ch < 4; ch++) {
      const acc = new Float32Array(S * S); let amp = 1, tot = 0;
      for (let f = 8; f <= 128; f *= 2) {
        const g = new Float32Array(f * f).map(() => R());
        for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
          const X = x / S * f, Y = y / S * f, i = X | 0, j = Y | 0; let u = X - i, v = Y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
          const a = g[j * f + i], b = g[j * f + (i + 1) % f], c = g[(j + 1) % f * f + i], e = g[(j + 1) % f * f + (i + 1) % f];
          acc[y * S + x] += amp * (a + (b - a) * u + (c - a) * v + (a - b - c + e) * u * v);
        }
        tot += amp; amp *= .55;
      }
      let mn = 9, mx = -9; for (const a of acc) { mn = Math.min(mn, a); mx = Math.max(mx, a); }
      for (let i = 0; i < S * S; i++) d[i * 4 + ch] = (acc[i] - mn) / (mx - mn) * 255;
    }
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, S, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const an = gl.getExtension('EXT_texture_filter_anisotropic'); this.aniso = an; if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return t;
  }
  setAtlas(canvas) {
    const gl = this.gl; this.atlas = this.atlas || gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.atlas);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, canvas); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (this.aniso) gl.texParameterf(gl.TEXTURE_2D, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  }
  mesh(m) {
    const gl = this.gl, k = m.pack(), vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, k.data, gl.STATIC_DRAW);
    const a = (i, n, t, nm, o) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, nm, 32, o); };
    a(0, 3, gl.FLOAT, false, 0); a(1, 4, k.hi ? gl.INT_2_10_10_10_REV : gl.BYTE, true, 12); a(2, 4, gl.UNSIGNED_BYTE, true, 16); a(3, 4, gl.UNSIGNED_BYTE, true, 20); a(4, 2, gl.FLOAT, false, 24);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, k.idx, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instBuf);
    for (let i = 5; i < 11; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); }
    gl.bindVertexArray(null);
    return { vao, vb, ib, n: k.idx.length, center: k.center, radius: k.radius };
  }
  free(m) { const gl = this.gl; gl.deleteVertexArray(m.vao); gl.deleteBuffer(m.vb); gl.deleteBuffer(m.ib); }
  resize() {
    const gl = this.gl, dpr = Math.min(window.devicePixelRatio || 1, 2), W = Math.max(2, Math.round(this.cv.clientWidth * dpr)), H1 = Math.max(2, Math.round(this.cv.clientHeight * dpr)), H = this.split ? H1 >> 1 : H1;
    // ограничиваем внутреннее разрешение
    const cap = [900, 1280, 1700][this.quality], k = Math.min(1, cap / Math.max(W, H * 1.2)) * this.scale, w = Math.max(2, Math.round(W * k)), h = Math.max(2, Math.round(H * k));
    if (this.cv.width !== W || this.cv.height !== H1) { this.cv.width = W; this.cv.height = H1; }
    if (w === this.w && h === this.h && this.msq === this.quality) return;
    this.w = w; this.h = h; this.msq = this.quality;
    if (this.tg) { for (const t of this.tg.tex) gl.deleteTexture(t); for (const f of this.tg.fbo) gl.deleteFramebuffer(f); for (const r of this.tg.rb) gl.deleteRenderbuffer(r); }
    const g = this.tg = { tex: [], fbo: [], rb: [], bloom: [] }, F = this.hdr ? gl.RGBA16F : gl.RGBA8;
    const mk = (w, h) => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, F, w, h);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); g.tex.push(t); g.fbo.push(f); return { t, f, w, h };
    };
    const smp = Math.min(this.quality > 0 ? 4 : 0, gl.getInternalformatParameter(gl.RENDERBUFFER, F, gl.SAMPLES)[0] || 0);
    g.ms = gl.createFramebuffer(); g.fbo.push(g.ms); gl.bindFramebuffer(gl.FRAMEBUFFER, g.ms);
    for (const [fmt, att] of [[F, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]]) {
      const r = gl.createRenderbuffer(); g.rb.push(r); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, smp, fmt, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, att, gl.RENDERBUFFER, r);
    }
    g.a = mk(w, h); g.b = mk(w, h);
    let bw = w, bh = h; for (let i = 0; i < 6; i++) { bw = Math.max(2, bw >> 1); bh = Math.max(2, bh >> 1); g.bloom.push(mk(bw, bh)); }
    this.first = true;
  }
  // batches: [{mesh, data:Float32Array(24*n), n}]
  drawBatches(list) {
    const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.instBuf);
    let tot = 0; for (const b of list) tot += b.n; if (!tot) return;
    if (tot > this.instCap) { this.instCap = Math.ceil(tot * 1.4); this.instArr = new Float32Array(this.instCap * 24); }
    let o = 0; for (const b of list) { b.off = o; this.instArr.set(b.n * 24 === b.data.length ? b.data : b.data.subarray(0, b.n * 24), o * 24); o += b.n; }
    gl.bufferData(gl.ARRAY_BUFFER, this.instCap * 96, gl.STREAM_DRAW); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.instArr, 0, tot * 24);
    this.rebatch(list);
  }
  rebatch(list) {
    const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.instBuf);
    for (const b of list) if (b.n) {
      gl.bindVertexArray(b.mesh.vao); for (let i = 0; i < 6; i++) gl.vertexAttribPointer(5 + i, 4, gl.FLOAT, false, 96, b.off * 96 + i * 16);
      gl.drawElementsInstanced(gl.TRIANGLES, b.mesh.n, gl.UNSIGNED_INT, 0, b.n);
    }
  }
  part(x, y, z, size, r, g, b, a, type, sx = 0, sy = 0, sz = 0) {
    if (this.nPart >= this.maxPart) return; const d = this.partData, i = this.nPart++ * 12;
    d[i] = x; d[i + 1] = y; d[i + 2] = z; d[i + 3] = size; d[i + 4] = r; d[i + 5] = g; d[i + 6] = b; d[i + 7] = a; d[i + 8] = sx; d[i + 9] = sy; d[i + 10] = sz; d[i + 11] = type;
  }
  skid(a, b, c, d, al, al2) { // a,b — прошлые точки кромок, c,d — новые
    const gl = this.gl, f = new Float32Array([...a, al, ...b, al, ...c, al2, ...b, al, ...d, al2, ...c, al2]);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.skidBuf); gl.bufferSubData(gl.ARRAY_BUFFER, this.skidN % this.skidMax * 96, f); this.skidN++;
  }
  clearSkids() { this.skidN = 0; }
  tex(unit, t, prog, name) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(prog.u[name], unit); }

  render(S) { // S: описание кадра
    const gl = this.gl, vi = S.view || 0; if (vi !== (this.vi || 0)) { const K = ['tg', 'w', 'h', 'msq', 'PVP', 'first'], o = this.vst || {}, c = {}; for (const k of K) { c[k] = this[k]; this[k] = o[k]; } this.vst = c; this.vi = vi; } this.resize(); const g = this.tg, asp = this.w / this.h, e = S.env;
    const V = M.look(S.eye, S.at, S.up), P = M.persp(S.fov, asp, S.znear || .25, 3600), VP = M.mul(P, V); this.VP = VP;
    if (this.first || !this.PVP) { this.PVP = VP; }
    // матрица теней с привязкой к текселям
    const sd = e.sun, f = M.norm([S.at[0] - S.eye[0], 0, S.at[2] - S.eye[2]]), R = S.shadowR || 75, c = [S.eye[0] + f[0] * R * .72, S.eye[1], S.eye[2] + f[2] * R * .72];
    const LV = M.look([c[0] + sd[0] * 300, c[1] + sd[1] * 300, c[2] + sd[2] * 300], c, [0, 1, 0]), tx = 2 * R / 2048;
    LV[12] = Math.round(LV[12] / tx) * tx; LV[13] = Math.round(LV[13] / tx) * tx;
    const LVP = M.mul(M.ortho(2 * R, 2 * R, 1, 620), LV);
    const F = this.frame; F.set(VP, 0); F.set(this.PVP, 16); F.set(LVP, 32); let o = 48; const p4 = (a, w) => { F[o] = a[0]; F[o + 1] = a[1]; F[o + 2] = a[2]; F[o + 3] = w; o += 4; };
    p4(S.eye, S.time); p4(sd, e.night); p4(e.sunC, e.disk); p4(e.zenith, e.stars); p4(e.horizon, e.clouds); p4(e.glow, e.wet); p4(e.amb, e.windows); p4(e.fog, e.fogD);
    p4(e.terA, S.hw || 9); p4(e.terB, S.lampStep || 40); p4(e.terC, e.snow); p4(e.lampC, e.lamp);
    p4([this.w, this.h, this.quality > 0 && !this.first && this.hdr ? 1 : 0], S.head ? S.head.k : 0); p4(S.head ? S.head.p : [0, 0, 0], S.aurora || 0); p4(S.head ? S.head.d : [0, 0, 1], S.cover || 0);
    for (let i = 0; i < NLIGHTS; i++) { const l = S.lights[i]; if (l) p4(l.p, l.r); else p4([0, 0, 0], 0); }
    for (let i = 0; i < NLIGHTS; i++) { const l = S.lights[i]; if (l) p4(l.c, l.road ? 1 : 0); else p4([0, 0, 0], 0); }
    const envOn = this.envTex && this.quality > 0 && S.collectEnv; if (envOn && !vi) { const n = this.first || !this.envOk ? 6 : 1; for (let k = 0; k < n; k++) this.envFace(S, F); this.bindCube(this.envTex, 1); gl.generateMipmap(gl.TEXTURE_CUBE_MAP); this.envOk = 1; } else if (!envOn) this.bindCube(this.envNo, 0); this.LVP0 = LVP;
    gl.bindBuffer(gl.UNIFORM_BUFFER, this.ubo); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, F);
    const fr = M.frustum(VP), lf = M.frustum(LVP), batches = S.collect(fr, lf);

    // 1. Тени
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shFbo); gl.viewport(0, 0, 2048, 2048); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.pShadow); gl.uniformMatrix4fv(this.pShadow.u.uL, false, LVP); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
    this.drawBatches(batches.shadow); gl.disable(gl.POLYGON_OFFSET_FILL);

    // 2. Сцена
    gl.bindFramebuffer(gl.FRAMEBUFFER, g.ms); gl.viewport(0, 0, this.w, this.h); gl.clearColor(0, 0, 0, 1000); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    let p = this.pMain; gl.useProgram(p); this.tex(0, this.shTex, p, 'uShadow'); this.tex(1, this.noiseTex, p, 'uNoise'); this.tex(2, this.atlas, p, 'uAtlas'); this.tex(3, g.b.t, p, 'uPrev');
    this.drawBatches(batches.main);
    p = this.pSky; gl.useProgram(p); gl.uniformMatrix4fv(p.u.uInv, false, this.invert(VP)); this.tex(1, this.noiseTex, p, 'uNoise'); gl.bindVertexArray(this.vaoEmpty); gl.drawArrays(gl.TRIANGLES, 0, 3);
    // 3. Прозрачное; в альфа-канале лежит глубина, её не трогаем
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false);
    if (batches.glass && batches.glass.length) { p = this.pMain; gl.useProgram(p); this.tex(0, this.shTex, p, 'uShadow'); this.tex(1, this.noiseTex, p, 'uNoise'); this.tex(2, this.atlas, p, 'uAtlas'); this.tex(3, g.b.t, p, 'uPrev'); this.drawBatches(batches.glass); }
    if (this.skidN) { gl.useProgram(this.pSkid); gl.bindVertexArray(this.skidVao); gl.drawArrays(gl.TRIANGLES, 0, Math.min(this.skidN, this.skidMax) * 6); }
    if (this.nPart) {
      p = this.pPart; gl.useProgram(p); gl.uniform3f(p.u.uR, V[0], V[4], V[8]); gl.uniform3f(p.u.uUp, V[1], V[5], V[9]); this.tex(1, this.noiseTex, p, 'uNoise');
      gl.bindVertexArray(this.partVao); gl.bindBuffer(gl.ARRAY_BUFFER, this.partBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.partData, 0, this.nPart * 12); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.nPart);
    }
    this.nPart = 0; gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, g.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, g.a.f); gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);

    // 4. Bloom
    gl.bindVertexArray(this.vaoEmpty); p = this.pDown; gl.useProgram(p); let src = g.a;
    g.bloom.forEach((b, i) => { gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.viewport(0, 0, b.w, b.h); this.tex(0, src.t, p, 'uT'); gl.uniform2f(p.u.uPx, 1 / src.w, 1 / src.h); gl.uniform1f(p.u.uFirst, i === 0 ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3); src = b; });
    p = this.pUp; gl.useProgram(p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = g.bloom.length - 1; i > 0; i--) { const s = g.bloom[i], d = g.bloom[i - 1]; gl.bindFramebuffer(gl.FRAMEBUFFER, d.f); gl.viewport(0, 0, d.w, d.h); this.tex(0, s.t, p, 'uT'); gl.uniform2f(p.u.uPx, 1 / s.w, 1 / s.h); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.disable(gl.BLEND);

    // 5. Финал
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); { const H = this.cv.height, h = this.split ? H >> 1 : H; gl.viewport(0, this.split && !vi ? H - h : 0, this.cv.width, h); } p = this.pFinal; gl.useProgram(p);
    this.tex(0, g.a.t, p, 'uT'); this.tex(1, g.bloom[0].t, p, 'uB'); this.tex(2, this.noiseTex, p, 'uNoise');
    { const d = e.sun, X = S.eye[0] + d[0] * 1e3, Y = S.eye[1] + d[1] * 1e3, Z = S.eye[2] + d[2] * 1e3, w = VP[3] * X + VP[7] * Y + VP[11] * Z + VP[15], x = (VP[0] * X + VP[4] * Y + VP[8] * Z + VP[12]) / w * .5 + .5, y = (VP[1] * X + VP[5] * Y + VP[9] * Z + VP[13]) / w * .5 + .5, on = w > 0 && e.disk > 0 && this.quality > 0 ? M.smooth(1.1, .35, Math.max(Math.abs(x - .5), Math.abs(y - .5))) : 0, m = Math.max(...e.sunC) || 1; gl.uniform4f(p.u.uS, x, y, on, 0); gl.uniform3f(p.u.uSC, e.sunC[0] / m * 1.5, e.sunC[1] / m * 1.5, e.sunC[2] / m * 1.5); }
    const q = S.post; gl.uniform4f(p.u.uP, q.speed, q.nitro, S.time, q.rain); gl.uniform4f(p.u.uG, e.exposure, q.sat, q.hit, 0); gl.uniform2f(p.u.uC, .5, .5); gl.uniform2f(p.u.uAsp, asp > 1 ? 1 : asp, asp > 1 ? 1 / asp : 1); gl.drawArrays(gl.TRIANGLES, 0, 3);
    [g.a, g.b] = [g.b, g.a]; this.PVP = VP; this.first = false;
  }
  invert(m) {
    const a = m, o = new Float32Array(16), s = [];
    const b0 = a[0] * a[5] - a[1] * a[4], b1 = a[0] * a[6] - a[2] * a[4], b2 = a[0] * a[7] - a[3] * a[4], b3 = a[1] * a[6] - a[2] * a[5], b4 = a[1] * a[7] - a[3] * a[5], b5 = a[2] * a[7] - a[3] * a[6],
      b6 = a[8] * a[13] - a[9] * a[12], b7 = a[8] * a[14] - a[10] * a[12], b8 = a[8] * a[15] - a[11] * a[12], b9 = a[9] * a[14] - a[10] * a[13], b10 = a[9] * a[15] - a[11] * a[13], b11 = a[10] * a[15] - a[11] * a[14];
    const d = 1 / (b0 * b11 - b1 * b10 + b2 * b9 + b3 * b8 - b4 * b7 + b5 * b6);
    o[0] = (a[5] * b11 - a[6] * b10 + a[7] * b9) * d; o[1] = (a[2] * b10 - a[1] * b11 - a[3] * b9) * d; o[2] = (a[13] * b5 - a[14] * b4 + a[15] * b3) * d; o[3] = (a[10] * b4 - a[9] * b5 - a[11] * b3) * d;
    o[4] = (a[6] * b8 - a[4] * b11 - a[7] * b7) * d; o[5] = (a[0] * b11 - a[2] * b8 + a[3] * b7) * d; o[6] = (a[14] * b2 - a[12] * b5 - a[15] * b1) * d; o[7] = (a[8] * b5 - a[10] * b2 + a[11] * b1) * d;
    o[8] = (a[4] * b10 - a[5] * b8 + a[7] * b6) * d; o[9] = (a[1] * b8 - a[0] * b10 - a[3] * b6) * d; o[10] = (a[12] * b4 - a[13] * b2 + a[15] * b0) * d; o[11] = (a[9] * b2 - a[8] * b4 - a[11] * b0) * d;
    o[12] = (a[5] * b7 - a[4] * b9 - a[6] * b6) * d; o[13] = (a[0] * b9 - a[1] * b7 + a[2] * b6) * d; o[14] = (a[13] * b1 - a[12] * b3 - a[14] * b0) * d; o[15] = (a[8] * b3 - a[9] * b1 + a[10] * b0) * d;
    return o;
  }
}
