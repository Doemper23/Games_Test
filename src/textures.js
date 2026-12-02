import * as THREE from 'three';

/* ---------- periodikus zaj (csempézhető textúrákhoz) ---------- */
function hash(x, y, s) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}
function vnoise(x, y, px, py, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const x0 = ((xi % px) + px) % px, x1 = (x0 + 1) % px;
  const y0 = ((yi % py) + py) % py, y1 = (y0 + 1) % py;
  const a = hash(x0, y0, s), b = hash(x1, y0, s), c = hash(x0, y1, s), d = hash(x1, y1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(u, v, fx, fy = fx, oct = 4, s = 1) {
  let a = 0, amp = 0.5, tot = 0;
  for (let i = 0; i < oct; i++) {
    a += amp * vnoise(u * fx, v * fy, fx, fy, s + i * 7);
    tot += amp; amp *= 0.5; fx *= 2; fy *= 2;
  }
  return a / tot;
}
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];

function cnv(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}
function toTex(canvas, srgb = true, repeat = true) {
  const t = new THREE.CanvasTexture(canvas);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* fn(u,v,x,y) -> {c:[r,g,b], h:0..1, r:0..1} */
function gen(size, fn) {
  const cc = cnv(size), ch = cnv(size), cr = cnv(size);
  const xc = cc.getContext('2d'), xh = ch.getContext('2d'), xr = cr.getContext('2d');
  const ic = xc.createImageData(size, size), ih = xh.createImageData(size, size), ir = xr.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const o = fn(x / size, y / size, x, y);
      const i = (y * size + x) * 4;
      ic.data[i] = o.c[0]; ic.data[i + 1] = o.c[1]; ic.data[i + 2] = o.c[2]; ic.data[i + 3] = 255;
      const h = clamp(o.h ?? 0.5) * 255;
      ih.data[i] = ih.data[i + 1] = ih.data[i + 2] = h; ih.data[i + 3] = 255;
      const r = clamp(o.r ?? 0.8) * 255;
      ir.data[i] = ir.data[i + 1] = ir.data[i + 2] = r; ir.data[i + 3] = 255;
    }
  }
  xc.putImageData(ic, 0, 0); xh.putImageData(ih, 0, 0); xr.putImageData(ir, 0, 0);
  return { map: toTex(cc), bump: toTex(ch, false), rough: toTex(cr, false), canvas: cc };
}

/* ---------- anyagtextúrák ---------- */
function marble() {
  const light = hex(0xe9e2d3), dark = hex(0x15171c);
  return gen(512, (u, v) => {
    const tx = u * 4, ty = v * 4;
    const ix = Math.floor(tx), iy = Math.floor(ty);
    const fx = tx - ix, fy = ty - iy;
    const isDark = (ix + iy) % 2 === 0;
    const w = fbm(u, v, 4, 4, 5, 3);
    const vein = Math.abs(Math.sin((u * 6 + v * 3 + w * 5) * Math.PI));
    const veinAmt = Math.pow(1 - vein, 14);
    const n = fbm(u, v, 16, 16, 3, 9);
    let c = mix3(isDark ? dark : light, isDark ? [70, 74, 86] : [150, 140, 128], veinAmt * 0.7 + n * 0.12);
    const edge = Math.min(fx, fy, 1 - fx, 1 - fy);
    const grout = edge < 0.012 ? 1 : 0;
    if (grout) c = [34, 32, 30];
    return { c, h: grout ? 0.1 : 0.55 + n * 0.05, r: grout ? 0.8 : 0.12 + n * 0.12 };
  });
}
function hallCarpet() {
  const base = hex(0x4a0f1c), gold = hex(0xc9a24b);
  return gen(512, (u, v) => {
    const g = 4;
    const gx = (u * g) % 1 - 0.5, gy = (v * g) % 1 - 0.5;
    const d = Math.abs(gx) + Math.abs(gy);
    const dia = Math.abs(d - 0.34) < 0.025 ? 1 : 0;
    const dia2 = d < 0.1 ? 1 : 0;
    const dot = Math.hypot(gx, gy) < 0.03 ? 1 : 0;
    const wool = vnoise(u * 256, v * 256, 256, 256, 5);
    const wool2 = fbm(u, v, 8, 8, 3, 2);
    let c = mix3(base, [28, 6, 14], wool2 * 0.7);
    const gAmt = Math.max(dia, dia2 * 0.8, dot);
    c = mix3(c, gold, gAmt * 0.75);
    c = c.map((x) => x * (0.82 + wool * 0.3));
    return { c, h: 0.4 + wool * 0.5 + gAmt * 0.1, r: 0.96 };
  });
}
function wallpaper() {
  const base = hex(0x1c3a35), gold = hex(0xb89a4a);
  return gen(512, (u, v) => {
    const g = 2;
    const gx = (u * g) % 1, gy = (v * g) % 1;
    const dx = gx - 0.5, dy = gy - 0.5;
    // damaszt motívum: ellipszis + szirmok
    const r = Math.hypot(dx * 1.2, dy * 0.9);
    const a = Math.atan2(dy, dx);
    const petal = 0.2 + 0.07 * Math.cos(a * 6);
    const m1 = Math.abs(r - petal) < 0.012 ? 1 : 0;
    const m2 = r < 0.04 ? 1 : 0;
    const dx2 = Math.abs(gx - 0.0), dy2 = Math.abs(gy - 0.0);
    const m3 = Math.hypot(Math.min(gx, 1 - gx), Math.min(gy, 1 - gy)) < 0.1 && Math.abs(Math.hypot(Math.min(gx, 1 - gx), Math.min(gy, 1 - gy)) - 0.08) < 0.01 ? 1 : 0;
    const stripe = 0.5 + 0.5 * Math.sin(u * Math.PI * 2 * 24);
    const n = fbm(u, v, 32, 32, 3, 4);
    let c = mix3(base, [14, 36, 30], stripe * 0.25 + n * 0.3);
    const m = Math.max(m1, m2, m3);
    c = mix3(c, gold, m * 0.55);
    return { c, h: 0.4 + m * 0.4 + n * 0.1, r: 0.55 + n * 0.2 };
  });
}
function wood(dark = 0x3a2114, light = 0x7a4a26) {
  const d = hex(dark), l = hex(light);
  return gen(512, (u, v) => {
    const warp = fbm(u, v, 3, 3, 3, 11) * 6;
    const rings = Math.sin((v * 5 + warp) * Math.PI * 2 * 2) * 0.5 + 0.5;
    const grain = fbm(u, v, 4, 96, 4, 21);
    const t = clamp(rings * 0.5 + grain * 0.7 - 0.2);
    const plank = Math.floor(u * 4);
    const px = (u * 4) % 1;
    let c = mix3(d, l, t);
    const seam = px < 0.012 || px > 0.988 ? 1 : 0;
    if (seam) c = [14, 8, 4];
    c = c.map((x) => x * (0.9 + hash(plank, 0, 7) * 0.2));
    return { c, h: seam ? 0.1 : 0.5 + grain * 0.3, r: 0.38 + grain * 0.25 };
  });
}
function acoustic() {
  return gen(512, (u, v) => {
    const slat = (u * 16) % 1;
    const prof = Math.sin(slat * Math.PI);
    const fab = vnoise(u * 400, v * 400, 400, 400, 6);
    const n = fbm(u, v, 6, 6, 3, 8);
    const k = 0.12 + prof * 0.1 + n * 0.04 + fab * 0.04;
    return { c: [k * 255 * 0.85, k * 255 * 0.82, k * 255 * 0.95], h: prof * 0.8 + fab * 0.15, r: 0.95 };
  });
}
function velvet(col) {
  const b = hex(col);
  return gen(256, (u, v) => {
    const n = vnoise(u * 180, v * 180, 180, 180, 4);
    const w = fbm(u, v, 6, 6, 3, 2);
    const k = 0.7 + n * 0.3 + w * 0.2;
    return { c: b.map((x) => x * k), h: 0.4 + n * 0.5, r: 0.93 };
  });
}
function coffer() {
  return gen(512, (u, v) => {
    const g = 2;
    const gx = (u * g) % 1, gy = (v * g) % 1;
    const e = Math.min(gx, gy, 1 - gx, 1 - gy);
    const inset = e > 0.08 ? 1 : 0;
    const gold = e > 0.06 && e <= 0.075 ? 1 : 0;
    const n = fbm(u, v, 16, 16, 3, 5);
    let c = mix3([34, 28, 30], [62, 52, 52], inset * 0.7 + n * 0.2);
    if (gold) c = [176, 140, 70];
    return { c, h: inset ? 0.35 : 0.8, r: gold ? 0.3 : 0.9 };
  });
}
function curtain() {
  return gen(512, (u, v) => {
    const f = Math.sin(u * Math.PI * 2 * 14 + Math.sin(v * 6) * 0.3);
    const k = 0.55 + 0.45 * f;
    const n = vnoise(u * 200, v * 200, 200, 200, 3);
    return { c: [150 * k + n * 10, 14 * k, 26 * k], h: 0.5 + f * 0.5, r: 0.92 };
  });
}
function plaster() {
  return gen(256, (u, v) => {
    const n = fbm(u, v, 24, 24, 4, 12);
    const k = 200 + n * 40;
    return { c: [k, k * 0.96, k * 0.9], h: n, r: 0.9 };
  });
}
function leaf() {
  return gen(128, (u, v) => {
    const n = fbm(u, v, 8, 8, 3, 5);
    return { c: [30 + n * 40, 90 + n * 70, 40 + n * 30], h: n, r: 0.5 };
  });
}

/* ---------- rajzolt (nem csempe) textúrák ---------- */
function glowTex() {
  const c = cnv(128), x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return toTex(c, true, false);
}
function neon(text, color, w = 1024, h = 220, font = 'bold 120px "Trebuchet MS", sans-serif') {
  const c = cnv(w, h), x = c.getContext('2d');
  x.clearRect(0, 0, w, h);
  x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.shadowColor = color; x.shadowBlur = 40; x.fillStyle = color;
  x.fillText(text, w / 2, h / 2); x.fillText(text, w / 2, h / 2);
  x.shadowBlur = 8; x.fillStyle = '#fff';
  x.fillText(text, w / 2, h / 2);
  return toTex(c, true, false);
}
function labelTex(text, { w = 256, h = 256, bg = null, fg = '#fff', font = 'bold 150px Arial', radius = 0 } = {}) {
  const c = cnv(w, h), x = c.getContext('2d');
  if (bg) { x.fillStyle = bg; if (radius) { x.beginPath(); x.roundRect(0, 0, w, h, radius); x.fill(); } else x.fillRect(0, 0, w, h); }
  x.fillStyle = fg; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, w / 2, h / 2 + h * 0.04);
  return toTex(c, true, false);
}

function rng(seed) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function wrapText(x, text, maxW) {
  const words = text.split(' '); const lines = []; let line = '';
  for (const w of words) { const t = line ? line + ' ' + w : w; if (x.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
  if (line) lines.push(line);
  return lines;
}

/* Plakát: kind = lighthouse | space | cake | a b c (általános) */
export function posterCanvas(kind, title, tag, genre) {
  const W = 400, H = 580, c = cnv(W, H), x = c.getContext('2d');
  const R = rng(title.length * 31 + 7);
  const pal = {
    lighthouse: ['#0a1830', '#27507a', '#f2c260'],
    space: ['#140a2e', '#6a2a6e', '#ff7a3c'],
    cake: ['#ffd9e4', '#ff9ec0', '#7a2a4a'],
    a: ['#101010', '#3b3b3b', '#d94141'],
    b: ['#0e2a1c', '#1f6a45', '#e8e0a0'],
    c: ['#2a1a0a', '#a0601a', '#fbe9c0'],
  }[kind] || ['#222', '#555', '#fff'];
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, pal[0]); g.addColorStop(0.7, pal[1]); g.addColorStop(1, pal[0]);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  // illusztráció
  x.save();
  if (kind === 'lighthouse') {
    for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(255,255,255,${R() * 0.8})`; x.fillRect(R() * W, R() * 260, 2, 2); }
    const bg = x.createRadialGradient(W * 0.5, 190, 0, W * 0.5, 190, 260);
    bg.addColorStop(0, 'rgba(255,230,150,.85)'); bg.addColorStop(1, 'rgba(255,230,150,0)');
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    x.fillStyle = '#05080f';
    x.beginPath(); x.moveTo(0, 430); for (let i = 0; i <= 20; i++) x.lineTo(i * 20, 420 + Math.sin(i * 1.7) * 12); x.lineTo(W, H); x.lineTo(0, H); x.fill();
    x.beginPath(); x.moveTo(160, 440); x.lineTo(240, 440); x.lineTo(225, 200); x.lineTo(175, 200); x.fill();
    x.fillRect(165, 185, 70, 16); x.fillRect(180, 160, 40, 26);
    x.fillStyle = '#ffe9a0'; x.fillRect(188, 165, 24, 16);
    x.fillStyle = '#ffd35a'; x.beginPath(); x.moveTo(205, 172); x.lineTo(400, 120); x.lineTo(400, 230); x.fill();
  } else if (kind === 'space') {
    for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(255,255,255,${R()})`; x.fillRect(R() * W, R() * H * 0.8, 2, 2); }
    const pg = x.createRadialGradient(260, 220, 10, 280, 240, 150);
    pg.addColorStop(0, '#ffb05a'); pg.addColorStop(0.7, '#b83a2a'); pg.addColorStop(1, '#2a0a20');
    x.fillStyle = pg; x.beginPath(); x.arc(270, 230, 140, 0, 7); x.fill();
    x.fillStyle = '#05050a'; x.beginPath(); x.moveTo(0, 470); x.quadraticCurveTo(120, 400, 240, 460); x.quadraticCurveTo(330, 500, 400, 440); x.lineTo(W, H); x.lineTo(0, H); x.fill();
    x.fillStyle = '#e9edf5'; x.beginPath(); x.arc(130, 380, 30, 0, 7); x.fill(); x.fillRect(110, 400, 40, 60);
    x.fillStyle = '#18202e'; x.beginPath(); x.arc(133, 378, 18, 0, 7); x.fill();
  } else if (kind === 'cake') {
    x.fillStyle = '#ffffff'; for (let i = 0; i < 8; i++) { x.beginPath(); x.arc(R() * W, R() * 250, 30 + R() * 30, 0, 7); x.globalAlpha = 0.4; x.fill(); }
    x.globalAlpha = 1;
    const tiers = [[200, 440, 220, 60], [200, 380, 160, 56], [200, 324, 100, 52]];
    tiers.forEach(([cx, y, w, h], i) => { x.fillStyle = ['#ff7aa8', '#ff95b8', '#ffb4cd'][i]; x.fillRect(cx - w / 2, y, w, h); x.fillStyle = '#fff'; x.fillRect(cx - w / 2, y, w, 12); });
    x.fillStyle = '#e02050'; x.beginPath(); x.arc(200, 316, 12, 0, 7); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.ellipse(70, 470, 40, 26, 0, 0, 7); x.fill(); x.fillRect(100, 420, 12, 50);
    x.beginPath(); x.arc(108, 416, 14, 0, 7); x.fill(); x.fillStyle = '#ff8a1a'; x.fillRect(116, 412, 18, 7);
  } else {
    for (let i = 0; i < 6; i++) { x.fillStyle = pal[2]; x.globalAlpha = 0.15 + R() * 0.25; x.beginPath(); x.arc(R() * W, 120 + R() * 300, 30 + R() * 90, 0, 7); x.fill(); }
    x.globalAlpha = 1; x.fillStyle = 'rgba(0,0,0,.5)'; x.beginPath(); x.moveTo(0, 520); x.lineTo(120, 300 + R() * 60); x.lineTo(240, 450); x.lineTo(330, 280 + R() * 60); x.lineTo(W, 500); x.lineTo(W, H); x.lineTo(0, H); x.fill();
  }
  x.restore();
  // cím
  const gg = x.createLinearGradient(0, H - 190, 0, H); gg.addColorStop(0, 'rgba(0,0,0,0)'); gg.addColorStop(1, 'rgba(0,0,0,.85)');
  x.fillStyle = gg; x.fillRect(0, H - 190, W, 190);
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.shadowColor = 'rgba(0,0,0,.8)'; x.shadowBlur = 10;
  x.font = 'bold 44px Georgia, serif';
  const lines = wrapText(x, title.toUpperCase(), W - 50);
  lines.forEach((l, i) => x.fillText(l, W / 2, H - 100 + (i - (lines.length - 1)) * 48 + 20));
  x.shadowBlur = 0;
  x.font = 'italic 20px Georgia, serif'; x.fillStyle = pal[2];
  x.fillText(tag || '', W / 2, 52);
  x.font = '16px Arial'; x.fillStyle = '#ccc'; x.fillText(genre || '', W / 2, H - 22);
  x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 3; x.strokeRect(10, 10, W - 20, H - 20);
  return c;
}

function streetBackdrop() {
  const W = 2048, H = 512, c = cnv(W, H), x = c.getContext('2d');
  const R = rng(5);
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#070b18'); g.addColorStop(0.65, '#1b2036'); g.addColorStop(1, '#0a0c14');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  // épületek
  for (let i = 0; i < 26; i++) {
    const bw = 90 + R() * 120, bx = i * 80 + R() * 40, bh = 160 + R() * 240;
    x.fillStyle = `rgb(${14 + R() * 14},${16 + R() * 14},${26 + R() * 16})`;
    x.fillRect(bx, H - 110 - bh, bw, bh + 110);
    for (let wy = H - 100 - bh; wy < H - 130; wy += 26) for (let wx = bx + 8; wx < bx + bw - 14; wx += 22) {
      if (R() > 0.55) { x.fillStyle = R() > 0.3 ? 'rgba(255,214,130,.85)' : 'rgba(140,200,255,.8)'; x.fillRect(wx, wy, 11, 15); }
    }
  }
  // út + bokeh fények
  x.fillStyle = '#0b0d14'; x.fillRect(0, H - 110, W, 110);
  x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 90; i++) {
    const px = R() * W, py = H - 110 + R() * 90, r = 6 + R() * 22;
    const col = ['255,90,80', '255,200,100', '120,180,255', '255,255,255'][Math.floor(R() * 4)];
    const rg = x.createRadialGradient(px, py, 0, px, py, r);
    rg.addColorStop(0, `rgba(${col},.8)`); rg.addColorStop(1, `rgba(${col},0)`);
    x.fillStyle = rg; x.fillRect(px - r, py - r, r * 2, r * 2);
  }
  return toTex(c, true, false);
}

export function buildTextures(films) {
  const T = {};
  T.marble = marble();
  T.carpet = hallCarpet();
  T.wallpaper = wallpaper();
  T.wood = wood();
  T.woodLight = wood(0x6a4424, 0xb98a55);
  T.acoustic = acoustic();
  T.velvetRed = velvet(0x8a1426);
  T.velvetDark = velvet(0x2a2a32);
  T.coffer = coffer();
  T.curtain = curtain();
  T.plaster = plaster();
  T.leaf = leaf();
  T.glow = glowTex();
  T.street = streetBackdrop();
  T.neonMain = neon('PARADISZ MOZI', '#ff4f9a', 1400, 240);
  T.neonJegy = neon('JEGYPÉNZTÁR', '#ffcf5a', 900, 180, 'bold 96px "Trebuchet MS", sans-serif');
  T.neonPop = neon('POPCORN', '#4fd6ff', 700, 180, 'bold 110px "Trebuchet MS", sans-serif');
  T.exit = labelTex('KIJÁRAT ➜', { w: 512, h: 160, bg: '#0a6b32', fg: '#eafff0', font: 'bold 80px Arial', radius: 16 });
  T.seatNums = []; for (let i = 1; i <= 12; i++) T.seatNums.push(labelTex(String(i), { w: 64, h: 64, bg: '#c9a24b', fg: '#2a1a05', font: 'bold 44px Arial', radius: 8 }));
  T.rowLetters = []; for (let i = 0; i < 9; i++) T.rowLetters.push(labelTex(String.fromCharCode(65 + i), { w: 128, h: 128, bg: 'rgba(0,0,0,.0)', fg: '#ffd9a0', font: 'bold 100px Arial' }));
  // plakátok
  T.posters = films.map((f) => toTex(posterCanvas(f.poster, f.title, f.tagline, f.genre), true, false));
  T.postersExtra = [
    toTex(posterCanvas('a', 'Hamarosan', 'Csak a moziban', 'Különleges előzetes'), true, false),
    toTex(posterCanvas('b', 'Az Erdő Titka', 'Megjelenés: jövő hónap', 'Kaland'), true, false),
    toTex(posterCanvas('c', 'Szerelem Tokajban', 'Egy nyár története', 'Romantikus'), true, false),
  ];
  T.filmPosterCanvases = films.map((f) => posterCanvas(f.poster, f.title, f.tagline, f.genre));
  return T;
}

export { labelTex, toTex, cnv, rng, neon };
