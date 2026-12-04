import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildTextures } from './textures.js';
import { FILMS, FilmPlayer } from './films.js';
import { buildWorld, floorY, seatPos, seatEye, standPos, rowLetter } from './world.js';
import { Sound } from './audio.js';
import { createTouch } from './touch.js';

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
const TOUCH = window.matchMedia?.('(pointer: coarse)').matches || params.has('touch');
const LOW = params.get('q') === 'low' || (TOUCH && params.get('q') !== 'high');
if (TOUCH) document.body.classList.add('touch');
const fmt = (n) => n.toLocaleString('hu-HU').replace(/ /g, ' ') + ' Ft';

/* ---------- renderer ---------- */
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', canvas: $('#c') });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, LOW ? (TOUCH ? 1.5 : 1) : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.9;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x05060a);
const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.05, 120); scene.add(camera);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.18;

const GradeShader = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, fade: { value: 0 }, grain: { value: 0.012 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float time; uniform float fade; uniform float grain; varying vec2 vUv;
  float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+time)*43758.5453); }
  void main(){
    vec2 d = vUv-0.5; float r2 = dot(d,d);
    vec2 o = d*r2*0.005;
    vec3 c = vec3(texture2D(tDiffuse,vUv+o).r, texture2D(tDiffuse,vUv).g, texture2D(tDiffuse,vUv-o).b);
    c *= 1.0 - smoothstep(0.1,0.62,r2)*0.55;
    c += (h(vUv*vec2(1920.,1080.))-0.5)*grain;
    c *= 1.0 - fade;
    gl_FragColor = vec4(c,1.);
  }`,
};
const size = new THREE.Vector2(); renderer.getDrawingBufferSize(size);
const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: LOW ? 0 : 4 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.3, 0.7, 0.95);
if (!LOW) composer.addPass(bloom);
const grade = new ShaderPass(GradeShader); composer.addPass(grade);
composer.addPass(new OutputPass());
addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
});

/* ---------- tartalom ---------- */
const film = new FilmPlayer();
const T = buildTextures(FILMS);
const world = buildWorld(scene, T, film);
const sound = new Sound();

/* ---------- állapot ---------- */
const S = { stage: 'idle', money: 5000, ticket: null, popcorn: false, seated: false, modal: false, started: false, paused: false, score: null, musicOn: false, ff: false };
const player = { pos: new THREE.Vector3(0, 0, 5.4), feetY: 0, yaw: 0, pitch: 0, vel: new THREE.Vector3(), bob: 0, stepAcc: 0, R: 0.24 };
const keys = {};
let tween = null;
let seatPose = null;

/* ---------- popcorn vödör (kézben) ---------- */
const bucket = new THREE.Group();
{
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d');
  for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#fff' : '#d0182c'; x.fillRect(i * 16, 0, 16, 128); }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = THREE.RepeatWrapping;
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.07, 0.2, 20, 1, true), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.5, side: THREE.DoubleSide }));
  bucket.add(cup);
  const kc = new THREE.MeshStandardMaterial({ color: 0xfff0c0, roughness: 0.85 });
  for (let i = 0; i < 26; i++) { const k = new THREE.Mesh(new THREE.IcosahedronGeometry(0.03 + Math.random() * 0.015, 0), kc); k.position.set((Math.random() - 0.5) * 0.14, 0.08 + Math.random() * 0.05, (Math.random() - 0.5) * 0.14); k.rotation.set(Math.random() * 6, Math.random() * 6, 0); bucket.add(k); }
  bucket.position.set(0.26, -0.26, -0.5); bucket.rotation.set(0.25, 0.4, -0.1); bucket.visible = false; camera.add(bucket);
}

/* ---------- UI ---------- */
const ui = {
  obj: $('#obj'), money: $('#money'), prompt: $('#prompt'), subs: $('#subs'), toast: $('#toast'), modal: $('#modal'), ticket: $('#ticketchip'),
};
let toastT = 0;
function toast(msg, ms = 3200) { ui.toast.textContent = msg; ui.toast.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => ui.toast.classList.remove('on'), ms); }
function setObjective() {
  const t = S.ticket;
  const txt = {
    idle: 'Vegyél jegyet a pénztárnál <em>(bal oldal)</em>.',
    ticket: 'Mutasd meg a jegyed a jegyellenőrnek a terem bejáratánál.',
    checked: t ? `Keresd meg a helyed: <b>${rowLetter(t.k)} sor, ${t.n}. szék</b>. A sorok között a lépcsőn, a zöld jelzésig haladj.` : '',
    seated: 'Dőlj hátra – mindjárt kezdődik a film.',
    watching: 'Figyelj jól: a film után kvíz lesz!',
    watched: 'Vége a filmnek. Állj fel <b>[E]</b>, majd töltsd ki a kvízt a lobbiban a visszajelző pultnál.',
    quiz: 'Töltsd ki a kvízt a visszajelző pultnál <em>(jobb elöl)</em>.',
    done: 'Kész! Ha van kedved, vegyél jegyet egy másik filmre is.',
  }[S.stage];
  ui.obj.innerHTML = txt;
  ui.money.textContent = fmt(S.money);
  ui.ticket.style.display = t ? 'block' : 'none';
  if (t) ui.ticket.innerHTML = `🎟 <b>${t.film.title}</b><br>${rowLetter(t.k)} sor · ${t.n}. szék`;
  W.markers.seller.visible = S.stage === 'idle'; W.markers.checker.visible = S.stage === 'ticket';
  W.markers.seat.visible = S.stage === 'checked';
  W.markers.quiz.visible = S.stage === 'quiz';
  W.markers.popcorn.visible = false;
}
const W = world;

/* ---------- modálok ---------- */
function openModal(html) {
  S.modal = true; ui.modal.innerHTML = html; ui.modal.classList.add('on'); document.exitPointerLock?.(); sound.ui();
}
function closeModal() {
  S.modal = false; ui.modal.classList.remove('on'); ui.modal.innerHTML = '';
  lockPointer();
}
function lockPointer() { if (TOUCH) return; try { const r = renderer.domElement.requestPointerLock?.(); r?.catch?.(() => { }); } catch (e) { /* headless */ } }

function ticketModal() {
  const cards = FILMS.map((f, i) => `
    <div class="card"><img src="${T.filmPosterCanvases[i].toDataURL('image/jpeg', 0.85)}" alt="">
      <h3>${f.title}</h3><div class="g">${f.genre}</div><p>${f.blurb}</p>
      <button data-buy="${i}" ${S.money < f.price ? 'disabled' : ''}>Megveszem · ${fmt(f.price)}</button></div>`).join('');
  openModal(`<div class="panel wide"><h2>🎟 Jegypénztár</h2><div class="sub">Egyenleged: <b>${fmt(S.money)}</b> – a jegyed a következő vetítésre szól.</div>
    <div class="cards">${cards}</div><div class="row"><button class="ghost" id="mClose">Mégsem</button></div></div>`);
  ui.modal.querySelectorAll('[data-buy]').forEach((b) => b.onclick = () => buyTicket(+b.dataset.buy));
  $('#mClose').onclick = closeModal;
}
function buyTicket(i) {
  const f = FILMS[i]; if (S.money < f.price) return;
  S.money -= f.price;
  const k = 2 + Math.floor(Math.random() * 4), n = 3 + Math.floor(Math.random() * 8);
  S.ticket = { film: f, filmIdx: i, k, n };
  W.populate(k, n);
  sound.coin(); setTimeout(() => sound.printer(), 250);
  S.stage = 'ticket'; setObjective();
  const code = Math.floor(Math.random() * 9e6 + 1e6);
  openModal(`<div class="panel"><h2>Jegy kinyomtatva</h2>
    <div class="ticket"><div class="t1">PARADISZ MOZI</div><div class="t2">${f.title}</div>
    <div class="t3"><span><small>SOR</small>${rowLetter(k)}</span><span><small>SZÉK</small>${n}</span><span><small>ÁR</small>${fmt(f.price)}</span></div>
    <div class="t4">${code}</div></div>
    <div class="sub">Jegyed: <b>${rowLetter(k)} sor, ${n}. szék</b>. Mutasd meg a jegyellenőrnek a terem előtt (a hátsó falon, az ajtó mellett).</div>
    <div class="row"><button id="mOk">Rendben</button></div></div>`);
  $('#mOk').onclick = closeModal;
}

function quizModal() {
  const f = S.ticket.film; const qs = f.quiz.map((q) => {
    const idx = q.a.map((_, i) => i).sort(() => Math.random() - 0.5);
    return { q: q.q, a: idx.map((i) => q.a[i]), c: idx.indexOf(q.c) };
  });
  let i = 0, score = 0;
  const show = () => {
    const q = qs[i];
    openModalQuiet(`<div class="panel"><div class="sub">Kérdés <b>${i + 1} / ${qs.length}</b> · ${f.title}</div><h2>${q.q}</h2>
      <div class="opts">${q.a.map((a, j) => `<button class="opt" data-o="${j}">${'ABCD'[j]}) ${a}</button>`).join('')}</div><div class="row" id="qrow"></div></div>`);
    ui.modal.querySelectorAll('.opt').forEach((b) => b.onclick = () => {
      const j = +b.dataset.o; const ok = j === q.c; if (ok) score++;
      ui.modal.querySelectorAll('.opt').forEach((x) => { x.disabled = true; if (+x.dataset.o === q.c) x.classList.add('ok'); });
      if (!ok) b.classList.add('bad'); ok ? sound.good() : sound.bad();
      $('#qrow').innerHTML = `<button id="qNext">${i + 1 < qs.length ? 'Tovább ➜' : 'Eredmény ➜'}</button>`;
      $('#qNext').onclick = () => { i++; i < qs.length ? show() : finish(); };
    });
  };
  const finish = () => {
    S.stage = 'done'; S.score = score; setObjective();
    const pct = score / qs.length;
    const [title, text] = pct === 1 ? ['Tökéletes! 🏆', 'Mindenre emlékeztél – igazi filmrajongó vagy.'] : pct >= 0.6 ? ['Szép munka! 🎬', 'Jól figyeltél, pár részlet elkerülte a figyelmedet.'] : ['Talán aludtál egyet? 😴', 'A következő vetítésen jegyzetelj, vagy egyél kevesebb popcornt!'];
    if (S.money < 1500) { S.money += 4000; setObjective(); }
    openModalQuiet(`<div class="panel"><h2>${title}</h2><div class="big">${score} / ${qs.length}</div><div class="sub">${text}${S.money >= 4000 && score ? '' : ''}</div>
      <div class="row"><button id="again">Új film</button><button class="ghost" id="mClose2">Maradok a lobbiban</button></div></div>`);
    $('#again').onclick = () => { newRound(); closeModal(); };
    $('#mClose2').onclick = closeModal;
  };
  show();
}
function openModalQuiet(html) { S.modal = true; ui.modal.innerHTML = html; ui.modal.classList.add('on'); if (document.pointerLockElement) document.exitPointerLock(); }

function newRound() {
  S.ticket = null; S.stage = 'idle'; S.seated = false; film.stop(); S.musicOn = false;
  W.door.target = 0; W.doorCol.active = true; W.markers.seat.visible = false;
  W.populate(-1, -1); setObjective(); toast('Új kör: vegyél újabb jegyet!');
}

/* ---------- interakciók ---------- */
const V = new THREE.Vector3(), D = new THREE.Vector3();
const interacts = [
  {
    id: 'seller', pos: new THREE.Vector3(-6.1, 0, -1), r: 2.4,
    label: () => (S.stage === 'idle' ? 'Jegyvásárlás' : null), action: () => ticketModal(),
  },
  {
    id: 'checker', pos: new THREE.Vector3(1.7, 0, -3.5), r: 2.5,
    label: () => (S.stage === 'idle' ? 'Jegyellenőr' : S.stage === 'ticket' ? 'Jegy megmutatása' : null),
    action: () => {
      if (S.stage === 'idle') { toast('„Jegyet kérek, kedves vendég! A pénztár balra, a falnál van.”'); return; }
      sound.beep(1200, 0.08); setTimeout(() => sound.beep(1600, 0.12), 120);
      S.stage = 'checked'; W.openDoor(); sound.door(); W.showSeat(S.ticket.k, S.ticket.n); setObjective();
      toast(`„Rendben! ${rowLetter(S.ticket.k)} sor, ${S.ticket.n}. szék. Jó szórakozást!”`, 4500);
    },
  },
  {
    id: 'seat', get pos() { const t = S.ticket; return t ? standPos(t.k, t.n) : V.set(0, 0, 0); }, r: 1.1, noAngle: true,
    label: () => (S.stage === 'checked' ? 'Leülés' : null), action: () => sit(),
  },
  { id: 'stand', pos: new THREE.Vector3(), r: 99, noAngle: true, label: () => (S.stage === 'watched' ? 'Felállás' : null), action: () => standUp() },
  {
    id: 'quiz', pos: new THREE.Vector3(6.1, 0, 4.4), r: 2.3,
    label: () => (S.stage === 'quiz' ? 'Kvíz kitöltése' : S.stage === 'done' ? null : 'Visszajelző pult'),
    action: () => (S.stage === 'quiz' ? quizModal() : toast('A kérdőívet a film megtekintése után tudod kitölteni.')),
  },
  {
    id: 'pop', pos: new THREE.Vector3(6.6, 0, -2.6), r: 2.3,
    label: () => (S.popcorn ? null : 'Popcorn vásárlása (1 200 Ft)'),
    action: () => {
      if (S.money < 1200) { toast('Nincs elég pénzed popcornra.'); return; }
      S.money -= 1200; S.popcorn = true; bucket.visible = true; sound.coin(); setObjective(); toast('Egy nagy popcorn a tiéd! 🍿');
    },
  },
];
let current = null;
function updateInteract() {
  current = null; let best = 1e9;
  if (S.modal || S.paused || tween) { ui.prompt.classList.remove('on'); return; }
  camera.getWorldDirection(D);
  for (const it of interacts) {
    const lab = it.label(); if (!lab) continue;
    const p = it.pos; V.set(p.x - player.pos.x, 0, p.z - player.pos.z); const d = V.length();
    if (d > it.r) continue;
    if (!it.noAngle) { V.normalize(); const dot = V.x * D.x + V.z * D.z; const dl = Math.hypot(D.x, D.z) || 1; if (dot / dl < 0.35 && d > 1.2) continue; }
    if (d < best) { best = d; current = { it, lab }; }
  }
  if (current) { ui.prompt.innerHTML = `<kbd>E</kbd> ${current.lab}`; ui.prompt.classList.add('on'); } else ui.prompt.classList.remove('on');
}

/* ---------- ülés / felállás ---------- */
function eyePose() { return { eye: new THREE.Vector3(player.pos.x, player.feetY + 1.68, player.pos.z), yaw: player.yaw, pitch: player.pitch }; }
function sit() {
  const t = S.ticket; const from = eyePose();
  const to = { eye: seatEye(t.k, t.n), yaw: 0, pitch: 0.1 };
  seatPose = to; S.seated = true; S.stage = 'seated'; sound.seat(); setObjective(); W.markers.seat.visible = false;
  tween = { t: 0, dur: 1.4, from, to, done: () => { player.yaw = 0; player.pitch = 0.1; startShow(); } };
}
function startShow() {
  setTimeout(() => {
    W.setFilm(true); S.stage = 'watching'; setObjective(); S.musicOn = false;
    film.onSub = (s) => { ui.subs.innerHTML = s ? `<b>${s.who}:</b> ${s.text}` : ''; ui.subs.classList.toggle('on', !!s); };
    film.onEnd = () => { setTimeout(() => { W.setFilm(false); sound.setMusic('lobby'); S.stage = 'watched'; setObjective(); film.mode = 'end'; toast('Vége a filmnek!'); }, 3500); };
    setTimeout(() => { film.start(S.ticket.film); }, 2500);
  }, 1800);
}
function standUp() {
  const t = S.ticket; const sp = standPos(t.k, t.n);
  const from = { eye: seatEye(t.k, t.n), yaw: player.yaw, pitch: player.pitch };
  const to = { eye: new THREE.Vector3(sp.x, sp.y + 1.68, sp.z), yaw: t.n <= 6 ? -Math.PI / 2 : Math.PI / 2, pitch: 0 };
  film.stop(); ui.subs.classList.remove('on'); sound.seat();
  tween = { t: 0, dur: 1.2, from, to, done: () => { S.seated = false; player.pos.copy(sp); player.feetY = sp.y; player.yaw = to.yaw; player.pitch = 0; S.stage = 'quiz'; setObjective(); toast('Menj vissza a lobbiba, és töltsd ki a kvízt!', 4500); } };
}

/* ---------- bemenet ---------- */
addEventListener('keydown', (e) => {
  if (e.repeat && e.code === 'KeyE') return;
  keys[e.code] = true;
  if (e.code === 'KeyE' && S.started && !S.modal && !S.paused && current) { current.it.action(); }
  if (e.code === 'KeyM') { const m = sound.toggleMute(); toast(m ? 'Hang kikapcsolva' : 'Hang bekapcsolva', 1200); }
  if (e.code === 'KeyT' && S.ticket) toast(`Jegyed: ${S.ticket.film.title} – ${rowLetter(S.ticket.k)} sor, ${S.ticket.n}. szék`, 4000);
  if (e.code === 'KeyF') S.ff = true;
  if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup', (e) => { keys[e.code] = false; if (e.code === 'KeyF') S.ff = false; });
function lookBy(dx, dy) {
  if (S.modal || tween || !S.started) return;
  player.yaw -= dx; player.pitch -= dy;
  player.pitch = THREE.MathUtils.clamp(player.pitch, -1.45, 1.45);
  if (S.seated) { player.yaw = THREE.MathUtils.clamp(player.yaw, -1.0, 1.0); player.pitch = THREE.MathUtils.clamp(player.pitch, -0.55, 0.6); }
}
addEventListener('mousemove', (e) => {
  if (document.pointerLockElement !== renderer.domElement) return;
  lookBy(e.movementX * 0.0022, e.movementY * 0.0022);
});
document.addEventListener('pointerlockchange', () => {
  if (TOUCH) return;
  const locked = document.pointerLockElement === renderer.domElement;
  if (S.started && !locked && !S.modal) { S.paused = true; $('#pause').classList.add('on'); }
  if (locked) { S.paused = false; $('#pause').classList.remove('on'); }
});
$('#pause').addEventListener('click', () => { sound.init(); lockPointer(); S.paused = false; $('#pause').classList.remove('on'); });
function goFullscreen() {
  const d = document, el = d.documentElement;
  if (d.fullscreenElement || d.webkitFullscreenElement) { (d.exitFullscreen || d.webkitExitFullscreen)?.call(d); return; }
  try { const r = (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el); r?.then?.(() => screen.orientation?.lock?.('landscape').catch(() => { })).catch?.(() => { }); } catch (e) { /* nem támogatott */ }
}
function startGame() {
  if (TOUCH) goFullscreen();
  S.started = true; $('#start').classList.add('off'); sound.init(); lockPointer(); S.paused = false;
  setObjective(); toast('Üdv a Paradisz Moziban! Nézz körül, a pénztár a bal oldalon van.', 5000);
}
$('#startBtn').addEventListener('click', startGame);

/* ---------- érintős vezérlés ---------- */
const touch = TOUCH ? createTouch({
  canvas: renderer.domElement, onLook: lookBy,
  onInteract: () => { if (S.started && !S.modal && !S.paused && current) current.it.action(); },
  onTicket: () => { if (S.ticket) toast(`Jegyed: ${S.ticket.film.title} – ${rowLetter(S.ticket.k)} sor, ${S.ticket.n}. szék`, 4000); },
  onMute: () => { const m = sound.toggleMute(); toast(m ? 'Hang kikapcsolva' : 'Hang bekapcsolva', 1200); return m; },
  onFullscreen: goFullscreen,
}) : null;
if (TOUCH) ui.prompt.addEventListener('pointerdown', (e) => { e.preventDefault(); if (current && !S.modal) current.it.action(); });

/* ---------- mozgás és ütközés ---------- */
function resolve() {
  const r = player.R;
  for (const c of W.colliders) {
    if (!c.active) continue;
    const nx = Math.max(c.x0, Math.min(player.pos.x, c.x1)), nz = Math.max(c.z0, Math.min(player.pos.z, c.z1));
    const dx = player.pos.x - nx, dz = player.pos.z - nz, d2 = dx * dx + dz * dz;
    if (d2 < r * r) {
      if (d2 > 1e-9) { const d = Math.sqrt(d2), k = (r - d) / d; player.pos.x += dx * k; player.pos.z += dz * k; }
      else { const l = player.pos.x - c.x0, rr_ = c.x1 - player.pos.x, t = player.pos.z - c.z0, b = c.z1 - player.pos.z, m = Math.min(l, rr_, t, b);
        if (m === l) player.pos.x = c.x0 - r; else if (m === rr_) player.pos.x = c.x1 + r; else if (m === t) player.pos.z = c.z0 - r; else player.pos.z = c.z1 + r; }
    }
  }
}
function walk(dt) {
  let f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
  let s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  if (touch) { f -= touch.state.y; s += touch.state.x; }
  const mag = Math.min(1, Math.hypot(f, s));
  const sprint = keys.ShiftLeft || keys.ShiftRight || (touch && touch.sprint());
  const sp = sprint ? 4.6 : 2.8;
  const sy = Math.sin(player.yaw), cy = Math.cos(player.yaw);
  const tx = (-sy * f + cy * s), tz = (-cy * f - sy * s); const len = Math.hypot(tx, tz) || 1;
  const want = (f || s) && mag > 0.01 && !S.modal && !S.paused ? { x: (tx / len) * sp * mag, z: (tz / len) * sp * mag } : { x: 0, z: 0 };
  player.vel.x += (want.x - player.vel.x) * Math.min(1, dt * 10); player.vel.z += (want.z - player.vel.z) * Math.min(1, dt * 10);
  const ox = player.pos.x, oz = player.pos.z;
  player.pos.x += player.vel.x * dt; resolve(); player.pos.z += player.vel.z * dt; resolve();
  const moved = Math.hypot(player.pos.x - ox, player.pos.z - oz);
  const target = floorY(player.pos.x, player.pos.z);
  player.feetY += (target - player.feetY) * Math.min(1, dt * 16);
  player.bob += moved * 5.2; player.stepAcc += moved;
  if (player.stepAcc > 0.78) { player.stepAcc = 0; sound.step_(player.pos.z < -5.3 ? 'carpet' : (Math.hypot(player.pos.x, player.pos.z - 1.4) < 3 ? 'carpet' : 'tile')); }
  sound.setZone(player.pos.z < -5.2 ? 'hall' : 'lobby');
  const bobY = Math.sin(player.bob) * 0.028 * Math.min(1, moved / (dt * 3 + 1e-6));
  camera.position.set(player.pos.x, player.feetY + 1.68 + bobY, player.pos.z);
  camera.rotation.set(player.pitch, player.yaw, Math.sin(player.bob * 0.5) * 0.0025 * Math.min(1, moved * 40), 'YXZ');
}

/* ---------- fő hurok ---------- */
const clock = new THREE.Clock(); let time = 0; let crunchT = 6;
function frame() {
  requestAnimationFrame(frame);
  let dt = Math.min(clock.getDelta(), 0.05);
  if (S.paused) dt = 0;
  time += dt;
  if (tween) {
    tween.t += dt; const k = Math.min(1, tween.t / tween.dur), e = k * k * (3 - 2 * k);
    camera.position.lerpVectors(tween.from.eye, tween.to.eye, e);
    let dy = tween.to.yaw - tween.from.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    const yaw = tween.from.yaw + dy * e, pitch = tween.from.pitch + (tween.to.pitch - tween.from.pitch) * e;
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
    if (k >= 1) { const d = tween.done; tween = null; d(); }
  } else if (S.seated) {
    camera.position.copy(seatPose.eye); camera.position.y += Math.sin(time * 0.8) * 0.004;
    camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
  } else if (S.started) walk(dt);
  else { camera.position.set(Math.sin(time * 0.15) * 1.5, 1.9, 5.8); camera.rotation.set(-0.05, Math.sin(time * 0.15) * 0.2, 0, 'YXZ'); }

  const fovT = S.seated ? 56 : 72; if (Math.abs(camera.fov - fovT) > 0.05) { camera.fov += (fovT - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); }
  if (touch) { S.ff = touch.state.ff; touch.update({ started: S.started, modal: S.modal || S.paused, seated: S.seated, filming: film.mode === 'film', canInteract: !!current, hasTicket: !!S.ticket }); }
  const filmDt = dt * (S.ff && S.seated && film.mode === 'film' ? 5 : 1);
  film.update(filmDt);
  if (film.mode === 'film' && !S.musicOn) { S.musicOn = true; sound.setMusic(S.ticket.film.music); }
  if (S.seated && film.mode === 'film' && S.popcorn) { crunchT -= dt; if (crunchT < 0) { sound.crunch(); crunchT = 5 + Math.random() * 8; } }
  if (S.ticket && film.mode === 'film') { const k = (Math.sin(film.t * 0.6) * 0.5 + 0.5); if (S.ticket.film.music === 'drama' && Math.random() < dt * 0.04) sound.thunder(); }
  W.update(dt, time, camera.position);
  updateInteract();
  grade.uniforms.time.value = time % 100;
  grade.uniforms.fade.value = 0;
  composer.render();
}
setObjective();
frame();

/* ---------- fejlesztői/teszt API ---------- */
window.__g = {
  S, player, world, film, camera, scene, renderer, composer, sound, THREE, interacts,
  start() { S.started = true; $('#start').classList.add('off'); setObjective(); },
  tp(x, z, yaw = 0, pitch = 0) { player.pos.set(x, 0, z); player.feetY = floorY(x, z); player.yaw = yaw; player.pitch = pitch; player.vel.set(0, 0, 0); },
  setStage(s) { S.stage = s; setObjective(); },
  buy(i) { S.money = 9999; buyTicket(i); closeModal(); },
  act(id) { interacts.find((i) => i.id === id).action(); },
  skipTo(t) { film.t = t; },
};
