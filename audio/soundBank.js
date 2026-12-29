// Every sound of the game, computed as samples. Written by qwen4-max, except the scraper, which plays scrapeSound.js; audioSynth.js plays it.
// loops and contacts are indexed by tool number, events by name. Each entry is (sampleRate, rnd, k) => samples.
const SOUND_BANK = (() => {
'use strict';

/* ============================ 基础工具 ============================ */
const PI = Math.PI, TAU = PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const dba = d => Math.pow(10, d / 20);
const nz = r => r() * 2 - 1;
const cy = (T, n) => n / T;                 // 循环内整数周期的频率

function pinkGen(rnd){
  let b0 = 0, b1 = 0, b2 = 0;
  return () => {
    const w = rnd() * 2 - 1;
    b0 = 0.99765 * b0 + w * 0.0990460;
    b1 = 0.96300 * b1 + w * 0.2965164;
    b2 = 0.57000 * b2 + w * 1.0526913;
    return (b0 + b1 + b2 + w * 0.1848) * 0.34;
  };
}
function brownGen(rnd){
  let b = 0;
  return () => { b = (b + 0.02 * (rnd() * 2 - 1)) / 1.02; return b * 3.2; };
}

/* --- RBJ 双二阶 --- */
function bq(type, sr, f, q){
  f = clamp(f, 12, sr * 0.45); q = clamp(q, 0.05, 40);
  const w0 = TAU * f / sr, cw = Math.cos(w0), sw = Math.sin(w0), al = sw / (2 * q);
  let b0, b1, b2, a0, a1, a2;
  if (type === 'hp'){ b0 = (1 + cw) / 2; b1 = -(1 + cw); b2 = (1 + cw) / 2; }
  else if (type === 'bp'){ b0 = al; b1 = 0; b2 = -al; }
  else if (type === 'bs'){ b0 = 1; b1 = -2 * cw; b2 = 1; }
  else { b0 = (1 - cw) / 2; b1 = 1 - cw; b2 = (1 - cw) / 2; }
  a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al;
  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: a1 / a0, a2: a2 / a0 };
}
function bqRun(x, c){
  let z1 = 0, z2 = 0;
  const b0 = c.b0, b1 = c.b1, b2 = c.b2, a1 = c.a1, a2 = c.a2;
  for (let i = 0; i < x.length; i++){
    const v = x[i], y = b0 * v + z1;
    z1 = b1 * v - a1 * y + z2; z2 = b2 * v - a2 * y;
    x[i] = y;
  }
  return x;
}
function filt(x, sr, type, f, q){ return bqRun(x, bq(type, sr, f, q)); }

/* --- 可调制状态变量滤波器 (TPT) --- */
function svf(x, sr, fFn, q, type, blk){
  blk = blk || 8;
  const k = 1 / clamp(q, 0.1, 30);
  let ic1 = 0, ic2 = 0, a1 = 0, a2 = 0, a3 = 0;
  for (let i = 0; i < x.length; i++){
    if (i % blk === 0){
      const f = clamp(fFn(i / sr), 25, sr * 0.44);
      const g = Math.tan(PI * f / sr);
      a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2;
    }
    const v = x[i], v3 = v - ic2;
    const v1 = a1 * ic1 + a2 * v3, v2 = ic2 + a2 * ic1 + a3 * v3;
    ic1 = 2 * v1 - ic1; ic2 = 2 * v2 - ic2;
    x[i] = type === 'lp' ? v2 : type === 'hp' ? (v - k * v1 - v2) : v1 * k;
  }
  return x;
}
function lp1(x, sr, fc){
  const a = 1 - Math.exp(-TAU * clamp(fc, 5, sr * 0.4) / sr); let s = 0;
  for (let i = 0; i < x.length; i++){ s += a * (x[i] - s); x[i] = s; }
  return x;
}
function hp1(x, sr, fc){
  const r = Math.exp(-TAU * clamp(fc, 3, sr * 0.4) / sr);
  let xp = 0, yp = 0;
  for (let i = 0; i < x.length; i++){ const v = x[i]; yp = r * yp + v - xp; xp = v; x[i] = yp; }
  return x;
}

/* --- 直流 / 电平 --- */
function demean(x){
  let m = 0; for (let i = 0; i < x.length; i++) m += x[i];
  m /= (x.length || 1);
  for (let i = 0; i < x.length; i++) x[i] -= m;
  return x;
}
function dc(x, sr, fc){ demean(x); hp1(x, sr, fc || 15); return demean(x); }
function peakOf(chs){
  let p = 0;
  for (let c = 0; c < chs.length; c++){ const a = chs[c];
    for (let i = 0; i < a.length; i++){ const v = a[i] < 0 ? -a[i] : a[i]; if (v > p) p = v; } }
  return p;
}
function rmsOf(chs){
  let s = 0, n = 0;
  for (let c = 0; c < chs.length; c++){ const a = chs[c];
    for (let i = 0; i < a.length; i++){ s += a[i] * a[i]; } n += a.length; }
  return Math.sqrt(s / (n || 1));
}
function scalePeak(x, p){ const q = peakOf([x]); if (q > 1e-9){ const s = p / q; for (let i = 0; i < x.length; i++) x[i] *= s; } return x; }
function scaleRms(x, r){ const q = rmsOf([x]); if (q > 1e-9){ const s = r / q; for (let i = 0; i < x.length; i++) x[i] *= s; } return x; }
function renorm(chs){ const p = peakOf(chs); if (p > 1e-9){ const s = 1 / p;
  for (const a of chs) for (let i = 0; i < a.length; i++) a[i] *= s; } }

/* 峰值 / RMS 双约束：噪声用温和扩张或软削波整形 */
function fitDyn(chs, peak, loDb, hiDb){
  const n = chs[0].length; if (!n) return chs;
  const p = peakOf(chs); if (!(p > 1e-9)) return chs;
  const base = chs.map(c => { const o = new Float32Array(n), s = 1 / p;
    for (let i = 0; i < n; i++) o[i] = c[i] * s; return o; });
  const rlo = dba(loDb) / peak, rhi = dba(hiDb) / peak;
  let cur = base, r = rmsOf(base);
  if (r > rhi){
    for (let e = 0.25; e <= 1.55 && r > rhi; e += 0.25){
      cur = base.map(b => { const o = new Float32Array(n);
        for (let i = 0; i < n; i++){ const v = b[i]; o[i] = v * Math.pow(v < 0 ? -v : v, e); } return o; });
      renorm(cur); r = rmsOf(cur);
    }
  } else if (r < rlo){
    for (let d = 1.6; d <= 14 && r < rlo; d *= 1.7){
      cur = base.map(b => { const o = new Float32Array(n);
        for (let i = 0; i < n; i++) o[i] = Math.tanh(b[i] * d); return o; });
      renorm(cur); r = rmsOf(cur);
    }
  }
  for (let c = 0; c < chs.length; c++){
    const src = cur[c], dst = chs[c];
    for (let i = 0; i < n; i++){ const v = src[i] * peak; dst[i] = Number.isFinite(v) ? v : 0; }
  }
  return chs;
}
function soft(x, d){ for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * d); return x; }

/* --- 无缝循环：等功率交叉淡化 --- */
function xfade(raw, N, F){
  const out = new Float32Array(N);
  for (let i = 0; i < N; i++) out[i] = raw[i];
  for (let i = 0; i < F; i++){
    const t = i / F, a = Math.cos(t * PI / 2), b = Math.sin(t * PI / 2);
    out[i] = raw[N + i] * a + raw[i] * b;
  }
  return out;
}
function loopBed(sr, T, gen, shape){
  const N = Math.round(T * sr), F = Math.round(0.14 * sr);
  const raw = new Float32Array(N + F);
  gen(raw, sr, T);
  if (shape) shape(raw, sr, T);
  dc(raw, sr, 14);
  return demean(xfade(raw, N, F));
}
function toneLayer(sr, T, fn, freqs){
  const N = Math.round(T * sr), out = new Float32Array(N);
  const ph = new Float64Array(freqs.length), inc = new Float64Array(freqs.length);
  for (let j = 0; j < freqs.length; j++) inc[j] = TAU * freqs[j] / sr;
  for (let i = 0; i < N; i++){
    out[i] = fn(ph, i / sr, i);
    for (let j = 0; j < freqs.length; j++){ ph[j] += inc[j]; if (ph[j] > TAU) ph[j] -= TAU; }
  }
  return out;
}
function assemble(bed, fx, bedRms, tone, toneRms){
  scaleRms(bed, bedRms); scalePeak(fx, 1);
  if (tone) scaleRms(tone, toneRms);
  const out = new Float32Array(bed.length);
  for (let i = 0; i < out.length; i++) out[i] = bed[i] + fx[i] + (tone ? tone[i] : 0);
  return demean(out);
}
function finishLoop(out){ fitDyn([out], 0.8, -24, -16); return demean(out); }
function finishPair(L, R){ fitDyn([L, R], 0.8, -24, -16); demean(L); demean(R); return [L, R]; }
function wide(a, b){
  const n = a.length, L = new Float32Array(n), R = new Float32Array(n);
  for (let i = 0; i < n; i++){ L[i] = 0.66 * a[i] + 0.34 * b[i]; R[i] = 0.34 * a[i] + 0.66 * b[i]; }
  return [L, R];
}

/* --- 颗粒 / 模态 --- */
function ngrain(dst, sr, rnd, start, dur, f, q, amp, wrap, shape){
  const N = dst.length, len = Math.max(4, Math.round(dur * sr)), s0 = Math.round(start * sr);
  const c = bq('bp', sr, f, q);
  let z1 = 0, z2 = 0;
  const p = shape || 2;
  for (let i = 0; i < len; i++){
    const idx = wrap ? ((s0 + i) % N + N) % N : s0 + i;
    if (idx < 0 || idx >= N) continue;
    const v = nz(rnd), y = c.b0 * v + z1;
    z1 = c.b1 * v - c.a1 * y + z2; z2 = c.b2 * v - c.a2 * y;
    const s = Math.sin(PI * i / len);
    dst[idx] += amp * y * (p === 2 ? s * s : s);
  }
}
function chirp(dst, sr, rnd, start, dur, f0, f1, amp, wrap, dec, bend, nzAmt){
  const N = dst.length, len = Math.max(4, Math.round(dur * sr)), s0 = Math.round(start * sr);
  let ph = 0;
  for (let i = 0; i < len; i++){
    const idx = wrap ? ((s0 + i) % N + N) % N : s0 + i;
    if (idx < 0 || idx >= N) continue;
    const u = i / len;
    const f = f1 + (f0 - f1) * Math.exp(-u * bend);
    ph += TAU * f / sr;
    const a = u < 0.08 ? 0.5 - 0.5 * Math.cos(PI * u / 0.08) : 1;
    const e = a * Math.exp(-u * dec) * (1 - u);
    dst[idx] += amp * e * (Math.sin(ph) + (nzAmt ? nz(rnd) * nzAmt : 0));
  }
}
function modes(dst, sr, start, list, amp, wrap){
  const N = dst.length, s0 = Math.round(start * sr);
  for (let m = 0; m < list.length; m++){
    const f = list[m][0], a = list[m][1] * amp, dec = Math.max(0.002, list[m][2]), p0 = list[m][3] || 0;
    let len = Math.min(Math.ceil(dec * 6.9 * sr), wrap ? N : N - s0);
    if (len <= 2) continue;
    const w = TAU * f / sr, dk = Math.exp(-1 / (dec * sr)), tail = len * 0.9;
    let e = a;
    for (let i = 0; i < len; i++){
      const idx = wrap ? ((s0 + i) % N + N) % N : s0 + i;
      if (idx < 0 || idx >= N) break;
      const tp = i > tail ? (len - i) / (len - tail) : 1;
      dst[idx] += e * tp * Math.sin(w * i + p0);
      e *= dk;
    }
  }
}
/* --- 小房间混响 (comb + allpass) --- */
function room(x, sr, mix, time){
  const n = x.length, wet = new Float32Array(n);
  const ct = [0.0231, 0.0317, 0.0373, 0.0419];
  for (let c = 0; c < 4; c++){
    const d = Math.max(2, Math.round(ct[c] * sr)), buf = new Float32Array(d);
    const g = Math.pow(0.001, ct[c] / Math.max(0.05, time));
    let idx = 0, lp = 0;
    for (let i = 0; i < n; i++){
      const y = buf[idx]; lp = 0.55 * lp + 0.45 * y;
      buf[idx] = x[i] + g * lp; idx = idx + 1 === d ? 0 : idx + 1;
      wet[i] += y * 0.25;
    }
  }
  const d = Math.max(2, Math.round(0.0047 * sr)), ab = new Float32Array(d);
  let ai = 0;
  for (let i = 0; i < n; i++){
    const bo = ab[ai], v = wet[i] + 0.5 * bo;
    ab[ai] = v; wet[i] = bo - 0.5 * v; ai = ai + 1 === d ? 0 : ai + 1;
  }
  for (let i = 0; i < n; i++) x[i] = x[i] * (1 - mix) + wet[i] * mix;
  return x;
}
function contact(x, sr, rev){
  dc(x, sr, 20);
  if (rev) room(x, sr, rev[0], rev[1]);
  const n = x.length, a = Math.max(1, Math.round(0.0004 * sr)), rel = Math.max(2, Math.round(n * 0.18));
  for (let i = 0; i < a; i++) x[i] *= 0.5 - 0.5 * Math.cos(PI * i / a);
  for (let j = n - rel; j < n; j++) x[j] *= 0.5 + 0.5 * Math.cos(PI * (j - (n - rel)) / rel);
  fitDyn([x], 0.7, -99, -1);
  return demean(x);
}
const kk4 = k => ((k | 0) % 4 + 4) % 4;

/* ============================ loops ============================ */

/* 0 刮泥铲：真实录音质感的铲土声，数据在 scrapeSound.js */
let scrapeData;
function scrape(sr){
  if (scrapeData) return scrapeData;
  const s = atob(SCRAPE_PCM), n = s.length / 2, a = new Float32Array(n);
  for (let i = 0; i < n; i++) a[i] = ((s.charCodeAt(i * 2) | s.charCodeAt(i * 2 + 1) << 8) << 16 >> 16) / 32768;
  const out = new Float32Array(Math.round(n * sr / 16000));
  for (let i = 0; i < out.length; i++){ const p = i * 16000 / sr, j = p | 0, u = p - j; out[i] = a[j % n] * (1 - u) + a[(j + 1) % n] * u; }
  return scrapeData = out;
}
const loopScrape = sr => scrape(sr);

/* 1 吸尘器：110Hz 电机 + 气流 + 偶发灰粒 */
function loopVacuum(sr, rnd){
  const T = 2.8;
  const pk = pinkGen(rnd), br = brownGen(rnd);
  const wa = TAU * cy(T, 2), wb = TAU * cy(T, 5), wc = TAU * cy(T, 11);
  const bed = loopBed(sr, T, raw => {
    for (let i = 0; i < raw.length; i++){
      const t = i / sr;
      const am = 0.72 + 0.20 * Math.sin(wa * t + 0.4) + 0.10 * Math.sin(wb * t + 2.1);
      raw[i] = (pk() * 0.9 + nz(rnd) * 0.22) * am + br() * 0.85 * (0.7 + 0.3 * Math.sin(wc * t));
    }
  }, raw => {
    const low = new Float32Array(raw); lp1(low, sr, 150); lp1(low, sr, 150);
    svf(raw, sr, t => 1150 + 480 * Math.sin(wb * t) + 220 * Math.sin(wc * t + 1.7), 0.7, 'bp');
    filt(raw, sr, 'hp', 200, 0.7); filt(raw, sr, 'lp', 5200, 0.7);
    for (let i = 0; i < raw.length; i++) raw[i] += low[i] * 0.7;
  });
  const amps = [1, 0.40, 0.24, 0.16, 0.11, 0.08, 0.055];
  const pj = TAU * cy(T, 15), pk2 = TAU * cy(T, 23);
  const tone = toneLayer(sr, T, (ph, t) => {
    const s1 = Math.sin(ph[0]), c1 = Math.cos(ph[0]);
    let sn = s1, cn = c1, v = 0;
    for (let n = 0; n < 7; n++){
      v += amps[n] * sn;
      const ns = sn * c1 + cn * s1; cn = cn * c1 - sn * s1; sn = ns;
    }
    const load = 0.86 + 0.14 * Math.sin(TAU * cy(T, 3) * t + 0.9);
    return v * load + 0.30 * Math.sin(ph[1]);
  }, [110, 55]);
  lp1(tone, sr, 1500);
  const fx = new Float32Array(bed.length);
  for (let g = 0; g < 18; g++){
    const st = rnd() * T, am = 0.18 + 0.82 * Math.pow(rnd(), 2.2);
    const f = 700 + 2400 * rnd();
    ngrain(fx, sr, rnd, st, 0.003 + 0.007 * rnd(), f, 2 + rnd() * 3, am, true, 2);
    if (am > 0.6) chirp(fx, sr, rnd, st, 0.02, f * 0.8, f * 0.42, am * 0.35, true, 9, 7, 0.05);
  }
  return finishLoop(assemble(bed, fx, 0.062, tone, 0.055));
}

/* 2 花园水管：柔和水柱 + 密集水滴 + 低频噗噗（立体声） */
function hoseOnce(sr, rnd){
  const T = 2.5;
  const pk = pinkGen(rnd), br = brownGen(rnd);
  const w3 = TAU * cy(T, 3), w7 = TAU * cy(T, 7), w2 = TAU * cy(T, 2);
  const bed = loopBed(sr, T, raw => {
    for (let i = 0; i < raw.length; i++){
      const t = i / sr;
      const am = 0.70 + 0.22 * Math.sin(w2 * t + 0.6) + 0.12 * Math.sin(w7 * t + 2.4);
      raw[i] = (pk() * 0.95 + nz(rnd) * 0.35) * am + br() * 0.8;
    }
  }, raw => {
    const low = new Float32Array(raw); lp1(low, sr, 210); lp1(low, sr, 210);
    svf(raw, sr, t => 1450 + 620 * Math.sin(w3 * t) + 280 * Math.sin(w7 * t + 1.2), 0.65, 'bp');
    filt(raw, sr, 'hp', 260, 0.7); filt(raw, sr, 'lp', 6500, 0.7);
    for (let i = 0; i < raw.length; i++) raw[i] += low[i] * 0.55;
  });
  const fx = new Float32Array(bed.length);
  for (let g = 0; g < 260; g++){
    const st = rnd() * T;
    const f = 420 + 1900 * Math.pow(rnd(), 1.5);
    const am = 0.05 + 0.62 * Math.pow(rnd(), 3);
    chirp(fx, sr, rnd, st, 0.012 + 0.035 * rnd(), f * 0.62, f, am, true, 6 + rnd() * 5, 9, 0.06);
  }
  for (let g = 0; g < 16; g++){
    const st = rnd() * T, am = 0.35 + 0.65 * rnd();
    ngrain(fx, sr, rnd, st, 0.04 + 0.07 * rnd(), 130 + 130 * rnd(), 0.8, am, true, 1);
  }
  return assemble(bed, fx, 0.085, null, 0);
}
function loopHose(sr, rnd){ const a = hoseOnce(sr, rnd), b = hoseOnce(sr, rnd); const p = wide(a, b); return finishPair(p[0], p[1]); }

/* 3 泡沫壶：绵密泡沫 + 细小气泡破裂 */
function loopFoam(sr, rnd){
  const T = 2.7;
  const pk = pinkGen(rnd);
  const w2 = TAU * cy(T, 2), w5 = TAU * cy(T, 5), w9 = TAU * cy(T, 9);
  const bed = loopBed(sr, T, raw => {
    for (let i = 0; i < raw.length; i++){
      const t = i / sr;
      const am = 0.72 + 0.18 * Math.sin(w2 * t + 1.3) + 0.12 * Math.sin(w5 * t);
      raw[i] = (nz(rnd) * 0.55 + pk() * 0.85) * am;
    }
  }, raw => {
    const cream = new Float32Array(raw); filt(cream, sr, 'bp', 950, 0.6);
    svf(raw, sr, t => 3600 + 1200 * Math.sin(w5 * t + 0.5) + 600 * Math.sin(w9 * t), 0.5, 'hp');
    filt(raw, sr, 'lp', 8200, 0.7);
    for (let i = 0; i < raw.length; i++) raw[i] = raw[i] * 0.8 + cream[i] * 0.9;
    filt(raw, sr, 'hp', 220, 0.7);
  });
  const fx = new Float32Array(bed.length);
  for (let g = 0; g < 520; g++){
    const st = rnd() * T;
    const f = 1500 + 5200 * Math.pow(rnd(), 1.6);
    const am = 0.03 + 0.55 * Math.pow(rnd(), 3.4);
    ngrain(fx, sr, rnd, st, 0.0015 + 0.005 * rnd(), f, 3 + rnd() * 5, am, true, 2);
  }
  for (let g = 0; g < 26; g++){
    const st = rnd() * T, f = 250 + 480 * rnd(), am = 0.18 + 0.5 * Math.pow(rnd(), 2);
    chirp(fx, sr, rnd, st, 0.018 + 0.03 * rnd(), f * 0.7, f * 1.35, am, true, 8, 10, 0.04);
  }
  return finishLoop(assemble(bed, fx, 0.09, null, 0));
}

/* 4 旋转刷：约 9Hz 转动 + 鬃毛扫湿绒毛 */
function loopBrush(sr, rnd){
  const T = 2.8, wr = TAU * cy(T, 25);
  const pk = pinkGen(rnd), br = brownGen(rnd);
  const sw = t => { const s = 0.5 + 0.5 * Math.sin(wr * t); return s * s * (0.55 + 0.45 * s); };
  const bed = loopBed(sr, T, raw => {
    for (let i = 0; i < raw.length; i++){
      const t = i / sr, s = sw(t), wet = 0.5 + 0.5 * Math.sin(wr * t - 1.1);
      raw[i] = (pk() * 0.85 + nz(rnd) * 0.4) * (0.24 + 0.95 * s) + br() * 0.8 * (0.3 + 0.7 * wet);
    }
  }, raw => {
    const low = new Float32Array(raw); lp1(low, sr, 340); lp1(low, sr, 340);
    svf(raw, sr, t => 900 + 1900 * sw(t), 0.85, 'bp');
    filt(raw, sr, 'hp', 210, 0.7); filt(raw, sr, 'lp', 6200, 0.7);
    for (let i = 0; i < raw.length; i++) raw[i] += low[i] * 0.85;
  });
  const tone = toneLayer(sr, T, (ph, t) => {
    const s = sw(t);
    return (Math.sin(ph[0]) + 0.38 * Math.sin(ph[1]) + 0.16 * Math.sin(ph[2])) * (0.76 + 0.24 * s);
  }, [cy(T, 246), cy(T, 492), cy(T, 738)]);
  lp1(tone, sr, 1200);
  const fx = new Float32Array(bed.length);
  for (let g = 0; g < 46; g++){
    const st = rnd() * T, am = 0.12 + 0.7 * Math.pow(rnd(), 2.4);
    ngrain(fx, sr, rnd, st, 0.015 + 0.04 * rnd(), 300 + 700 * rnd(), 1.1, am, true, 1);
  }
  for (let g = 0; g < 90; g++){
    const st = rnd() * T, am = 0.05 + 0.4 * Math.pow(rnd(), 3);
    ngrain(fx, sr, rnd, st, 0.002 + 0.005 * rnd(), 1800 + 3000 * rnd(), 2.5, am, true, 2);
  }
  return finishLoop(assemble(bed, fx, 0.062, tone, 0.05));
}

/* 5 高压水枪：厚实中低频 + 明亮水雾（立体声） */
function jetOnce(sr, rnd){
  const T = 3.0;
  const pk = pinkGen(rnd), br = brownGen(rnd);
  const w4 = TAU * cy(T, 4), w9 = TAU * cy(T, 9), w7 = TAU * cy(T, 7), w13 = TAU * cy(T, 13), w19 = TAU * cy(T, 19);
  const turb = t => 0.66 + 0.20 * Math.sin(w7 * t + 0.3) + 0.12 * Math.sin(w13 * t + 1.9) + 0.07 * Math.sin(w19 * t);
  const bed = loopBed(sr, T, raw => {
    for (let i = 0; i < raw.length; i++){
      const t = i / sr, g = turb(t);
      raw[i] = (pk() * 1.0 + nz(rnd) * 0.45) * g + br() * 1.0;
    }
  }, raw => {
    const low = new Float32Array(raw); lp1(low, sr, 140); lp1(low, sr, 140);
    const mist = new Float32Array(raw);
    filt(mist, sr, 'hp', 3800, 0.6); filt(mist, sr, 'lp', 9200, 0.7);
    svf(raw, sr, t => 520 + 230 * Math.sin(w4 * t) + 130 * Math.sin(w9 * t + 1.1), 0.55, 'bp');
    const mid = new Float32Array(raw); filt(mid, sr, 'bp', 1700, 0.5);
    filt(raw, sr, 'hp', 150, 0.7);
    for (let i = 0; i < raw.length; i++){
      const t = i / sr;
      raw[i] = raw[i] * 1.15 + low[i] * 0.95 + mid[i] * 0.55 * turb(t) + mist[i] * (0.20 + 0.10 * Math.sin(w13 * t + 2.2));
    }
    filt(raw, sr, 'lp', 9500, 0.7);
  });
  const fx = new Float32Array(bed.length);
  for (let g = 0; g < 180; g++){
    const st = rnd() * T, f = 700 + 2400 * Math.pow(rnd(), 1.4), am = 0.05 + 0.6 * Math.pow(rnd(), 3);
    chirp(fx, sr, rnd, st, 0.008 + 0.025 * rnd(), f * 0.65, f, am, true, 7 + rnd() * 5, 10, 0.08);
  }
  for (let g = 0; g < 70; g++){
    const st = rnd() * T, am = 0.15 + 0.85 * Math.pow(rnd(), 2.2);
    ngrain(fx, sr, rnd, st, 0.008 + 0.03 * rnd(), 280 + 700 * rnd(), 0.9, am, true, 1);
  }
  return assemble(bed, fx, 0.09, null, 0);
}
function loopJet(sr, rnd){ const a = jetOnce(sr, rnd), b = jetOnce(sr, rnd); const p = wide(a, b); return finishPair(p[0], p[1]); }

/* 6 刮水板：橡胶推水 + 极轻吱声 + 汩汩 */
function loopSqueegee(sr, rnd){
  const T = 2.9;
  const pk = pinkGen(rnd), br = brownGen(rnd);
  const w2 = TAU * cy(T, 2), w5 = TAU * cy(T, 5), w3 = TAU * cy(T, 3), w4 = TAU * cy(T, 4), w11 = TAU * cy(T, 11);
  const swell = t => 0.5 + 0.5 * (0.62 * Math.sin(w2 * t + 0.8) + 0.38 * Math.sin(w5 * t + 2.0));
  const bed = loopBed(sr, T, raw => {
    for (let i = 0; i < raw.length; i++){
      const t = i / sr, s = swell(t);
      raw[i] = (pk() * 0.9 + nz(rnd) * 0.4) * (0.32 + 0.9 * s) + br() * 0.85;
    }
  }, raw => {
    const low = new Float32Array(raw); lp1(low, sr, 330); lp1(low, sr, 330);
    svf(raw, sr, t => 1300 + 900 * swell(t), 0.6, 'bp');
    filt(raw, sr, 'hp', 240, 0.7); filt(raw, sr, 'lp', 7000, 0.7);
    const sq = new Float32Array(raw);
    svf(sq, sr, t => 1750 + 380 * Math.sin(w3 * t) + 160 * Math.sin(w11 * t + 1.4), 16, 'bp', 4);
    for (let i = 0; i < raw.length; i++){
      const t = i / sr;
      let g = Math.sin(w4 * t + 0.6) - 0.55; g = g > 0 ? g * 2.2 : 0;
      raw[i] += low[i] * 0.7 + sq[i] * g * 0.16;
    }
  });
  const fx = new Float32Array(bed.length);
  for (let g = 0; g < 60; g++){
    const st = rnd() * T, f = 160 + 440 * Math.pow(rnd(), 1.3), am = 0.12 + 0.75 * Math.pow(rnd(), 2.2);
    chirp(fx, sr, rnd, st, 0.02 + 0.05 * rnd(), f * 0.75, f * 1.6, am, true, 7, 8, 0.05);
  }
  for (let g = 0; g < 70; g++){
    const st = rnd() * T, am = 0.04 + 0.35 * Math.pow(rnd(), 3);
    ngrain(fx, sr, rnd, st, 0.003 + 0.01 * rnd(), 1400 + 3000 * rnd(), 2, am, true, 2);
  }
  return finishLoop(assemble(bed, fx, 0.085, null, 0));
}

/* 7 理绒刷：干燥轻柔 ASMR 沙沙 */
function loopPile(sr, rnd){
  const T = 3.2;
  const pk = pinkGen(rnd), br = brownGen(rnd);
  const w5 = TAU * cy(T, 5), w2 = TAU * cy(T, 2), w13 = TAU * cy(T, 13);
  const stroke = t => 0.5 + 0.5 * (0.6 * Math.sin(w5 * t + 0.4) + 0.4 * Math.sin(w2 * t + 1.7));
  const bed = loopBed(sr, T, raw => {
    for (let i = 0; i < raw.length; i++){
      const t = i / sr, s = stroke(t);
      raw[i] = (pk() * 1.0 + nz(rnd) * 0.35) * (0.34 + 0.72 * s) + br() * 0.35;
    }
  }, raw => {
    const wool = new Float32Array(raw); filt(wool, sr, 'bp', 480, 0.8);
    filt(raw, sr, 'hp', 1700, 0.6); filt(raw, sr, 'lp', 7600, 0.7);
    const air = new Float32Array(raw); filt(air, sr, 'bp', 5200, 0.5);
    for (let i = 0; i < raw.length; i++){
      const t = i / sr;
      raw[i] += wool[i] * 0.16 + air[i] * 0.25 * (0.5 + 0.5 * Math.sin(w13 * t));
    }
    filt(raw, sr, 'hp', 260, 0.7);
  });
  const fx = new Float32Array(bed.length);
  for (let g = 0; g < 760; g++){
    const st = rnd() * T, f = 3000 + 6000 * Math.pow(rnd(), 1.5), am = 0.02 + 0.42 * Math.pow(rnd(), 3.2);
    ngrain(fx, sr, rnd, st, 0.001 + 0.0028 * rnd(), f, 3 + rnd() * 4, am, true, 2);
  }
  for (let g = 0; g < 40; g++){
    const st = rnd() * T, am = 0.05 + 0.3 * Math.pow(rnd(), 2.5);
    ngrain(fx, sr, rnd, st, 0.004 + 0.012 * rnd(), 900 + 1600 * rnd(), 1.6, am, true, 1);
  }
  return finishLoop(assemble(bed, fx, 0.09, null, 0));
}

const loops = [loopScrape, loopVacuum, loopHose, loopFoam, loopBrush, loopJet, loopSqueegee, loopPile];

/* ============================ contacts ============================ */

/* 0 泥块松开：从同一段铲土声里截的短片 */
function cMud(sr, rnd, k){
  const all = scrape(sr), at = [0.53, 1.27, 2.3, 4.12][kk4(k)] * sr | 0, n = 0.16 * sr | 0, x = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = all[(at + i) % all.length] * Math.min(1, i / (0.012 * sr)) * Math.pow(1 - i / n, 1.5);
  return x;
}

/* 1 灰叶被吸走「噗」 */
function cPuff(sr, rnd, k){
  const q = kk4(k), tune = [1, 1.1, 0.9, 1.06][q], dur = [0.1, 0.12, 0.09, 0.11][q];
  const n = Math.round(dur * sr), x = new Float32Array(n);
  const pk = pinkGen(rnd), br = brownGen(rnd);
  for (let i = 0; i < n; i++){
    const u = i / n, a = u < 0.03 ? 0.5 - 0.5 * Math.cos(PI * u / 0.03) : 1;
    x[i] = (br() * 1.1 + pk() * 0.55 + nz(rnd) * 0.15) * a * Math.exp(-u * 13);
  }
  filt(x, sr, 'bp', 430 * tune, 0.9); filt(x, sr, 'lp', 2600, 0.7);
  chirp(x, sr, rnd, 0.003, 0.05, 520 * tune, 190 * tune, 0.5, false, 7, 5, 0.05);
  ngrain(x, sr, rnd, 0.001, 0.012, 2500 * tune, 1.6, 0.18, false, 2);
  return contact(x, sr, [0.12, 0.14]);
}

/* 2 水滴打湿布 */
function cDrop(sr, rnd, k){
  const q = kk4(k), tune = [1, 1.22, 0.82, 1.08][q], dur = 0.09;
  const n = Math.round(dur * sr), x = new Float32Array(n);
  const br = brownGen(rnd), pk = pinkGen(rnd);
  for (let i = 0; i < n; i++){
    const u = i / n, a = u < 0.02 ? 0.5 - 0.5 * Math.cos(PI * u / 0.02) : 1;
    x[i] = (br() * 0.8 + pk() * 0.35) * a * Math.exp(-u * 22);
  }
  lp1(x, sr, 700);
  const f = (760 + 200 * rnd()) * tune;
  chirp(x, sr, rnd, 0.0015, 0.055, f * 0.6, f * 1.3, 0.95, false, 7, 9, 0.05);
  ngrain(x, sr, rnd, 0.001, 0.006, 3400 * tune, 1.8, 0.22, false, 2);
  return contact(x, sr, [0.13, 0.13]);
}

/* 3 气泡「啵」 */
function cPop(sr, rnd, k){
  const q = kk4(k), tune = [1, 1.3, 0.78, 1.12][q], dur = 0.065;
  const n = Math.round(dur * sr), x = new Float32Array(n);
  const f = (300 + 90 * rnd()) * tune;
  chirp(x, sr, rnd, 0.001, 0.045, f * 0.75, f * 2.05, 1, false, 9, 12, 0.03);
  ngrain(x, sr, rnd, 0.0008, 0.004, 2300 * tune, 2.2, 0.28, false, 2);
  ngrain(x, sr, rnd, 0.012, 0.008, 900 * tune, 1.4, 0.12, false, 1);
  return contact(x, sr, [0.1, 0.1]);
}

/* 4 湿鬃毛一刷 */
function cBristle(sr, rnd, k){
  const q = kk4(k), tune = [1, 1.12, 0.9, 1.05][q], dur = [0.13, 0.15, 0.12, 0.14][q];
  const n = Math.round(dur * sr), x = new Float32Array(n);
  const pk = pinkGen(rnd), br = brownGen(rnd);
  for (let i = 0; i < n; i++){
    const u = i / n, s = Math.sin(PI * u);
    x[i] = (pk() * 0.95 + nz(rnd) * 0.45) * s * s * (0.6 + 0.4 * s) + br() * 0.5 * s * s;
  }
  const low = new Float32Array(x); lp1(low, sr, 420);
  svf(x, sr, t => (1300 + 1700 * Math.sin(PI * clamp(t / dur, 0, 1))) * tune, 0.8, 'bp');
  filt(x, sr, 'lp', 7000, 0.7);
  for (let i = 0; i < n; i++) x[i] += low[i] * 0.55;
  for (let g = 0; g < 12; g++)
    ngrain(x, sr, rnd, rnd() * dur * 0.8, 0.002 + 0.006 * rnd(), (1600 + 3200 * rnd()) * tune, 2.4, 0.1 + 0.35 * Math.pow(rnd(), 2), false, 2);
  return contact(x, sr, [0.12, 0.15]);
}

/* 5 水花溅开 */
function cSplash(sr, rnd, k){
  const q = kk4(k), tune = [1, 1.15, 0.86, 1.06][q], dur = [0.19, 0.17, 0.21, 0.18][q];
  const n = Math.round(dur * sr), x = new Float32Array(n);
  const pk = pinkGen(rnd), br = brownGen(rnd);
  for (let i = 0; i < n; i++){
    const u = i / n, a = u < 0.008 ? 0.5 - 0.5 * Math.cos(PI * u / 0.008) : 1;
    x[i] = (nz(rnd) * 0.6 + pk() * 0.8) * a * Math.exp(-u * 13) + br() * 0.7 * a * Math.exp(-u * 20);
  }
  filt(x, sr, 'hp', 700 * tune, 0.6); filt(x, sr, 'lp', 8600, 0.7);
  modes(x, sr, 0.001, [[148 * tune, 0.4, 0.03], [263 * tune, 0.18, 0.02]], 1, false);
  const ng = [20, 26, 16, 23][q];
  for (let g = 0; g < ng; g++){
    const f = (700 + 2300 * Math.pow(rnd(), 1.4)) * tune;
    chirp(x, sr, rnd, 0.004 + rnd() * dur * 0.68, 0.01 + 0.028 * rnd(), f * 0.65, f,
      0.1 + 0.5 * Math.pow(rnd(), 2), false, 8, 10, 0.06);
  }
  return contact(x, sr, [0.16, 0.2]);
}

/* 6 积水被推走「咕噜」 */
function cGurgle(sr, rnd, k){
  const q = kk4(k), tune = [1, 1.18, 0.84, 1.07][q], dur = 0.2;
  const n = Math.round(dur * sr), x = new Float32Array(n);
  const pk = pinkGen(rnd), br = brownGen(rnd);
  for (let i = 0; i < n; i++){
    const u = i / n, s = Math.sin(PI * u);
    x[i] = (br() * 1.0 + pk() * 0.4) * s * s + pk() * 0.25 * s * Math.exp(-u * 4);
  }
  lp1(x, sr, 380); lp1(x, sr, 900);
  const nb = [3, 4, 5, 4][q];
  for (let g = 0; g < nb; g++){
    const st = 0.004 + g * (dur * 0.42 / nb) + rnd() * 0.02;
    const f = (170 + 260 * rnd()) * tune;
    chirp(x, sr, rnd, st, 0.03 + 0.04 * rnd(), f * 0.8, f * 1.75, 0.45 + 0.5 * rnd(), false, 7, 8, 0.04);
  }
  ngrain(x, sr, rnd, 0.01, 0.05, 1200 * tune, 1.1, 0.2, false, 1);
  return contact(x, sr, [0.15, 0.22]);
}

/* 7 绒毛轻拂 */
function cFluff(sr, rnd, k){
  const q = kk4(k), tune = [1, 1.1, 0.92, 1.04][q], dur = [0.11, 0.13, 0.1, 0.12][q];
  const n = Math.round(dur * sr), x = new Float32Array(n);
  const pk = pinkGen(rnd), br = brownGen(rnd);
  for (let i = 0; i < n; i++){
    const u = i / n, s = Math.sin(PI * u);
    x[i] = (pk() * 1.0 + nz(rnd) * 0.3) * Math.pow(s, 1.6) + br() * 0.25 * s * s;
  }
  filt(x, sr, 'hp', 1800 * tune, 0.6); filt(x, sr, 'lp', 7600, 0.7);
  for (let g = 0; g < 24; g++)
    ngrain(x, sr, rnd, rnd() * dur * 0.85, 0.0015 + 0.003 * rnd(), (3500 + 5500 * rnd()) * tune,
      3 + rnd() * 3, 0.05 + 0.3 * Math.pow(rnd(), 2.5), false, 2);
  ngrain(x, sr, rnd, dur * 0.25, 0.03, 520 * tune, 1.2, 0.12, false, 1);
  return contact(x, sr, [0.1, 0.14]);
}

const contacts = [cMud, cPuff, cDrop, cPop, cBristle, cSplash, cGurgle, cFluff];

/* ============================ events 工具 ============================ */
const PENT = [0, 2, 4, 7, 9];
function pent(i, base){
  const b = base === undefined ? 60 : base;
  const o = Math.floor(i / 5), d = ((i % 5) + 5) % 5;
  return b + 12 * o + PENT[d];
}
function hz(m){ return 440 * Math.pow(2, (m - 69) / 12); }
function brite(f){ return clamp(1.3 - f / 1400, 0.09, 1); }

/* 指数衰减谐振器：递推振荡，无逐样本 sin，快且稳 */
function ring(dst, sr, t0, f, amp, dec, ph){
  const N = dst.length, s0 = Math.round(t0 * sr);
  if (s0 >= N || s0 < 0 || !(amp > 1e-6)) return;
  const len = Math.min(Math.ceil(Math.max(0.002, dec) * 5.2 * sr), N - s0);
  if (len < 4) return;
  const dk = Math.exp(-1 / (Math.max(0.002, dec) * sr));
  const w = TAU * clamp(f, 8, sr * 0.46) / sr;
  const a1 = 2 * dk * Math.cos(w), a2 = -dk * dk;
  const p0 = ph || 0;
  let y0 = amp * Math.sin(p0), y1 = amp * dk * Math.sin(w + p0);
  const tail = len * 0.86, inv = 1 / (len - tail);
  for (let i = 0; i < len; i++){
    const tp = i > tail ? (len - i) * inv : 1;
    dst[s0 + i] += y0 * tp;
    const y2 = a1 * y1 + a2 * y0; y0 = y1; y1 = y2;
  }
}
/* 模态乐器：spec = [频率比, 相对幅度, 衰减比, 失谐(千分)] */
function voice(dst, sr, rnd, t0, f, amp, dec, spec, br, knock){
  for (let i = 0; i < spec.length; i++){
    const s = spec[i], r = s[0];
    const rel = s[1] * (r > 1.2 ? br : 1);
    if (rel < 0.0035) continue;
    const det = 1 + (s[3] || 0) * 0.001;
    ring(dst, sr, t0, f * r * det, amp * rel, dec * s[2], (f * r * 0.37 + i * 1.31) % TAU);
  }
  if (knock) ngrain(dst, sr, rnd, t0, 0.0035, clamp(f * 2.4, 180, sr * 0.42), 1.1,
    amp * knock * (0.35 + 0.65 * br), false, 2);
}
const MAR = [[1,1,1,0],[1.004,0.30,0.80,0],[3.94,0.28,0.22,0.6],[9.2,0.09,0.09,-0.9]];
const GLK = [[1,1,1,0],[1.003,0.28,0.90,0],[2.76,0.40,0.62,0.5],[5.40,0.16,0.34,-0.7],[8.93,0.06,0.18,1.0]];
const XYL = [[1,1,1,0],[3.01,0.42,0.20,0.4],[6.20,0.12,0.09,-0.6]];
const HRP = [[1,1,1,0],[2,0.48,0.72,0.2],[3,0.26,0.50,0.4],[4,0.14,0.36,-0.3],[5,0.08,0.26,0.5],[6,0.045,0.18,-0.6]];
const BRASS_H = [[1,0.44],[2,0.24],[3,0.15],[4,0.085],[5,0.05],[6,0.028],[7,0.015]];
const GLASS_H = [[1,1],[2.002,0.10],[3.004,0.035],[5.01,0.014]];

/* 持续型加性合成（铜管 / 玻璃琴），带颤音与起落包络 */
function additive(dst, sr, t0, dur, f, harms, amp, atk, rel, vib){
  const N = dst.length, s0 = Math.round(t0 * sr);
  if (s0 >= N || s0 < 0) return;
  const len = Math.min(Math.round(dur * sr), N - s0);
  if (len < 8) return;
  const H = harms.length;
  const y0 = new Float64Array(H), y1 = new Float64Array(H), co = new Float64Array(H);
  const damp = 1 - 1e-6;
  for (let h = 0; h < H; h++){
    const w = TAU * clamp(f * harms[h][0], 8, sr * 0.45) / sr;
    co[h] = 2 * damp * Math.cos(w); y0[h] = 0; y1[h] = harms[h][1] * Math.sin(w);
  }
  const atkN = Math.max(2, Math.round(atk * sr)), relN = Math.max(2, Math.round(rel * sr));
  const vw = TAU * (vib ? vib[0] : 5) / sr, vd = vib ? vib[1] : 0;
  const tau = sr * dur * 0.55;
  for (let i = 0; i < len; i++){
    if (vd && i % 16 === 0){
      const m = 1 + vd * Math.sin(vw * i);
      for (let h = 0; h < H; h++){
        const w = TAU * clamp(f * m * harms[h][0], 8, sr * 0.45) / sr;
        co[h] = 2 * damp * Math.cos(w);
      }
    }
    let v = 0;
    for (let h = 0; h < H; h++){ v += y0[h]; const y2 = co[h] * y1[h] - y0[h]; y0[h] = y1[h]; y1[h] = y2; }
    let e = i < atkN ? 0.5 - 0.5 * Math.cos(PI * i / atkN) : Math.exp(-(i - atkN) / tau);
    if (i > len - relN) e *= 0.5 + 0.5 * Math.cos(PI * (i - (len - relN)) / relN);
    dst[s0 + i] += amp * v * e;
  }
}
function curveAt(u, pts){
  if (u <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++){
    if (u <= pts[i][0]){
      const a = pts[i - 1], b = pts[i];
      const t = clamp((u - a[0]) / Math.max(1e-6, b[0] - a[0]), 0, 1);
      return a[1] + (b[1] - a[1]) * (0.5 - 0.5 * Math.cos(PI * t));
    }
  }
  return pts[pts.length - 1][1];
}
function place(L, R, sr, t0, dur, pan, fn){
  const n = L.length, s0 = Math.round(t0 * sr);
  if (s0 >= n || s0 < 0) return;
  const len = Math.min(Math.round(dur * sr), n - s0);
  if (len < 4) return;
  const tmp = new Float32Array(len);
  fn(tmp);
  const gl = Math.cos(pan * PI / 2), gr = Math.sin(pan * PI / 2);
  for (let i = 0; i < len; i++){ const v = tmp[i]; L[s0 + i] += v * gl; R[s0 + i] += v * gr; }
}
function noiseBuf(sr, rnd, dur, kind){
  const n = Math.max(4, Math.round(dur * sr)), x = new Float32Array(n);
  const pk = pinkGen(rnd), br = brownGen(rnd);
  for (let i = 0; i < n; i++) x[i] = kind === 'brown' ? br() * 1.2 : kind === 'pink' ? pk() : nz(rnd);
  return x;
}
function sweepNoise(dst, sr, rnd, t0, dur, f0, f1, amp, q, envFn){
  const n = Math.round(dur * sr), s0 = Math.round(t0 * sr), N = dst.length;
  if (n < 8 || s0 >= N) return;
  const tmp = noiseBuf(sr, rnd, dur, 'pink');
  svf(tmp, sr, t => clamp(f0 * Math.pow(f1 / f0, clamp(t / dur, 0, 1)), 40, sr * 0.44), q || 1.2, 'bp', 4);
  for (let i = 0; i < n; i++){
    const idx = s0 + i; if (idx < 0 || idx >= N) continue;
    const u = i / n;
    const e = envFn ? envFn(u) : Math.pow(Math.sin(PI * u), 1.5);
    dst[idx] += amp * tmp[i] * e;
  }
}
function sparkle(dst, sr, rnd, t0, dur, count, base, amp){
  for (let g = 0; g < count; g++){
    const st = t0 + rnd() * dur;
    const f = hz(pent(base + ((rnd() * 8) | 0), 60));
    const a = amp * (0.25 + 0.75 * Math.pow(rnd(), 2));
    ring(dst, sr, st, f, a, 0.05 + 0.12 * rnd(), rnd() * TAU);
    if (rnd() < 0.4) ngrain(dst, sr, rnd, st, 0.004, clamp(f * 2, 600, sr * 0.42), 3, a * 0.5, false, 2);
  }
}
function thump(dst, sr, rnd, t0, f, amp, dec){
  chirp(dst, sr, rnd, t0, dec * 2.2, f * 1.5, f, amp, false, 4.5, 7, 0.02);
  ngrain(dst, sr, rnd, t0, 0.02, clamp(f * 3, 80, 900), 0.8, amp * 0.22, false, 1);
}
/* 声门脉冲 + 滑动共振峰（小猫） */
function catVoice(sr, rnd, dur, f0pts, fp, amps, breath){
  const n = Math.max(16, Math.round(dur * sr)), src = new Float32Array(n);
  const pk = pinkGen(rnd);
  let ph = 0, prev = 0;
  for (let i = 0; i < n; i++){
    const u = i / n, t = i / sr;
    const f0 = curveAt(u, f0pts) * (1 + 0.013 * Math.sin(TAU * 5.3 * t) + 0.005 * Math.sin(TAU * 12.7 * t + 1.2));
    ph += f0 / sr; while (ph >= 1) ph -= 1;
    let g;
    if (ph < 0.55){ const x = ph / 0.55; g = x * x * (3 - 2 * x); }
    else if (ph < 0.68){ const x = (ph - 0.55) / 0.13; g = 1 - x * x * (3 - 2 * x); }
    else g = 0;
    const d = g - prev; prev = g;
    src[i] = d * 6 + pk() * breath * (0.25 + 0.75 * g);
  }
  const out = new Float32Array(n), gains = [1, 0.6, 0.28, 0.14], qs = [7, 8, 9, 10];
  for (let j = 0; j < fp.length; j++){
    const b = new Float32Array(src);
    svf(b, sr, t => clamp(curveAt(clamp(t / dur, 0, 1), fp[j]), 120, sr * 0.4), qs[j], 'bp', 4);
    const gj = gains[j];
    for (let i = 0; i < n; i++) out[i] += b[i] * gj;
  }
  const body = new Float32Array(src); lp1(body, sr, 700);
  for (let i = 0; i < n; i++) out[i] = (out[i] + body[i] * 0.5) * curveAt(i / n, amps);
  return out;
}
/* 统一收尾：去直流 → 短房间混响 → 2ms 淡入 / 尾部淡出 → 峰值 0.85 */
function evTail(x, sr, mix, rt, fadeOut){
  const stereo = Array.isArray(x), chs = stereo ? x : [x];
  for (let c = 0; c < chs.length; c++){
    dc(chs[c], sr, 22);
    if (mix > 0) room(chs[c], sr, mix, rt * (c === 1 ? 1.07 : 1));
    dc(chs[c], sr, 22);
  }
  const n = chs[0].length;
  const fi = Math.max(1, Math.round(0.002 * sr));
  const fo = Math.max(2, Math.round((fadeOut || 0.030) * sr));
  for (let c = 0; c < chs.length; c++){
    const a = chs[c];
    for (let i = 0; i < fi && i < n; i++) a[i] *= 0.5 - 0.5 * Math.cos(PI * i / fi);
    for (let j = Math.max(0, n - fo); j < n; j++) a[j] *= 0.5 + 0.5 * Math.cos(PI * (j - (n - fo)) / fo);
  }
  const p = peakOf(chs);
  if (p > 1e-9){
    const s = 0.85 / p;
    for (let c = 0; c < chs.length; c++){ const a = chs[c];
      for (let i = 0; i < n; i++){ const v = a[i] * s; a[i] = Number.isFinite(v) ? v : 0; } }
  }
  return stereo ? [chs[0], chs[1]] : chs[0];
}

/* ============================ events ============================ */
const events = {

  note(sr, rnd, k){
    const i = clamp(k | 0, 0, 14), f = hz(pent(i, 60));
    const n = Math.round(0.5 * sr), x = new Float32Array(n);
    const br = brite(f), dec = clamp(0.36 * Math.pow(262 / f, 0.32), 0.11, 0.38);
    voice(x, sr, rnd, 0.001, f, 1, dec, MAR, br, 0.09);
    ring(x, sr, 0.001, f * 0.5, 0.09 * br, 0.05, 0.7);
    lp1(x, sr, clamp(f * 7, 1400, 9000));
    return evTail(x, sr, 0.13, 0.32);
  },

  bloom(sr, rnd, k){
    const q = clamp(k | 0, 1, 6), r = 5 + (q - 1);
    const n = Math.round(1.4 * sr), x = new Float32Array(n);
    const root = hz(pent(r, 60));
    thump(x, sr, rnd, 0.0, clamp(root / 6, 55, 110), 0.55, 0.30);
    sweepNoise(x, sr, rnd, 0.0, 0.72, 620, 6600 + 300 * q, 0.20 + 0.025 * q, 1.1,
      u => 3.0 * Math.pow(u, 1.1) * Math.pow(1 - u, 0.8));
    const idx = [r, r + 2, r + 3, r + 5];
    if (q >= 4) idx.push(r + 7);
    if (q >= 6) idx.push(r + 8);
    for (let j = 0; j < idx.length; j++){
      const f = hz(pent(idx[j], 60)), t0 = 0.26 + j * 0.028;
      const a = 0.62 / (1 + j * 0.35), dec = clamp(0.62 * Math.pow(520 / f, 0.3), 0.2, 0.7);
      voice(x, sr, rnd, t0, f, a, dec, GLK, brite(f), 0.05);
      if (j < 2) voice(x, sr, rnd, t0, f * 0.5, a * 0.5, dec * 1.2, MAR, brite(f * 0.5), 0.04);
    }
    voice(x, sr, rnd, 0.26, root * 0.5, 0.42, 0.55, MAR, brite(root * 0.5), 0.05);
    sparkle(x, sr, rnd, 0.28, 0.85, 34 + 8 * q, 12, 0.10 + 0.012 * q);
    sweepNoise(x, sr, rnd, 0.55, 0.7, 3200, 7800, 0.07, 0.9, u => Math.pow(Math.sin(PI * u), 2));
    return evTail(x, sr, 0.22, 0.55);
  },

  settle(sr, rnd, k){
    const q = clamp(k | 0, 0, 6), a = 5 + q, b = a + 2;
    const n = Math.round(0.45 * sr), x = new Float32Array(n);
    const f1 = hz(pent(a, 60)), f2 = hz(pent(b, 60));
    voice(x, sr, rnd, 0.001, f1, 0.85, 0.13, XYL, brite(f1), 0.12);
    voice(x, sr, rnd, 0.105, f2, 0.95, 0.16, XYL, brite(f2), 0.12);
    voice(x, sr, rnd, 0.105, f2 * 2, 0.14, 0.10, GLK, brite(f2 * 2), 0);
    return evTail(x, sr, 0.14, 0.30);
  },

  swap(sr, rnd){
    const n = Math.round(0.16 * sr), x = new Float32Array(n);
    ring(x, sr, 0.001, 430 * (0.94 + 0.12 * rnd()), 0.55, 0.035, 0.3);
    ring(x, sr, 0.001, 1180 * (0.95 + 0.1 * rnd()), 0.30, 0.020, 1.1);
    ring(x, sr, 0.001, 2350, 0.12, 0.012, 2.0);
    ngrain(x, sr, rnd, 0.0008, 0.004, 1900, 1.2, 0.30, false, 2);
    sweepNoise(x, sr, rnd, 0.012, 0.12, 900, 2700, 0.34, 0.8, u => Math.pow(Math.sin(PI * u), 1.4));
    lp1(x, sr, 6500);
    return evTail(x, sr, 0.11, 0.20);
  },

  finale(sr, rnd){
    const n = Math.round(3.2 * sr), L = new Float32Array(n), R = new Float32Array(n);
    for (let i = 0; i < 13; i++){
      const f = hz(pent(i, 60)), t0 = i * 0.062;
      const dec = clamp(0.85 * Math.pow(262 / f, 0.35), 0.28, 0.9);
      const amp = 0.52 * (1 - i * 0.022), pan = 0.24 + 0.52 * (i / 12);
      place(L, R, sr, t0, dec * 5.3, pan, tmp => {
        voice(tmp, sr, rnd, 0, f, amp, dec, HRP, brite(f), 0.05);
      });
    }
    const chord = [5, 7, 8, 10, 12];
    for (let j = 0; j < chord.length; j++){
      const f = hz(pent(chord[j], 60)), t0 = 0.86 + j * 0.035;
      const pan = 0.2 + 0.6 * (j / (chord.length - 1));
      const amp = 0.46 / (1 + j * 0.22);
      place(L, R, sr, t0, 3.0, pan, tmp => {
        voice(tmp, sr, rnd, 0, f, amp, 1.5, MAR, brite(f), 0.04);
        voice(tmp, sr, rnd, 0.004, f, amp * 0.55, 1.2, GLK, brite(f), 0);
      });
    }
    place(L, R, sr, 0.84, 1.2, 0.5, tmp => { thump(tmp, sr, rnd, 0, 66, 0.62, 0.42); });
    place(L, R, sr, 0.0, 1.0, 0.5, tmp => { thump(tmp, sr, rnd, 0, 52, 0.24, 0.30); });
    sweepNoise(L, sr, rnd, 0.30, 1.30, 800, 8200, 0.15, 1.0,
      u => 2.6 * Math.pow(u, 1.2) * Math.pow(1 - u, 0.7));
    sweepNoise(R, sr, rnd, 0.36, 1.30, 900, 8600, 0.15, 1.0,
      u => 2.6 * Math.pow(u, 1.2) * Math.pow(1 - u, 0.7));
    sweepNoise(L, sr, rnd, 1.60, 1.30, 4200, 9000, 0.055, 0.8, u => Math.pow(Math.sin(PI * u), 2));
    sweepNoise(R, sr, rnd, 1.70, 1.25, 4600, 9400, 0.055, 0.8, u => Math.pow(Math.sin(PI * u), 2));
    sparkle(L, sr, rnd, 0.90, 1.50, 34, 12, 0.085);
    sparkle(R, sr, rnd, 0.98, 1.50, 34, 13, 0.085);
    return evTail([L, R], sr, 0.24, 0.95);
  },

  rip(sr, rnd){
    const dur = 0.5, n = Math.round(dur * sr), x = new Float32Array(n);
    const pk = pinkGen(rnd), br = brownGen(rnd);
    let ripE = 0;
    for (let i = 0; i < n; i++){
      const u = i / n;
      if (rnd() < 0.0045) ripE = 0.7 + 0.3 * rnd();
      ripE *= 0.9955;
      const base = Math.pow(Math.sin(PI * Math.pow(u, 0.8)), 1.2);
      x[i] = (pk() * 0.9 + nz(rnd) * 0.6) * (0.32 + 1.0 * ripE) * base + br() * 0.55 * base;
    }
    const low = new Float32Array(x); lp1(low, sr, 320);
    svf(x, sr, t => 900 + 2800 * Math.pow(clamp(t / dur, 0, 1), 0.7), 0.7, 'bp', 4);
    filt(x, sr, 'lp', 8200, 0.7);
    for (let i = 0; i < n; i++) x[i] += low[i] * 0.6;
    for (let g = 0; g < 95; g++)
      ngrain(x, sr, rnd, rnd() * 0.42, 0.002 + 0.006 * rnd(), 1200 + 5000 * Math.pow(rnd(), 1.3),
        1.6 + rnd() * 2, 0.10 + 0.5 * Math.pow(rnd(), 2), false, 2);
    for (let g = 0; g < 26; g++){
      const st = 0.22 + rnd() * 0.26, f = 400 + 1500 * rnd();
      ngrain(x, sr, rnd, st, 0.004 + 0.01 * rnd(), f, 1.4, 0.06 + 0.22 * Math.pow(rnd(), 2), false, 2);
      if (rnd() < 0.4) ring(x, sr, st, f * 1.7, 0.05, 0.02, rnd() * TAU);
    }
    return evTail(x, sr, 0.16, 0.30);
  },

  whoosh(sr, rnd){
    const n = Math.round(0.4 * sr), x = new Float32Array(n);
    sweepNoise(x, sr, rnd, 0.0, 0.27, 340, 2600, 0.75, 0.9, u => Math.pow(u, 1.6));
    const suck = noiseBuf(sr, rnd, 0.12, 'brown');
    lp1(suck, sr, 700);
    for (let i = 0; i < suck.length; i++){
      const idx = i; if (idx >= n) break;
      x[idx] += suck[i] * 0.5 * Math.pow(i / suck.length, 1.2);
    }
    chirp(x, sr, rnd, 0.255, 0.055, 320, 780, 0.95, false, 9, 12, 0.04);
    ngrain(x, sr, rnd, 0.256, 0.005, 2200, 2.0, 0.22, false, 2);
    sweepNoise(x, sr, rnd, 0.29, 0.10, 2200, 600, 0.20, 1.0, u => Math.pow(1 - u, 2));
    return evTail(x, sr, 0.12, 0.24);
  },

  sizzle(sr, rnd){
    const dur = 0.9, n = Math.round(dur * sr), x = new Float32Array(n);
    const pk = pinkGen(rnd);
    for (let i = 0; i < n; i++){
      const u = i / n;
      const e = (u < 0.05 ? 0.5 - 0.5 * Math.cos(PI * u / 0.05) : 1) * Math.exp(-u * 2.1) * (1 - u);
      x[i] = (nz(rnd) * 0.5 + pk() * 0.6) * e * (0.7 + 0.3 * Math.sin(TAU * 3.1 * i / sr));
    }
    filt(x, sr, 'hp', 2600, 0.6); filt(x, sr, 'lp', 9500, 0.7);
    for (let g = 0; g < 1400; g++){
      const st = Math.pow(rnd(), 0.75) * dur * 0.96;
      const f = 2000 + 7000 * Math.pow(rnd(), 1.5);
      const a = (0.02 + 0.30 * Math.pow(rnd(), 3)) * (1 - st / dur);
      ngrain(x, sr, rnd, st, 0.0012 + 0.0035 * rnd(), f, 3 + rnd() * 5, a, false, 2);
    }
    for (let g = 0; g < 40; g++){
      const st = rnd() * dur * 0.85, f = 300 + 600 * rnd();
      chirp(x, sr, rnd, st, 0.012 + 0.02 * rnd(), f * 0.8, f * 1.5, 0.10 + 0.2 * rnd(), false, 9, 10, 0.03);
    }
    return evTail(x, sr, 0.11, 0.26);
  },

  coin(sr, rnd){
    const n = Math.round(0.6 * sr), x = new Float32Array(n);
    const cnt = rnd() < 0.5 ? 2 : 3;
    const ratios = [1, 1.583, 2.243, 3.052, 4.41], decs = [0.16, 0.12, 0.09, 0.065, 0.045];
    for (let c = 0; c < cnt; c++){
      const t0 = c * 0.075 + rnd() * 0.025;
      const f = 2250 * (0.86 + 0.34 * rnd()), amp = 0.55 * (1 - c * 0.18);
      for (let m = 0; m < ratios.length; m++)
        ring(x, sr, t0, f * ratios[m] * (1 + 0.004 * nz(rnd)), amp * (0.9 / (1 + m * 0.9)), decs[m] * (0.85 + 0.3 * rnd()), rnd() * TAU);
      ngrain(x, sr, rnd, t0, 0.003, 5200, 1.5, amp * 0.25, false, 2);
      ring(x, sr, t0, 190 * (0.95 + 0.1 * rnd()), 0.30 * amp, 0.05, 0.4);
      ring(x, sr, t0, 332, 0.16 * amp, 0.035, 1.2);
      ring(x, sr, t0 + 0.004, 521, 0.08 * amp, 0.025, 2.1);
    }
    lp1(x, sr, 9500);
    return evTail(x, sr, 0.17, 0.30);
  },

  fever(sr, rnd){
    const n = Math.round(1.3 * sr), x = new Float32Array(n);
    sweepNoise(x, sr, rnd, 0.0, 0.5, 300, 4200, 0.30, 0.9, u => Math.pow(u, 2.1));
    chirp(x, sr, rnd, 0.0, 0.5, 180, 900, 0.16, false, 0.5, 2.6, 0.02);
    const notes = [60, 64, 67, 72];
    const brass = new Float32Array(Math.round(0.85 * sr));
    for (let j = 0; j < notes.length; j++){
      const f = hz(notes[j]);
      additive(brass, sr, j * 0.012, 0.80 - j * 0.02, f, BRASS_H, 0.30 / (1 + j * 0.15), 0.035, 0.22, [5.2, 0.004]);
    }
    lp1(brass, sr, 2900); hp1(brass, sr, 90);
    const off = Math.round(0.46 * sr);
    for (let i = 0; i < brass.length && off + i < n; i++) x[off + i] += brass[i];
    thump(x, sr, rnd, 0.455, 72, 0.60, 0.34);
    const ch = [10, 12, 13];
    for (let j = 0; j < ch.length; j++){
      const f = hz(pent(ch[j], 60));
      voice(x, sr, rnd, 0.50 + j * 0.03, f, 0.24 / (1 + j * 0.3), 0.45, GLK, brite(f), 0.04);
    }
    sparkle(x, sr, rnd, 0.52, 0.6, 26, 12, 0.075);
    return evTail(x, sr, 0.20, 0.60);
  },

  surge(sr, rnd){
    const dur = 1.0, n = Math.round(dur * sr), x = new Float32Array(n);
    const build = noiseBuf(sr, rnd, 0.55, 'brown');
    svf(build, sr, t => 130 + 520 * Math.pow(clamp(t / 0.55, 0, 1), 1.4), 1.4, 'bp', 4);
    for (let i = 0; i < build.length; i++){
      const u = i / build.length;
      x[i] += build[i] * 1.5 * Math.pow(u, 1.5);
    }
    chirp(x, sr, rnd, 0.0, 0.53, 90, 235, 0.26, false, 0.5, 2.4, 0.02);
    for (let g = 0; g < 22; g++){
      const st = rnd() * 0.5, f = 170 + 420 * rnd();
      chirp(x, sr, rnd, st, 0.03 + 0.04 * rnd(), f * 0.8, f * 1.7, 0.10 + 0.22 * (st / 0.5), false, 8, 9, 0.04);
    }
    const burst = noiseBuf(sr, rnd, 0.47, 'pink');
    const wn = noiseBuf(sr, rnd, 0.47, 'white');
    filt(wn, sr, 'hp', 4200, 0.6); filt(wn, sr, 'lp', 9500, 0.7);
    svf(burst, sr, t => 900 - 420 * clamp(t / 0.47, 0, 1), 0.6, 'bp', 4);
    const lowb = new Float32Array(burst); lp1(lowb, sr, 170);
    const off = Math.round(0.52 * sr);
    for (let i = 0; i < burst.length && off + i < n; i++){
      const u = i / burst.length;
      const e = (u < 0.02 ? 0.5 - 0.5 * Math.cos(PI * u / 0.02) : 1) * Math.exp(-u * 3.4) * (1 - u);
      x[off + i] += (burst[i] * 1.3 + lowb[i] * 1.1 + wn[i] * 0.35) * e;
    }
    for (let g = 0; g < 40; g++){
      const st = 0.53 + rnd() * 0.4, f = 600 + 2400 * Math.pow(rnd(), 1.4);
      chirp(x, sr, rnd, st, 0.01 + 0.025 * rnd(), f * 0.65, f, 0.06 + 0.25 * Math.pow(rnd(), 2), false, 8, 10, 0.05);
    }
    return evTail(x, sr, 0.15, 0.35);
  },

  omen(sr, rnd, k){
    const q = (k | 0) >= 2 ? 2 : 1;
    const n = Math.round(1.8 * sr), L = new Float32Array(n), R = new Float32Array(n);
    const cnt = q === 2 ? 8 : 5;
    const seq = q === 2 ? [5, 8, 10, 12, 13, 15, 17, 20] : [5, 8, 10, 13, 15];
    for (let j = 0; j < cnt; j++){
      const f = hz(pent(seq[j], 72));
      const t0 = 0.04 + j * (q === 2 ? 0.115 : 0.16) + rnd() * 0.03;
      const pan = 0.18 + 0.64 * ((j % 4) / 3);
      const amp = 0.24 / (1 + j * 0.12), dur = clamp(1.55 - t0, 0.5, 1.6);
      place(L, R, sr, t0, dur, pan, tmp => {
        additive(tmp, sr, 0, dur, f, GLASS_H, amp, 0.16, 0.35, [4.2, 0.005]);
      });
      place(L, R, sr, t0 + 0.012, dur, 1 - pan, tmp => {
        additive(tmp, sr, 0, dur, f * 1.0035, GLASS_H, amp * 0.7, 0.20, 0.35, [3.7, 0.005]);
      });
    }
    place(L, R, sr, 0.0, 1.7, 0.5, tmp => {
      additive(tmp, sr, 0, 1.7, hz(48), [[1, 0.8], [2, 0.14]], 0.14, 0.35, 0.4, [2.3, 0.003]);
    });
    sparkle(L, sr, rnd, 0.30, 1.2, q === 2 ? 30 : 16, 15, 0.055);
    sparkle(R, sr, rnd, 0.38, 1.2, q === 2 ? 30 : 16, 16, 0.055);
    return evTail([L, R], sr, 0.25, 0.90);
  },

  meow(sr, rnd){
    const x = catVoice(sr, rnd, 0.5,
      [[0, 600], [0.10, 645], [0.35, 880], [0.62, 760], [1, 560]],
      [
        [[0, 270], [0.14, 300], [0.30, 380], [0.50, 920], [0.72, 700], [1, 420]],
        [[0, 1050], [0.14, 1250], [0.30, 2500], [0.50, 1700], [0.72, 1200], [1, 950]],
        [[0, 2300], [0.30, 3300], [0.50, 2750], [1, 2400]],
        [[0, 3400], [1, 3600]]
      ],
      [[0, 0.22], [0.12, 0.5], [0.30, 1], [0.60, 0.95], [0.85, 0.6], [1, 0.12]],
      0.05);
    return evTail(x, sr, 0.12, 0.26);
  },

  purr(sr, rnd){
    const dur = 1.3, n = Math.round(dur * sr), x = new Float32Array(n);
    const br = brownGen(rnd), pk = pinkGen(rnd);
    const lowA = new Float32Array(n), texA = new Float32Array(n), pm = new Float32Array(n);
    let ph = 0;
    for (let i = 0; i < n; i++){
      const t = i / sr;
      const rate = 26 * (1 + 0.05 * Math.sin(TAU * 0.77 * t));
      ph += rate / sr; if (ph >= 1) ph -= 1;
      const breath = 0.6 + 0.4 * Math.sin(TAU * 1.55 * t - 0.6);
      pm[i] = (0.16 + 0.84 * Math.exp(-ph * 5.5)) * breath;
      lowA[i] = br() * 1.3 + pk() * 0.4;
      texA[i] = nz(rnd) * 0.6 + pk() * 0.5;
    }
    lp1(lowA, sr, 430); hp1(lowA, sr, 55);
    filt(texA, sr, 'bp', 600, 0.8);
    const res = new Float32Array(lowA); svf(res, sr, () => 165, 1.3, 'bp', 8);
    for (let i = 0; i < n; i++){
      const t = i / sr, u = i / n;
      const e = (u < 0.05 ? 0.5 - 0.5 * Math.cos(PI * u / 0.05) : 1) * (u > 0.8 ? Math.pow((1 - u) / 0.2, 1.2) : 1);
      x[i] = (lowA[i] * 1.0 + res[i] * 0.7 + texA[i] * 0.30 + 0.10 * Math.sin(TAU * 128 * t)) * pm[i] * e;
    }
    scalePeak(x, 1);
    const mew = catVoice(sr, rnd, 0.13,
      [[0, 700], [0.5, 880], [1, 760]],
      [[[0, 400], [1, 450]], [[0, 2100], [1, 2400]], [[0, 3000], [1, 3100]]],
      [[0, 0.2], [0.35, 1], [1, 0.1]], 0.03);
    scalePeak(mew, 0.22);
    const off = Math.round(0.012 * sr);
    for (let i = 0; i < mew.length && off + i < n; i++) x[off + i] += mew[i];
    return evTail(x, sr, 0.12, 0.30);
  },

  find(sr, rnd){
    const n = Math.round(0.6 * sr), x = new Float32Array(n);
    const f1 = hz(pent(11, 60)), f2 = hz(pent(14, 60));
    voice(x, sr, rnd, 0.001, f1, 0.75, 0.26, GLK, brite(f1), 0.05);
    voice(x, sr, rnd, 0.10, f2, 0.85, 0.34, GLK, brite(f2), 0.05);
    sparkle(x, sr, rnd, 0.10, 0.32, 12, 15, 0.05);
    return evTail(x, sr, 0.18, 0.40);
  },

  stage(sr, rnd){
    const n = Math.round(0.7 * sr), x = new Float32Array(n);
    const idx = [5, 8, 10];
    for (let j = 0; j < 3; j++){
      const f = hz(pent(idx[j], 60)), t0 = j * 0.11;
      const dec = j === 2 ? 0.42 : 0.24;
      voice(x, sr, rnd, t0, f, 0.8 / (1 + j * 0.12), dec, MAR, brite(f), 0.08);
      voice(x, sr, rnd, t0 + 0.002, f, 0.30, dec * 1.3, GLK, brite(f), 0);
    }
    thump(x, sr, rnd, 0.0, 84, 0.26, 0.16);
    return evTail(x, sr, 0.18, 0.45);
  },

  chime(sr, rnd){
    const n = Math.round(0.9 * sr), x = new Float32Array(n);
    const idx = [5, 7, 8, 10];
    for (let j = 0; j < 4; j++){
      const f = hz(pent(idx[j], 60)), t0 = j * 0.085;
      const dec = 0.40 + j * 0.06;
      voice(x, sr, rnd, t0, f, 0.72 / (1 + j * 0.1), dec, MAR, brite(f), 0.06);
      voice(x, sr, rnd, t0 + 0.003, f, 0.26, dec * 1.2, GLK, brite(f), 0);
    }
    return evTail(x, sr, 0.20, 0.50);
  },

  award(sr, rnd){
    const n = Math.round(1.5 * sr), x = new Float32Array(n);
    const horn = new Float32Array(Math.round(1.15 * sr));
    const seq = [[72, 0.0, 0.24], [79, 0.16, 0.24], [84, 0.32, 0.78]];
    for (let j = 0; j < seq.length; j++){
      additive(horn, sr, seq[j][1], seq[j][2], hz(seq[j][0]), BRASS_H,
        0.34 / (1 + j * 0.1), 0.045, 0.16, [5.0, 0.004]);
    }
    lp1(horn, sr, 3100); hp1(horn, sr, 95);
    for (let i = 0; i < horn.length && i < n; i++) x[i] += horn[i];
    thump(x, sr, rnd, 0.315, 78, 0.42, 0.28);
    const ch = [10, 12, 13];
    for (let j = 0; j < ch.length; j++){
      const f = hz(pent(ch[j], 60));
      voice(x, sr, rnd, 0.36 + j * 0.045, f, 0.26 / (1 + j * 0.3), 0.55, GLK, brite(f), 0.04);
    }
    sparkle(x, sr, rnd, 0.42, 0.8, 22, 13, 0.06);
    return evTail(x, sr, 0.22, 0.70);
  },

  page(sr, rnd){
    const dur = 0.4, n = Math.round(dur * sr), x = new Float32Array(n);
    const pk = pinkGen(rnd), br = brownGen(rnd);
    for (let i = 0; i < n; i++){
      const t = i / sr, u = i / n;
      const rip = 0.45 + 0.55 * Math.sin(TAU * 22 * t + 3 * Math.sin(TAU * 7 * t));
      const e = Math.pow(Math.sin(PI * Math.pow(u, 0.85)), 1.1);
      x[i] = (pk() * 0.9 + nz(rnd) * 0.3) * rip * e + br() * 0.4 * e;
    }
    const low = new Float32Array(x); lp1(low, sr, 480);
    filt(x, sr, 'bp', 1500, 0.7); filt(x, sr, 'lp', 7800, 0.7);
    for (let i = 0; i < n; i++) x[i] += low[i] * 0.5;
    const t0 = 0.30;
    ring(x, sr, t0, 224, 0.35, 0.035, 0.4);
    ring(x, sr, t0, 418, 0.18, 0.022, 1.3);
    ngrain(x, sr, rnd, t0, 0.012, 800, 0.8, 0.30, false, 1);
    return evTail(x, sr, 0.11, 0.22);
  },

  tap(sr, rnd){
    const n = Math.round(0.06 * sr), x = new Float32Array(n);
    const f = 1150 * (0.95 + 0.1 * rnd());
    ring(x, sr, 0.0005, f, 0.55, 0.012, 0.2);
    ring(x, sr, 0.0005, f * 2.02, 0.24, 0.008, 1.1);
    ring(x, sr, 0.0005, f * 3.11, 0.10, 0.005, 2.3);
    ngrain(x, sr, rnd, 0.0004, 0.0022, 2100, 1.3, 0.22, false, 2);
    lp1(x, sr, 6200);
    return evTail(x, sr, 0.10, 0.12, 0.010);
  }

};

return { loops, contacts, events };
})();
