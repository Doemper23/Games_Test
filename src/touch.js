/* Mobil vezérlés: lebegő joystick + nézelődés + controller-gombok */
export function createTouch({ canvas, onLook, onInteract, onTicket, onMute, onFullscreen }) {
  const root = document.createElement('div');
  root.id = 'touch'; root.className = 'hidden';
  root.innerHTML = `
    <div id="joyZone"><div id="joyBase"><div id="joyKnob"></div></div><div id="joyHint">mozgás</div></div>
    <div id="pad">
      <button id="btnE" aria-label="Interakció">E</button>
      <button id="btnRun" class="sm" aria-label="Futás">⚡</button>
      <button id="btnTicket" class="sm" aria-label="Jegy">🎟</button>
      <button id="btnMute" class="sm" aria-label="Hang">🔊</button>
      <button id="btnFF" class="sm" aria-label="Tekerés">⏩</button>
    </div>
    <button id="btnFS" aria-label="Teljes képernyő">⛶</button>`;
  document.body.appendChild(root);
  const $ = (s) => root.querySelector(s);
  const joyZone = $('#joyZone'), base = $('#joyBase'), knob = $('#joyKnob');
  const st = { x: 0, y: 0, run: false, ff: false, muted: false };
  const R = 56, DEAD = 0.12;

  /* --- joystick (lebegő: oda kerül, ahová először érintesz) --- */
  let jid = null, ox = 0, oy = 0;
  joyZone.addEventListener('pointerdown', (e) => {
    if (jid !== null) return; jid = e.pointerId; joyZone.setPointerCapture(jid);
    const r = joyZone.getBoundingClientRect(); ox = e.clientX; oy = e.clientY;
    base.style.left = ox - r.left + 'px'; base.style.top = oy - r.top + 'px'; base.classList.add('on'); knob.style.transform = 'translate(0,0)';
    e.preventDefault();
  });
  joyZone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== jid) return;
    let dx = e.clientX - ox, dy = e.clientY - oy; const d = Math.hypot(dx, dy);
    if (d > R) { dx *= R / d; dy *= R / d; }
    knob.style.transform = `translate(${dx}px,${dy}px)`;
    let x = dx / R, y = dy / R; const m = Math.hypot(x, y);
    if (m < DEAD) { x = y = 0; } else { const k = (m - DEAD) / (1 - DEAD) / m; x *= k; y *= k; }
    st.x = x; st.y = y; e.preventDefault();
  });
  const joyEnd = (e) => { if (e.pointerId !== jid) return; jid = null; st.x = st.y = 0; base.classList.remove('on'); };
  joyZone.addEventListener('pointerup', joyEnd); joyZone.addEventListener('pointercancel', joyEnd);

  /* --- nézelődés: ujjhúzás a képen --- */
  let lid = null, lx = 0, ly = 0;
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || lid !== null) return; lid = e.pointerId; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture(lid);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== lid) return; const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; onLook(dx * 0.0042, dy * 0.0042);
  });
  const lookEnd = (e) => { if (e.pointerId === lid) lid = null; };
  canvas.addEventListener('pointerup', lookEnd); canvas.addEventListener('pointercancel', lookEnd);

  /* --- gombok --- */
  const press = (el, down, up) => {
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); el.classList.add('down'); el.setPointerCapture(e.pointerId); down && down(); });
    const rel = (e) => { el.classList.remove('down'); up && up(); };
    el.addEventListener('pointerup', rel); el.addEventListener('pointercancel', rel);
  };
  press($('#btnE'), () => onInteract());
  press($('#btnRun'), () => { st.run = !st.run; $('#btnRun').classList.toggle('active', st.run); });
  press($('#btnTicket'), () => onTicket());
  press($('#btnMute'), () => { st.muted = onMute(); $('#btnMute').textContent = st.muted ? '🔇' : '🔊'; });
  press($('#btnFF'), () => { st.ff = true; }, () => { st.ff = false; });
  press($('#btnFS'), () => onFullscreen());
  root.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    state: st,
    sprint: () => st.run || Math.hypot(st.x, st.y) > 0.92,
    update({ started, modal, seated, filming, canInteract, hasTicket }) {
      root.classList.toggle('hidden', !started || modal);
      root.classList.toggle('seated', seated);
      $('#btnE').classList.toggle('ready', !!canInteract);
      $('#btnFF').style.display = seated && filming ? '' : 'none';
      $('#btnTicket').style.display = hasTicket ? '' : 'none';
      if (seated && (st.x || st.y)) { st.x = st.y = 0; }
    },
  };
}
