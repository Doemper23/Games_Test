import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { toTex, cnv, rng } from './textures.js';
import { FILMS } from './films.js';

/* ---------- geometria konstansok ---------- */
export const LH = 4.2;           // lobbi belmagasság
export const HALL_H = 5.4;
export const ROW_P = 1.3, ROW_Z0 = -21, ROWS = 9, STEP = 0.2;
export const rowZ = (k) => ROW_Z0 + k * ROW_P;
export const rowY = (k) => (k - 9) * STEP;
export const rowLetter = (k) => String.fromCharCode(65 + k);
export function floorY(x, z) {
  if (z > -9.95) return 0;
  if (z < -21.65) return -1.8;
  return rowY(Math.min(8, Math.max(0, Math.floor((z + 21.65) / ROW_P))));
}
export const seatX = (n) => (n <= 6 ? -(1.5 + 0.8 * (6 - n)) : 1.5 + 0.8 * (n - 7));
export const seatPos = (k, n) => new THREE.Vector3(seatX(n), rowY(k), rowZ(k) + 0.25);
export const seatEye = (k, n) => new THREE.Vector3(seatX(n), rowY(k) + 1.26, rowZ(k) + 0.1);
export const standPos = (k, n) => new THREE.Vector3(seatX(n), rowY(k), rowZ(k) - 0.34);

/* ---------- segédek ---------- */
function pbr(tex, o = {}) {
  return new THREE.MeshStandardMaterial({
    map: tex.map, bumpMap: tex.bump, bumpScale: o.bump ?? 2, roughnessMap: tex.rough, roughness: 1,
    metalness: o.metal ?? 0, color: o.color ?? 0xffffff, envMapIntensity: o.env ?? 1,
  });
}
function scaleUV(geo, dims, tile) {
  const uv = geo.attributes.uv; const [w, h, d] = dims;
  const face = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) {
    const idx = f * 4 + i; const [a, b] = face[f];
    uv.setXY(idx, uv.getX(idx) * (a / tile[0]), uv.getY(idx) * (b / (tile[1] ?? tile[0])));
  }
}
const emissive = (color, i = 1) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: color, emissiveIntensity: i, roughness: 1 });

export function buildWorld(scene, T, film) {
  RectAreaLightUniformsLib.init();
  const W = { colliders: [], interact: [], npcs: [], lights: {}, animators: [] };
  const root = new THREE.Group(); scene.add(root);

  const collide = (cx, cz, w, d, ref = {}) => { const c = { x0: cx - w / 2, x1: cx + w / 2, z0: cz - d / 2, z1: cz + d / 2, active: true, ...ref }; W.colliders.push(c); return c; };
  const box = (w, h, d, mat, x, y, z, { tile = null, cast = true, recv = true, parent = root, col = false } = {}) => {
    const g = new THREE.BoxGeometry(w, h, d);
    if (tile) scaleUV(g, [w, h, d], tile);
    const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = recv; parent.add(m);
    if (col) collide(x, z, w, d);
    return m;
  };

  /* ===== anyagok ===== */
  const M = {
    marble: pbr(T.marble, { bump: 0.6, color: 0xd6d6d6 }),
    carpet: pbr(T.carpet, { bump: 3, env: 0.3 }),
    wallpaper: pbr(T.wallpaper, { bump: 2, env: 0.5 }),
    wood: pbr(T.wood, { bump: 1.5, env: 0.8 }),
    woodLight: pbr(T.woodLight, { bump: 1.5 }),
    acoustic: pbr(T.acoustic, { bump: 3, env: 0.2 }),
    velvet: pbr(T.velvetRed, { bump: 2, env: 0.3 }),
    velvetDark: pbr(T.velvetDark, { bump: 2, env: 0.3 }),
    coffer: pbr(T.coffer, { bump: 2, env: 0.4 }),
    curtain: pbr(T.curtain, { bump: 4, env: 0.2 }),
    plaster: pbr(T.plaster, { bump: 1 }),
    leaf: pbr(T.leaf, { bump: 1 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xd9ad4a, metalness: 1, roughness: 0.28 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xcfd6df, metalness: 1, roughness: 0.15 }),
    black: new THREE.MeshStandardMaterial({ color: 0x0b0b0e, roughness: 0.6, metalness: 0.2 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x3a3e46, metalness: 0.8, roughness: 0.4 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xaad4ff, transparent: true, opacity: 0.07, roughness: 0.02, metalness: 0, depthWrite: false, envMapIntensity: 0.6 }),
    white: new THREE.MeshStandardMaterial({ color: 0xe9e6df, roughness: 0.5 }),
    stone: new THREE.MeshStandardMaterial({ color: 0x4a4540, roughness: 0.8 }),
    red: new THREE.MeshStandardMaterial({ color: 0xb0182a, roughness: 0.35, metalness: 0.1 }),
  };
  const sheet = (tex, tile) => { const m = pbr(tex); return m; };

  /* ===== LOBBI ===== */
  const LX = 9, ZB = -5, ZF = 7;
  // padló
  {
    const g = new THREE.PlaneGeometry(18, 12); const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (18 / 2.4), uv.getY(i) * (12 / 2.4));
    const f = new THREE.Mesh(g, M.marble); f.rotation.x = -Math.PI / 2; f.position.set(0, 0, 1); f.receiveShadow = true; root.add(f);
    // küszöb
    box(2.6, 0.02, 0.4, M.gold, 0, 0.01, -5.15, { cast: false });
  }
  // mennyezet
  {
    const g = new THREE.PlaneGeometry(18, 12.6); const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (18 / 2.4), uv.getY(i) * (12.6 / 2.4));
    const c = new THREE.Mesh(g, M.coffer); c.rotation.x = Math.PI / 2; c.position.set(0, LH, 0.7); root.add(c);
  }
  const wallT = [1.0, 1.0];
  const wallMat = M.wallpaper;
  // oldalfalak
  box(0.3, HALL_H, 12.6, wallMat, -9.15, HALL_H / 2, 1, { tile: wallT, col: true });
  box(0.3, HALL_H, 12.6, wallMat, 9.15, HALL_H / 2, 1, { tile: wallT, col: true });
  // hátfal: lobbi felől tapéta, terem felől akusztikai panel
  const backMats = [M.black, M.black, M.black, M.black, wallMat, M.acoustic];
  const backL = box(8, HALL_H, 0.3, backMats, -5.3, HALL_H / 2, -5.15, { tile: wallT }); scaleBack(backL, 8);
  const backR = box(8, HALL_H, 0.3, backMats, 5.3, HALL_H / 2, -5.15, { tile: wallT }); scaleBack(backR, 8);
  const lintel = box(2.6, HALL_H - 2.8, 0.3, backMats, 0, 2.8 + (HALL_H - 2.8) / 2, -5.15, { tile: wallT }); scaleBack(lintel, 2.6);
  function scaleBack(m, w) { /* a hátoldali (terem) UV-t akusztikus csempére állítjuk */
    const g = m.geometry, uv = g.attributes.uv, i0 = 5 * 4;
    for (let i = 0; i < 4; i++) { uv.setXY(i0 + i, uv.getX(i0 + i) / 1.9, uv.getY(i0 + i) / 1.9); }
  }
  collide(-5.3, -5.15, 8, 0.3); collide(5.3, -5.15, 8, 0.3);
  // első fal: kő lábazat, üvegfal
  box(18.6, 0.8, 0.3, M.stone, 0, 0.4, 7.15, { col: false });
  box(18.6, 0.6, 0.3, M.stone, 0, 3.9, 7.15);
  collide(0, 7.15, 18.6, 0.5);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(18, 3.1), M.glass); glass.position.set(0, 2.25, 7.15); glass.renderOrder = 2; root.add(glass);
  for (let x = -9; x <= 9; x += 3) box(0.1, 3.1, 0.16, M.black, x, 2.25, 7.15, { cast: false });
  box(18, 0.08, 0.2, M.gold, 0, 0.82, 7.1, { cast: false }); box(18, 0.08, 0.2, M.gold, 0, 3.58, 7.1, { cast: false });
  for (const sx of [-1.2, 1.2]) box(0.1, 3.1, 0.2, M.gold, sx, 2.25, 7.1, { cast: false });
  for (const sx of [-0.15, 0.15]) box(0.05, 0.9, 0.05, M.gold, sx, 1.4, 7.0, { cast: false });
  // utca a kirakaton túl
  {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(60, 15), new THREE.MeshBasicMaterial({ map: T.street, toneMapped: false, color: 0x9a9ab0 }));
    s.position.set(0, 4.4, 24); s.rotation.y = Math.PI; root.add(s);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.MeshStandardMaterial({ color: 0x0b0d12, roughness: 0.4, metalness: 0.5 })); ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.02, 22); root.add(ground);
    for (const lx of [-9, 9]) { box(0.12, 4.4, 0.12, M.steel, lx, 2.2, 9.5, { col: false }); const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), emissive(0xffd9a0, 6)); lamp.position.set(lx, 4.5, 9.5); root.add(lamp); const pl = new THREE.PointLight(0xffc880, 22, 14, 2); pl.position.set(lx, 4.3, 9.2); root.add(pl); }
  }
  // lambéria, korlát, párkány az oldalfalakon és hátfalon
  function wainscot(x, z, len, axis, face) {
    // axis: 'z' = fal az x tengelyre merőleges (hossza z mentén)
    const t = 0.07;
    if (axis === 'z') {
      box(t, 1.1, len, M.wood, x, 0.55, z, { tile: [1, 1] }); box(t + 0.03, 0.06, len, M.gold, x, 1.13, z, { cast: false }); box(t + 0.03, 0.14, len, M.black, x, 0.07, z, { cast: false });
      box(0.22, 0.2, len, M.plaster, x, LH - 0.1, z, { cast: false });
    } else {
      box(len, 1.1, t, M.wood, x, 0.55, z, { tile: [1, 1] }); box(len, 0.06, t + 0.03, M.gold, x, 1.13, z, { cast: false }); box(len, 0.14, t + 0.03, M.black, x, 0.07, z, { cast: false });
      box(len, 0.2, 0.22, M.plaster, x, LH - 0.1, z, { cast: false });
    }
  }
  wainscot(-8.96, 1, 12.2, 'z'); wainscot(8.96, 1, 12.2, 'z');
  wainscot(-5.3, -4.96, 7.9, 'x'); wainscot(5.3, -4.96, 7.9, 'x');
  box(2.6, 0.2, 0.22, M.plaster, 0, LH - 0.1, -4.96, { cast: false });
  // hátfali portál (ajtókeret)
  box(0.18, 2.85, 0.35, M.gold, -1.34, 1.425, -5.0, { cast: false }); box(0.18, 2.85, 0.35, M.gold, 1.34, 1.425, -5.0, { cast: false }); box(2.86, 0.18, 0.35, M.gold, 0, 2.85, -5.0, { cast: false });

  // lobbi oszlopok
  for (const [cx, cz] of [[-4.3, 1.2], [4.3, 1.2], [-4.3, -2.6], [4.3, -2.6]]) {
    const colm = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, LH, 28), M.marble.clone()); colm.material.map = T.marble.map; colm.position.set(cx, LH / 2, cz); colm.castShadow = colm.receiveShadow = true; root.add(colm);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.3, 28), M.gold); base.position.set(cx, 0.15, cz); root.add(base);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.38, 0.3, 28), M.gold); cap.position.set(cx, LH - 0.15, cz); root.add(cap);
    for (const yy of [1.1, 3.1]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.025, 8, 32), M.gold); ring.rotation.x = Math.PI / 2; ring.position.set(cx, yy, cz); root.add(ring); }
    collide(cx, cz, 0.7, 0.7);
  }
  // szőnyeg
  {
    const rug = new THREE.Mesh(new THREE.CircleGeometry(3.0, 64), new THREE.MeshStandardMaterial({ map: T.carpet.map, bumpMap: T.carpet.bump, bumpScale: 3, roughness: 0.95, color: 0xffffff }));
    rug.material.map = T.carpet.map.clone(); rug.material.map.repeat.set(2, 2); rug.material.map.needsUpdate = true; rug.material.bumpMap = rug.material.map;
    rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.012, 1.4); rug.receiveShadow = true; root.add(rug);
    const ring = new THREE.Mesh(new THREE.RingGeometry(3.0, 3.08, 64), M.gold); ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.014, 1.4); root.add(ring);
  }
  // neon felirat a bejárat felett + világítás
  {
    const n = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 1.03), new THREE.MeshBasicMaterial({ map: T.neonMain, transparent: true, toneMapped: false, depthWrite: false }));
    n.position.set(0, 3.55, -4.96); root.add(n); W.neonMain = n;
    const pl = new THREE.PointLight(0xff4f9a, 14, 9, 2); pl.position.set(0, 3.3, -4.2); root.add(pl); W.lights.neon = pl;
    const ex = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.31), new THREE.MeshBasicMaterial({ map: T.exit, toneMapped: false })); ex.position.set(3.1, 3.2, -4.97); root.add(ex);
  }
  // plakátok
  function lightbox(tex, x, y, z, rotY, w = 1.15) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; root.add(g);
    const h = w * 1.45;
    box(w + 0.16, h + 0.16, 0.1, M.black, 0, 0, 0, { parent: g, cast: false });
    box(w + 0.2, 0.05, 0.12, M.gold, 0, h / 2 + 0.1, 0, { parent: g, cast: false }); box(w + 0.2, 0.05, 0.12, M.gold, 0, -h / 2 - 0.1, 0, { parent: g, cast: false });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.8, roughness: 0.4, color: 0x222222 }));
    p.position.z = 0.056; g.add(p);
    return g;
  }
  lightbox(T.posters[0], -6.3, 2.15, -4.88, 0); lightbox(T.posters[1], -3.9, 2.15, -4.88, 0); lightbox(T.posters[2], 3.9, 2.15, -4.88, 0);
  lightbox(T.postersExtra[0], 6.3, 2.15, -4.88, 0);
  lightbox(T.postersExtra[1], 8.84, 2.15, -3.2, -Math.PI / 2); lightbox(T.postersExtra[2], 8.84, 2.15, 4.0, -Math.PI / 2);
  lightbox(T.postersExtra[0], -8.84, 2.15, 4.4, Math.PI / 2);

  /* ----- jegypénztár (bal oldal) ----- */
  {
    const g = new THREE.Group(); g.position.set(-6.9, 0, -1); root.add(g);
    box(1.0, 1.1, 4.4, M.wood, 0, 0.55, 0, { parent: g, tile: [1, 1] });
    box(1.14, 0.06, 4.54, M.gold, 0, 1.12, 0, { parent: g, cast: false });
    box(1.1, 0.04, 4.5, M.black, 0, 1.17, 0, { parent: g });
    const top = box(1.1, 0.02, 4.5, M.marble, 0, 1.2, 0, { parent: g, tile: [1.2, 1.2] });
    const strip = box(0.02, 0.05, 4.2, emissive(0xffcf6a, 3), 0.52, 0.12, 0, { parent: g, cast: false });
    // üvegfal a pénztárablak felett
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 0.7), M.glass); gl.rotation.y = Math.PI / 2; gl.position.set(0.1, 1.6, 0); g.add(gl);
    // monitorok + pénztárgép
    for (const zz of [-1.3, 1.1]) {
      const mon = box(0.04, 0.34, 0.5, M.black, -0.3, 1.45, zz, { parent: g }); mon.rotation.y = 0.3;
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.3), new THREE.MeshBasicMaterial({ color: 0x4aa3ff, toneMapped: false })); scr.position.set(0.025, 0, 0); scr.rotation.y = Math.PI / 2; mon.add(scr);
    }
    box(0.4, 0.2, 0.4, M.steel, -0.2, 1.3, 0.2, { parent: g });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), emissive(0xffe0a0, 3)); lamp.position.set(0.3, 1.38, 1.7); g.add(lamp); box(0.03, 0.2, 0.03, M.gold, 0.3, 1.28, 1.7, { parent: g });
    const pl = new THREE.PointLight(0xffe0b0, 9, 6, 2); pl.position.set(0.5, 2.6, 0); g.add(pl);
    collide(-6.9, -1, 1.1, 4.5);
    // hátsó tábla (mai műsor)
    const bc = cnv(1024, 520), x = bc.getContext('2d');
    const gr = x.createLinearGradient(0, 0, 0, 520); gr.addColorStop(0, '#15121a'); gr.addColorStop(1, '#0a0910'); x.fillStyle = gr; x.fillRect(0, 0, 1024, 520);
    x.strokeStyle = '#d9ad4a'; x.lineWidth = 6; x.strokeRect(10, 10, 1004, 500);
    x.fillStyle = '#ffcf5a'; x.font = 'bold 52px Georgia'; x.textAlign = 'center'; x.fillText('MAI MŰSOR', 512, 78);
    FILMS.forEach((f, i) => {
      const cx = 190 + i * 322; x.drawImage(T.filmPosterCanvases[i], cx - 80, 108, 160, 232);
      x.fillStyle = '#fff'; x.font = 'bold 25px Georgia'; x.fillText(f.title, cx, 372); x.fillStyle = '#9fb0c8'; x.font = '19px Arial'; x.fillText(f.genre, cx, 400);
      x.fillStyle = '#ffcf5a'; x.font = 'bold 32px Arial'; x.fillText(f.price.toLocaleString('hu-HU') + ' Ft', cx, 446); x.fillStyle = '#ccc'; x.font = '20px Arial'; x.fillText('következő vetítés: most', cx, 482);
    });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.13), new THREE.MeshStandardMaterial({ map: toTex(bc, true, false), emissiveMap: toTex(bc, true, false), emissive: 0xffffff, emissiveIntensity: 0.7, color: 0x222222 }));
    board.rotation.y = Math.PI / 2; board.position.set(-8.97, 2.55, -1); root.add(board);
    const nj = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.52), new THREE.MeshBasicMaterial({ map: T.neonJegy, transparent: true, toneMapped: false, depthWrite: false })); nj.rotation.y = Math.PI / 2; nj.position.set(-8.96, 3.75, -1); root.add(nj);
    const sp = new THREE.PointLight(0xffcf5a, 8, 5, 2); sp.position.set(-8.3, 3.6, -1); root.add(sp);
  }

  /* ----- büfé (jobb oldal) ----- */
  {
    const g = new THREE.Group(); g.position.set(7.6, 0, -1.2); root.add(g);
    box(1.1, 1.05, 4.6, M.woodLight, 0, 0.525, 0, { parent: g, tile: [1, 1] });
    box(1.2, 0.06, 4.7, M.gold, 0, 1.08, 0, { parent: g, cast: false });
    box(1.2, 0.04, 4.7, M.black, 0, 1.13, 0, { parent: g });
    box(0.03, 0.06, 4.4, emissive(0x4fd6ff, 3), -0.56, 0.12, 0, { parent: g, cast: false });
    // üveges vitrin
    const vit = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.5, 2.0), M.glass); vit.position.set(-0.05, 0.85, 1.3); g.add(vit);
    for (let i = 0; i < 18; i++) { const cn = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.18), new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(Math.random(), 0.8, 0.5), roughness: 0.5 })); cn.position.set(-0.3 + (i % 3) * 0.28, 0.7 + (i / 9 | 0) * 0.2, 0.5 + (i % 6) * 0.3); cn.position.y = 0.72 + Math.floor(i / 9) * 0.22; g.add(cn); }
    // popcorn gép
    const pm = new THREE.Group(); pm.position.set(0, 1.15, -1.3); g.add(pm);
    box(0.8, 0.5, 0.7, M.red, 0, 0.25, 0, { parent: pm });
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.7, 0.68), M.glass); cab.position.y = 0.85; pm.add(cab);
    const inner = box(0.7, 0.6, 0.6, new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffb84a, emissiveIntensity: 0.6, side: THREE.BackSide }), 0, 0.85, 0, { parent: pm, cast: false });
    const kernels = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.035, 0), new THREE.MeshStandardMaterial({ color: 0xfff1c0, roughness: 0.8 }), 260); const dm = new THREE.Object3D();
    for (let i = 0; i < 260; i++) { dm.position.set((Math.random() - 0.5) * 0.6, 0.6 + Math.random() * 0.5 * (0.4 + Math.random()), (Math.random() - 0.5) * 0.5); dm.scale.setScalar(0.7 + Math.random() * 0.9); dm.rotation.set(Math.random() * 6, Math.random() * 6, 0); dm.updateMatrix(); kernels.setMatrixAt(i, dm.matrix); }
    pm.add(kernels);
    const top = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.28, 4, 1), M.red); top.rotation.y = Math.PI / 4; top.position.y = 1.35; top.scale.set(1, 1, 0.95); pm.add(top);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), M.gold); ball.position.y = 1.54; pm.add(ball);
    const pl = new THREE.PointLight(0xffa640, 10, 5, 2); pl.position.set(-0.3, 2.0, -1.3); g.add(pl); W.lights.popcorn = pl;
    collide(7.6, -1.2, 1.2, 4.7);
    // menütábla
    const mc = cnv(900, 420), x = mc.getContext('2d'); x.fillStyle = '#0e0c12'; x.fillRect(0, 0, 900, 420); x.strokeStyle = '#4fd6ff'; x.lineWidth = 6; x.strokeRect(8, 8, 884, 404);
    x.fillStyle = '#4fd6ff'; x.font = 'bold 56px Georgia'; x.textAlign = 'center'; x.fillText('BÜFÉ', 450, 80);
    [['Popcorn (nagy)', '1 200 Ft'], ['Nachos sajtmártással', '1 450 Ft'], ['Üdítő 0,5 l', '690 Ft'], ['Csokiszelet', '420 Ft']].forEach(([a, b], i) => { x.fillStyle = '#fff'; x.font = '34px Georgia'; x.textAlign = 'left'; x.fillText(a, 70, 160 + i * 66); x.textAlign = 'right'; x.fillStyle = '#ffcf5a'; x.fillText(b, 830, 160 + i * 66); });
    const mt = toTex(mc, true, false);
    const menu = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.59), new THREE.MeshStandardMaterial({ map: mt, emissiveMap: mt, emissive: 0xffffff, emissiveIntensity: 0.75, color: 0x222222 })); menu.rotation.y = -Math.PI / 2; menu.position.set(8.97, 2.7, -1.2); root.add(menu);
    const np = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.59), new THREE.MeshBasicMaterial({ map: T.neonPop, transparent: true, toneMapped: false, depthWrite: false })); np.rotation.y = -Math.PI / 2; np.position.set(8.96, 3.75, -1.2); root.add(np);
    const sp = new THREE.PointLight(0x4fd6ff, 8, 5, 2); sp.position.set(8.3, 3.6, -1.2); root.add(sp);
  }

  /* ----- növények, padok, kvíz-pult, jegyellenőri pult ----- */
  function plant(x, z, s = 1) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); root.add(g);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.5, 20), new THREE.MeshStandardMaterial({ color: 0xe8e2d4, roughness: 0.4 })); pot.position.y = 0.25; pot.castShadow = true; g.add(pot);
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 16), new THREE.MeshStandardMaterial({ color: 0x1a120c })); soil.position.y = 0.5; g.add(soil);
    const R = rng(Math.floor(x * 10 + z * 7));
    for (let i = 0; i < 16; i++) {
      const lf = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), M.leaf); lf.scale.set(0.09, 0.42 + R() * 0.3, 0.025);
      const a = (i / 16) * Math.PI * 2 + R(); lf.position.set(Math.cos(a) * 0.14, 0.95 + R() * 0.35, Math.sin(a) * 0.14);
      lf.rotation.set(Math.sin(a) * 0.55, -a, -Math.cos(a) * 0.55); lf.rotation.order = 'YXZ'; lf.castShadow = true; g.add(lf);
    }
    collide(x, z, 0.6, 0.6);
  }
  plant(-8.3, 6.3, 1.3); plant(8.3, 6.3, 1.3); plant(-8.3, -4.3, 1.1); plant(8.3, -4.3, 1.1); plant(3.2, 6.3, 0.9);
  function bench(x, z, rotY) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; root.add(g);
    const seat = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.22, 0.6, 3, 0.07), M.velvet); seat.position.y = 0.46; seat.castShadow = seat.receiveShadow = true; g.add(seat);
    for (const sx of [-0.85, 0.85]) box(0.06, 0.4, 0.5, M.gold, sx, 0.2, 0, { parent: g });
    const cv = Math.abs(Math.sin(rotY)) > 0.5; collide(x, z, cv ? 0.7 : 2.1, cv ? 2.1 : 0.7);
  }
  bench(-6.2, 5.9, 0); bench(5.2, 5.9, 0); bench(-2.6, -4.45, 0);
  // kvíz pult
  {
    const g = new THREE.Group(); g.position.set(6.1, 0, 4.4); g.rotation.y = -0.5; root.add(g);
    box(0.7, 1.0, 0.5, M.wood, 0, 0.5, 0, { parent: g, tile: [1, 1] }); box(0.76, 0.05, 0.56, M.gold, 0, 1.02, 0, { parent: g, cast: false });
    const tab = new THREE.Group(); tab.position.set(0, 1.12, 0); tab.rotation.x = -0.5; g.add(tab);
    box(0.6, 0.03, 0.4, M.black, 0, 0, 0, { parent: tab });
    const qc = cnv(512, 340), x = qc.getContext('2d'); const gr = x.createLinearGradient(0, 0, 512, 340); gr.addColorStop(0, '#16314d'); gr.addColorStop(1, '#0a1624'); x.fillStyle = gr; x.fillRect(0, 0, 512, 340);
    x.fillStyle = '#ffcf5a'; x.textAlign = 'center'; x.font = 'bold 40px Georgia'; x.fillText('VISSZAJELZŐ', 256, 100); x.fillText('KÉRDŐÍV', 256, 150); x.fillStyle = '#cfe'; x.font = '24px Georgia'; x.fillText('Mennyire figyeltél a filmre?', 256, 220); x.fillStyle = '#fff'; x.font = 'bold 28px Arial'; x.fillText('✎', 256, 290);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.37), new THREE.MeshBasicMaterial({ map: toTex(qc, true, false), toneMapped: false })); scr.rotation.x = -Math.PI / 2; scr.position.y = 0.02; tab.add(scr);
    const pl = new THREE.PointLight(0x6ab0ff, 6, 4, 2); pl.position.set(0, 1.6, 0.4); g.add(pl);
    collide(6.1, 4.4, 0.8, 0.8);
  }
  // jegyellenőri pult
  {
    const g = new THREE.Group(); g.position.set(2.3, 0, -4.5); root.add(g);
    box(0.7, 1.05, 0.5, M.wood, 0, 0.525, 0, { parent: g, tile: [1, 1] }); box(0.76, 0.05, 0.56, M.gold, 0, 1.07, 0, { parent: g, cast: false });
    const sc = cnv(512, 128), x = sc.getContext('2d'); x.fillStyle = '#0a0a10'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#ffcf5a'; x.font = 'bold 52px Georgia'; x.textAlign = 'center'; x.fillText('JEGYELLENŐRZÉS', 256, 80);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.16), new THREE.MeshBasicMaterial({ map: toTex(sc, true, false), toneMapped: false })); sg.position.set(0, 0.7, 0.26); g.add(sg);
    collide(2.3, -4.5, 0.8, 0.6);
  }
  // csillár + mennyezeti lámpák
  for (let ix = -1; ix <= 1; ix++) for (let iz = -1; iz <= 2; iz++) {
    if (ix === 0 && iz === 0) continue;
    const d = new THREE.Mesh(new THREE.CircleGeometry(0.18, 20), emissive(0xffe6b8, 4)); d.rotation.x = Math.PI / 2; d.position.set(ix * 5.5, LH - 0.02, 1 + iz * 3.2); root.add(d);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.24, 24), M.gold); ring.rotation.x = Math.PI / 2; ring.position.copy(d.position).y -= 0.005; root.add(ring);
  }
  {
    const ch = new THREE.Group(); ch.position.set(0, LH - 0.7, 1.4); root.add(ch);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.8, 8), M.gold); body.position.y = 0.4; ch.add(body);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 10 - r * 2; i++) {
      const a = (i / (10 - r * 2)) * Math.PI * 2, rad = 0.9 - r * 0.25;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), emissive(0xffe2a8, 6)); b.position.set(Math.cos(a) * rad, -r * 0.18, Math.sin(a) * rad); ch.add(b);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, rad, 5), M.gold); arm.rotation.z = Math.PI / 2; arm.rotation.y = -a; arm.position.set(Math.cos(a) * rad / 2, -r * 0.18 - 0.02, Math.sin(a) * rad / 2); ch.add(arm);
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.02, 8, 48), M.gold); ring.rotation.x = Math.PI / 2; ring.position.y = -0.02; ch.add(ring);
  }

  /* ===== LOBBI FÉNYEK ===== */
  const lobbyLights = [];
  for (const [x, z] of [[-5, 3.4], [5, 3.4], [-5, -2.6], [5, -2.6], [0, 0.8]]) {
    const l = new THREE.PointLight(0xffd7a0, 38, 15, 2); l.position.set(x, 3.7, z); root.add(l); lobbyLights.push(l);
  }
  const spot = new THREE.SpotLight(0xffe2b4, 140, 12, 1.0, 0.9, 1.6); spot.position.set(0, 4.1, 1.8); spot.target.position.set(0, 0, 1.6); spot.castShadow = true;
  spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.0004; spot.shadow.radius = 4; root.add(spot, spot.target); lobbyLights.push(spot);
  const spot2 = new THREE.SpotLight(0xffe2b4, 90, 12, 1.1, 0.9, 1.6); spot2.position.set(-5.2, 4.1, -1); spot2.target.position.set(-7.5, 0, -1); spot2.castShadow = true; spot2.shadow.mapSize.set(1024, 1024); spot2.shadow.bias = -0.0004; root.add(spot2, spot2.target); lobbyLights.push(spot2);
  const hemi = new THREE.HemisphereLight(0xfff0e0, 0x2a1a18, 0.35); scene.add(hemi);
  W.lights.lobby = lobbyLights; W.lights.hemi = hemi;

  /* ===== NPC-k ===== */
  function makePerson(o) {
    const g = new THREE.Group();
    const mk = (c, r = 0.7, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
    const skin = mk(o.skin ?? 0xe0b090, 0.6), top = mk(o.top ?? 0x884444, 0.8), sleeve = mk(o.sleeve ?? o.top ?? 0x884444, 0.8), bot = mk(o.bottom ?? 0x222233, 0.8), shoe = mk(0x111111, 0.4);
    const add = (geo, mat, x, y, z, parent = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
    for (const sx of [-0.09, 0.09]) { add(new THREE.CapsuleGeometry(0.075, 0.6, 4, 10), bot, sx, 0.42, 0); add(new THREE.BoxGeometry(0.11, 0.07, 0.24), shoe, sx, 0.04, 0.04); }
    const torso = add(new THREE.CapsuleGeometry(0.17, 0.42, 6, 14), top, 0, 1.12, 0); torso.scale.set(1, 1, 0.68);
    add(new THREE.CylinderGeometry(0.05, 0.06, 0.1, 10), skin, 0, 1.46, 0);
    const head = new THREE.Group(); head.position.set(0, 1.62, 0); g.add(head);
    add(new THREE.SphereGeometry(0.11, 20, 16), skin, 0, 0, 0, head);
    add(new THREE.SphereGeometry(0.115, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), mk(o.hair ?? 0x3a2a1a, 0.9), 0, 0.012, -0.012, head);
    for (const sx of [-0.04, 0.04]) add(new THREE.SphereGeometry(0.014, 8, 6), mk(0x111111, 0.3), sx, 0.015, 0.1, head);
    add(new THREE.SphereGeometry(0.02, 8, 6), skin, 0, -0.01, 0.112, head);
    if (o.cap) { add(new THREE.CylinderGeometry(0.12, 0.125, 0.07, 18), mk(0x14141c), 0, 0.09, 0, head); add(new THREE.BoxGeometry(0.2, 0.012, 0.1), mk(0x14141c), 0, 0.065, 0.12, head); add(new THREE.CylinderGeometry(0.02, 0.02, 0.012, 8), mk(0xd9ad4a, 0.3, 1), 0, 0.12, 0.1, head).rotation.x = Math.PI / 2; }
    const arms = [];
    for (const sx of [-1, 1]) {
      const a = new THREE.Group(); a.position.set(sx * 0.22, 1.32, 0); g.add(a);
      add(new THREE.CapsuleGeometry(0.05, 0.42, 4, 8), sleeve, 0, -0.24, 0, a); add(new THREE.SphereGeometry(0.05, 8, 6), skin, 0, -0.52, 0, a);
      a.rotation.z = sx * 0.1; arms.push(a);
    }
    if (o.tie) add(new THREE.BoxGeometry(0.05, 0.28, 0.02), mk(o.tie, 0.5), 0, 1.2, 0.12);
    if (o.badge) add(new THREE.BoxGeometry(0.1, 0.06, 0.01), mk(0xd9ad4a, 0.2, 1), 0.1, 1.28, 0.115);
    g.userData = { head, arms, torso };
    return g;
  }
  function addNPC(opts, x, z, baseYaw, radius = 0.35) {
    const p = makePerson(opts); p.position.set(x, 0, z); p.rotation.y = baseYaw; root.add(p);
    const n = { g: p, baseYaw, phase: Math.random() * 6, look: 0 }; W.npcs.push(n); collide(x, z, radius * 1.4, radius * 1.4); return n;
  }
  W.seller = addNPC({ top: 0x7a1428, sleeve: 0xf4f0e8, bottom: 0x1a1a22, hair: 0x6a3a1a, tie: 0xffcf5a }, -8.15, -1, Math.PI / 2);
  W.checker = addNPC({ top: 0x181820, sleeve: 0x181820, bottom: 0x101018, hair: 0x2a2a2a, cap: true, tie: 0xb0182a, badge: true, skin: 0xc89a78 }, 1.9, -4.3, 0);
  W.barista = addNPC({ top: 0x1f6a8a, sleeve: 0xf4f0e8, bottom: 0x20202a, hair: 0x15110e, skin: 0xe8c0a0 }, 8.45, -2.6, -Math.PI / 2);
  // két vendég a büfé előtt
  addNPC({ top: 0x3a6a3a, bottom: 0x2a2a3a, hair: 0xc08a40, skin: 0xe8c0a0 }, 6.1, 0.5, -0.6, 0.3);
  addNPC({ top: 0xb06a2a, bottom: 0x1a2a4a, hair: 0x10100c, skin: 0xb88a68 }, 5.3, 0.9, 0.7, 0.3);
  W.npcs.slice(-2).forEach((n) => (n.look = 0.2));

  /* ===== JEGYELLENŐRZŐ AJTÓ (tolóajtó) ===== */
  W.door = { open: 0, target: 0, panels: [] };
  for (const s of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(s * 0.65, 0, -4.9); root.add(p);
    box(1.3, 2.8, 0.1, M.wood, 0, 1.4, 0, { parent: p, tile: [1, 1] });
    box(0.05, 1.2, 0.09, M.gold, -s * 0.5, 1.2, 0.08, { parent: p, cast: false });
    box(1.1, 0.5, 0.02, new THREE.MeshStandardMaterial({ color: 0x111, emissive: 0x2a6a3a, emissiveIntensity: 0.4 }), 0, 2.2, 0.06, { parent: p, cast: false });
    W.door.panels.push({ g: p, s });
  }
  W.doorCol = collide(0, -4.9, 2.6, 0.3);
  W.openDoor = () => { W.door.target = 1; W.doorCol.active = false; };

  /* ===== TEREM ===== */
  const HW = 7.0;
  // oldalfalak + akusztikus panelek
  box(0.3, 7.6, 21, M.acoustic, -HW - 0.15, 1.7, -15.8, { tile: [1.9, 1.9], col: true });
  box(0.3, 7.6, 21, M.acoustic, HW + 0.15, 1.7, -15.8, { tile: [1.9, 1.9], col: true });
  box(14.6, 7.6, 0.3, M.acoustic, 0, 1.7, -26.15, { tile: [1.9, 1.9], col: true });
  { const g = new THREE.PlaneGeometry(14, 21); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 14 / 1.9, uv.getY(i) * 21 / 1.9);
    const c = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: T.acoustic.map, bumpMap: T.acoustic.bump, bumpScale: 3, roughness: 1, color: 0x888888 })); c.rotation.x = Math.PI / 2; c.position.set(0, HALL_H, -15.8); root.add(c); }
  // padló: leszálló platformok
  box(14, 0.5, 4.8, M.carpet, 0, -0.25, -7.55, { tile: [1.8, 1.8], recv: true });
  for (let k = 0; k < ROWS; k++) {
    const y = rowY(k), h = y + 2.1;
    box(14, h, ROW_P, M.carpet, 0, y - h / 2, rowZ(k), { tile: [1.8, 1.8] });
  }
  box(14, 0.5, 4.4, M.carpet, 0, -1.8 - 0.25, -23.9, { tile: [1.8, 1.8] });
  // lépcsőfény csíkok
  const ledMat = emissive(0xffb050, 4);
  for (let k = 0; k < ROWS; k++) {
    box(2.3, 0.015, 0.04, ledMat, 0, rowY(k) + 0.008, rowZ(k) - 0.62, { cast: false });
    for (const sx of [-1, 1]) { box(0.04, 0.12, 0.04, ledMat, sx * 6.94, rowY(k) + 0.1, rowZ(k) - 0.3, { cast: false }); }
  }
  // sorszámok: oldalfalon + az ülésblokkok szélén
  for (let k = 0; k < ROWS; k++) {
    const mat = new THREE.MeshBasicMaterial({ map: T.rowLetters[k], transparent: true, toneMapped: false, depthWrite: false });
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), mat); p.position.set(s * 6.97, rowY(k) + 1.0, rowZ(k)); p.rotation.y = -s * Math.PI / 2; root.add(p);
      const q = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), mat); q.position.set(s * 1.12, rowY(k) + 0.72, rowZ(k) + 0.25); q.rotation.y = -s * Math.PI / 2; root.add(q);
    }
  }
  // ülések (instanced)
  const seatCount = ROWS * 12;
  const geoCush = new RoundedBoxGeometry(0.62, 0.14, 0.56, 3, 0.05), geoBack = new RoundedBoxGeometry(0.62, 0.78, 0.14, 3, 0.06), geoArm = new RoundedBoxGeometry(0.07, 0.1, 0.56, 2, 0.03), geoBase = new THREE.BoxGeometry(0.4, 0.4, 0.3);
  const iCush = new THREE.InstancedMesh(geoCush, M.velvet, seatCount), iBack = new THREE.InstancedMesh(geoBack, M.velvet, seatCount), iArm = new THREE.InstancedMesh(geoArm, M.velvetDark, seatCount * 2), iBase = new THREE.InstancedMesh(geoBase, M.black, seatCount);
  const dm = new THREE.Object3D(); let si = 0, ai = 0;
  const seatList = [];
  for (let k = 0; k < ROWS; k++) for (let n = 1; n <= 12; n++) {
    const x = seatX(n), y = rowY(k), z = rowZ(k);
    dm.rotation.set(0, 0, 0); dm.position.set(x, y + 0.45, z + 0.25); dm.updateMatrix(); iCush.setMatrixAt(si, dm.matrix);
    dm.rotation.set(0.12, 0, 0); dm.position.set(x, y + 0.92, z + 0.55); dm.updateMatrix(); iBack.setMatrixAt(si, dm.matrix);
    dm.rotation.set(0, 0, 0); dm.position.set(x, y + 0.2, z + 0.4); dm.updateMatrix(); iBase.setMatrixAt(si, dm.matrix);
    for (const s of [-1, 1]) { dm.position.set(x + s * 0.355, y + 0.62, z + 0.25); dm.updateMatrix(); iArm.setMatrixAt(ai++, dm.matrix); }
    si++; seatList.push({ k, n });
    // számtábla a háttámlán
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), new THREE.MeshStandardMaterial({ map: T.seatNums[n - 1], roughness: 0.4, metalness: 0.3 }));
    plate.position.set(x, y + 1.22, z + 0.628); plate.rotation.x = 0.12; plate.userData = { k, n }; root.add(plate); (W.plates ||= []).push(plate);
  }
  for (const m of [iCush, iBack, iArm, iBase]) { m.castShadow = true; m.receiveShadow = true; root.add(m); }
  for (let k = 0; k < ROWS; k++) { collide(-3.51, rowZ(k) + 0.31, 4.82, 0.68); collide(3.51, rowZ(k) + 0.31, 4.82, 0.68); }
  W.seatList = seatList;

  // közönség
  const audHead = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 12, 10), new THREE.MeshStandardMaterial({ roughness: 0.8 }), seatCount);
  const audTor = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.17, 0.3, 4, 10), new THREE.MeshStandardMaterial({ roughness: 0.9 }), seatCount);
  audHead.count = audTor.count = 0; audHead.castShadow = audTor.castShadow = true; root.add(audHead, audTor);
  W.populate = (exK, exN) => {
    const R = rng(Math.floor(Math.random() * 99999)); let i = 0; const col = new THREE.Color();
    for (const { k, n } of seatList) {
      if (k === exK && n === exN) continue;
      const near = k === exK && Math.abs(n - exN) === 1;
      if (R() > (near ? 0.5 : 0.28) || k < 1) continue;
      const x = seatX(n), y = rowY(k), z = rowZ(k);
      dm.rotation.set(0, (R() - 0.5) * 0.3, 0); dm.position.set(x, y + 0.9, z + 0.38); dm.scale.set(1, 1, 0.7); dm.updateMatrix(); audTor.setMatrixAt(i, dm.matrix);
      dm.scale.set(1, 1, 1); dm.position.set(x + (R() - 0.5) * 0.06, y + 1.32 + R() * 0.04, z + 0.36); dm.updateMatrix(); audHead.setMatrixAt(i, dm.matrix);
      col.setHSL(R(), 0.35, 0.18 + R() * 0.12); audTor.setColorAt(i, col); col.setHSL(0.07, 0.4, 0.3 + R() * 0.3); audHead.setColorAt(i, col); i++;
    }
    audHead.count = audTor.count = i; audHead.instanceMatrix.needsUpdate = audTor.instanceMatrix.needsUpdate = true;
    if (audHead.instanceColor) { audHead.instanceColor.needsUpdate = true; audTor.instanceColor.needsUpdate = true; }
    dm.scale.set(1, 1, 1); dm.rotation.set(0, 0, 0);
  };
  W.populate(-1, -1);

  // vászon + keret + függöny
  {
    const sg = new THREE.PlaneGeometry(12, 5.1); const mat = new THREE.MeshBasicMaterial({ map: film.texture, toneMapped: false });
    const screen = new THREE.Mesh(sg, mat); screen.position.set(0, 1.3, -25.9); root.add(screen); W.screen = screen;
    box(12.5, 5.6, 0.1, M.black, 0, 1.3, -25.97, { cast: false });
    box(1.1, 6.8, 0.5, M.curtain, -6.5, 1.6, -25.6, { tile: [2.8, 3] }); box(1.1, 6.8, 0.5, M.curtain, 6.5, 1.6, -25.6, { tile: [2.8, 3] });
    box(14, 1.0, 0.7, M.curtain, 0, 4.7, -25.5, { tile: [2.8, 3] });
    box(14, 0.06, 0.74, M.gold, 0, 4.18, -25.5, { cast: false });
    box(14, 0.5, 1.6, M.black, 0, -1.55, -25.1, { cast: false });
    // hangfalak
    for (const s of [-1, 1]) box(0.7, 1.4, 0.5, M.black, s * 6.5, -0.8, -24.6, { cast: false });
    // kijárat jelzések
    const ex = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.31), new THREE.MeshBasicMaterial({ map: T.exit, toneMapped: false })); ex.position.set(0, 3.2, -5.32); ex.rotation.y = Math.PI; root.add(ex);
    const ex2 = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.25), new THREE.MeshBasicMaterial({ map: T.exit, toneMapped: false })); ex2.position.set(-6.95, 2.4 - 1.4, -24.5); ex2.rotation.y = Math.PI / 2; root.add(ex2);
    // vetítőfülke ablak
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.4), new THREE.MeshBasicMaterial({ color: 0x07090c })); win.position.set(0, 4.6, -5.31); win.rotation.y = Math.PI; root.add(win); W.projWin = win;
    // RectAreaLight a vászon fényéhez
    const rect = new THREE.RectAreaLight(0xffffff, 0, 12, 5.1); rect.position.set(0, 1.3, -25.6); rect.lookAt(0, 1.3, -5); root.add(rect); W.rect = rect;
  }
  // terem lámpák
  const hallLights = [];
  for (const s of [-1, 1]) for (const [z, y] of [[-9, 2.6], [-15, 1.6]]) {
    const sc = box(0.12, 0.34, 0.2, emissive(0xffb878, 2.5), s * 6.9, y, z, { cast: false }); sc.userData.base = 2.5; hallLights.push(sc);
    const l = new THREE.PointLight(0xffa860, 14, 11, 2); l.position.set(s * 6.3, y, z); root.add(l); l.userData.base = 14; hallLights.push(l);
  }
  for (const s of [-1, 1]) box(0.08, 0.06, 20, emissive(0x6a3cff, 1.4), s * 6.92, HALL_H - 0.4, -15.8, { cast: false });
  W.lights.hall = hallLights;
  const hallAmb = new THREE.PointLight(0xffd0a0, 10, 14, 2); hallAmb.position.set(0, 4.8, -9); root.add(hallAmb); hallAmb.userData.base = 10; hallLights.push(hallAmb);
  const hallAmb2 = new THREE.PointLight(0xffd0a0, 8, 14, 2); hallAmb2.position.set(0, 4.8, -17); root.add(hallAmb2); hallAmb2.userData.base = 8; hallLights.push(hallAmb2);

  // vetítősugár
  {
    const A = new THREE.Vector3(0, 4.6, -5.5);
    const C = [[-6, 3.85, -25.85], [6, 3.85, -25.85], [6, -1.25, -25.85], [-6, -1.25, -25.85]].map((v) => new THREE.Vector3(...v));
    const pos = [], tt = [];
    for (let i = 0; i < 4; i++) { const a = C[i], b = C[(i + 1) % 4]; pos.push(A.x, A.y, A.z, a.x, a.y, a.z, b.x, b.y, b.z); tt.push(0, 1, 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('t', new THREE.Float32BufferAttribute(tt, 1)); g.computeVertexNormals();
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uColor: { value: new THREE.Color(1, 1, 1) }, uOp: { value: 0 } },
      vertexShader: 'attribute float t; varying float vT; varying vec3 vN; varying vec3 vV; void main(){ vT=t; vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.); vV=-mv.xyz; gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'uniform vec3 uColor; uniform float uOp; varying float vT; varying vec3 vN; varying vec3 vV; void main(){ float f=1.-abs(dot(normalize(vN),normalize(vV))); float dist=length(vV); float a=uOp*(0.08+1.6*pow(f,4.))*(0.3+0.7*vT)*smoothstep(2.0,7.0,dist); gl_FragColor=vec4(uColor,a); }',
    });
    const beam = new THREE.Mesh(g, mat); beam.frustumCulled = false; beam.renderOrder = 3; root.add(beam); W.beam = beam;
    // por
    const N = 700, pp = new Float32Array(N * 3), seed = [];
    for (let i = 0; i < N; i++) { const t = Math.random(), u = Math.random() * 2 - 1, v = Math.random() * 2 - 1; seed.push(t, u, v); const x = A.x + (u * 6) * t, y = A.y + (1.3 - A.y) * t + v * 2.55 * t, z = A.z + (-25.85 - A.z) * t; pp.set([x, y, z], i * 3); }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
    const dustMat = new THREE.PointsMaterial({ map: T.glow, size: 0.03, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffffff });
    const dust = new THREE.Points(pg, dustMat); dust.frustumCulled = false; root.add(dust);
    W.dust = { pts: dust, seed, N, A };
  }

  /* ===== MARKEREK ===== */
  function marker(color) {
    const g = new THREE.Group();
    const d = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), emissive(color, 4)); d.scale.set(0.8, 1.2, 0.8); g.add(d);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.8 })); s.scale.setScalar(0.9); g.add(s);
    g.visible = false; root.add(g); return g;
  }
  W.markers = { seller: marker(0x4fd6ff), checker: marker(0x6aff9a), seat: marker(0x6aff9a), quiz: marker(0xffcf5a), popcorn: marker(0xff9a3a) };
  W.markers.seller.position.set(-8.15, 2.25, -1); W.markers.checker.position.set(1.9, 2.25, -4.3); W.markers.quiz.position.set(6.1, 1.9, 4.4); W.markers.popcorn.position.set(8.45, 2.25, -2.6);
  W.showSeat = (k, n) => { const p = seatPos(k, n); W.markers.seat.position.set(p.x, p.y + 1.75, p.z); W.markers.seat.visible = true; };

  /* ===== ÁLLAPOT / FRISSÍTÉS ===== */
  W.dim = 0; W.dimTarget = 0; W.beamLevel = 0; W.filmActive = false;
  W.setFilm = (on) => { W.filmActive = on; W.dimTarget = on ? 1 : 0; };
  const tmp = new THREE.Vector3();
  W.update = (dt, time, cam) => {
    // fények tompítása
    W.dim += (W.dimTarget - W.dim) * Math.min(1, dt * 0.9);
    const hallK = 1 - W.dim * 0.9;
    for (const o of W.lights.hall) { if (o.isLight) o.intensity = o.userData.base * hallK; else o.material.emissiveIntensity = o.userData.base * hallK; }
    scene.environmentIntensity = 0.18 - 0.13 * W.dim; W.lights.hemi.intensity = 0.1 - 0.09 * W.dim;
    // vászon fénye
    const a = film.avg;
    W.rect.color.copy(a); W.rect.intensity = W.dim * (film.mode === 'film' ? 14 : 0.6);
    W.beam.material.uniforms.uColor.value.copy(a).lerp(new THREE.Color(1, 1, 1), 0.5);
    const bl = W.dim > 0.5 ? (film.mode === 'film' || film.mode === 'ads' ? 1 : 0.3) : 0;
    W.beamLevel += (bl - W.beamLevel) * Math.min(1, dt * 2);
    W.beam.material.uniforms.uOp.value = W.beamLevel * 0.06;
    W.dust.pts.material.opacity = W.beamLevel * 0.45; W.dust.pts.material.color.copy(a).lerp(new THREE.Color(1, 1, 1), 0.55);
    W.projWin.material.color.setRGB(0.02 + a.r * W.beamLevel * 6, 0.02 + a.g * W.beamLevel * 6, 0.02 + a.b * W.beamLevel * 6);
    // por mozgás
    if (W.beamLevel > 0.02) {
      const { pts, seed, N, A } = W.dust; const p = pts.geometry.attributes.position;
      for (let i = 0; i < N; i++) {
        let t = seed[i * 3], u = seed[i * 3 + 1], v = seed[i * 3 + 2];
        v += Math.sin(time * 0.3 + i) * 0.0006; u += Math.cos(time * 0.2 + i * 1.3) * 0.0006; seed[i * 3 + 1] = u; seed[i * 3 + 2] = v;
        p.setXYZ(i, A.x + u * 6 * t + Math.sin(time * 0.4 + i) * 0.05, A.y + (1.3 - A.y) * t + v * 2.55 * t + Math.cos(time * 0.5 + i * 0.7) * 0.05, A.z + (-25.85 - A.z) * t);
      }
      p.needsUpdate = true;
    }
    // ajtó
    const d = W.door; d.open += (d.target - d.open) * Math.min(1, dt * 1.6);
    for (const p of d.panels) p.g.position.x = p.s * (0.65 + d.open * 1.25);
    // markerek
    for (const k in W.markers) { const m = W.markers[k]; if (m.visible) { m.children[0].rotation.y = time * 2; m.position.y += Math.sin(time * 3) * 0.0015; } }
    // NPC-k
    for (const n of W.npcs) {
      n.phase += dt; const { head, arms, torso } = n.g.userData;
      torso.scale.y = 1 + Math.sin(n.phase * 1.8) * 0.012;
      tmp.set(cam.x - n.g.position.x, 0, cam.z - n.g.position.z); const dist = tmp.length();
      let want = n.baseYaw;
      if (dist < 6 && n.look !== 0.2) { let ang = Math.atan2(tmp.x, tmp.z) - n.baseYaw; ang = Math.atan2(Math.sin(ang), Math.cos(ang)); want = n.baseYaw + THREE.MathUtils.clamp(ang, -1.0, 1.0); }
      let cur = n.g.rotation.y; let diff = Math.atan2(Math.sin(want - cur), Math.cos(want - cur)); n.g.rotation.y = cur + diff * Math.min(1, dt * 3);
      arms[0].rotation.x = Math.sin(n.phase * 1.3) * 0.05; arms[1].rotation.x = Math.sin(n.phase * 1.3 + 2) * 0.05;
      head.rotation.y = Math.sin(n.phase * 0.7) * 0.15;
    }
    // neon pislákolás
    if (W.neonMain) { const f = Math.sin(time * 1.2) > 0.985 ? 0.6 : 1; W.neonMain.material.opacity = f; W.lights.neon.intensity = W.lights.neon.userData.base * f; }
    W.lights.popcorn.intensity = W.lights.popcorn.userData.base * (1 + Math.sin(time * 5) * 0.08);
  };
  // fényerő-kalibráció (fizikai egységekhez igazítva)
  W.lights.neon.userData.base = W.lights.neon.intensity; W.lights.popcorn.userData.base = W.lights.popcorn.intensity;
  const LK = 0.22;
  scene.traverse((o) => { if (o.isLight && !o.isRectAreaLight && !o.isHemisphereLight) { o.intensity *= LK; if (o.userData.base) o.userData.base *= LK; } });
  W.lights.hemi.intensity = 0.1;
  return W;
}
