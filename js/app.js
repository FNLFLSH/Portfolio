import * as THREE from 'three';
import { Room } from './room.js';
import { SLIDES, LINKS, STATIONS, TOUR } from './slides.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const wait = ms => new Promise(r => setTimeout(r, ms));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

window.__S = null;
const S = { visited: new Set(), mode: 'loading', station: null, idx: 0, step: 0, max: 0, busy: false, side: null, vaultSeen: false, tourPos: -1, menuSel: 0 };
window.__S = S;
const gl = $('#gl'), menu = $('#menu'), curtains = $('#curtains'), stage = $('#stage'), slidebox = $('#slidebox');
const sidewin = $('#sidewin'), sideBody = $('#side-body'), hud = $('#hud'), labels = $('#labels'), roomHud = $('#room-hud');
let room = null, roomOK = false;

// ───────────── layout ─────────────
function fit() {
  const W = innerWidth, H = innerHeight;
  const s = Math.min(W * .9 / 1280, H * .82 / 800);
  const s2 = Math.min(W * .43 / 1280, H * .72 / 800);
  const gap = W * .02;
  const r = document.documentElement.style;
  r.setProperty('--s', s); r.setProperty('--s2', s2);
  r.setProperty('--shift', (1280 * s2 / 2 + gap) + 'px');
  r.setProperty('--sx', gap + 'px');
  r.setProperty('--sw', Math.min(W * .45 - gap, 1100) + 'px');
  r.setProperty('--sh', Math.max(800 * s2, H * .72) + 'px');
  // phone window (mobile view of the site): slide + phone centered as a pair
  const ph = H * .8, pw = ph * 390 / 844, pg = W * .025;
  const s2p = Math.min((W - pw - pg - W * .08) / 1280, H * .78 / 800);
  const start = (W - (1280 * s2p + pg + pw)) / 2;
  r.setProperty('--s2p', s2p); r.setProperty('--swp', pw + 'px'); r.setProperty('--shp', ph + 'px');
  r.setProperty('--shiftp', (W / 2 - (start + 1280 * s2p / 2)) + 'px');
  r.setProperty('--sxp', (start + 1280 * s2p + pg - W / 2) + 'px');
  fitPhone();
  $('.board').style.setProperty('--s', Math.min(W / 1280, H / 800) * .97);
}
// render the site at a real phone width (390px) and scale it to the window
function fitPhone() {
  const f = document.querySelector('#stage.phone #side-body iframe'); if (!f) return;
  const b = f.parentElement, k = b.clientWidth / 390;
  Object.assign(f.style, { width: '390px', height: (b.clientHeight / k) + 'px', transform: `scale(${k})`, transformOrigin: '0 0' });
}
addEventListener('resize', fit); fit();

// ───────────── loading (game style) ─────────────
const tips = ['Stitching seams', 'Calibrating the IMU', 'Warming the wax', 'Slicing the AR frames', 'Mapping the venue', 'Charging the battery (carefully)', 'Unlocking the vault'];
let tipI = 0;
const tipTimer = setInterval(() => { $('#ltip').textContent = tips[tipI++ % tips.length] + '…'; }, 850);
let pTex = 0, pImg = 0;
const showPct = () => { const p = Math.round((pTex * .6 + pImg * .4) * 100); $('#lbar').style.width = p + '%'; $('#lpct').textContent = p + '%'; };

const manager = new THREE.LoadingManager();
let texDone;
const texReady = new Promise(r => (texDone = r));
manager.onProgress = (u, l, t) => { pTex = l / t; showPct(); };
manager.onLoad = () => { pTex = 1; showPct(); texDone(); };
manager.onError = u => console.warn('Could not load', u);

const allImgs = [...new Set(Object.values(SLIDES).map(s => s.html).join('').match(/assets\/[\w.-]+\.(?:jpg|png)/g))];
const imgReady = Promise.all(allImgs.map(src => new Promise(res => { const i = new Image(); i.onload = i.onerror = () => { pImg += 1 / allImgs.length; showPct(); res(); }; i.src = src; })));
const fontsReady = Promise.race([
  Promise.all(['190px Anton', '700 150px UnifrakturCook', '400 40px "Pirata One"', 'italic 600 24px "Cormorant Garamond"', '500 14px Inter'].map(f => document.fonts.load(f))),
  wait(3500),
]);

fontsReady.then(() => {
  try { room = new Room(gl, manager); room.init(); roomOK = true; buildLabels(); }
  catch (e) { console.error(e); texDone(); $('#ltip').textContent = '3D unavailable on this device'; }
});
Promise.all([fontsReady, imgReady, texReady.then(() => wait(200)), wait(2300)]).then(() => {
  clearInterval(tipTimer);
  pTex = pImg = 1; showPct();
  $('#ltip').textContent = 'Ready';
  setTimeout(() => {
    $('#loader').classList.add('hide'); $('#menu-nav').classList.remove('hide');
    S.mode = 'menu';
    // deep link for rehearsal: ?goto=atelier&slide=3&open=beyondrepair
    const q = new URLSearchParams(location.search), go = q.get('goto');
    if (go && (go === 'room' || STATIONS[go])) {
      startRoom(go === 'room' ? null : go).then(async () => {
        if (go === 'room') return;
        while (S.mode !== 'slide') await wait(100);
        const n = +(q.get('slide') || 0); if (n) showSlide(n, 'fwd', true);
        if (q.get('open')) setTimeout(() => openSide(q.get('open')), 600);
      });
    }
  }, 450);
});

// embers behind the cover
(function embers() {
  const c = $('#embers'), x = c.getContext('2d'); let W, H; const P = [];
  const size = () => { W = c.width = innerWidth; H = c.height = innerHeight; }; size(); addEventListener('resize', size);
  for (let i = 0; i < 70; i++) P.push({ x: Math.random(), y: Math.random(), v: .0004 + Math.random() * .0012, r: .6 + Math.random() * 2.2, w: Math.random() * 6, a: .2 + Math.random() * .6 });
  (function tick() {
    requestAnimationFrame(tick);
    if (menu.classList.contains('gone')) return;
    x.clearRect(0, 0, W, H); x.globalCompositeOperation = 'lighter';
    for (const p of P) {
      p.y -= p.v; p.w += .01; if (p.y < -.05) { p.y = 1.05; p.x = Math.random(); }
      const px = (p.x + Math.sin(p.w) * .01) * W, py = p.y * H;
      const g = x.createRadialGradient(px, py, 0, px, py, p.r * 4);
      g.addColorStop(0, `rgba(255,90,70,${p.a})`); g.addColorStop(1, 'rgba(255,40,40,0)');
      x.fillStyle = g; x.beginPath(); x.arc(px, py, p.r * 4, 0, 7); x.fill();
    }
  })();
})();

// ───────────── menu ─────────────
const navBtns = $$('#menu-nav button');
navBtns.forEach((b, i) => {
  b.addEventListener('mouseenter', () => selMenu(i));
  b.addEventListener('click', () => menuGo(b.dataset.go));
});
function selMenu(i) { S.menuSel = (i + navBtns.length) % navBtns.length; navBtns.forEach((b, k) => b.classList.toggle('sel', k === S.menuSel)); }
function menuGo(go) {
  if (S.mode !== 'menu' || S.busy) return;
  if (go === 'help') return toggleHelp(true);
  // "View as slides": run every station back to back, straight through all the slides
  S.linear = go === 'slides';
  if (S.linear) return startSlides();
  startRoom(go === 'enter' ? null : go);
}
$('#cover-img').addEventListener('click', e => openLightbox(e.target, $('#menu')));

// slides only: no 3D room, just the slides on a plain background
async function startSlides() {
  S.busy = true;
  curtains.classList.add('fast', 'closed'); await wait(520);
  menu.classList.add('gone'); document.body.classList.add('flat');
  curtains.classList.remove('fast');
  await wait(120); curtains.classList.remove('closed');
  S.busy = false; enterStation(TOUR[0]);
}
async function startRoom(target) {
  S.busy = true;
  curtains.classList.add('fast', 'closed');
  await wait(520);
  menu.classList.add('gone');
  curtains.classList.remove('fast');
  if (roomOK) { room.camPos.copy(room.POSES.start.pos); room.camLook.copy(room.POSES.start.look); room.setMode('fly'); }
  await wait(120);
  curtains.classList.remove('closed');
  if (roomOK) await room.enter(); else await wait(800);
  S.mode = 'room'; S.busy = false;
  if (roomOK) room.setMode('room');
  if (target) enterStation(target); else showRoomHud(true);
}
async function backToMenu() {
  S.busy = true; showRoomHud(false);
  curtains.classList.add('fast', 'closed'); await wait(520);
  menu.classList.remove('gone'); curtains.classList.remove('fast');
  S.linear = false; document.body.classList.remove('flat');
  if (roomOK) room.setMode('menu');
  await wait(100); curtains.classList.remove('closed');
  S.mode = 'menu'; S.busy = false;
}

// ───────────── room ─────────────
function buildLabels() {
  for (const [k, st] of Object.entries(STATIONS)) {
    const d = document.createElement('div'); d.className = 'lbl' + (k === 'next' ? ' below' : ''); d.dataset.k = k;
    d.innerHTML = `<b>${st.name}</b><span>${st.sub}</span>`;
    d.addEventListener('click', () => { if (S.mode === 'room' && !S.busy) enterStation(k); });
    d.addEventListener('mouseenter', () => { if (S.mode === 'room') room.setHover(k); });
    d.addEventListener('mouseleave', () => { if (S.mode === 'room') room.setHover(null); });
    labels.appendChild(d);
  }
  (function tick() {
    requestAnimationFrame(tick);
    if (S.mode !== 'room') return;
    const nextUp = TOUR[S.tourPos + 1] || TOUR[0];
    for (const d of labels.children) {
      const p = room.labelPos(d.dataset.k);
      d.style.left = p.x + 'px'; d.style.top = p.y + 'px'; d.style.visibility = p.vis ? 'visible' : 'hidden';
      d.classList.toggle('on', room.hover === d.dataset.k);
      d.classList.toggle('next-up', d.dataset.k === nextUp && !S.visited.has(d.dataset.k));
      d.classList.toggle('visited', S.visited.has(d.dataset.k));
    }
  })();
}
function showRoomHud(on) { labels.classList.toggle('faded', !on); roomHud.classList.toggle('faded', !on); }

addEventListener('pointermove', e => {
  const nx = e.clientX / innerWidth * 2 - 1, ny = -(e.clientY / innerHeight * 2 - 1);
  if (roomOK) room.setPointer(nx, ny);
  if (S.mode === 'room' && !S.busy && roomOK && e.target === gl) {
    const k = room.pick(nx, ny); room.setHover(k); gl.style.cursor = k ? 'pointer' : 'default';
  }
  if (S.mode === 'slide') slidePointer(e, nx, ny);
  if (LB.zoomed) panLightbox(e);
});
gl.addEventListener('click', () => { if (S.mode === 'room' && !S.busy && room.hover) enterStation(room.hover); });

async function enterStation(key, { fromEnd = false, walk = false } = {}) {
  S.busy = true; S.mode = 'fly'; S.station = key; S.tourPos = TOUR.indexOf(key); S.visited.add(key);
  showRoomHud(false); gl.style.cursor = 'default';
  if (roomOK && !S.linear) {
    room.setHover(null); room.setMode('fly');
    await room.goStation(key, walk ? 1700 : 1500);
    if (key === 'vault') { const fast = S.vaultSeen; await room.openVault(fast); flash(); S.vaultSeen = true; await wait(fast ? 150 : 320); }
    room.setMode('slide');
  }
  gl.classList.add('dim'); stage.classList.add('live'); hud.classList.remove('faded');
  const list = STATIONS[key].slides;
  showSlide(fromEnd ? list.length - 1 : 0, 'arrive', fromEnd);
  S.mode = 'slide'; S.busy = false;
}
async function leaveStation(next = null, fromEnd = false) {
  S.busy = true; closeLightbox(true); closeSide();
  for (const o of $$('.sw', slidebox)) { o.className = 'sw depart'; setTimeout(() => o.remove(), 700); }
  hud.classList.add('faded'); gl.classList.remove('dim'); stage.classList.remove('live');
  if (roomOK && S.station === 'vault' && !S.linear) room.closeVault();
  await wait(380);
  if (next) { S.busy = false; return enterStation(next, { fromEnd, walk: true }); }
  if (S.linear) { S.station = null; S.busy = false; S.mode = 'room'; return backToMenu(); }
  S.mode = 'fly';
  if (roomOK) { room.setMode('fly'); await room.goHome(); room.setMode('room'); }
  S.mode = 'room'; S.station = null; S.busy = false; showRoomHud(true);
}
function flash() { const f = $('#flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }

// ───────────── slides ─────────────
function showSlide(i, how, revealAll = false) {
  const list = STATIONS[S.station].slides; S.idx = i;
  const id = list[i];
  closeSide();
  for (const o of $$('.sw', slidebox)) {
    if (o.dataset.dying) continue;
    o.dataset.dying = 1; o.className = 'sw ' + (how === 'back' ? 'out-b' : how === 'fwd' ? 'out-f' : 'depart');
    setTimeout(() => o.remove(), 750);
  }
  const w = document.createElement('div');
  w.className = 'sw ' + (how === 'back' ? 'in-b' : how === 'fwd' ? 'in-f' : 'arrive');
  w.innerHTML = SLIDES[id].html;
  slidebox.appendChild(w);
  w.addEventListener('animationend', e => { if (e.target === w && ['inF', 'inB', 'arrive'].includes(e.animationName)) w.className = 'sw'; });
  prepare(w, id);
  S.max = 0; S.step = 0;
  const all = $$('[data-s]', w);
  if (revealAll) { all.forEach(el => { el.style.transitionDelay = '0ms'; el.classList.add('on'); }); }
  else setTimeout(() => all.forEach(el => el.classList.add('on')), how === 'arrive' ? 650 : 450);
  updateHud();
}
const current = () => $$('.sw', slidebox).filter(e => !e.dataset.dying).pop();

function prepare(w, id) {
  // stagger elements that appear on the same click
  const groups = {};
  for (const el of $$('[data-s]', w)) { const k = +el.dataset.s; groups[k] = (groups[k] || 0) + 1; el.style.transitionDelay = ((k - 1) * 220 + (groups[k] - 1) * 80) + 'ms'; }
  // images → inspect, each with a visible "enlarge" badge
  const slideEl = $('.slide', w);
  for (const im of $$('img.z', w)) {
    im.addEventListener('click', e => { e.stopPropagation(); openLightbox(im, w); });
    let x = 0, y = 0, n = im;
    while (n && n !== slideEl) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    const b = document.createElement('span'); b.className = 'zbadge';
    b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M10 3a7 7 0 0 1 5.6 11.2l5.1 5.1-1.4 1.4-5.1-5.1A7 7 0 1 1 10 3Zm0 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm1 2v2h2v2h-2v2H9v-2H7V9h2V7h2Z"/></svg><em>Enlarge</em>';
    b.style.left = (x + im.offsetWidth - 10) + 'px'; b.style.top = (y + 10) + 'px';
    const step = im.closest('[data-s]'); if (step) b.dataset.s = step.dataset.s;
    im.addEventListener('mouseenter', () => b.classList.add('hot')); im.addEventListener('mouseleave', () => b.classList.remove('hot'));
    slideEl.appendChild(b);
  }
  // links → side window
  for (const a of $$('[data-open]', w)) a.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); openSide(a.dataset.open); });
  // wax seals: build the layered seal and stamp it down
  $$('.seal', w).forEach((s, k) => {
    const src = s.dataset.src;
    s.style.setProperty('--m', `url("${src}")`);
    s.innerHTML = `<i class="s-splash"></i><div class="seal-in"><i class="s-cast"></i><i class="s-contact"></i><img src="${src}" alt="Beyond Repair wax seal" draggable="false"><i class="s-shade"></i><i class="s-grain"></i><i class="s-sheen"></i><i class="s-spec"></i></div>`;
    setTimeout(() => {
      s.classList.add('stamped');
      setTimeout(() => { const sl = $('.slide', w); sl.classList.remove('thud'); void sl.offsetWidth; sl.classList.add('thud'); }, 360);
    }, 650 + k * 420);
  });
  // the vault: photos burst out and settle into the grid
  if (id === '02') {
    const grid = $('.vault-grid', w);
    $$('img', grid).forEach((im, i) => {
      const dx = (-380 - im.offsetLeft) + (Math.random() - .5) * 500;
      const dy = (240 - (Math.floor(i / 3) * 202)) + (Math.random() - .5) * 420;
      const r = (Math.random() - .5) * 160;
      im.animate([
        { transform: `translate(${dx}px,${dy}px) rotate(${r}deg) scale(.25)`, opacity: 0 },
        { offset: .15, opacity: 1 },
        { offset: .72, transform: `translate(${-dx * .04}px,${-dy * .04}px) rotate(${-r * .04}deg) scale(1.07)` },
        { transform: 'none', opacity: 1 },
      ], { duration: 1100 + i * 30, delay: 120 + i * 85, easing: 'cubic-bezier(.2,.75,.25,1)', fill: 'backwards' });
    });
  }
}
function setStep(n) {
  S.step = n;
  const w = current(); if (!w) return;
  for (const el of $$('[data-s]', w)) el.classList.toggle('on', +el.dataset.s <= n);
}
function updateHud() {
  const st = STATIONS[S.station]; const id = st.slides[S.idx];
  $('#hud-station').textContent = st.name;
  $('#hud-num').textContent = id;
  $('#hud-pips').innerHTML = S.max ? Array.from({ length: S.max + 1 }, (_, k) => `<i class="${k === S.step ? 'on' : ''}"></i>`).join('') : '';
  const last = S.step >= S.max && S.idx === st.slides.length - 1;
  $('#hud-hint').textContent = last ? (S.linear ? (TOUR[S.tourPos + 1] ? '→ next section' : '→ back to the menu') : '→ back to the room') : '→ to continue · click any image to inspect';
}

function next() {
  if (S.busy || $('#help:not(.hide)')) return;
  if (LB.open) return lbStep(1);
  if (S.mode === 'menu') return menuGo(navBtns[S.menuSel].dataset.go);
  if (S.mode === 'room') return enterStation(TOUR[S.tourPos + 1] || TOUR[0]);
  if (S.mode !== 'slide') return;
  if (S.step < S.max) { setStep(S.step + 1); return updateHud(); }
  const list = STATIONS[S.station].slides;
  if (S.idx < list.length - 1) return showSlide(S.idx + 1, 'fwd');
  if (S.linear && TOUR[S.tourPos + 1]) return leaveStation(TOUR[S.tourPos + 1]); // slides mode: straight on
  return leaveStation(); // section finished: back to the room, → then goes to the next stop
}
function prev() {
  if (S.busy || $('#help:not(.hide)')) return;
  if (LB.open) return lbStep(-1);
  if (S.mode === 'room') { if (S.tourPos > 0) enterStation(TOUR[S.tourPos - 1], { fromEnd: true }); return; }
  if (S.mode !== 'slide') return;
  if (S.step > 0) { setStep(S.step - 1); return updateHud(); }
  if (S.idx > 0) return showSlide(S.idx - 1, 'back', true);
  if (S.linear && S.tourPos > 0) return leaveStation(TOUR[S.tourPos - 1], true);
  return leaveStation();
}
function back() {
  if (!$('#help').classList.contains('hide')) return toggleHelp(false);
  if (LB.open) return closeLightbox();
  if (S.busy) return;
  if (S.side) return closeSide();
  if (S.mode === 'slide') return leaveStation();
  if (S.mode === 'room') return backToMenu();
}
$('#btn-next').onclick = next; $('#btn-prev').onclick = prev; $('#btn-room').onclick = () => { if (!S.busy) leaveStation(); };

addEventListener('keydown', e => {
  if (S.mode === 'loading') return;
  const k = e.key;
  if (S.mode === 'menu' && (k === 'ArrowDown' || k === 'ArrowUp')) { e.preventDefault(); return selMenu(S.menuSel + (k === 'ArrowDown' ? 1 : -1)); }
  if (k === 'ArrowRight' || k === 'PageDown' || (k === ' ' && S.mode !== 'menu')) { e.preventDefault(); next(); }
  else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); prev(); }
  else if (k === 'Enter') { e.preventDefault(); if (S.mode === 'menu') next(); else if (S.mode === 'room') next(); }
  else if (k === 'Escape') { e.preventDefault(); back(); }
});
// swipe on touch screens
let tx = null;
addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
addEventListener('touchend', e => {
  if (tx == null) return; const dx = e.changedTouches[0].clientX - tx; tx = null;
  if (Math.abs(dx) > 60 && !LB.zoomed && !e.target.closest('#sidewin')) dx < 0 ? next() : prev();
}, { passive: true });

// floating window follows the pointer a little; seals catch the light
function slidePointer(e, nx, ny) {
  const r = document.documentElement.style;
  r.setProperty('--ry', (nx * 2.2).toFixed(2) + 'deg'); r.setProperty('--rx', (ny * 1.6).toFixed(2) + 'deg');
  const w = current(); if (!w) return;
  for (const s of $$('.seal', w)) {
    const b = s.getBoundingClientRect(); const cx = b.left + b.width / 2, cy = b.top + b.height / 2;
    const dx = clamp((e.clientX - cx) / b.width, -2, 2), dy = clamp((e.clientY - cy) / b.height, -2, 2);
    s.style.setProperty('--lx', (50 + dx * 22) + '%'); s.style.setProperty('--ly', (50 + dy * 22) + '%');
    const near = Math.max(0, 1 - Math.hypot(dx, dy) / 2.2);
    s.style.setProperty('--ty', (dx * 14 * near).toFixed(1) + 'deg'); s.style.setProperty('--tx', (-dy * 14 * near).toFixed(1) + 'deg');
  }
}

// ───────────── side window ("side quest") ─────────────
const urlFor = L => L.type === 'github' ? (window.GH_CACHE?.[L.key]?.url || `https://github.com/${L.key.split('/').slice(0, 2).join('/')}`) : (L.url || '');
let sideTimers = [];
function openSide(key) {
  const L = LINKS[key]; if (!L) return;
  // no pass-through here (e.g. a static host): the store can't be embedded, so go straight to it
  if (L.type === 'site' && proxyKnown === false) { window.open(L.url, '_blank', 'noopener'); return; }
  if (S.side === key) { sidewin.animate([{ transform: getComputedStyle(sidewin).transform }, { transform: getComputedStyle(sidewin).transform + ' scale(1.02)' }, { transform: getComputedStyle(sidewin).transform }], 350); return; }
  const swapping = !!S.side; S.side = key;
  stage.classList.toggle('phone', !!L.phone);
  $('#side-ext').textContent = L.phone ? '↗' : 'Open in new tab ↗'; $('#side-close').textContent = L.phone ? '✕' : 'Close ✕';
  const render = () => {
    sideTimers.forEach(clearInterval); sideTimers = [];
    $('#side-title').textContent = L.title;
    const u = urlFor(L); $('#side-url').textContent = u.replace(/^https?:\/\//, '');
    const ext = $('#side-ext'); ext.href = u; ext.classList.toggle('hide', !u);
    sideBody.innerHTML = ''; RENDER[L.type](L, sideBody);
  };
  if (swapping) { sidewin.classList.add('swap'); setTimeout(() => { render(); sidewin.classList.remove('swap'); }, 280); }
  else render();
  stage.classList.add('split'); gl.classList.add('split'); if (roomOK) room.setSplit(true);
}
function closeSide() {
  if (!S.side) return; S.side = null;
  stage.classList.remove('split'); gl.classList.remove('split'); if (roomOK) room.setSplit(false);
  $$('video', sideBody).forEach(v => v.pause());
  sideTimers.forEach(clearInterval); sideTimers = [];
  setTimeout(() => { if (!S.side) { sideBody.innerHTML = ''; stage.classList.remove('phone'); } }, 800);
}
$('#side-close').onclick = closeSide; $('#side-dot').onclick = closeSide;

const ICON = {
  dir: '<svg viewBox="0 0 16 16"><path d="M1.75 1A1.75 1.75 0 0 0 0 2.75v10.5C0 14.216.784 15 1.75 15h12.5A1.75 1.75 0 0 0 16 13.25v-8.5A1.75 1.75 0 0 0 14.25 3H7.5a.25.25 0 0 1-.2-.1l-.9-1.2C6.07 1.26 5.55 1 5 1H1.75Z"/></svg>',
  file: '<svg viewBox="0 0 16 16"><path d="M2 1.75C2 .784 2.784 0 3.75 0h6.586c.464 0 .909.184 1.237.513l2.914 2.914c.329.328.513.773.513 1.237v9.586A1.75 1.75 0 0 1 13.25 16h-9.5A1.75 1.75 0 0 1 2 14.25Zm1.75-.25a.25.25 0 0 0-.25.25v12.5c0 .138.112.25.25.25h9.5a.25.25 0 0 0 .25-.25V6h-2.75A1.75 1.75 0 0 1 9 4.25V1.5Zm6.75.062V4.25c0 .138.112.25.25.25h2.688l-.011-.013-2.914-2.914-.013-.011Z"/></svg>',
  lock: '<svg viewBox="0 0 16 16"><path d="M4 4a4 4 0 0 1 8 0v2h.25c.966 0 1.75.784 1.75 1.75v5.5A1.75 1.75 0 0 1 12.25 15h-8.5A1.75 1.75 0 0 1 2 13.25v-5.5C2 6.784 2.784 6 3.75 6H4Zm8.25 3.5h-8.5a.25.25 0 0 0-.25.25v5.5c0 .138.112.25.25.25h8.5a.25.25 0 0 0 .25-.25v-5.5a.25.25 0 0 0-.25-.25ZM10.5 6V4a2.5 2.5 0 1 0-5 0v2Z"/></svg>',
};
const LANG = { JavaScript: '#f1e05a', TypeScript: '#3178c6', Python: '#3572A5', HTML: '#e34c26', CSS: '#563d7c', Shell: '#89e051', Swift: '#F05138', Java: '#b07219', 'C++': '#f34b7d', C: '#555555', Dockerfile: '#384d54', PLpgSQL: '#336790', Batchfile: '#C1F12E' };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

async function ghGet(key) {
  const c = window.GH_CACHE?.[key];
  if (c && !c.private) return c;
  const parts = key.split('/'), repo = parts.slice(0, 2).join('/'), path = parts.slice(2).join('/');
  try {
    const r = await fetch(`https://api.github.com/repos/${repo}`);
    if (!r.ok) return { private: true, repo };
    const m = await r.json(), H = { Accept: 'application/vnd.github.html' }, base = `https://api.github.com/repos/${repo}`;
    const out = { repo, url: m.html_url, description: m.description, stars: m.stargazers_count, updated: m.pushed_at, language: m.language };
    if (path) { out.html = await (await fetch(`${base}/contents/${path}`, { headers: H })).text(); out.title = path; out.url = `${m.html_url}/blob/${m.default_branch}/${path}`; }
    else {
      const [f, rd, lg] = await Promise.all([fetch(`${base}/contents`), fetch(`${base}/readme`, { headers: H }), fetch(`${base}/languages`)]);
      out.files = f.ok ? (await f.json()).map(x => ({ name: x.name, type: x.type })) : [];
      out.html = rd.ok ? await rd.text() : ''; out.languages = lg.ok ? await lg.json() : {};
    }
    return out;
  } catch { return { private: true, repo, offline: true }; }
}

// check once at startup whether the store pass-through is available (local serve.py or Vercel)
let proxyOK, proxyKnown = null;
const hasProxy = () => (proxyOK ??= fetch('br/__probe', { cache: 'no-store' }).then(r => r.headers.get('X-BR-Proxy') === '1').catch(() => false).then(ok => (proxyKnown = ok)));
hasProxy();
const RENDER = {
  // live site through the presentation's own server (falls back to a walkthrough if it isn't available)
  site(L, body) {
    body.innerHTML = '<div class="spin"></div>';
    hasProxy().then(ok => {
      if (S.side == null || LINKS[S.side] !== L) return;
      if (ok) { RENDER.iframe({ ...L, url: 'br' + L.path }, body); $('iframe', body).setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals'); if (L.phone) requestAnimationFrame(fitPhone); }
      else { closeSide(); window.open(L.url, '_blank', 'noopener'); }
    });
  },
  iframe(L, body) {
    body.innerHTML = `<div class="spin"></div><iframe src="${L.url}" allow="fullscreen; xr-spatial-tracking; accelerometer; gyroscope; clipboard-write" referrerpolicy="no-referrer-when-downgrade"></iframe>`;
    $('iframe', body).addEventListener('load', () => $('.spin', body)?.remove());
  },
  async github(L, body) {
    body.innerHTML = '<div class="spin"></div>';
    const d = await ghGet(L.key);
    if (S.side == null || LINKS[S.side] !== L) return;
    if (d.private) {
      body.innerHTML = `<div class="gh-private">${ICON.lock}<b style="font-size:18px">${esc(d.repo)}</b><span style="color:rgba(255,255,255,.6);max-width:360px">${d.offline ? 'Couldn’t reach GitHub right now.' : 'This version lives in a private repository.'}</span></div>`;
      return;
    }
    const [owner, name] = d.repo.split('/');
    const langs = Object.entries(d.languages || {}); const tot = langs.reduce((a, [, v]) => a + v, 0) || 1;
    const langBar = langs.length ? `<div class="gh-langbar">${langs.map(([l, v]) => `<span style="width:${v / tot * 100}%;background:${LANG[l] || '#8b949e'}"></span>`).join('')}</div>
      <div class="gh-langs">${langs.slice(0, 6).map(([l, v]) => `<span><i style="background:${LANG[l] || '#8b949e'}"></i>${esc(l)} ${(v / tot * 100).toFixed(1)}%</span>`).join('')}</div>` : '';
    const files = d.files?.length ? `<div class="gh-files">${[...d.files].sort((a, b) => (a.type === 'dir' ? 0 : 1) - (b.type === 'dir' ? 0 : 1) || a.name.localeCompare(b.name)).map(f => `<div class="${f.type}">${f.type === 'dir' ? ICON.dir : ICON.file}<span>${esc(f.name)}</span></div>`).join('')}</div>` : '';
    const when = d.updated ? new Date(d.updated).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '';
    body.innerHTML = `<div class="gh">
      <div class="gh-head">
        <div class="gh-name"><em>${esc(owner)} /</em> ${esc(d.title || name)}</div>
        ${d.description && !d.title ? `<div class="gh-desc">${esc(d.description)}</div>` : ''}
        <div class="gh-meta">${d.title ? `<span>${esc(owner)}/${esc(name)}</span>` : ''}${d.language ? `<span>${esc(d.language)}</span>` : ''}<span>★ ${d.stars ?? 0}</span>${when ? `<span>Updated ${when}</span>` : ''}</div>
        ${langBar}
      </div>
      ${files}
      <article class="gh-md">${d.html || '<p style="opacity:.6">No README.</p>'}</article>
    </div>`;
    for (const a of $$('.gh-md a[href]', body)) if (!a.getAttribute('href').startsWith('#')) { a.target = '_blank'; a.rel = 'noopener'; }
  },
  video(L, body) {
    let i = 0;
    body.innerHTML = `<div class="vid"><video playsinline controls preload="metadata"></video>
      <button class="navbtn l" aria-label="Previous video">‹</button><button class="navbtn r" aria-label="Next video">›</button>
      <div class="vcap"><div><b></b><div class="vn" style="font-size:11px;opacity:.6;margin-top:4px"></div></div><span class="pips"></span></div></div>`;
    const v = $('video', body);
    const set = k => {
      i = (k + L.items.length) % L.items.length;
      v.src = L.items[i].src; v.muted = false;
      v.play().catch(() => { v.muted = true; v.play().catch(() => {}); });
      $('.vcap b', body).textContent = L.items[i].caption;
      $('.vn', body).textContent = L.items.length > 1 ? `Video ${i + 1} of ${L.items.length}` : '';
      if ($('.pips', body)) $('.pips', body).innerHTML = L.items.map((_, k2) => `<i class="${k2 === i ? 'on' : ''}"></i>`).join('');
    };
    $('.navbtn.l', body).onclick = () => set(i - 1); $('.navbtn.r', body).onclick = () => set(i + 1);
    if (L.items.length < 2) { $$('.navbtn', body).forEach(b => b.remove()); $('.pips', body).remove(); v.loop = true; }
    else v.addEventListener('ended', () => set(i + 1));
    set(0);
  },
};

// ───────────── lightbox (inspect) ─────────────
const LB = { open: false, list: [], i: 0, src: null, zoomed: false };
const lb = $('#lightbox'), lbw = $('.lbw', lb), lbImg = $('img', lbw);
function rectOf(el) { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; }
function place(r) { Object.assign(lbw.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }); }
function targetRect(nw, nh) {
  const mw = innerWidth * .9, mh = innerHeight * .82, k = Math.min(mw / nw, mh / nh);
  const w = nw * k, h = nh * k; return { left: (innerWidth - w) / 2, top: (innerHeight - h) / 2 - 10, width: w, height: h };
}
function openLightbox(img, scope) {
  LB.list = $$('img.z, #cover-img', scope).filter(x => x.offsetParent && getComputedStyle(x.closest('[data-s]') || x).opacity !== '0');
  if (!LB.list.includes(img)) LB.list = [img];
  LB.i = LB.list.indexOf(img); LB.open = true; lb.classList.add('open');
  showLb(img, true);
}
function showLb(img, fromSource) {
  LB.src = img; setZoom(false);
  const full = img.dataset.full || img.currentSrc || img.src;
  lbImg.src = full;
  $('#lb-cap').textContent = 'nocap' in img.dataset ? '' : img.alt || '';
  $('#lb-n').textContent = LB.list.length > 1 ? `${LB.i + 1} / ${LB.list.length}` : '';
  $$('.navbtn', lb).forEach(b => b.style.display = LB.list.length > 1 ? '' : 'none');
  const go = () => {
    const nw = lbImg.naturalWidth || img.naturalWidth || 4, nh = lbImg.naturalHeight || img.naturalHeight || 3;
    if (fromSource) { lbw.style.transition = 'none'; place(rectOf(img)); void lbw.offsetWidth; lbw.style.transition = ''; }
    place(targetRect(nw, nh));
  };
  if (lbImg.complete && lbImg.naturalWidth) go(); else lbImg.onload = go;
}
function lbStep(d) { LB.i = (LB.i + d + LB.list.length) % LB.list.length; showLb(LB.list[LB.i], false); }
function closeLightbox(instant) {
  if (!LB.open) return; LB.open = false; setZoom(false);
  lb.classList.remove('open');
  if (!instant && LB.src && LB.src.offsetParent) place(rectOf(LB.src));
  setTimeout(() => { if (!LB.open) { lbw.style.width = '0px'; lbw.style.height = '0px'; lbImg.removeAttribute('src'); } }, instant ? 0 : 520);
}
function setZoom(on, e) { LB.zoomed = on; lbw.classList.toggle('zoomed', on); if (on && e) panLightbox(e); }
function panLightbox(e) { const r = lbw.getBoundingClientRect(); lbImg.style.transformOrigin = `${clamp((e.clientX - r.left) / r.width * 100, 0, 100)}% ${clamp((e.clientY - r.top) / r.height * 100, 0, 100)}%`; }
lbw.addEventListener('click', e => { e.stopPropagation(); setZoom(!LB.zoomed, e); });
lb.addEventListener('click', () => closeLightbox());
$('.navbtn.l', lb).addEventListener('click', e => { e.stopPropagation(); lbStep(-1); });
$('.navbtn.r', lb).addEventListener('click', e => { e.stopPropagation(); lbStep(1); });

// ───────────── Esc hint (always on screen) ─────────────
const escHint = $('#esc-hint');
setInterval(() => {
  const what = !$('#help').classList.contains('hide') ? 'Close controls'
    : LB.open ? 'Close image'
    : S.side ? 'Close window'
    : S.linear && S.mode === 'slide' ? 'Back to menu'
    : S.mode === 'slide' || (S.mode === 'fly' && S.station) ? 'Exit to the room'
    : S.mode === 'room' || S.mode === 'fly' ? 'Back to menu' : '';
  escHint.classList.toggle('faded', !what);
  if (what) escHint.lastElementChild.textContent = what;
}, 150);
escHint.addEventListener('click', back);

// ───────────── help ─────────────
function toggleHelp(on) { $('#help').classList.toggle('hide', !on); }
$('#btn-help').onclick = () => toggleHelp(true);
$('#help-close').onclick = () => toggleHelp(false);
$('#help').addEventListener('click', e => { if (e.target.id === 'help') toggleHelp(false); });
