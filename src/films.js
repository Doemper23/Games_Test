import * as THREE from 'three';

export const FW = 1280, FH = 544;
const W = FW, H = FH;
const TAU = Math.PI * 2;

/* ================= rajzoló segédek ================= */
const h1 = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const ease = (x) => x * x * (3 - 2 * x);
const clamp01 = (x) => Math.min(1, Math.max(0, x));

function glow(c, x, y, r, col, a = 1) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`);
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
}
function vgrad(c, stops, y0 = 0, y1 = H) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([o, col]) => g.addColorStop(o, col));
  c.fillStyle = g; c.fillRect(0, y0, W, y1 - y0);
}
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }

function nightSea(c, t, storm = 0) {
  vgrad(c, [[0, storm ? '#090c11' : '#050816'], [1, storm ? '#2b3544' : '#1d3358']], 0, 340);
  if (!storm) {
    glow(c, 980, 110, 240, '200,220,255', 0.35);
    c.fillStyle = '#f4f1e6'; c.beginPath(); c.arc(980, 110, 36, 0, TAU); c.fill();
    for (let i = 0; i < 120; i++) { const a = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + i)); c.fillStyle = `rgba(255,255,255,${a * h1(i)})`; c.fillRect(h1(i * 3) * W, h1(i * 5) * 300, 2, 2); }
  }
  for (let i = 0; i < 7; i++) {
    const x = ((h1(i + 9) * W * 1.6 + t * (8 + i * 2)) % (W * 1.6)) - W * 0.3, y = 40 + h1(i) * 180;
    c.fillStyle = storm ? 'rgba(14,18,24,.6)' : 'rgba(40,60,100,.25)';
    c.beginPath(); c.ellipse(x, y, 220, 38 + storm * 22, 0, 0, TAU); c.fill();
  }
  vgrad(c, [[0, storm ? '#0f1a24' : '#0b2038'], [1, '#02060b']], 330, H);
  for (let i = 0; i < 14; i++) {
    const y = 336 + Math.pow(i, 1.55) * 7, amp = 2 + i * (storm ? 2.2 : 1.2);
    c.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const yy = y + Math.sin(x * 0.012 + t * (1.2 + storm) + i * 1.3) * amp + Math.sin(x * 0.03 - t * 1.7 + i) * amp * 0.4;
      x ? c.lineTo(x, yy) : c.moveTo(x, yy);
    }
    c.strokeStyle = `rgba(${storm ? '170,200,230' : '140,180,230'},${0.05 + 0.015 * i})`; c.lineWidth = 1 + i * 0.25; c.stroke();
  }
  if (!storm) for (let i = 0; i < 22; i++) { const w = (30 + i * 5) * (0.7 + 0.3 * Math.sin(t * 3 + i)); c.fillStyle = `rgba(230,235,255,${0.35 - i * 0.012})`; c.fillRect(980 - w / 2 + Math.sin(t * 2 + i) * 6, 340 + i * 9, w, 2); }
}
function rain(c, t, n = 240, sp = 900, ang = 0.25) {
  c.strokeStyle = 'rgba(180,200,230,.33)'; c.lineWidth = 1.2; c.beginPath();
  for (let i = 0; i < n; i++) {
    const x = ((h1(i) * W * 1.3 + t * sp * ang * (0.6 + h1(i + 2) * 0.6)) % (W * 1.3)) - 100;
    const y = ((h1(i + 50) * H + t * sp * (0.6 + h1(i + 3) * 0.6)) % (H + 60)) - 30;
    c.moveTo(x, y); c.lineTo(x - ang * 22, y + 22);
  }
  c.stroke();
}
function lightning(c, t, seed = 0) {
  const f = Math.pow(Math.max(0, Math.sin(t * 1.7 + seed)), 40);
  if (f > 0.01) { c.fillStyle = `rgba(210,225,255,${f * 0.55})`; c.fillRect(0, 0, W, H); }
}
function lighthouse(c, x, baseY, h, t, { lit = true, beam = true } = {}) {
  const wb = 120 * (h / 330), wt = 66 * (h / 330), topY = baseY - h;
  c.fillStyle = '#07090d'; c.beginPath(); c.moveTo(x - 260, baseY + 80); c.lineTo(x - 150, baseY - 16); c.lineTo(x - 60, baseY - 30); c.lineTo(x + 70, baseY - 22); c.lineTo(x + 190, baseY - 8); c.lineTo(x + 300, baseY + 80); c.fill();
  c.save(); c.beginPath(); c.moveTo(x - wb / 2, baseY - 20); c.lineTo(x + wb / 2, baseY - 20); c.lineTo(x + wt / 2, topY); c.lineTo(x - wt / 2, topY); c.closePath(); c.clip();
  c.fillStyle = '#d9d4c8'; c.fillRect(x - 100, topY, 200, h);
  for (let i = 0; i < 5; i++) { c.fillStyle = '#b3262e'; c.fillRect(x - 100, topY + (i * h) / 5 + h / 10, 200, h / 10); }
  const sh = c.createLinearGradient(x - wb / 2, 0, x + wb / 2, 0); sh.addColorStop(0, 'rgba(0,0,0,.45)'); sh.addColorStop(0.5, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.6)');
  c.fillStyle = sh; c.fillRect(x - 100, topY, 200, h);
  c.restore();
  const k = h / 330;
  c.fillStyle = '#16171c'; c.fillRect(x - wt / 2 - 14 * k, topY - 8 * k, wt + 28 * k, 10 * k);
  c.strokeStyle = '#16171c'; c.lineWidth = 2 * k;
  for (let i = 0; i <= 8; i++) { const px = x - wt / 2 - 12 * k + (i * (wt + 24 * k)) / 8; c.beginPath(); c.moveTo(px, topY - 8 * k); c.lineTo(px, topY - 30 * k); c.stroke(); }
  c.beginPath(); c.moveTo(x - wt / 2 - 12 * k, topY - 30 * k); c.lineTo(x + wt / 2 + 12 * k, topY - 30 * k); c.stroke();
  c.fillStyle = lit ? '#ffeaa8' : '#2a2f38'; c.fillRect(x - 24 * k, topY - 60 * k, 48 * k, 52 * k);
  c.fillStyle = '#16171c'; c.fillRect(x - 24 * k, topY - 60 * k, 48 * k, 4 * k); c.fillRect(x - 2 * k, topY - 60 * k, 4 * k, 52 * k);
  c.fillStyle = '#8a1c24'; c.beginPath(); c.moveTo(x - 34 * k, topY - 60 * k); c.lineTo(x, topY - 96 * k); c.lineTo(x + 34 * k, topY - 60 * k); c.fill();
  const ly = topY - 34 * k;
  if (lit) {
    c.save(); c.globalCompositeOperation = 'lighter';
    glow(c, x, ly, 170 * k, '255,220,120', 0.75);
    if (beam) {
      const dir = Math.cos(t * 0.9), a = Math.abs(dir), L = 1300 * Math.sign(dir || 1);
      const g = c.createLinearGradient(x, 0, x + L, 0); g.addColorStop(0, `rgba(255,236,160,${0.6 * (0.3 + 0.7 * a)})`); g.addColorStop(1, 'rgba(255,236,160,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(x, ly); c.lineTo(x + L, ly - 70 * a - 8); c.lineTo(x + L, ly + 70 * a + 8); c.fill();
      glow(c, x, ly, 420 * (1 - a) * k + 10, '255,240,190', 0.5 * (1 - a));
    }
    c.restore();
  }
}
function ship(c, x, y, t, { name = 'ALBA', s = 1, tilt = 0 } = {}) {
  c.save(); c.translate(x, y + Math.sin(t * 1.3) * 7 * s); c.rotate(Math.sin(t * 1.1) * 0.06 + tilt); c.scale(s, s);
  c.fillStyle = '#14202e'; c.beginPath(); c.moveTo(-170, -26); c.lineTo(190, -26); c.lineTo(150, 30); c.lineTo(-140, 30); c.closePath(); c.fill();
  c.fillStyle = '#9c2a2a'; c.beginPath(); c.moveTo(-160, 14); c.lineTo(165, 14); c.lineTo(150, 30); c.lineTo(-140, 30); c.closePath(); c.fill();
  ['#c0503a', '#3a7ab0', '#d8a63a', '#4a8a58'].forEach((col, i) => { c.fillStyle = col; c.fillRect(-150 + i * 42, -50, 38, 24); });
  c.fillStyle = '#e8e8ee'; c.fillRect(30, -84, 90, 58); c.fillRect(48, -112, 52, 30);
  c.fillStyle = '#ffd870'; for (let i = 0; i < 5; i++) c.fillRect(38 + i * 16, -72, 10, 10); c.fillRect(54, -104, 38, 12);
  c.fillStyle = '#d8a63a'; c.fillRect(128, -100, 18, 74); c.fillStyle = '#111'; c.fillRect(128, -106, 18, 8);
  c.strokeStyle = '#222'; c.lineWidth = 3; c.beginPath(); c.moveTo(-90, -50); c.lineTo(-90, -110); c.stroke();
  glow(c, -90, -108, 34, '255,80,60', 0.9);
  c.fillStyle = '#fff'; c.font = 'bold 17px Arial'; c.textAlign = 'center'; c.fillText(name, -60, 0);
  c.restore();
}
function person(c, x, y, s, o = {}) {
  const { coat = '#888', pants = '#333', skin = '#e0b090', hair = '#3a2a20', hat = null, walk = 0, dir = 1, helmet = false, arm = 0, beard = false, toque = false, mustache = false, dress = false, veil = false, bow = false, apron = false } = o;
  c.save(); c.translate(x, y); c.scale(s * dir, s); c.lineCap = 'round';
  c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(0, 0, 28, 6, 0, 0, TAU); c.fill();
  const sw = Math.sin(walk) * 14;
  if (dress) {
    c.fillStyle = coat; c.beginPath(); c.moveTo(-14, -80); c.lineTo(-40, -4); c.lineTo(40, -4); c.lineTo(14, -80); c.fill();
  } else {
    c.strokeStyle = pants; c.lineWidth = 12;
    c.beginPath(); c.moveTo(-6, -54); c.lineTo(-6 + sw, -6); c.moveTo(6, -54); c.lineTo(6 - sw, -6); c.stroke();
    c.fillStyle = '#15110e'; c.beginPath(); c.ellipse(-4 + sw, -3, 10, 5, 0, 0, TAU); c.ellipse(8 - sw, -3, 10, 5, 0, 0, TAU); c.fill();
  }
  c.fillStyle = coat; c.beginPath(); c.moveTo(-17, -110); c.quadraticCurveTo(-23, -80, -19, -50); c.lineTo(19, -50); c.quadraticCurveTo(23, -80, 17, -110); c.quadraticCurveTo(0, -120, -17, -110); c.fill();
  if (apron) { c.fillStyle = '#f4f4f0'; c.fillRect(-14, -96, 28, 46); }
  c.strokeStyle = coat; c.lineWidth = 10;
  c.beginPath(); c.moveTo(-15, -104); c.lineTo(-19 - sw * 0.4, -66);
  c.moveTo(15, -104); if (arm) c.lineTo(32, -134 + Math.sin(walk * 2 + 1) * 10); else c.lineTo(19 + sw * 0.4, -66);
  c.stroke();
  c.fillStyle = skin; c.beginPath(); c.arc(0, -128, 15, 0, TAU); c.fill();
  if (!helmet) { c.fillStyle = hair; c.beginPath(); c.arc(0, -132, 15.5, Math.PI, 0); c.fill(); }
  c.fillStyle = '#222'; c.fillRect(5, -130, 3, 3);
  if (beard) { c.fillStyle = '#e4e4e4'; c.beginPath(); c.ellipse(3, -118, 13, 10, 0, 0, TAU); c.fill(); }
  if (mustache) { c.fillStyle = '#3a2a1a'; c.beginPath(); c.ellipse(7, -121, 8, 3, 0, 0, TAU); c.fill(); }
  if (bow) { c.fillStyle = '#c11'; c.fillRect(-5, -108, 10, 5); }
  if (hat === 'sou') { c.fillStyle = '#f2c61c'; c.beginPath(); c.ellipse(0, -139, 24, 6, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(0, -140, 14, Math.PI, 0); c.fill(); c.fillRect(-26, -140, 12, 22); }
  if (toque) { c.fillStyle = '#fafafa'; c.fillRect(-13, -150, 26, 14); c.beginPath(); c.arc(0, -152, 17, Math.PI, 0); c.fill(); c.beginPath(); c.arc(-11, -154, 9, 0, TAU); c.arc(11, -154, 9, 0, TAU); c.fill(); }
  if (veil) { c.fillStyle = 'rgba(255,255,255,.65)'; c.beginPath(); c.moveTo(-15, -138); c.lineTo(-26, -80); c.lineTo(2, -90); c.lineTo(8, -138); c.fill(); }
  if (helmet) { c.fillStyle = '#e8ecf4'; c.beginPath(); c.arc(0, -128, 24, 0, TAU); c.fill(); c.fillStyle = '#1a2538'; c.beginPath(); c.ellipse(4, -128, 16, 14, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(160,200,255,.45)'; c.beginPath(); c.ellipse(0, -134, 8, 4, -0.5, 0, TAU); c.fill(); }
  c.restore();
}
function dog(c, x, y, s, t, dir = 1) {
  c.save(); c.translate(x, y); c.scale(s * dir, s);
  c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(0, 0, 36, 6, 0, 0, TAU); c.fill();
  c.strokeStyle = '#a8763c'; c.lineWidth = 8; c.lineCap = 'round';
  const sw = Math.sin(t * 9) * 7;
  c.beginPath(); c.moveTo(-18, -22); c.lineTo(-18 + sw, -2); c.moveTo(18, -22); c.lineTo(18 - sw, -2); c.stroke();
  c.fillStyle = '#b8803f'; c.beginPath(); c.ellipse(0, -30, 30, 15, 0, 0, TAU); c.fill();
  c.beginPath(); c.arc(30, -42, 13, 0, TAU); c.fill(); c.fillStyle = '#d6a064'; c.beginPath(); c.ellipse(41, -39, 8, 6, 0, 0, TAU); c.fill();
  c.fillStyle = '#6a3f18'; c.beginPath(); c.ellipse(27, -48, 5, 11, -0.3, 0, TAU); c.fill();
  c.fillStyle = '#111'; c.fillRect(33, -46, 3, 3); c.fillRect(46, -42, 4, 4);
  c.strokeStyle = '#b8803f'; c.lineWidth = 6; c.beginPath(); c.moveTo(-28, -36); c.quadraticCurveTo(-42, -52 + Math.sin(t * 14) * 8, -38, -62); c.stroke();
  c.restore();
}
function goose(c, x, y, s, t, dir = 1, run = 1) {
  c.save(); c.translate(x, y); c.scale(s * dir, s);
  c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(0, 0, 38, 6, 0, 0, TAU); c.fill();
  const sw = Math.sin(t * 16 * run) * 12;
  c.strokeStyle = '#ff9a1c'; c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-6, -26); c.lineTo(-6 + sw, -2); c.lineTo(-6 + sw + 8, -2); c.moveTo(8, -26); c.lineTo(8 - sw, -2); c.lineTo(8 - sw + 8, -2); c.stroke();
  c.fillStyle = '#fbfbfb'; c.beginPath(); c.ellipse(0, -36, 36, 22, -0.1, 0, TAU); c.fill();
  c.strokeStyle = '#fbfbfb'; c.lineWidth = 11; c.beginPath(); c.moveTo(24, -42); c.quadraticCurveTo(46, -64, 40, -84); c.stroke();
  c.fillStyle = '#fbfbfb'; c.beginPath(); c.arc(42, -88, 10, 0, TAU); c.fill();
  c.fillStyle = '#ff9a1c'; c.beginPath(); c.moveTo(50, -92); c.lineTo(68, -86); c.lineTo(50, -82); c.fill();
  c.fillStyle = '#111'; c.fillRect(44, -92, 3, 3);
  c.fillStyle = '#dcdcdc'; c.beginPath(); c.ellipse(-8, -38 + Math.sin(t * 16 * run) * 3, 26, 11, -0.3 + Math.sin(t * 16 * run) * 0.4, 0, TAU); c.fill();
  c.fillStyle = '#fbfbfb'; c.beginPath(); c.moveTo(-34, -42); c.lineTo(-52, -52); c.lineTo(-36, -30); c.fill();
  c.restore();
}
function robot(c, x, y, s, t, o = {}) {
  const { dir = 1, glowC = '90,230,255', dim = 1, move = 0 } = o;
  c.save(); c.translate(x, y); c.scale(s * dir, s);
  c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(0, 0, 36, 6, 0, 0, TAU); c.fill();
  c.fillStyle = '#2b3342'; rr(c, -34, -18, 68, 18, 9); c.fill();
  c.fillStyle = '#4d5a70'; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(-24 + i * 16 + Math.sin(t * 8 * move) * 0, -9, 7, 0, TAU); c.fill(); }
  c.fillStyle = '#8fa0bb'; rr(c, -24, -66, 48, 52, 10); c.fill();
  c.fillStyle = '#6a7b96'; c.fillRect(-24, -40, 48, 4);
  c.fillStyle = '#9fb0cb'; rr(c, -28, -108, 56, 44, 14); c.fill();
  c.fillStyle = '#0c1220'; rr(c, -21, -98, 42, 24, 10); c.fill();
  const bl = Math.sin(t * 1.7) > 0.96 ? 0.1 : 1;
  c.fillStyle = `rgba(${glowC},${0.95 * dim * bl})`; c.beginPath(); c.arc(-9, -86, 6, 0, TAU); c.arc(9, -86, 6, 0, TAU); c.fill();
  if (dim > 0.3) glow(c, 0, -86, 50, glowC, 0.35 * dim);
  c.strokeStyle = '#8fa0bb'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -108); c.lineTo(0, -126); c.stroke();
  c.fillStyle = dim > 0.3 ? '#ff6a4a' : '#444'; c.beginPath(); c.arc(0, -128, 4, 0, TAU); c.fill();
  c.strokeStyle = '#6a7b96'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(-24, -58); c.lineTo(-38, -36); c.moveTo(24, -58); c.lineTo(38, -36 + Math.sin(t * 6) * 2 * move); c.stroke();
  c.restore();
}
function cake(c, x, y, s, { tiers = 3, tilt = 0 } = {}) {
  c.save(); c.translate(x, y); c.rotate(tilt); c.scale(s, s);
  c.fillStyle = '#e8e4dc'; rr(c, -110, -8, 220, 8, 4); c.fill();
  const defs = [[170, 46, '#ff7aa8'], [136, 44, '#ff95b8'], [100, 42, '#ffb4cd']];
  let yy = -8;
  for (let i = 0; i < tiers; i++) {
    const [w, h, col] = defs[i]; yy -= h;
    c.fillStyle = col; c.fillRect(-w / 2, yy, w, h);
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-w / 2, yy);
    for (let k = 0; k <= 10; k++) c.lineTo(-w / 2 + (k * w) / 10, yy + 8 + (k % 2) * 8);
    c.lineTo(w / 2, yy); c.fill();
    for (let k = 0; k < 4; k++) { c.fillStyle = '#e02050'; c.beginPath(); c.arc(-w / 2 + 20 + (k * (w - 40)) / 3, yy + h - 12, 6, 0, TAU); c.fill(); }
  }
  if (tiers === 3) { c.fillStyle = '#e02050'; for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(-16 + k * 16, yy - 6, 9, 0, TAU); c.fill(); } }
  c.restore();
}
function crystal(c, x, y, s, t, col = '255,50,60') {
  const p = 0.75 + 0.25 * Math.sin(t * 3);
  glow(c, x, y - 60 * s, 260 * s * p, col, 0.55);
  c.save(); c.translate(x, y); c.scale(s, s);
  const shard = (dx, h, w, a) => {
    c.fillStyle = `rgba(${col},${a})`; c.beginPath(); c.moveTo(dx - w, 0); c.lineTo(dx - w * 0.7, -h * 0.7); c.lineTo(dx, -h); c.lineTo(dx + w * 0.7, -h * 0.7); c.lineTo(dx + w, 0); c.fill();
    c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(dx - w * 0.3, -h * 0.1); c.lineTo(dx - w * 0.4, -h * 0.65); c.lineTo(dx, -h * 0.95); c.lineTo(dx - w * 0.1, -h * 0.2); c.fill();
  };
  shard(-50, 90, 22, 0.85); shard(46, 110, 26, 0.85); shard(0, 170, 34, 0.95); shard(80, 60, 16, 0.8);
  c.restore();
}
function rock(c, x, y, r, rot, col = '#3a2a28') {
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = col; c.beginPath();
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU, rr_ = r * (0.7 + 0.3 * h1(i + r)); c.lineTo(Math.cos(a) * rr_, Math.sin(a) * rr_); }
  c.fill(); c.restore();
}
function clockFace(c, x, y, r, hour, min = 0) {
  c.fillStyle = '#f6f0e0'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = '#3a2a1a'; c.lineWidth = r * 0.12; c.stroke();
  c.fillStyle = '#222'; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; c.fillRect(x + Math.cos(a) * r * 0.82 - 2, y + Math.sin(a) * r * 0.82 - 2, 4, 4); }
  c.strokeStyle = '#111'; c.lineCap = 'round';
  const ha = ((hour % 12) / 12 + min / 720) * TAU - Math.PI / 2, ma = (min / 60) * TAU - Math.PI / 2;
  c.lineWidth = r * 0.1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(ha) * r * 0.5, y + Math.sin(ha) * r * 0.5); c.stroke();
  c.lineWidth = r * 0.06; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(ma) * r * 0.75, y + Math.sin(ma) * r * 0.75); c.stroke();
}
function space(c, t) {
  vgrad(c, [[0, '#02030a'], [1, '#0a0720']]);
  glow(c, 300, 150, 440, '90,40,140', 0.28); glow(c, 1000, 380, 400, '20,90,120', 0.25);
  for (let i = 0; i < 240; i++) {
    const x = (((h1(i) * W - t * (4 + h1(i + 1) * 22)) % W) + W) % W, y = h1(i + 3) * H, a = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i));
    c.fillStyle = `rgba(255,255,255,${a * 0.85 * h1(i + 5)})`; const s = h1(i + 7) > 0.9 ? 2.4 : 1.4; c.fillRect(x, y, s, s);
  }
}
function planet(c, x, y, r, t, { a = '#ffb05a', b = '#b83a2a', d = '#2a0a20', ring = false } = {}) {
  if (ring) { c.save(); c.translate(x, y); c.rotate(-0.35); c.strokeStyle = 'rgba(230,200,160,.45)'; c.lineWidth = r * 0.12; c.beginPath(); c.ellipse(0, 0, r * 1.7, r * 0.4, 0, Math.PI, TAU); c.stroke(); c.restore(); }
  const g = c.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r * 1.05);
  g.addColorStop(0, a); g.addColorStop(0.55, b); g.addColorStop(1, d);
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip();
  for (let i = 0; i < 7; i++) { c.fillStyle = `rgba(0,0,0,${0.08 + 0.05 * (i % 2)})`; c.fillRect(x - r, y - r + i * (r / 3.2) + Math.sin(t * 0.3 + i) * 3, r * 2, r / 8); }
  c.restore();
  if (ring) { c.save(); c.translate(x, y); c.rotate(-0.35); c.strokeStyle = 'rgba(230,200,160,.5)'; c.lineWidth = r * 0.12; c.beginPath(); c.ellipse(0, 0, r * 1.7, r * 0.4, 0, 0, Math.PI); c.stroke(); c.restore(); }
  glow(c, x, y, r * 1.5, '255,140,90', 0.1);
}
function spaceship(c, x, y, s, t, dir = 1) {
  c.save(); c.translate(x, y); c.scale(s * dir, s);
  const fl = 0.7 + 0.3 * Math.sin(t * 40);
  const eg = c.createLinearGradient(-80, 0, -240 * fl, 0); eg.addColorStop(0, 'rgba(120,200,255,.9)'); eg.addColorStop(1, 'rgba(120,200,255,0)');
  c.fillStyle = eg; c.beginPath(); c.moveTo(-70, -10); c.lineTo(-260 * fl, 0); c.lineTo(-70, 10); c.fill(); glow(c, -80, 0, 60, '120,200,255', 0.6);
  c.fillStyle = '#6a7388'; c.beginPath(); c.moveTo(-30, 0); c.lineTo(-70, -60); c.lineTo(-10, -26); c.fill(); c.beginPath(); c.moveTo(-30, 0); c.lineTo(-70, 60); c.lineTo(-10, 26); c.fill();
  const g = c.createLinearGradient(0, -34, 0, 34); g.addColorStop(0, '#f2f5fb'); g.addColorStop(0.5, '#b9c3d6'); g.addColorStop(1, '#6a7388');
  c.fillStyle = g; c.beginPath(); c.moveTo(-84, -16); c.quadraticCurveTo(-60, -34, 20, -30); c.quadraticCurveTo(110, -14, 130, 0); c.quadraticCurveTo(110, 14, 20, 30); c.quadraticCurveTo(-60, 34, -84, 16); c.fill();
  c.fillStyle = '#1a3a66'; c.beginPath(); c.moveTo(30, -26); c.quadraticCurveTo(80, -22, 108, -4); c.lineTo(40, -4); c.fill();
  c.fillStyle = '#cc3a3a'; c.fillRect(-40, -3, 50, 6);
  c.restore();
}
function title(c, text, t, a, b, size = 78) {
  const k = Math.min(clamp01((t - a) / 0.8), clamp01((b - t) / 0.8));
  if (k <= 0) return;
  c.save(); c.globalAlpha = k; c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = `bold ${size}px Georgia, serif`; c.shadowColor = 'rgba(0,0,0,.9)'; c.shadowBlur = 30;
  c.fillText(text, W / 2, H / 2 - 30);
  c.shadowBlur = 0; c.fillRect(W / 2 - 160, H / 2 + 14, 320 * k, 2);
  c.restore();
}
function endCard(c, t, a) {
  const k = clamp01((t - a) / 1);
  if (k <= 0) return;
  c.fillStyle = `rgba(0,0,0,${k * 0.6})`; c.fillRect(0, 0, W, H);
  c.save(); c.globalAlpha = k; c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = 'bold 72px Georgia, serif'; c.fillText('VÉGE', W / 2, H / 2 + 20); c.restore();
}

/* ================= 1. film: A Világítótorony Őre ================= */
const COAT_Y = '#f2c61c';
function interiorLamp(c, t, { cracked = false, lensLit = false, mirror = 0 } = {}) {
  vgrad(c, [[0, '#2d2018'], [1, '#120c08']]);
  for (let i = 0; i < 14; i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,.18)' : 'rgba(255,200,120,.03)'; c.fillRect(i * 100, 0, 100, H); }
  // kerek ablak éjjeli tengerrel
  c.save(); c.beginPath(); c.arc(300, 200, 130, 0, TAU); c.clip();
  nightSea(c, t, 1); rain(c, t, 120); lightning(c, t, 1);
  c.restore();
  c.strokeStyle = '#a07a3a'; c.lineWidth = 14; c.beginPath(); c.arc(300, 200, 130, 0, TAU); c.stroke();
  // lencse (Fresnel)
  const lx = 820, ly = 260;
  glow(c, lx, ly, 380, '255,200,100', lensLit ? 0.55 : 0.18);
  for (let r = 150; r > 20; r -= 14) {
    c.strokeStyle = `rgba(220,200,140,${0.35 + (150 - r) / 300})`; c.lineWidth = 6; c.beginPath(); c.arc(lx, ly, r, 0, TAU); c.stroke();
  }
  c.fillStyle = lensLit ? '#fff3c4' : '#c9b57a'; c.beginPath(); c.arc(lx, ly, 26, 0, TAU); c.fill();
  if (cracked) { c.strokeStyle = '#1a1208'; c.lineWidth = 3; c.beginPath(); c.moveTo(lx - 90, ly - 120); c.lineTo(lx - 30, ly - 40); c.lineTo(lx - 60, ly + 20); c.lineTo(lx + 10, ly + 70); c.lineTo(lx - 10, ly + 150); c.moveTo(lx - 30, ly - 40); c.lineTo(lx + 60, ly - 70); c.moveTo(lx + 10, ly + 70); c.lineTo(lx + 80, ly + 60); c.stroke(); }
  c.fillStyle = '#3a2412'; c.fillRect(0, 470, W, 74); c.fillStyle = '#4e3220'; c.fillRect(0, 470, W, 6);
}
function stairsScene(c, t) {
  vgrad(c, [[0, '#1c1612'], [1, '#0c0907']]);
  for (let r = 0; r < 12; r++) for (let q = 0; q < 14; q++) { c.fillStyle = `rgba(120,70,50,${0.1 + h1(r * 14 + q) * 0.12})`; c.fillRect(q * 100 + (r % 2) * 50 - 50, r * 50, 96, 46); }
  const off = (t * 70) % 60;
  for (let i = -6; i < 24; i++) {
    const sx = i * 60 + off - 60, sy = 480 - i * 40 - off * (40 / 60);
    c.fillStyle = '#4a3a2c'; c.fillRect(sx, sy, 80, 14); c.fillStyle = '#2b2018'; c.fillRect(sx, sy + 14, 80, 26);
    c.fillStyle = 'rgba(255,200,130,.12)'; c.fillRect(sx, sy, 80, 3);
  }
  c.strokeStyle = '#6a5030'; c.lineWidth = 6; c.beginPath(); c.moveTo(-40, 380); c.lineTo(W + 40, -20); c.stroke();
  for (let i = 0; i < 4; i++) { const lx = 200 + i * 300, ly = 90 + i * 40; glow(c, lx, ly, 150, '255,190,100', 0.35); c.fillStyle = '#ffd78a'; c.beginPath(); c.arc(lx, ly, 8, 0, TAU); c.fill(); }
  const n = Math.min(113, Math.floor((t / 11.4) * 113));
  person(c, 560, 330, 1.8, { coat: COAT_Y, pants: '#2a3a55', hat: 'sou', beard: true, walk: t * 5 });
  dog(c, 450, 345, 1.4, t);
  c.fillStyle = 'rgba(0,0,0,.5)'; rr(c, 40, 40, 330, 90, 12); c.fill();
  c.fillStyle = '#ffe3a0'; c.textAlign = 'left'; c.font = '22px Georgia'; c.fillText('LÉPCSŐFOK', 64, 78);
  c.font = 'bold 44px Georgia'; c.fillText(`${n} / 113`, 64, 118);
}
const film1 = {
  id: 'vilagitoto', title: 'A Világítótorony Őre', genre: 'Dráma · Rövidfilm', tagline: 'Egy fény. Tizennégy élet.', poster: 'lighthouse', price: 1800,
  blurb: 'Viharos éjszaka, egy öreg őr és egy elromlott lámpa.', music: 'drama',
  scenes: [
    {
      d: 11, draw(c, t) {
        nightSea(c, t, 1); lighthouse(c, 930, 440, 300, t); rain(c, t); lightning(c, t, 0.4); title(c, 'A VILÁGÍTÓTORONY ŐRE', t, 1.2, 10);
      },
      subs: [[0.8, 4.2, 'Narrátor', '1962 telén, a Szél-öböl szélén egy öreg világítótoronyőr élt: Gyula bácsi.'], [5.4, 5, 'Narrátor', 'Sárga esőkabátja és hűséges kutyája, Bodri voltak az egyetlen társai.']],
    },
    {
      d: 13, draw(c, t) { stairsScene(c, t); },
      subs: [[0.4, 5.6, 'Narrátor', 'Minden este megmászta mind a 113 lépcsőfokot, hogy fent meggyújtsa a nagy lámpát.'], [7, 5.4, 'Gyula', 'Amíg ég a fény, senki sem téved el a sötétben.']],
    },
    {
      d: 8, draw(c, t) {
        nightSea(c, t, 1); lighthouse(c, 1060, 440, 280, t, { lit: false });
        ship(c, -150 + (t / 8) * 780, 408, t, { name: 'ALBA', s: 1.15, tilt: 0.04 });
        rain(c, t, 300); lightning(c, t, 2.2);
      },
      subs: [[0.3, 4.2, 'Rádió', 'Itt az ALBA teherhajó! Tizennégy ember van a fedélzeten – kérjük, segítsenek!'], [4.6, 3.3, 'Narrátor', 'A part mentén kialudt a fény, a hajó a zátonyok felé sodródott.']],
    },
    {
      d: 7, draw(c, t) {
        interiorLamp(c, t, { cracked: true });
        person(c, 430, 500, 2.4, { coat: COAT_Y, pants: '#2a3a55', hat: 'sou', beard: true, arm: 1, walk: t * 3 });
        dog(c, 330, 505, 1.5, t * 0.3);
        lightning(c, t, 0.7);
      },
      subs: [[0.3, 3.2, 'Gyula', 'A lencse elrepedt! A fény nem éri el a tengert!'], [3.7, 3.1, 'Narrátor', 'Már csak egyetlen dolga maradt: nagymamája régi tükre.']],
    },
    {
      d: 7, draw(c, t) {
        interiorLamp(c, t, { cracked: true, lensLit: true });
        const k = clamp01(t / 2.5);
        person(c, 470, 500, 2.4, { coat: COAT_Y, pants: '#2a3a55', hat: 'sou', beard: true, arm: 0, walk: 0 });
        // tükör
        const mx = 560 + k * 140, my = 330 - k * 30;
        glow(c, mx, my, 220, '255,220,140', 0.25 + 0.5 * k);
        c.fillStyle = '#b8863a'; c.beginPath(); c.ellipse(mx, my, 62, 82, 0.2, 0, TAU); c.fill();
        const mg = c.createLinearGradient(mx - 50, my - 70, mx + 50, my + 70); mg.addColorStop(0, '#ffffff'); mg.addColorStop(0.5, '#9fb2c8'); mg.addColorStop(1, '#f0f6ff');
        c.fillStyle = mg; c.beginPath(); c.ellipse(mx, my, 50, 70, 0.2, 0, TAU); c.fill();
        c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(mx - 20 + Math.sin(t * 6) * 10, my - 40, 6, 80);
        dog(c, 340, 505, 1.5, t * 0.3);
      },
      subs: [[0.3, 3.5, 'Narrátor', 'Gyula levette a falról a tükröt, és a láng elé tartotta.'], [3.9, 3, 'Gyula', 'Gyerünk, öreg tükör... még egyszer!']],
    },
    {
      d: 6, draw(c, t) {
        nightSea(c, t, 1); lighthouse(c, 240, 440, 300, t * 1.0 + 1.1);
        const p = t / 6;
        ship(c, 700 + p * 220, 410, t, { name: 'ALBA', s: 1.15, tilt: -0.05 + p * 0.1 });
        c.save(); c.globalCompositeOperation = 'lighter';
        const g = c.createLinearGradient(240, 0, 900, 0); g.addColorStop(0, 'rgba(255,240,170,.7)'); g.addColorStop(1, 'rgba(255,240,170,.05)');
        c.fillStyle = g; c.beginPath(); c.moveTo(240, 150); c.lineTo(1000, 340 + Math.sin(t * 2) * 20); c.lineTo(1000, 440 + Math.sin(t * 2) * 20); c.fill(); c.restore();
        rain(c, t); lightning(c, t, 3.1);
      },
      subs: [[0.4, 5.2, 'Narrátor', 'A tükör fénye végigsöpört a tengeren – az ALBA kapitánya meglátta a zátonyokat, és irányt váltott.']],
    },
    {
      d: 10, draw(c, t) {
        vgrad(c, [[0, '#2a2650'], [0.55, '#e0805a'], [1, '#ffd08a']], 0, 340);
        glow(c, 640, 330 - clamp01(t / 10) * 30, 420, '255,210,140', 0.75);
        c.fillStyle = '#fff2c4'; c.beginPath(); c.arc(640, 330 - clamp01(t / 10) * 30, 48, 0, TAU); c.fill();
        vgrad(c, [[0, '#d8995a'], [1, '#1f2a3c']], 330, H);
        for (let i = 0; i < 10; i++) { c.fillStyle = `rgba(255,230,170,${0.35 - i * 0.03})`; c.fillRect(640 - (40 + i * 16) * (0.8 + 0.2 * Math.sin(t * 2 + i)), 340 + i * 14, (80 + i * 32) * (0.8 + 0.2 * Math.sin(t * 2 + i)), 3); }
        lighthouse(c, 150, 430, 270, t, { lit: false });
        c.fillStyle = '#4a3220'; c.fillRect(700, 420, 580, 24); for (let i = 0; i < 18; i++) c.fillRect(710 + i * 32, 444, 8, 40);
        ship(c, 920, 404, t * 0.4, { name: 'ALBA', s: 1.0 });
        for (let i = 0; i < 14; i++) { const px = 800 + i * 19; c.fillStyle = ['#c0503a', '#3a7ab0', '#e0c050', '#4a8a58', '#fff'][i % 5]; c.beginPath(); c.arc(px, 330 + Math.sin(t * 4 + i) * 3, 5.5, 0, TAU); c.fill(); c.fillRect(px - 4, 336 + Math.sin(t * 4 + i) * 3, 8, 12); }
        person(c, 780, 438, 1.5, { coat: COAT_Y, pants: '#2a3a55', hat: 'sou', beard: true, arm: 1, walk: t * 4 });
        dog(c, 700, 440, 1.2, t);
        endCard(c, t, 7.5);
      },
      subs: [[0.5, 4.2, 'Narrátor', 'Hajnalra az ALBA épségben kikötött. Mind a tizennégy tengerész megmenekült.'], [5, 4, 'Narrátor', 'Bodri jutalmul egy egész kolbászt kapott. A tükör pedig ma is ott lóg a toronyban.']],
    },
  ],
  quiz: [
    { q: 'Hány lépcsőfokot mászott meg Gyula minden este?', a: ['103', '113', '131', '311'], c: 1 },
    { q: 'Milyen színű volt Gyula esőkabátja?', a: ['Piros', 'Zöld', 'Sárga', 'Kék'], c: 2 },
    { q: 'Mi volt a veszélybe került hajó neve?', a: ['Aurora', 'Alba', 'Albatrosz', 'Atlanta'], c: 1 },
    { q: 'Hány ember volt a hajó fedélzetén?', a: ['11', '17', '21', '14'], c: 3 },
    { q: 'Mivel mentette meg Gyula a hajót, miután a lencse eltört?', a: ['Zseblámpával', 'Egy tükörrel', 'Fáklyával', 'Jelzőrakétával'], c: 1 },
  ],
};

/* ================= 2. film: Utolsó Küldetés ================= */
function surface(c, t, speed = 1) {
  vgrad(c, [[0, '#2a1438'], [0.55, '#c0502e'], [1, '#f6a560']], 0, 330);
  glow(c, 900, 300, 380, '255,190,120', 0.6);
  c.fillStyle = '#e9c9a8'; c.beginPath(); c.arc(230, 90, 34, 0, TAU); c.fill(); c.fillStyle = '#c8a888'; c.beginPath(); c.arc(330, 150, 18, 0, TAU); c.fill();
  planet(c, 640, 120, 60, t, { a: '#ffd9a0', b: '#c9703a', d: '#5a2020', ring: true });
  const layers = [['#7a3224', 300, 0.3, 50], ['#5a2420', 350, 0.6, 70], ['#3a1618', 400, 1.0, 90]];
  layers.forEach(([col, base, sp, amp]) => {
    c.fillStyle = col; c.beginPath(); c.moveTo(0, H);
    for (let x = 0; x <= W; x += 20) c.lineTo(x, base + Math.sin((x + t * 40 * sp * speed) * 0.006 * (1 + sp)) * amp * 0.5 + Math.sin((x + t * 40 * sp * speed) * 0.017) * amp * 0.2);
    c.lineTo(W, H); c.fill();
  });
  vgrad(c, [[0, '#2a1012'], [1, '#12060a']], 440, H);
}
const film2 = {
  id: 'kuldetes', title: 'Utolsó Küldetés', genre: 'Sci-fi · Rövidfilm', tagline: 'Egy kristály. Egy robot. Egy esély.', poster: 'space', price: 2200,
  blurb: 'Egy idegen bolygó, fogyó oxigén és egy különleges kristály.', music: 'scifi',
  scenes: [
    {
      d: 11, draw(c, t) {
        space(c, t); planet(c, 1000, 280, 190, t, { ring: false }); spaceship(c, 160 + (t / 11) * 560, 270 + Math.sin(t) * 10, 0.9, t);
        title(c, 'UTOLSÓ KÜLDETÉS', t, 1.2, 10);
      },
      subs: [[0.8, 4.8, 'Narrátor', '2147-ben a Szirius űrhajó megérkezett az Orion-7 bolygóhoz.'], [6, 4.5, 'Narrátor', 'A legénységből csak Mira maradt – és hű robotja, Pixel.']],
    },
    {
      d: 11, draw(c, t) {
        surface(c, t);
        person(c, 520, 470, 1.9, { coat: '#eceff5', pants: '#cfd5e2', helmet: true, walk: t * 5, hair: '#fff' });
        robot(c, 380, 470, 1.25, t, { move: 1 });
      },
      subs: [[0.5, 5, 'Mira', 'A térkép szerint a vörös kristály a harmadik barlangban van.'], [5.6, 5, 'Pixel', 'Figyelem! Az oxigénszinted már csak 42 percre elég.']],
    },
    {
      d: 9, draw(c, t) {
        if (t < 4) {
          vgrad(c, [[0, '#3a1a2a'], [1, '#1a0a12']]);
          c.fillStyle = '#4a2420'; c.beginPath(); c.moveTo(0, H); c.lineTo(0, 120); c.quadraticCurveTo(300, 40, 520, 140); c.lineTo(520, 450); c.lineTo(760, 450); c.lineTo(760, 140); c.quadraticCurveTo(980, 40, W, 120); c.lineTo(W, H); c.fill();
          c.fillStyle = '#050204'; c.beginPath(); c.moveTo(500, H); c.lineTo(520, 200); c.quadraticCurveTo(640, 60, 760, 200); c.lineTo(780, H); c.fill();
          glow(c, 640, 330, 120, '255,50,60', 0.2 + 0.1 * Math.sin(t * 3));
          c.fillStyle = '#c9a97a'; rr(c, 560, 90, 160, 70, 8); c.fill(); c.fillStyle = '#3a2410'; c.font = 'bold 34px Georgia'; c.textAlign = 'center'; c.fillText('3. BARLANG', 640, 136);
          person(c, 330 + t * 60, 480, 1.9, { coat: '#eceff5', pants: '#cfd5e2', helmet: true, walk: t * 5 });
          robot(c, 220 + t * 60, 480, 1.25, t, { move: 1 });
        } else {
          vgrad(c, [[0, '#08040a'], [1, '#1c0a12']]);
          c.fillStyle = '#2a1418'; c.beginPath(); c.moveTo(0, 0); for (let x = 0; x <= W; x += 40) c.lineTo(x, 60 + h1(x) * 60); c.lineTo(W, 0); c.fill();
          for (let i = 0; i < 14; i++) { const x = i * 95 + 20; c.fillStyle = '#2a1418'; c.beginPath(); c.moveTo(x, 80); c.lineTo(x + 30, 80); c.lineTo(x + 15, 130 + h1(i) * 90); c.fill(); }
          vgrad(c, [[0, '#1a0a10'], [1, '#0a0508']], 440, H);
          crystal(c, 640, 450, 1.9, t);
          person(c, 280 + (t - 4) * 60, 480, 1.9, { coat: '#eceff5', pants: '#cfd5e2', helmet: true, walk: t * 5 });
          robot(c, 170 + (t - 4) * 60, 480, 1.25, t, { move: 1 });
        }
      },
      subs: [[0.4, 3.4, 'Narrátor', 'A harmadik barlang mélyén ott izzott a vörös kristály.'], [4.6, 4, 'Mira', 'Megtaláltam! Ez megmentheti a Földet!']],
    },
    {
      d: 10, draw(c, t) {
        c.save(); if (t < 3) c.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);
        vgrad(c, [[0, '#08040a'], [1, '#1c0a12']]);
        for (let i = 0; i < 14; i++) { const x = i * 95 + 20; c.fillStyle = '#2a1418'; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 40, 0); c.lineTo(x + 20, 110 + h1(i) * 90); c.fill(); }
        vgrad(c, [[0, '#1a0a10'], [1, '#0a0508']], 440, H);
        crystal(c, 900, 450, 1.3, t);
        // omlás
        const k = clamp01(t / 3);
        for (let i = 0; i < 40; i++) { const f = ((t * (200 + h1(i) * 260) + h1(i + 4) * 600) % 700); const y = -40 + f * Math.min(1, t) ; if (t < 3.2) rock(c, 40 + h1(i + 1) * 260, y, 10 + h1(i + 2) * 22, i + t * 3); }
        c.fillStyle = '#3a2a28'; c.beginPath(); c.moveTo(0, H); c.lineTo(0, 440 - k * 340); c.lineTo(200, 460 - k * 360); c.lineTo(330, 440 - k * 220); c.lineTo(380, H); c.fill();
        for (let i = 0; i < 12; i++) rock(c, 20 + h1(i + 9) * 350, 470 - k * (40 + i * 20) + (i % 3) * 20, 30 + h1(i) * 26, i, '#2c1e1e');
        const lay = t > 3.5;
        person(c, 620, 482, 1.9, { coat: '#eceff5', pants: '#cfd5e2', helmet: true, walk: 0 });
        robot(c, 520, 482, 1.25, t, { glowC: '255,200,60' });
        if (lay) { c.fillStyle = `rgba(255,120,40,${0.4 + 0.2 * Math.sin(t * 8)})`; c.font = 'bold 26px Arial'; c.textAlign = 'left'; c.fillText('O₂: ' + Math.max(8, 42 - Math.floor((t - 3.5) * 2)) + ' perc', 40, 52); }
        c.restore();
      },
      subs: [[0.4, 3, 'Narrátor', 'Ekkor megremegett a föld, és a kijárat beomlott.'], [3.6, 3, 'Mira', 'Csapdába estem. Az oxigénem fogy...'], [6.8, 3, 'Pixel', 'Van megoldás. A saját energiaegységemmel áttörök a sziklán.']],
    },
    {
      d: 11, draw(c, t) {
        vgrad(c, [[0, '#08040a'], [1, '#1c0a12']]);
        vgrad(c, [[0, '#1a0a10'], [1, '#0a0508']], 440, H);
        const open = clamp01((t - 1) / 3);
        // kijárat
        const eg = clamp01((t - 1) / 2);
        glow(c, 120, 330, 380 * eg + 10, '255,200,140', 0.7 * eg);
        c.fillStyle = '#3a2a28'; c.beginPath(); c.moveTo(0, H); c.lineTo(0, 100 + open * 260); c.lineTo(180, 120 + open * 240); c.lineTo(280, 300 + open * 120); c.lineTo(340, H); c.fill();
        // sugár Pixelből
        if (t > 0.5 && t < 4) { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(90,230,255,.9)'; c.lineWidth = 8 + Math.random() * 6; c.beginPath(); c.moveTo(500, 400); c.lineTo(230, 330); c.stroke(); glow(c, 230, 330, 100, '90,230,255', 0.6); c.restore(); }
        crystal(c, 980, 450, 1.0, t);
        const dim = t < 4 ? 1 : Math.max(0, 1 - (t - 4) / 1.6);
        const mx = t < 5 ? 640 : 640 - (t - 5) * 110;
        robot(c, 540, 482, 1.25, t, { glowC: '255,200,60', dim });
        person(c, mx, 482, 1.9, { coat: '#eceff5', pants: '#cfd5e2', helmet: true, walk: t > 5 ? t * 6 : 0, dir: t > 5 ? -1 : 1 });
        if (t > 5) { c.fillStyle = '#ff3a40'; c.beginPath(); c.arc(mx + 4, 400, 10, 0, TAU); c.fill(); glow(c, mx + 4, 400, 70, '255,50,60', 0.6); }
      },
      subs: [[0.4, 4.6, 'Pixel', 'Menj, Mira! Én itt maradok, de a kristály hazajut.'], [5.6, 5, 'Narrátor', 'Pixel lámpái kialudtak, de a kijárat megnyílt.']],
    },
    {
      d: 10, draw(c, t) {
        space(c, t);
        planet(c, 860, 300, 210, t, { a: '#7ac0ff', b: '#1f5aa0', d: '#071a3a' });
        c.save(); c.beginPath(); c.arc(860, 300, 210, 0, TAU); c.clip();
        for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(255,220,130,${0.3 + 0.7 * h1(i + t * 0.3 | 0)})`; c.fillRect(700 + h1(i) * 340, 240 + h1(i + 9) * 200, 2, 2); }
        c.restore();
        spaceship(c, 300 + (t / 10) * 160, 260, 0.8, t);
        endCard(c, t, 7.6);
      },
      subs: [[0.4, 4.4, 'Narrátor', 'Mira hazavitte a kristályt – és Pixelt is, hogy újra megépíthesse.'], [5, 4.5, 'Narrátor', 'A Földön hat hónappal később újra felgyúltak a fények.']],
    },
  ],
  quiz: [
    { q: 'Melyik bolygóhoz érkezett meg a Szirius űrhajó?', a: ['Kepler-9', 'Mars', 'Orion-7', 'Titán-3'], c: 2 },
    { q: 'Hány percre volt elég Mira oxigénje a film elején?', a: ['24', '42', '60', '14'], c: 1 },
    { q: 'Hányadik barlangban volt a kristály?', a: ['Az elsőben', 'A másodikban', 'A harmadikban', 'A negyedikben'], c: 2 },
    { q: 'Milyen színű volt a kristály?', a: ['Vörös', 'Kék', 'Zöld', 'Lila'], c: 0 },
    { q: 'Hogy hívták Mira robotját?', a: ['Bolt', 'Robi', 'Pixel', 'Zeta'], c: 2 },
  ],
};

/* ================= 3. film: Az Elveszett Torta ================= */
function town(c, t, { scroll = 0, hour = 16 } = {}) {
  vgrad(c, [[0, '#7cc4f5'], [1, '#e8f6ff']], 0, 360);
  glow(c, 1050, 90, 220, '255,240,170', 0.8);
  for (let i = 0; i < 5; i++) { const x = ((h1(i + 2) * W * 1.5 + t * (6 + i * 3) - scroll * 0.2) % (W * 1.5)) - 150; c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(x, 70 + h1(i) * 120, 90, 28, 0, 0, TAU); c.ellipse(x + 50, 62 + h1(i) * 120, 60, 30, 0, 0, TAU); c.fill(); }
  const cols = ['#f4b9a0', '#f7e0a0', '#a8d8c0', '#b9b0e0', '#f0a8b8'];
  for (let i = -1; i < 10; i++) {
    const bx = i * 170 - ((scroll * 0.5) % 170), bh = 170 + h1(i + Math.floor(scroll / 170)) * 90;
    c.fillStyle = cols[(i + 20 + Math.floor((scroll * 0.5) / 170)) % cols.length]; c.fillRect(bx, 380 - bh, 160, bh);
    c.fillStyle = '#b4523a'; c.beginPath(); c.moveTo(bx - 8, 380 - bh); c.lineTo(bx + 80, 380 - bh - 60); c.lineTo(bx + 168, 380 - bh); c.fill();
    c.fillStyle = '#5a7aa0'; for (let r = 0; r < 3; r++) for (let q = 0; q < 2; q++) c.fillRect(bx + 24 + q * 70, 380 - bh + 24 + r * 52, 36, 34);
  }
  // óratorony
  const tx = 1080 - ((scroll * 0.5) % 2000) * 0 ;
  c.fillStyle = '#c9b090'; c.fillRect(tx - 50, 90, 100, 300); c.fillStyle = '#7a3a2a'; c.beginPath(); c.moveTo(tx - 60, 90); c.lineTo(tx, 20); c.lineTo(tx + 60, 90); c.fill();
  clockFace(c, tx, 150, 34, hour);
  vgrad(c, [[0, '#8a8478'], [1, '#5a564e']], 380, H);
  for (let i = 0; i < 30; i++) { c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(((i * 53 - scroll) % W + W) % W, 400 + (i % 5) * 28, 36, 4); }
}
const film3 = {
  id: 'torta', title: 'Az Elveszett Torta', genre: 'Vígjáték · Rövidfilm', tagline: 'A legédesebb üldözés.', poster: 'cake', price: 1500,
  blurb: 'Egy pék, egy liba és egy esküvői torta, amelyik nem bírja egyben.', music: 'comedy',
  scenes: [
    {
      d: 10, draw(c, t) {
        vgrad(c, [[0, '#f6e2c0'], [1, '#e0b684']]);
        c.fillStyle = '#c9884a'; c.fillRect(0, 380, W, H - 380); c.fillStyle = '#a06a34'; c.fillRect(0, 380, W, 10);
        for (let i = 0; i < 5; i++) { c.fillStyle = '#8a5a2a'; c.fillRect(80 + i * 90, 120, 70, 10); for (let k = 0; k < 4; k++) { c.fillStyle = '#d99a52'; c.beginPath(); c.ellipse(115 + i * 90, 100 - k * 0, 28, 14, 0, 0, TAU); c.fill(); } }
        c.fillStyle = '#6a4220'; c.fillRect(600, 90, 480, 70); c.fillStyle = '#ffe9b0'; c.font = 'bold 44px Georgia'; c.textAlign = 'center'; c.fillText('PÉKSÉG', 840, 140);
        glow(c, 200, 70, 200, '255,230,160', 0.4);
        c.fillStyle = '#7a4a24'; c.fillRect(520, 340, 560, 50); c.fillStyle = '#9a6a38'; c.fillRect(520, 340, 560, 8);
        cake(c, 800, 340, 1.6, { tiers: 3 });
        person(c, 400, 470, 2.0, { coat: '#f6f6f2', pants: '#4a4a6a', toque: true, mustache: true, apron: true, arm: 1, walk: t * 3, hair: '#4a3a2a' });
        title(c, 'AZ ELVESZETT TORTA', t, 1.2, 9.2);
      },
      subs: [[0.6, 4.4, 'Narrátor', 'Pista pék egész éjjel sütötte Kata és Béla esküvői tortáját.'], [5.3, 4.2, 'Narrátor', 'Háromemeletes, epres torta volt – élete főműve.']],
    },
    {
      d: 9, draw(c, t) {
        const sc = t * 90;
        town(c, t, { scroll: sc, hour: 16 });
        const bob = Math.sin(t * 10) * 2;
        c.fillStyle = '#7a4a24'; c.fillRect(470, 432, 200, 16); c.fillStyle = '#222'; c.beginPath(); c.arc(500, 456, 14, 0, TAU); c.arc(640, 456, 14, 0, TAU); c.fill();
        cake(c, 570, 432 + bob, 0.85, { tiers: 3 });
        person(c, 420, 480, 2.0, { coat: '#f6f6f2', pants: '#4a4a6a', toque: true, mustache: true, apron: true, walk: t * 7, hair: '#4a3a2a' });
        if (t > 4.4) goose(c, 1050 - (t - 4.4) * 40, 500, 1.1, t, -1, 0.3);
      },
      subs: [[0.4, 4, 'Pista', 'Az esküvő pontban délután ötkor kezdődik. Még egy órám van!'], [4.6, 4, 'Narrátor', 'Az úton azonban ott ólálkodott Gizi, a szomszéd rosszcsont libája.']],
    },
    {
      d: 12, draw(c, t) {
        const sc = t * 260;
        town(c, t, { scroll: sc, hour: 16 });
        const stolen = t > 1.6;
        const gx = stolen ? Math.min(1400, 600 + (t - 1.6) * 330) : 760 - Math.max(0, t - 0.5) * 0;
        if (t < 3.4) { c.fillStyle = '#7a4a24'; c.fillRect(470, 432, 200, 16); cake(c, 570, 432, 0.85, { tiers: stolen ? 2 : 3 }); }
        if (t < 3.4) person(c, 420 + (t > 2.5 ? (t - 2.5) * 80 : 0), 480, 2.0, { coat: '#f6f6f2', pants: '#4a4a6a', toque: true, mustache: true, apron: true, arm: 1, walk: t * 9, hair: '#4a3a2a' });
        if (t >= 3.4) { person(c, 300 + (t - 3.4) * 350, 480, 2.0, { coat: '#f6f6f2', pants: '#4a4a6a', toque: true, mustache: true, apron: true, arm: 1, walk: t * 14, hair: '#4a3a2a' }); }
        if (!stolen) goose(c, 760, 500, 1.2, t, -1, 0.2);
        else { c.save(); const gxx = Math.min(1200, 620 + (t - 1.6) * 360); goose(c, gxx, 500, 1.2, t, 1, 1.4); cake(c, gxx + 20, 400 + Math.sin(t * 16) * 4, 0.35, { tiers: 1 }); c.restore(); }
        if (t > 8) { c.fillStyle = 'rgba(255,255,255,.0)'; }
      },
      subs: [[0.5, 3.4, 'Narrátor', 'Gizi lecsípte a torta legfelső emeletét, és elszaladt vele!'], [4, 3.6, 'Pista', 'Állj meg, te szárnyas! Az esküvői torta!'], [8.2, 3.4, 'Narrátor', 'Pista három utcán át üldözte a libát.']],
    },
    {
      d: 9, draw(c, t) {
        const sc = t * 300;
        town(c, t, { scroll: sc, hour: 16 });
        // piaci standok
        for (let i = 0; i < 4; i++) {
          const sx = ((i * 380 - sc * 1.4) % 1520 + 1520) % 1520 - 200;
          c.fillStyle = i % 2 ? '#d94141' : '#2f7fd0'; c.beginPath(); c.moveTo(sx, 360); c.lineTo(sx + 260, 360); c.lineTo(sx + 280, 410); c.lineTo(sx - 20, 410); c.fill();
          c.fillStyle = '#7a4a24'; c.fillRect(sx, 410, 260, 70);
          for (let k = 0; k < 8; k++) { c.fillStyle = ['#e03a2a', '#f2b020', '#6ab04c'][k % 3]; c.beginPath(); c.arc(sx + 24 + k * 30, 404, 11, 0, TAU); c.fill(); }
        }
        // gördülő paradicsomok
        if (t > 1.5) for (let i = 0; i < 10; i++) { c.fillStyle = '#e03a2a'; c.beginPath(); c.arc(300 + ((t - 1.5) * (200 + i * 40) + i * 60) % 700, 505 + Math.sin(t * 8 + i) * 4, 12, 0, TAU); c.fill(); }
        const gx = 760 + Math.sin(t * 3) * 60;
        goose(c, gx, 505, 1.2, t, 1, 1.5); cake(c, gx + 22, 402, 0.35, { tiers: 1 });
        const slip = t > 1.4 && t < 2.6;
        c.save(); c.translate(380, slip ? 460 : 480); if (slip) c.rotate(-0.7);
        person(c, 0, 0, 2.0, { coat: '#f6f6f2', pants: '#4a4a6a', toque: true, mustache: true, apron: true, arm: 1, walk: t * 14, hair: '#4a3a2a' });
        c.restore();
      },
      subs: [[0.4, 4, 'Narrátor', 'Felborult a zöldséges standja, szétgurultak a paradicsomok...'], [4.8, 3.8, 'Narrátor', '...végül Gizi a templom kertjében kötött ki.']],
    },
    {
      d: 11, draw(c, t) {
        vgrad(c, [[0, '#8fd0ff'], [1, '#e9f7ff']], 0, 380);
        glow(c, 200, 70, 240, '255,240,170', 0.7);
        c.fillStyle = '#4f9a48'; c.beginPath(); c.moveTo(0, 340); c.quadraticCurveTo(400, 280, 800, 340); c.quadraticCurveTo(1100, 380, W, 320); c.lineTo(W, H); c.lineTo(0, H); c.fill();
        // templom
        c.fillStyle = '#e8dcc4'; c.fillRect(780, 150, 300, 230); c.fillStyle = '#9a4a3a'; c.beginPath(); c.moveTo(760, 150); c.lineTo(930, 60); c.lineTo(1100, 150); c.fill();
        c.fillStyle = '#e8dcc4'; c.fillRect(900, 30, 60, 120); c.fillStyle = '#9a4a3a'; c.beginPath(); c.moveTo(890, 36); c.lineTo(930, -20); c.lineTo(970, 36); c.fill();
        clockFace(c, 930, 76, 22, 17);
        c.fillStyle = '#5a3a24'; rr(c, 890, 270, 80, 110, 40); c.fill();
        c.fillStyle = '#d8c690'; c.fillRect(0, 440, W, H - 440);
        // virágív
        c.strokeStyle = '#7a5a2a'; c.lineWidth = 10; c.beginPath(); c.moveTo(380, 440); c.lineTo(380, 230); c.quadraticCurveTo(520, 150, 660, 230); c.lineTo(660, 440); c.stroke();
        for (let i = 0; i < 30; i++) { const a = Math.PI * (1 + i / 29); const fx = 520 + Math.cos(a) * 140, fy = 250 + Math.sin(a) * 100 + 40; c.fillStyle = ['#ff7aa8', '#fff', '#ffd45a'][i % 3]; c.beginPath(); c.arc(fx, fy + 6, 9, 0, TAU); c.fill(); }
        c.fillStyle = '#fff'; rr(c, 410, 190, 220, 44, 8); c.fill(); c.fillStyle = '#c0306a'; c.font = 'bold 28px Georgia'; c.textAlign = 'center'; c.fillText('KATA ♥ BÉLA', 520, 221);
        // asztal + torta
        c.fillStyle = '#fff'; c.fillRect(90, 430, 260, 18); c.fillStyle = '#e8e4dc'; c.fillRect(110, 448, 16, 50); c.fillRect(314, 448, 16, 50);
        const back = t > 4.2;
        cake(c, 220, 430, 1.1, { tiers: back ? 3 : 2, tilt: back ? 0 : 0.05 });
        // vendégek
        const guestCols = ['#4a7ac0', '#c0504a', '#6ab04c', '#d0a030', '#8a5ac0', '#40a0a0'];
        for (let i = 0; i < 6; i++) { person(c, 740 + i * 70, 500 + (i % 2) * 14, 1.1, { coat: guestCols[i], pants: '#3a3a4a', hair: ['#2a1a0a', '#c09040', '#111', '#8a4a2a'][i % 4], arm: t > 6 ? 1 : 0, walk: t * 7 + i }); }
        person(c, 540, 500, 1.9, { coat: '#fdfdfd', pants: '#fff', dress: true, veil: true, hair: '#6a3a1a', skin: '#f0c8a8', arm: t > 6 ? 1 : 0, walk: t * 4 });
        person(c, 620, 500, 1.9, { coat: '#1a1a22', pants: '#1a1a22', bow: true, hair: '#2a1a0a', arm: t > 6 ? 1 : 0, walk: t * 4 + 1 });
        // Pista megérkezik
        const px = t < 2.5 ? -120 + t * 220 : 400;
        person(c, Math.min(400, px), 510, 2.0, { coat: '#f6f6f2', pants: '#4a4a6a', toque: true, mustache: true, apron: true, arm: t > 3 ? 1 : 0, walk: t < 2.5 ? t * 14 : 0, hair: '#4a3a2a' });
        // Gizi hozza vissza a legfelső emeletet
        if (t > 2) { const gx = t < 4.2 ? 1300 - (t - 2) * 330 : 220; const gy = t < 4.2 ? 505 : 430 - 0; if (t < 4.2) { goose(c, gx, gy, 1.2, t, -1, 1.3); cake(c, gx - 22, 402, 0.35, { tiers: 1 }); } }
        if (t > 4.2) goose(c, 160, 442, 0.9, t, 1, 0);
        endCard(c, t, 8.6);
      },
      subs: [[0.4, 4.2, 'Narrátor', 'Pontosan öt órakor Pista bepördült a kapun – kicsit csorbán, de megérkezett a torta.'], [4.8, 3.2, 'Kata', 'Gyönyörű! Gizi, te is a vendégünk vagy!'], [8.2, 2.6, 'Narrátor', 'A liba kapta a legnagyobb szelet epret.']],
    },
  ],
  quiz: [
    { q: 'Hány emeletes volt az esküvői torta?', a: ['Kettő', 'Három', 'Négy', 'Öt'], c: 1 },
    { q: 'Milyen ízű volt a torta?', a: ['Csokoládés', 'Citromos', 'Epres', 'Mogyorós'], c: 2 },
    { q: 'Hánykor kezdődött az esküvő?', a: ['Délután háromkor', 'Délután négykor', 'Délután ötkor', 'Este hétkor'], c: 2 },
    { q: 'Hogy hívták a libát?', a: ['Gizi', 'Rozi', 'Manci', 'Bori'], c: 0 },
    { q: 'Mi volt a menyasszony neve?', a: ['Anna', 'Kata', 'Zsófi', 'Réka'], c: 1 },
  ],
};

export const FILMS = [film1, film2, film3];

/* ================= lejátszó ================= */
export class FilmPlayer {
  constructor() {
    this.canvas = document.createElement('canvas'); this.canvas.width = FW; this.canvas.height = FH;
    this.ctx = this.canvas.getContext('2d');
    this.texture = new THREE.CanvasTexture(this.canvas); this.texture.colorSpace = THREE.SRGBColorSpace; this.texture.anisotropy = 8;
    this.mini = document.createElement('canvas'); this.mini.width = 4; this.mini.height = 2; this.mx = this.mini.getContext('2d', { willReadFrequently: true });
    this.avg = new THREE.Color(0.05, 0.05, 0.05);
    this.film = null; this.mode = 'idle'; this.t = 0; this.sampleT = 0;
    this.vig = this._vignette();
    this.onSub = null; this.onEnd = null; this._lastSub = null; this._ended = false;
  }
  _vignette() {
    const c = document.createElement('canvas'); c.width = FW; c.height = FH; const x = c.getContext('2d');
    const g = x.createRadialGradient(FW / 2, FH / 2, FH * 0.35, FW / 2, FH / 2, FW * 0.62);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)'); x.fillStyle = g; x.fillRect(0, 0, FW, FH); return c;
  }
  start(film) {
    this.film = film; this.mode = 'ads'; this.t = 0; this._ended = false; this._lastSub = null;
    this.total = film.scenes.reduce((a, s) => a + s.d, 0);
  }
  stop() { this.mode = 'idle'; this.film = null; }
  get progress() { return this.mode === 'film' ? this.t / this.total : this.mode === 'ads' ? 0 : 1; }
  update(dt) {
    const c = this.ctx;
    if (this.mode === 'idle') { this._idle(c, performance.now() / 1000); }
    else if (this.mode === 'ads') {
      this.t += dt; this._ad(c, this.t);
      if (this.t > 7) { this.mode = 'film'; this.t = 0; }
    } else if (this.mode === 'film') {
      this.t += dt;
      let tt = this.t, idx = 0;
      const sc = this.film.scenes;
      while (idx < sc.length - 1 && tt >= sc[idx].d) { tt -= sc[idx].d; idx++; }
      const s = sc[idx]; tt = Math.min(tt, s.d);
      c.save();
      const z = 1 + 0.04 * (tt / s.d); c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-W / 2, -H / 2);
      c.globalAlpha = 1; c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
      s.draw(c, tt);
      c.restore();
      // fade
      const f = Math.min(clamp01(tt / 0.6), clamp01((s.d - tt) / 0.6));
      const last = idx === sc.length - 1, first = idx === 0;
      const fo = (last ? clamp01((s.d - tt) / 1.4) : clamp01((s.d - tt) / 0.6)), fi = clamp01(tt / 0.6);
      c.fillStyle = `rgba(0,0,0,${1 - Math.min(fo, fi)})`; c.fillRect(0, 0, W, H);
      // felirat
      let cur = null;
      for (const [at, du, who, text] of s.subs) if (tt >= at && tt <= at + du) cur = { who, text };
      if ((cur?.text) !== (this._lastSub?.text)) { this._lastSub = cur; this.onSub && this.onSub(cur); }
      c.drawImage(this.vig, 0, 0);
      this._grain(c);
      if (this.t >= this.total && !this._ended) { this._ended = true; this.mode = 'end'; this.t = 0; this.onSub && this.onSub(null); this.onEnd && this.onEnd(); }
    } else if (this.mode === 'end') {
      this.t += dt; c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
      c.fillStyle = '#d8d0c0'; c.textAlign = 'center'; c.font = '26px Georgia'; c.fillText('Köszönjük, hogy a Paradisz Mozit választotta!', W / 2, H / 2);
    }
    this.texture.needsUpdate = true;
    this.sampleT -= dt;
    if (this.sampleT <= 0) {
      this.sampleT = 0.12; this.mx.drawImage(this.canvas, 0, 0, 4, 2);
      const d = this.mx.getImageData(0, 0, 4, 2).data; let r = 0, g = 0, b = 0;
      for (let i = 0; i < 8; i++) { r += d[i * 4]; g += d[i * 4 + 1]; b += d[i * 4 + 2]; }
      this.avg.setRGB(r / 8 / 255, g / 8 / 255, b / 8 / 255, THREE.SRGBColorSpace);
    }
  }
  _grain(c) {
    c.save(); c.globalAlpha = 0.06; c.fillStyle = '#fff';
    for (let i = 0; i < 90; i++) c.fillRect(Math.random() * W, Math.random() * H, 2, 2);
    c.globalAlpha = 0.05; c.fillStyle = '#000'; for (let i = 0; i < 90; i++) c.fillRect(Math.random() * W, Math.random() * H, 2, 2);
    if (Math.random() < 0.03) { c.globalAlpha = 0.18; c.fillStyle = '#fff'; c.fillRect(Math.random() * W, 0, 1.5, H); }
    c.restore();
  }
  _idle(c, t) {
    vgrad(c, [[0, '#0a0a12'], [1, '#14101c']]);
    c.fillStyle = 'rgba(255,255,255,.08)'; c.textAlign = 'center'; c.font = 'bold 90px Georgia'; c.fillText('PARADISZ MOZI', W / 2, H / 2 + 20);
    c.drawImage(this.vig, 0, 0);
  }
  _ad(c, t) {
    if (t < 3.5) {
      vgrad(c, [[0, '#1a0a2a'], [1, '#4a1040']]);
      glow(c, W / 2, H / 2, 500, '255,80,150', 0.35);
      c.fillStyle = '#ffd6ec'; c.textAlign = 'center'; c.font = 'bold 84px Georgia'; c.fillText('PARADISZ MOZI', W / 2, H / 2 - 10);
      c.font = '28px Georgia'; c.fillStyle = '#ffb4d8'; c.fillText('Mozizz csillagok alatt – 1957 óta', W / 2, H / 2 + 50);
    } else {
      vgrad(c, [[0, '#101820'], [1, '#05080c']]);
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = 'bold 56px Georgia'; c.fillText('Kérjük, kapcsolja ki a mobiltelefonját!', W / 2, H / 2 - 20);
      c.font = '28px Georgia'; c.fillStyle = '#aab'; c.fillText('A film hamarosan kezdődik', W / 2, H / 2 + 40);
      const k = (t - 3.5) / 3.5; c.fillStyle = '#ffb4d8'; c.fillRect(W / 2 - 200, H / 2 + 90, 400 * k, 4);
    }
    const f = Math.min(clamp01(t / 0.5), clamp01((7 - t) / 0.5)); c.fillStyle = `rgba(0,0,0,${1 - f})`; c.fillRect(0, 0, W, H);
    c.drawImage(this.vig, 0, 0);
  }
  /* fejlesztői segéd: egy képkocka kirajzolása adott időpontra */
  debugFrame(filmIdx, sceneIdx, tt) {
    const c = this.ctx; const s = FILMS[filmIdx].scenes[sceneIdx];
    c.fillStyle = '#000'; c.fillRect(0, 0, W, H); s.draw(c, tt); c.drawImage(this.vig, 0, 0);
    this.texture.needsUpdate = true; return this.canvas.toDataURL('image/png');
  }
}
