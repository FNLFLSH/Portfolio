import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MODELS, EXTRA_MODELS } from './config.js';

const A = 'assets/';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = t => 1 - Math.pow(1 - t, 3);
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);

// ── small canvas-texture helpers ─────────────────────────────
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function noise(ctx, w, h, amt, base) {
  const img = ctx.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - .5) * amt;
    d[i] = base[0] + n; d[i + 1] = base[1] + n; d[i + 2] = base[2] + n; d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}
function neonTex(text, font, color, w = 1024, h = 256) {
  return canvasTex(w, h, (c) => {
    c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.shadowColor = color; c.fillStyle = color;
    for (const b of [40, 22, 10]) { c.shadowBlur = b; c.fillText(text, w / 2, h / 2); }
    c.shadowBlur = 0; c.fillStyle = '#fff'; c.globalAlpha = .85; c.fillText(text, w / 2, h / 2);
  });
}
function roundedBoxGeo(w, h, d, r = .03, seg = 3) {
  const iw = w - 2 * r, ih = h - 2 * r, cr = Math.min(r, iw / 2, ih / 2) * .6;
  const s = new THREE.Shape(), x = -iw / 2, y = -ih / 2;
  s.moveTo(x + cr, y); s.lineTo(x + iw - cr, y); s.quadraticCurveTo(x + iw, y, x + iw, y + cr);
  s.lineTo(x + iw, y + ih - cr); s.quadraticCurveTo(x + iw, y + ih, x + iw - cr, y + ih);
  s.lineTo(x + cr, y + ih); s.quadraticCurveTo(x, y + ih, x, y + ih - cr);
  s.lineTo(x, y + cr); s.quadraticCurveTo(x, y, x + cr, y);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.001, d - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: seg, curveSegments: seg * 2 });
  g.center(); return g;
}

export class Room {
  constructor(canvas, manager) {
    this.canvas = canvas;
    this.manager = manager;
    this.tex = new THREE.TextureLoader(manager);
    this.anims = [];
    this.time = 0;
    this.pointer = new THREE.Vector2();
    this.look = new THREE.Vector2();          // smoothed mouse-look
    this.mode = 'menu';
    this.zoomOut = 0; this.zoomTarget = 0;
    this.hover = null;
    this.stations = {};
    this.vaultOpen = false;
    this.flurry = [];
    this.speed = +(new URLSearchParams(location.search).get('speed') || 1);
  }

  // ── setup ──────────────────────────────────────────────────
  init() {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    r.setSize(innerWidth, innerHeight, false);
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.3;

    const s = this.scene = new THREE.Scene();
    s.background = new THREE.Color(0x050506);
    s.fog = new THREE.Fog(0x050506, 10, 24);
    const pm = new THREE.PMREMGenerator(r);
    s.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
    s.environmentIntensity = .28;

    this.cam = new THREE.PerspectiveCamera(52, innerWidth / innerHeight, .03, 60);
    this.POSES = {
      start: { pos: V(0, 1.75, 10.5), look: V(0, 1.55, 0) },
      home:  { pos: V(0, 1.72, 5.4),  look: V(0, 1.45, -2) },
    };
    this.camPos = this.POSES.start.pos.clone();
    this.camLook = this.POSES.start.look.clone();
    this.cam.position.copy(this.camPos); this.cam.lookAt(this.camLook);

    this.composer = new EffectComposer(r);
    this.composer.addPass(new RenderPass(s, this.cam));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), .55, .55, .82);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    this.raycaster = new THREE.Raycaster();
    this.buildRoom();
    this.buildVault();
    this.buildAtelier();
    this.buildLab();
    this.buildDrone();
    this.buildContact();
    this.loadModels();

    addEventListener('resize', () => this.resize());
    this.clock = new THREE.Clock();
    const loop = () => { requestAnimationFrame(loop); this.update(Math.min(this.clock.getDelta(), .1)); };
    loop();
  }

  resize() {
    this.cam.aspect = innerWidth / innerHeight; this.cam.updateProjectionMatrix();
    this.renderer.setSize(innerWidth, innerHeight, false);
    this.composer.setSize(innerWidth, innerHeight);
  }

  // ── materials & primitives ─────────────────────────────────
  m(color, rough = .6, metal = 0, extra = {}) { return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra }); }
  glow(color, k = 3) { const c = new THREE.Color(color).multiplyScalar(k); return new THREE.MeshBasicMaterial({ color: c, toneMapped: false }); }
  img(file, opts = {}) {
    this.texCache ??= {};
    let t = this.texCache[file];
    if (!t) { t = this.texCache[file] = this.tex.load(A + file); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; }
    return opts.basic ? new THREE.MeshBasicMaterial({ map: t, transparent: !!opts.alpha, toneMapped: opts.toneMapped ?? true, color: opts.tint ?? 0xffffff, alphaTest: opts.alpha ? .02 : 0 })
      : new THREE.MeshStandardMaterial({ map: t, roughness: opts.rough ?? .85, transparent: !!opts.alpha, alphaTest: opts.alpha ? .02 : 0 });
  }
  mesh(geo, mat, parent, x = 0, y = 0, z = 0, shadow = true) {
    const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z);
    o.castShadow = shadow; o.receiveShadow = true; parent.add(o); return o;
  }
  box(p, w, h, d, mat, x, y, z) { return this.mesh(new THREE.BoxGeometry(w, h, d), mat, p, x, y, z); }
  cyl(p, rt, rb, h, mat, x, y, z, seg = 24) { return this.mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat, p, x, y, z); }
  plane(p, w, h, mat, x, y, z) { const o = this.mesh(new THREE.PlaneGeometry(w, h), mat, p, x, y, z); o.castShadow = false; return o; }
  spot(color, intensity, pos, target, angle = .6, pen = .6, shadow = true, dist = 12) {
    const l = new THREE.SpotLight(color, intensity, dist, angle, pen, 1.6);
    l.position.copy(pos); l.target.position.copy(target);
    if (shadow) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -.0004; l.shadow.normalBias = .02; }
    this.scene.add(l, l.target); return l;
  }
  wire(parent, pts, color, r = .004) {
    const curve = new THREE.CatmullRomCurve3(pts.map(p => V(...p)));
    return this.mesh(new THREE.TubeGeometry(curve, 40, r, 6), this.m(color, .5), parent);
  }
  station(key, groupPos, rotY, camOffset, lookY = .95) {
    const g = new THREE.Group(); g.position.copy(groupPos); g.rotation.y = rotY;
    const props = new THREE.Group(); g.add(props);
    this.scene.add(g);
    const fwd = V(Math.sin(rotY), 0, Math.cos(rotY));
    const pose = {
      pos: groupPos.clone().add(fwd.clone().multiplyScalar(camOffset[0])).add(V(0, camOffset[1], 0)),
      look: groupPos.clone().add(V(0, lookY, 0)),
    };
    const st = this.stations[key] = { key, group: g, props, pose, lights: [], anchor: groupPos.clone().add(V(0, 2.15, 0)) };
    return st;
  }
  hitbox(st, w, h, d, x = 0, y = h / 2, z = 0) {
    const hb = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    hb.position.set(x, y, z); hb.userData.station = st.key; st.group.add(hb); st.hit = hb;
  }

  // ── room shell ─────────────────────────────────────────────
  buildRoom() {
    const s = this.scene, W = 12, H = 4.4;
    // floor: polished dark concrete
    const floorT = canvasTex(1024, 1024, (c, w, h) => {
      noise(c, w, h, 22, [30, 30, 32]);
      c.globalAlpha = .18; c.strokeStyle = '#000'; c.lineWidth = 3;
      for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * w / 4, 0); c.lineTo(i * w / 4, h); c.stroke(); c.beginPath(); c.moveTo(0, i * h / 4); c.lineTo(w, i * h / 4); c.stroke(); }
      for (let i = 0; i < 40; i++) { c.globalAlpha = .05; c.fillStyle = Math.random() > .5 ? '#000' : '#555'; c.beginPath(); c.arc(rand(0, w), rand(0, h), rand(30, 140), 0, 7); c.fill(); }
    });
    floorT.wrapS = floorT.wrapT = THREE.RepeatWrapping; floorT.repeat.set(2, 2);
    const floor = this.plane(s, W, W, this.m(0xffffff, .38, .05, { map: floorT }), 0, 0, 0);
    floor.rotation.x = -Math.PI / 2;

    const wallT = canvasTex(512, 512, (c, w, h) => {
      noise(c, w, h, 10, [22, 22, 24]);
      c.globalAlpha = .5; c.fillStyle = '#0c0c0d';
      for (let i = 0; i < 8; i++) c.fillRect(i * w / 8, 0, 2, h);
    });
    wallT.wrapS = wallT.wrapT = THREE.RepeatWrapping; wallT.repeat.set(3, 1);
    const wallM = this.m(0xffffff, .92, 0, { map: wallT });

    // back wall with a round opening for the vault
    const bw = new THREE.Shape();
    bw.moveTo(-W / 2, 0); bw.lineTo(W / 2, 0); bw.lineTo(W / 2, H); bw.lineTo(-W / 2, H); bw.lineTo(-W / 2, 0);
    const hole = new THREE.Path(); hole.absarc(0, 1.75, 1.2, 0, Math.PI * 2, true); bw.holes.push(hole);
    const bwg = new THREE.ShapeGeometry(bw, 48);
    const uv = bwg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + 6) / 12, uv.getY(i) / H);
    this.mesh(bwg, wallM, s, 0, 0, -W / 2, false);
    const lw = this.plane(s, W, H, wallM, -W / 2, H / 2, 0); lw.rotation.y = Math.PI / 2;
    const rw = this.plane(s, W, H, wallM, W / 2, H / 2, 0); rw.rotation.y = -Math.PI / 2;
    const fw = this.plane(s, W, H, wallM, 0, H / 2, W / 2); fw.rotation.y = Math.PI;
    const ceil = this.plane(s, W, W, this.m(0x0b0b0c, 1), 0, H, 0); ceil.rotation.x = Math.PI / 2;
    // skirting
    const sk = this.m(0x070707, .4, .3);
    this.box(s, W, .12, .03, sk, 0, .06, -W / 2 + .02); this.box(s, .03, .12, W, sk, -W / 2 + .02, .06, 0); this.box(s, .03, .12, W, sk, W / 2 - .02, .06, 0);

    // ceiling light strips (bloom)
    for (const x of [-3.2, 3.2]) for (const z of [-3.5, 0, 3]) {
      const st = this.box(s, 1.6, .03, .06, this.glow(0xfff1dc, 1.6), x, H - .03, z); st.castShadow = false;
    }
    this.box(s, .06, .03, 7, this.glow(0xfff1dc, 1.4), 0, H - .03, 1).castShadow = false;

    // lights
    s.add(new THREE.HemisphereLight(0x8090a8, 0x140808, .9));
    this.fill = this.spot(0xbfc8d8, 22, V(0, 4.2, 7), V(0, 0, -2), .9, 1, false, 16);
    this.spot(0xffffff, 12, V(0, 4.3, 3.2), V(0, 0, 2.6), .55, 1, false, 8);

    // floor medallion under the drone: BR crest on a deep red disc
    const disc = this.mesh(new THREE.CircleGeometry(1.5, 64), this.m(0x2a0509, .75, .1), s, 0, .004, 2.6, false);
    disc.rotation.x = -Math.PI / 2;
    const ring = this.mesh(new THREE.RingGeometry(1.47, 1.5, 96), this.m(0x9a7a3a, .3, .9), s, 0, .006, 2.6, false);
    ring.rotation.x = -Math.PI / 2;
    const crest = this.plane(s, .9, 1.07, this.img('p12_beyond_repair_br_crest.png', { alpha: true, rough: .5 }), 0, .008, 2.6);
    crest.rotation.x = -Math.PI / 2; crest.material.opacity = .55;

    // gallery frames on the side walls
    const frame = (file, x, z, rotY, w, h) => {
      const g = new THREE.Group(); g.position.set(x, 1.85, z); g.rotation.y = rotY; s.add(g);
      this.box(g, w + .08, h + .08, .04, this.m(0x0d0d0d, .35, .4), 0, 0, 0);
      this.plane(g, w, h, this.img(file, { rough: .6 }), 0, 0, .022);
      this.box(g, w * .6, .02, .05, this.glow(0xfff0d0, 2), 0, h / 2 + .14, .06).castShadow = false;
    };
    // one warm wash per side wall lights the frames
    this.spot(0xffe7c4, 16, V(-3.6, 4.2, 2.4), V(-6, 1.8, 2.4), .75, .8, false, 7);
    this.spot(0xffe7c4, 16, V(3.6, 4.2, 2.4), V(6, 1.8, 2.4), .75, .8, false, 7);
    frame('p08_finished_br_low_sample_side_profile.jpg', -5.97, .6, Math.PI / 2, 1.1, .8);
    frame('p10_black_sample_front.jpg', -5.97, 2.4, Math.PI / 2, .75, 1);
    frame('p13_heist_collection_page_framed_film_and_night_photos.jpg', -5.97, 4.1, Math.PI / 2, .8, 1);
    frame('p04_finished_robot_driving_with_blue_lights.jpg', 5.97, .6, -Math.PI / 2, .6, 1.05);
    frame('p05_pop_spatial_studio_screenshot.jpg', 5.97, 2.4, -Math.PI / 2, 1.3, .8);
    frame('p14_spherical_tracking_drone_renders_clear_and_smoke_s.jpg', 5.97, 4.1, -Math.PI / 2, 1.2, .75);
  }

  // ── vault door (back wall) ─────────────────────────────────
  buildVault() {
    const st = this.station('vault', V(0, 0, -5.85), 0, [3.4, 1.7], 1.72);
    st.pose = { pos: V(0, 1.72, -2.3), look: V(0, 1.72, -6) };
    st.anchor = V(0, 3.45, -5.8);
    const g = st.props;
    const steelT = canvasTex(512, 512, (c, w, h) => {
      for (let x = 0; x < w; x++) { const v = 80 + ((x % 5) < 2 ? 12 : 0) + Math.random() * 14; c.fillStyle = `rgb(${v},${v + 3},${v + 6})`; c.fillRect(x, 0, 1, h); }
    });
    const steel = this.m(0xffffff, .32, .9, { map: steelT });
    const dark = this.m(0x2a2c2e, .35, .85);

    // frame plate with round opening
    const fs = new THREE.Shape(); fs.moveTo(-1.65, -1.65); fs.lineTo(1.65, -1.65); fs.lineTo(1.65, 1.65); fs.lineTo(-1.65, 1.65); fs.lineTo(-1.65, -1.65);
    const fh = new THREE.Path(); fh.absarc(0, 0, 1.2, 0, Math.PI * 2, true); fs.holes.push(fh);
    const fg = new THREE.ExtrudeGeometry(fs, { depth: .22, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 2, curveSegments: 64 });
    this.mesh(fg, steel, g, 0, 1.75, -.12);
    const ringFrame = this.mesh(new THREE.TorusGeometry(1.2, .07, 16, 96), dark, g, 0, 1.75, .13);
    // rivets
    for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) {
      const sx = i < 2 ? (i ? 1 : -1) * 1.5 : (j - 3) * .45, sy = i < 2 ? (j - 3) * .45 : (i === 2 ? 1 : -1) * 1.5;
      this.mesh(new THREE.SphereGeometry(.025, 10, 8), dark, g, sx, 1.75 + sy, .13);
    }
    // tunnel + glowing interior
    const tun = this.mesh(new THREE.CylinderGeometry(1.2, 1.2, 2, 48, 1, true), this.m(0x3a3c3f, .4, .8, { side: THREE.BackSide }), g, 0, 1.75, -1.1, false);
    tun.rotation.x = Math.PI / 2;
    this.vaultGlow = this.plane(g, 2.6, 2.6, new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd98a), toneMapped: false }), 0, 1.75, -2.05);
    this.vaultGlow.material.color.setScalar(0);
    this.vaultLight = new THREE.PointLight(0xffd59a, 0, 9, 1.4); this.vaultLight.position.set(0, 1.75, -.6); g.add(this.vaultLight);
    // warm the texture cache for the photo burst
    ['p02_shoe_material_samples.jpg', 'p02_tank_wax_spec.jpg', 'p02_shoe_pattern_pieces.jpg', 'p02_early_robot_shell.jpg', 'p02_website_3d_characters.jpg'].forEach(f => this.img(f));
    // shelves inside (seen when open)
    for (let i = 0; i < 3; i++) this.box(g, 2, .03, .5, dark, 0, .9 + i * .55, -1.75);

    // the door, hinged on the left
    const hinge = this.vaultHinge = new THREE.Group(); hinge.position.set(-1.16, 1.75, .1); g.add(hinge);
    const door = this.vaultDoor = new THREE.Group(); door.position.set(1.16, 0, 0); hinge.add(door);
    const dbody = this.cyl(door, 1.13, 1.13, .3, steel, 0, 0, 0, 96); dbody.rotation.x = Math.PI / 2;
    for (const [r, t] of [[1.0, .03], [.72, .022], [.5, .018]]) this.mesh(new THREE.TorusGeometry(r, t, 12, 96), dark, door, 0, 0, .155);
    // locking bolts
    this.vaultBolts = [];
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      const b = this.cyl(door, .05, .05, .32, this.m(0xc9ccd0, .2, 1), 0, 0, 0, 16);
      b.rotation.z = a + Math.PI / 2; b.userData.a = a;
      b.position.set(Math.cos(a) * 1.18, Math.sin(a) * 1.18, 0);
      this.vaultBolts.push(b);
    }
    // hinge barrels
    for (const y of [-.7, .7]) this.cyl(hinge, .08, .08, .45, dark, 0, y, .05);
    // handle wheel
    const wheel = this.vaultWheel = new THREE.Group(); wheel.position.z = .26; door.add(wheel);
    this.mesh(new THREE.TorusGeometry(.42, .03, 12, 64), this.m(0xd0d3d6, .2, 1), wheel);
    for (let i = 0; i < 3; i++) { const sp = this.cyl(wheel, .018, .018, .84, this.m(0xd0d3d6, .2, 1), 0, 0, 0, 10); sp.rotation.z = i * Math.PI / 3; }
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; const k = this.mesh(new THREE.SphereGeometry(.045, 12, 10), this.m(0xd0d3d6, .2, 1), wheel, Math.cos(a) * .44, Math.sin(a) * .44, 0); }
    const hub = this.cyl(door, .13, .15, .12, dark, 0, 0, .21); hub.rotation.x = Math.PI / 2;
    // combination dial
    const dialT = canvasTex(256, 256, (c, w) => {
      c.fillStyle = '#1b1c1d'; c.beginPath(); c.arc(128, 128, 128, 0, 7); c.fill();
      c.strokeStyle = '#e6e6e6'; c.fillStyle = '#e6e6e6'; c.font = 'bold 16px Arial'; c.textAlign = 'center';
      for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2; const r1 = i % 5 ? 108 : 98; c.lineWidth = i % 5 ? 1.5 : 3; c.beginPath(); c.moveTo(128 + Math.cos(a) * r1, 128 + Math.sin(a) * r1); c.lineTo(128 + Math.cos(a) * 120, 128 + Math.sin(a) * 120); c.stroke(); if (!(i % 10)) c.fillText(i, 128 + Math.cos(a) * 80, 134 + Math.sin(a) * 80); }
      c.fillStyle = '#F2C230'; c.beginPath(); c.arc(128, 128, 18, 0, 7); c.fill();
    });
    const dial = this.vaultDial = this.cyl(door, .2, .2, .04, [this.m(0x222324, .3, .9), new THREE.MeshStandardMaterial({ map: dialT, roughness: .35, metalness: .4 }), this.m(0x222324, .3, .9)], 0, 0, .29, 48);
    dial.rotation.x = Math.PI / 2;
    // VAULT lettering (Anton, yellow, like the slide)
    const vt = canvasTex(1024, 256, (c, w, h) => {
      c.font = '190px Anton, Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = '#1E1F20'; c.fillText('VAULT', w / 2, h / 2 + 8);
      c.shadowColor = '#F2C230'; c.shadowBlur = 24; c.fillStyle = '#F2C230'; c.fillText('VAULT', w / 2, h / 2);
    });
    this.plane(g, 2.2, .55, new THREE.MeshBasicMaterial({ map: vt, transparent: true, color: new THREE.Color(1.5, 1.5, 1.5), toneMapped: false }), 0, 3.4, .02);
    st.lights.push(this.spot(0xf3f6ff, 38, V(0, 4.3, -3.4), V(0, 1.6, -5.9), .55, .55, true));
    this.hitbox(st, 3.4, 3.4, .8, 0, 1.75, .2);
  }

  openVault(fast = false) {
    const k = fast ? .35 : 1;
    if (this.vaultOpen) return Promise.resolve();
    this.vaultOpen = true;
    const dial = this.vaultDial, wheel = this.vaultWheel;
    return this.tween(900 * k, p => { dial.rotation.y = easeOut(p) * Math.PI * 3.2; })
      .then(() => this.tween(450 * k, p => { for (const b of this.vaultBolts) { const r = lerp(1.18, .98, ease(p)); b.position.set(Math.cos(b.userData.a) * r, Math.sin(b.userData.a) * r, 0); } }))
      .then(() => this.tween(550 * k, p => { wheel.rotation.z = -ease(p) * Math.PI * .75; }))
      .then(() => {
        this.flyOut();
        return this.tween(1300 * k, p => {
          const e = ease(p);
          this.vaultHinge.rotation.y = -e * 1.75;
          this.vaultLight.intensity = e * 26;
          this.vaultGlow.material.color.setRGB(e * 3, e * 2.6, e * 1.9);
        });
      });
  }
  closeVault() {
    if (!this.vaultOpen) return;
    this.vaultOpen = false;
    this.tween(1100, p => {
      const e = 1 - ease(p);
      this.vaultHinge.rotation.y = -e * 1.75; this.vaultLight.intensity = e * 26;
      this.vaultGlow.material.color.setRGB(e * 3, e * 2.6, e * 1.9);
    }).then(() => this.tween(300, p => {
      this.vaultWheel.rotation.z = -(1 - p) * Math.PI * .75;
      for (const b of this.vaultBolts) { const r = lerp(.98, 1.18, p); b.position.set(Math.cos(b.userData.a) * r, Math.sin(b.userData.a) * r, 0); }
    }));
  }
  // the photos burst out of the vault toward you
  flyOut() {
    const files = ['p02_shoe_spec_sheet.jpg', 'p02_shoe_pattern_pieces.jpg', 'p02_shoe_material_samples.jpg', 'p02_tank_wax_spec.jpg', 'p02_long_sleeve_sleeve_spec.jpg', 'p02_jorts_zip_detail.jpg', 'p02_robot_wiring.jpg', 'p02_early_robot_shell.jpg', 'p02_website_3d_characters.jpg'];
    const cards = files.concat(files).map((f, i) => {
      const mat = this.img(f, { basic: true }); mat.transparent = true; mat.side = THREE.DoubleSide;
      const c = this.plane(this.scene, .34, .42, mat, 0, 1.75, -6.6);
      c.userData = { v: V(rand(-1.6, 1.6), rand(-.7, 1.1), rand(2.2, 3.6)), r: V(rand(-4, 4), rand(-4, 4), rand(-3, 3)), d: i * 35 };
      c.visible = false; return c;
    });
    const t0 = performance.now();
    this.flurry = cards;
    this.tween(1900, () => {
      const now = performance.now() - t0;
      for (const c of cards) {
        const t = Math.max(0, (now - c.userData.d) / 1000); c.visible = t > 0;
        const u = c.userData;
        c.position.set(u.v.x * t, 1.75 + u.v.y * t - .25 * t * t, -6.6 + u.v.z * t * (1 + t * .4));
        c.rotation.set(u.r.x * t, u.r.y * t, u.r.z * t);
        c.material.opacity = Math.min(1, 3 - t * 1.8);
      }
    }).then(() => { for (const c of cards) { this.scene.remove(c); c.geometry.dispose(); c.material.dispose(); } this.flurry = []; });
  }

  // ── atelier (left corner) ──────────────────────────────────
  buildAtelier() {
    const st = this.station('atelier', V(-3.55, 0, -3.55), Math.PI / 4, [2.55, 1.62], .98);
    const g = st.props;
    const wood = this.m(0x5b3b26, .55, 0, {
      map: canvasTex(512, 128, (c, w, h) => { noise(c, w, h, 16, [120, 82, 52]); c.globalAlpha = .25; for (let i = 0; i < 40; i++) { c.strokeStyle = Math.random() > .5 ? '#3a2414' : '#8a5a36'; c.beginPath(); c.moveTo(0, rand(0, h)); c.bezierCurveTo(w / 3, rand(0, h), w * 2 / 3, rand(0, h), w, rand(0, h)); c.stroke(); } }),
    });
    const blk = this.m(0x151515, .5, .4), cream = this.m(0xe9e3d6, .35, .05), brass = this.m(0xb08d48, .3, .9);
    const T = .785; // desk top height

    // desk
    this.box(g, 2.3, .05, .9, wood, 0, .76, 0);
    for (const x of [-1.08, 1.08]) for (const z of [-.38, .38]) this.box(g, .05, .74, .05, blk, x, .37, z);
    this.box(g, 2.2, .04, .03, blk, 0, .12, -.38);

    // sewing machine
    const sm = new THREE.Group(); sm.position.set(-.5, T, -.05); g.add(sm);
    this.mesh(roundedBoxGeo(.48, .07, .21, .015), cream, sm, 0, .035, 0);
    this.mesh(roundedBoxGeo(.11, .27, .15, .02), cream, sm, .16, .07 + .135, 0);
    this.mesh(roundedBoxGeo(.46, .1, .145, .03), cream, sm, -.005, .37, 0);
    this.mesh(roundedBoxGeo(.1, .2, .14, .02), cream, sm, -.18, .26, 0);
    this.box(sm, .4, .012, .004, this.m(0x9b1020, .4), -.01, .385, .074);
    this.box(sm, .09, .012, .004, this.m(0x9b1020, .4), -.18, .2, .072);
    this.needle = this.cyl(sm, .004, .004, .07, this.m(0xdddddd, .2, 1), -.2, .15, .03, 8);
    this.box(sm, .03, .01, .05, this.m(0xbbbbbb, .2, 1), -.2, .085, .03);
    const hw = this.handWheel = this.cyl(sm, .065, .065, .03, this.m(0x2b2b2b, .4, .5), .23, .34, 0, 32); hw.rotation.z = Math.PI / 2;
    this.cyl(sm, .003, .003, .06, brass, .05, .45, 0, 8);
    this.cyl(sm, .02, .02, .045, this.m(0xa01020, .8), .05, .45, 0, 16);
    this.cyl(sm, .02, .02, .045, this.m(0x111111, .8), .12, .45, 0, 16);
    // thread from spool to needle
    this.wire(sm, [[.05, .45, .015], [-.05, .43, .06], [-.19, .3, .075], [-.2, .15, .035]], 0xa01020, .0012);

    // laptop (showing the site)
    const lp = new THREE.Group(); lp.position.set(.36, T, .06); lp.rotation.y = -.28; g.add(lp);
    const alu = this.m(0xa9acb0, .3, .85);
    this.mesh(roundedBoxGeo(.34, .016, .235, .006), alu, lp, 0, .008, 0);
    this.box(lp, .3, .002, .1, this.m(0x222222, .7), 0, .017, -.04);
    const lid = new THREE.Group(); lid.position.set(0, .016, -.117); lid.rotation.x = -.26; lp.add(lid);
    this.mesh(roundedBoxGeo(.34, .23, .008, .004), alu, lid, 0, .115, 0);
    this.plane(lid, .31, .2, this.img('p12_enter_page_the_spinning_3d_br_crest_with_a_hand_dr.jpg', { basic: true, tint: 0xdddddd }), 0, .117, .0045);

    // desk lamp
    const lampG = new THREE.Group(); lampG.position.set(.95, T, -.28); g.add(lampG);
    this.cyl(lampG, .07, .08, .025, blk, 0, .012, 0);
    const a1 = this.cyl(lampG, .009, .009, .42, blk, .06, .21, .04, 8); a1.rotation.z = -.3; a1.rotation.x = .25;
    const a2 = this.cyl(lampG, .009, .009, .36, blk, -.05, .5, .17, 8); a2.rotation.z = .9; a2.rotation.x = .2;
    const shade = this.mesh(new THREE.ConeGeometry(.085, .13, 24, 1, true), this.m(0x1a1a1a, .4, .6, { side: THREE.DoubleSide }), lampG, -.2, .56, .24);
    shade.rotation.z = .6;
    this.mesh(new THREE.SphereGeometry(.03, 12, 10), this.glow(0xffd9a0, 4), lampG, -.21, .53, .24).castShadow = false;
    st.group.updateMatrixWorld(true);
    const wp = new THREE.Vector3(); lampG.localToWorld(wp.set(-.21, .5, .24));
    const tgt = new THREE.Vector3(); g.localToWorld(tgt.set(-.05, T, .1));
    st.lights.push(this.spot(0xffc884, 9, wp, tgt, .75, .7, false, 3));

    // scattered tech-pack papers
    const papers = ['p06_tank_tech_pack.jpg', 'p06_jorts_tech_pack.jpg', 'p02_shoe_spec_sheet.jpg', 'p06_long_sleeve_tech_pack.jpg', 'p11_engraving_artwork.jpg', 'p09_tank_tech_pack_v2.jpg', 'p11_lace_tip_specification.jpg', 'p02_jorts_zip_detail.jpg'];
    const spots = [[-.02, .22, .3], [.12, .25, -.2], [-.95, .1, .5], [-.8, .28, -.25], [.62, -.2, .9], [.75, .3, -.5], [-.12, -.25, -.6], [.55, -.33, .2]];
    papers.forEach((f, i) => {
      const p = this.plane(g, .21, .297, this.img(f, { rough: .95 }), spots[i][0], T + .002 + i * .0007, spots[i][1]);
      p.rotation.x = -Math.PI / 2; p.rotation.z = spots[i][2]; p.receiveShadow = true;
    });
    // a sheet dropped on the floor
    const fl = this.plane(g, .21, .297, this.img('p02_long_sleeve_sleeve_spec.jpg', { rough: .95 }), .45, .003, .75); fl.rotation.x = -Math.PI / 2; fl.rotation.z = 1.1;
    // wax seals, wax stick and stamp on the desk
    const s1 = this.plane(g, .075, .075, this.img('p06_beyond_repair_dragon_wax_seal.png', { alpha: true, rough: .35 }), .15, T + .008, .3); s1.rotation.x = -Math.PI / 2; s1.rotation.z = .4;
    const s2 = this.plane(g, .11, .05, this.img('p07_beyond_repair_twin_dragon_wax_seal.png', { alpha: true, rough: .35 }), -.1, T + .009, .33); s2.rotation.x = -Math.PI / 2; s2.rotation.z = -.2;
    const stick = this.cyl(g, .008, .008, .13, this.m(0x8d0c18, .35), .26, T + .008, .33, 12); stick.rotation.z = Math.PI / 2; stick.rotation.y = .5;
    this.cyl(g, .018, .022, .02, brass, .3, T + .01, .2, 20);
    this.cyl(g, .013, .016, .09, wood, .3, T + .065, .2, 16);
    // spools of thread
    [[0xa01020, -.98, -.3], [0x111111, -.92, -.3], [0xeeeeee, -.86, -.3], [0xc9a24a, -.8, -.3], [0x5a0f17, -.95, -.22]].forEach(([c, x, z]) => {
      this.cyl(g, .018, .018, .05, this.m(c, .8), x, T + .025, z, 16);
      this.cyl(g, .022, .022, .006, wood, x, T + .003, z, 16);
    });
    // tape measure + scissors-ish
    this.mesh(new THREE.TorusGeometry(.03, .012, 10, 24), this.m(0xe8c22a, .5), g, .05, T + .012, -.33).rotation.x = Math.PI / 2;
    const tape = this.box(g, .5, .001, .012, this.m(0xf2d64b, .6), .3, T + .0015, -.36); tape.rotation.y = .1;

    // stool
    this.cyl(g, .18, .18, .05, this.m(0x1f1f1f, .7), .1, .5, .62, 24);
    for (let i = 0; i < 3; i++) { const a = i * 2.1; const l = this.cyl(g, .012, .012, .5, blk, .1 + Math.cos(a) * .12, .25, .62 + Math.sin(a) * .12, 8); l.rotation.x = Math.sin(a) * .2; l.rotation.z = -Math.cos(a) * .2; }

    // dress form
    const df = new THREE.Group(); df.position.set(1.5, 0, .25); g.add(df);
    for (let i = 0; i < 3; i++) { const a = i * 2.09; const l = this.cyl(df, .012, .012, .42, blk, Math.cos(a) * .14, .17, Math.sin(a) * .14, 8); l.rotation.set(Math.sin(a) * .6, 0, -Math.cos(a) * .6); }
    this.cyl(df, .014, .014, .9, brass, 0, .65, 0, 8);
    const prof = [[0, 0], [.13, .0], [.155, .08], [.135, .2], [.12, .28], [.15, .4], [.165, .5], [.15, .58], [.1, .64], [.045, .67], [.04, .74], [0, .75]].map(([r, y]) => new THREE.Vector2(r, y));
    const torso = this.mesh(new THREE.LatheGeometry(prof, 40), this.m(0x161616, .95), df, 0, 1.0, 0); torso.scale.set(1, 1, .75);
    this.cyl(df, .045, .045, .03, wood, 0, 1.76, 0, 20);
    // wax-cotton tank draped on it (simple shell)
    const tank = this.mesh(new THREE.LatheGeometry(prof.slice(0, 9).map(v => new THREE.Vector2(v.x + .006, v.y)), 40, 0, Math.PI * 2), this.m(0x0d0d0d, .45, .2), df, 0, .98, 0);
    tank.scale.set(1, 1, .76);

    // fabric rolls leaning in the corner
    [[0x5a0f17, -1.35, -.25, .16], [0x141414, -1.5, -.1, .1], [0xd9d2c3, -1.25, -.4, .22]].forEach(([c, x, z, t]) => {
      const r = this.cyl(g, .06, .06, 1.35, this.m(c, .9), x, .66, z, 20); r.rotation.z = t; r.rotation.x = -.1;
    });

    // pendant light above desk
    const pend = new THREE.Group(); pend.position.set(0, 0, .05); g.add(pend);
    this.cyl(pend, .004, .004, 1.6, blk, 0, 3.6, 0, 6);
    this.mesh(new THREE.ConeGeometry(.2, .16, 32, 1, true), this.m(0x0f0f0f, .35, .7, { side: THREE.DoubleSide }), pend, 0, 2.76, 0);
    this.mesh(new THREE.SphereGeometry(.04, 12, 10), this.glow(0xffd9a0, 5), pend, 0, 2.71, 0).castShadow = false;
    st.group.updateMatrixWorld(true);
    const pw = new THREE.Vector3(); pend.localToWorld(pw.set(0, 2.7, 0));
    st.lights.push(this.spot(0xffcf96, 34, pw, st.group.position.clone().add(V(0, .8, 0)), .75, .65, true, 6));

    // mood board on the back wall + tech packs on the left wall
    const board = new THREE.Group(); board.position.set(-3.45, 1.95, -5.96); this.scene.add(board);
    this.box(board, 1.8, 1.1, .03, this.m(0x8a6a48, .95, 0, { map: canvasTex(256, 256, (c, w, h) => noise(c, w, h, 50, [150, 115, 80])) }), 0, 0, 0);
    [['p01_collage_of_my_designs_on_a_dark_red_background_br_.jpg', -.5, .18, .55, .37, .04], ['p08_finished_br_low_sample_side_profile.jpg', .2, .25, .4, .3, -.06],
     ['p10_white_sample_back.jpg', .62, .2, .3, .38, .05], ['p13_goliath_character_in_a_white_tank_and_wrapped_hand.png', -.6, -.28, .17, .38, -.08],
     ['p09_tank_tech_pack_v2_white.jpg', -.18, -.26, .4, .3, .05], ['p08_heel_close_up_of_the_finished_pair.jpg', .35, -.27, .38, .26, -.03]].forEach(([f, x, y, w, h, r]) => {
      const p = this.plane(board, w, h, this.img(f, { rough: .8 }), x, y, .02 + Math.random() * .003); p.rotation.z = r;
      this.mesh(new THREE.SphereGeometry(.012, 8, 6), this.m(0xa01020, .3), board, x, y + h / 2 - .03, .03);
    });
    const side = new THREE.Group(); side.position.set(-5.96, 1.9, -3.4); side.rotation.y = Math.PI / 2; this.scene.add(side);
    [['p06_tank_tech_pack.jpg', -.75], ['p06_long_sleeve_tech_pack.jpg', 0], ['p06_jorts_tech_pack.jpg', .75]].forEach(([f, x]) => {
      this.box(side, .62, .82, .025, this.m(0x0d0d0d, .4, .3), x, 0, 0);
      this.plane(side, .56, .76, this.img(f, { rough: .7 }), x, 0, .014);
    });
    // neon sign
    const ns = this.plane(this.scene, 2.6, .65, new THREE.MeshBasicMaterial({ map: neonTex('Beyond Repair', '700 150px UnifrakturCook, serif', '#ff2a3a'), transparent: true, toneMapped: false, color: new THREE.Color(2.2, 2.2, 2.2), blending: THREE.AdditiveBlending, depthWrite: false }), -5.95, 3.35, -3.4);
    ns.rotation.y = Math.PI / 2;
    const nl = new THREE.PointLight(0xff2a3a, 4, 3.5, 2); nl.position.set(-5.5, 3.3, -3.4); this.scene.add(nl);

    this.hitbox(st, 3.4, 2.2, 1.8, .1, 1.1, .1);
  }

  // ── lab (right corner) ─────────────────────────────────────
  buildLab() {
    const st = this.station('lab', V(3.55, 0, -3.55), -Math.PI / 4, [2.55, 1.62], .98);
    const g = st.props;
    const T = .785;
    const top = this.m(0x2b2e33, .45, .3), steel = this.m(0x8c9096, .3, .9), blk = this.m(0x18191b, .5, .3), alu = this.m(0xb9bcc0, .3, .9);

    // workbench
    this.box(g, 2.4, .05, .9, top, 0, .76, 0);
    for (const x of [-1.15, 1.15]) for (const z of [-.4, .4]) this.box(g, .05, .74, .05, steel, x, .37, z);
    this.box(g, 2.3, .03, .8, this.m(0x202226, .6, .4), 0, .25, 0);
    // LED strip under a shelf on the wall side
    this.box(g, 2.2, .02, .02, this.glow(0x9fd4ff, 2.2), 0, 1.55, -.42).castShadow = false;
    this.box(g, 2.3, .03, .28, top, 0, 1.58, -.32);

    // 3D printer (Ender-style)
    const pr = new THREE.Group(); pr.position.set(-.72, T, -.08); g.add(pr);
    this.box(pr, .44, .09, .4, blk, 0, .045, 0);
    this.box(pr, .08, .05, .03, this.glow(0x3aa0ff, 1.2), .14, .05, .201);
    for (const x of [-.21, .21]) this.box(pr, .03, .55, .03, alu, x, .37, -.06);
    this.box(pr, .45, .03, .03, alu, 0, .66, -.06);
    const bed = this.printBed = new THREE.Group(); bed.position.y = .1; pr.add(bed);
    this.box(bed, .32, .012, .32, this.m(0x30343a, .25, .7), 0, 0, 0);
    // the bracelet being printed
    const print = this.mesh(new THREE.TorusGeometry(.06, .013, 12, 48), this.m(0xf2f2f2, .6), bed, 0, .02, 0);
    print.rotation.x = Math.PI / 2; this.printObj = print;
    const gan = this.printGantry = new THREE.Group(); gan.position.set(0, .2, -.06); pr.add(gan);
    this.box(gan, .42, .025, .025, alu, 0, 0, 0);
    const head = this.printHead = new THREE.Group(); gan.add(head);
    this.box(head, .06, .07, .05, blk, 0, -.01, .03);
    this.cyl(head, .02, .02, .005, this.glow(0x3aa0ff, 1.5), 0, -.01, .056, 16).rotation.x = Math.PI / 2;
    this.cyl(head, .004, .001, .025, this.m(0xc9a24a, .3, 1), 0, -.055, .03, 8);
    // filament spool on top + filament line
    const sp = this.cyl(pr, .1, .1, .065, this.m(0xb3122b, .5, .1), 0, .76, -.06, 32); sp.rotation.z = Math.PI / 2; this.spool = sp;
    this.cyl(pr, .04, .04, .07, blk, 0, .76, -.06, 16).rotation.z = Math.PI / 2;
    this.wire(pr, [[0, .7, -.02], [.1, .55, .05], [.05, .3, .04], [0, .2, .03]], 0xb3122b, .0015);

    // PC tower with RGB
    const pc = new THREE.Group(); pc.position.set(1.0, T, -.18); g.add(pc);
    this.box(pc, .42, .45, .2, blk, 0, .225, 0);
    this.plane(pc, .38, .4, new THREE.MeshPhysicalMaterial({ color: 0x223344, transparent: true, opacity: .25, roughness: .05, metalness: 0 }), 0, .225, .101);
    this.rgb = [];
    for (let i = 0; i < 3; i++) {
      const f = this.mesh(new THREE.TorusGeometry(.045, .006, 8, 32), this.glow(0xff00ff, 2.5), pc, .13, .09 + i * .13, .06);
      this.rgb.push(f);
    }
    const strip = this.box(pc, .3, .006, .006, this.glow(0x00ffff, 2.5), -.04, .43, .09); this.rgb.push(strip);
    this.box(pc, .12, .04, .12, this.m(0x333333, .4, .7), -.08, .3, .02); // cooler
    this.box(pc, .22, .03, .1, this.m(0x0e3d2a, .5), -.06, .2, .02);   // gpu
    this.pcLight = new THREE.PointLight(0xff00ff, 1.2, 1.4, 2); this.pcLight.position.set(1.0, T + .25, .05); g.add(this.pcLight);

    // monitor showing POP Spatial Studio
    const mon = new THREE.Group(); mon.position.set(.2, T, -.26); g.add(mon);
    this.box(mon, .22, .012, .15, blk, 0, .006, 0);
    this.box(mon, .035, .26, .03, blk, 0, .14, -.02);
    this.mesh(roundedBoxGeo(.66, .39, .03, .008), blk, mon, 0, .42, 0);
    this.plane(mon, .63, .355, this.img('p05_pop_spatial_studio_screenshot.jpg', { basic: true, tint: 0xe6e6e6 }), 0, .42, .0155);
    const ml = new THREE.PointLight(0x9fc0ff, 1.2, 1.6, 2); ml.position.set(0, .45, .3); mon.add(ml);
    this.box(g, .44, .018, .14, this.m(0x1d1e20, .6), .2, T + .009, .12);
    for (let i = 0; i < 4; i++) this.box(g, .4, .004, .024, this.m(0x2c2d30, .7), .2, T + .02, .07 + i * .03);
    this.mesh(roundedBoxGeo(.05, .02, .09, .009), blk, g, .5, T + .01, .14);

    // Raspberry Pi + loose parts on the bench
    const pi = new THREE.Group(); pi.position.set(-.2, T, .22); pi.rotation.y = .4; g.add(pi);
    this.box(pi, .085, .004, .056, this.m(0x0b6b3a, .5), 0, .002, 0);
    this.box(pi, .014, .003, .014, this.m(0x111111, .4), -.01, .006, 0);
    this.box(pi, .021, .016, .013, alu, .032, .012, -.015); this.box(pi, .021, .016, .013, alu, .032, .012, .015);
    this.box(pi, .05, .008, .005, this.m(0x111111), -.01, .008, -.026);
    const gpg = this.box(g, .12, .004, .09, this.m(0xb0121f, .5), -.42, T + .002, .28); gpg.rotation.y = -.3;
    const bat = this.box(g, .1, .035, .06, this.m(0x111111, .5), .06, T + .018, .3); bat.rotation.y = .2;
    this.wire(g, [[.06, T + .02, .27], [-.05, T + .006, .3], [-.15, T + .01, .25], [-.2, T + .006, .22]], 0xc21b1b);
    this.wire(g, [[.07, T + .02, .29], [-.03, T + .006, .36], [-.14, T + .006, .3], [-.19, T + .006, .23]], 0x111111);
    this.wire(g, [[-.2, T + .006, .2], [-.3, T + .006, .1], [-.38, T + .02, .02], [-.5, T + .006, .1]], 0x2a6ce0);
    this.wire(g, [[-.4, T + .006, .3], [-.3, T + .006, .4], [-.1, T + .006, .42], [.0, T + .01, .38]], 0xe0b62a);
    for (let i = 0; i < 9; i++) this.cyl(g, .003, .003, .014, alu, rand(-.6, .1), T + .003, rand(.25, .42), 6).rotation.z = Math.PI / 2;
    const sd = this.cyl(g, .01, .012, .1, this.m(0xe0b62a, .5), .3, T + .012, .3, 10); sd.rotation.z = Math.PI / 2; sd.rotation.y = .7;
    const shaft = this.cyl(g, .003, .003, .09, alu, .24, T + .012, .35, 6); shaft.rotation.z = Math.PI / 2; shaft.rotation.y = .7;
    // soldering station
    this.box(g, .1, .06, .09, this.m(0x1a1a1a, .5), -1.0, T + .03, .2);
    this.box(g, .04, .015, .003, this.glow(0xff5522, 1.5), -1.0, T + .04, .246);

    // the classroom robot on the floor
    const rb = this.robot = new THREE.Group(); rb.position.set(.15, 0, .95); rb.rotation.y = .35; g.add(rb);
    const shell = this.m(0xe8e6e1, .35, .05), panel = this.m(0x1a1c20, .25, .4);
    this.mesh(roundedBoxGeo(.44, .4, .5, .05), shell, rb, 0, .32, 0);
    this.mesh(roundedBoxGeo(.3, .2, .02, .008), panel, rb, 0, .33, .251);
    const lens = this.cyl(rb, .045, .05, .03, this.m(0x050505, .05, .6), 0, .36, .265, 32); lens.rotation.x = Math.PI / 2;
    this.cyl(rb, .03, .03, .002, this.m(0x223355, .02, .9), 0, .36, .281, 32).rotation.x = Math.PI / 2;
    this.box(rb, .2, .008, .02, this.m(0x050505), 0, .245, .26);
    const paper = this.plane(rb, .17, .09, this.m(0xf4f4f0, .9, 0, { side: THREE.DoubleSide }), 0, .24, .3); paper.rotation.x = -Math.PI / 2 + .2;
    this.rbLeds = [];
    for (const x of [-.222, .222]) { const l = this.box(rb, .004, .012, .42, this.glow(0x3aa0ff, 3), x, .16, 0); this.rbLeds.push(l); }
    const l2 = this.box(rb, .38, .012, .004, this.glow(0x3aa0ff, 3), 0, .16, .252); this.rbLeds.push(l2);
    // tray
    this.box(rb, .48, .025, .38, this.m(0x9a9da2, .4, .5), 0, .54, -.02);
    for (const [w, d, x, z] of [[.48, .012, 0, .17], [.48, .012, 0, -.21], [.012, .38, .24, -.02], [.012, .38, -.24, -.02]]) this.box(rb, w, .035, d, this.m(0x9a9da2, .4, .5), x, .57, z);
    this.plane(rb, .3, .21, this.m(0xf4f4f0, .9), 0, .554, -.02).rotation.x = -Math.PI / 2;
    for (const x of [-.2, .2]) for (const zz of [-.17, .17]) {
      const w = this.cyl(rb, .075, .075, .05, this.m(0x2a2b2d, .8), x * 1.12, .075, zz, 24); w.rotation.z = Math.PI / 2;
      const hb = this.cyl(rb, .035, .035, .052, this.m(0x9a9da2, .3, .8), x * 1.12, .075, zz, 16); hb.rotation.z = Math.PI / 2;
    }
    const rl = new THREE.PointLight(0x3aa0ff, 1.5, 1.2, 2); rl.position.set(0, .15, .4); rb.add(rl);

    // crate of parts on the floor
    const cr = new THREE.Group(); cr.position.set(-1.25, 0, .55); cr.rotation.y = -.3; g.add(cr);
    this.box(cr, .4, .22, .3, this.m(0x2d3a2a, .8), 0, .11, 0);
    for (let i = 0; i < 6; i++) this.box(cr, rand(.04, .1), rand(.02, .05), rand(.04, .08), this.m([0x0b6b3a, 0x111111, 0xb0121f, 0x8c9096][i % 4], .5, .3), rand(-.12, .12), .23, rand(-.08, .08)).rotation.y = rand(0, 3);
    this.wire(cr, [[-.1, .22, 0], [0, .32, .05], [.15, .25, .2], [.25, .02, .3]], 0xc21b1b, .005);

    // pegboard + photos on the back wall, shelf of filament on the right wall
    const pb = new THREE.Group(); pb.position.set(3.45, 2.05, -5.96); this.scene.add(pb);
    const pegT = canvasTex(512, 320, (c, w, h) => { c.fillStyle = '#3b3f45'; c.fillRect(0, 0, w, h); c.fillStyle = '#1c1e21'; for (let x = 12; x < w; x += 24) for (let y = 12; y < h; y += 24) { c.beginPath(); c.arc(x, y, 3.2, 0, 7); c.fill(); } });
    this.box(pb, 1.8, 1.1, .02, this.m(0xffffff, .8, .1, { map: pegT }), 0, 0, 0);
    [['p04_finished_robot_driving_with_blue_lights.jpg', -.6, .12, .32, .52], ['p03_concept_render_of_the_original_classroom_robot.jpg', -.15, .2, .4, .4], ['p02_robot_wiring.jpg', .25, -.25, .36, .46], ['p14_ar_glasses_frame_sliced_in_cura_ready_to_3d_print.jpg', .65, .25, .42, .3]].forEach(([f, x, y, w, h]) => {
      const p = this.plane(pb, w, h, this.img(f, { rough: .7 }), x, y, .015); p.rotation.z = rand(-.05, .05);
    });
    // hanging tools
    for (const [x, y, w, h, c] of [[-.75, -.35, .03, .26, 0x8c9096], [-.6, -.38, .05, .2, 0xb0121f], [-.42, -.33, .02, .3, 0x8c9096], [-.28, -.36, .06, .06, 0xe0b62a]]) this.box(pb, w, h, .02, this.m(c, .4, .7), x, y, .02);
    const sh = new THREE.Group(); sh.position.set(5.94, 2.15, -3.4); sh.rotation.y = -Math.PI / 2; this.scene.add(sh);
    for (const y of [0, .5]) this.box(sh, 1.6, .03, .3, top, 0, y, .15);
    [0xb3122b, 0xf2f2f2, 0x111111, 0x3aa0ff, 0xe0b62a, 0x8c9096].forEach((c, i) => { const s = this.cyl(sh, .1, .1, .065, this.m(c, .5), -.6 + (i % 3) * .55 + (i > 2 ? .12 : 0), (i > 2 ? .5 : 0) + .12, .15, 28); s.rotation.x = Math.PI / 2; });
    const ns = this.plane(this.scene, 1.6, .55, new THREE.MeshBasicMaterial({ map: neonTex('LAB', '800 190px "Helvetica Neue", Helvetica, Arial, sans-serif', '#7cc4ff', 768, 256), transparent: true, toneMapped: false, color: new THREE.Color(2, 2, 2), blending: THREE.AdditiveBlending, depthWrite: false }), 5.95, 3.35, -3.4);
    ns.rotation.y = -Math.PI / 2;
    const nl = new THREE.PointLight(0x7cc4ff, 4, 3.5, 2); nl.position.set(5.5, 3.3, -3.4); this.scene.add(nl);

    st.lights.push(this.spot(0xdfeaff, 34, V(2.3, 4.2, -2.3), V(3.5, .8, -3.5), .75, .6, true, 7));
    this.hitbox(st, 3.4, 2.2, 2.1, 0, 1.1, .25);
  }

  // ── spherical drone (what comes next) ──────────────────────
  buildDrone() {
    const st = this.station('next', V(3.7, 0, -1.0), -0.5, [2.0, 1.55], 1.35);
    st.anchor = V(3.7, .82, -1.0);
    const d = this.drone = new THREE.Group(); d.position.set(0, 1.35, 0); st.props.add(d);
    this.mesh(new THREE.SphereGeometry(.28, 48, 32), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .04, metalness: 0, transparent: true, opacity: .2, clearcoat: 1, clearcoatRoughness: .05, depthWrite: false }), d).castShadow = false;
    this.mesh(new THREE.TorusGeometry(.283, .012, 12, 96), this.glow(0x7fe8ff, 3), d).rotation.x = Math.PI / 2;
    this.mesh(new THREE.TorusGeometry(.2, .01, 10, 64), this.m(0x2a2c2e, .3, .9), d).rotation.x = Math.PI / 2;
    const gim = this.droneGimbal = new THREE.Group(); d.add(gim);
    this.mesh(new THREE.TorusGeometry(.12, .008, 10, 48), this.m(0x9a9da2, .25, 1), gim);
    this.mesh(new THREE.SphereGeometry(.07, 24, 16), this.m(0x111214, .3, .5), gim);
    const lens = this.cyl(gim, .032, .036, .03, this.m(0x050505, .05, .7), 0, 0, .07, 24); lens.rotation.x = Math.PI / 2;
    this.cyl(gim, .018, .018, .002, this.glow(0x5ad0ff, 1.5), 0, 0, .086, 24).rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4;
      this.cyl(d, .006, .006, .2, this.m(0x2a2c2e, .3, .8), Math.cos(a) * .1, 0, Math.sin(a) * .1, 6).rotation.set(Math.PI / 2, 0, a);
      const p = this.cyl(d, .06, .06, .003, this.m(0x0d0d0d, .5, .3, { transparent: true, opacity: .55 }), Math.cos(a) * .19, .02, Math.sin(a) * .19, 24);
    }
    const dl = new THREE.PointLight(0x7fe8ff, 3, 3, 2); d.add(dl);
    // soft shadow on the floor
    const sh = this.plane(st.props, 1, 1, new THREE.MeshBasicMaterial({ map: canvasTex(128, 128, (c) => { const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,.65)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); }), transparent: true, depthWrite: false }), 0, .012, 0);
    sh.rotation.x = -Math.PI / 2; this.droneShadow = sh;
    st.lights.push(dl);
    this.hitbox(st, .9, .9, .9, 0, 1.35, 0);
  }

  // ── contact card (about + contact) ──────────────────────────
  buildContact() {
    const st = this.station('contact', V(-3.7, 0, -1.0), 0.5, [2.1, 1.5], 1.25);
    st.anchor = V(-3.7, .62, -1.0);
    // pedestal
    const dark = this.m(0x111113, .35, .6);
    this.box(st.props, .5, .04, .5, this.m(0x9a7a3a, .3, .9), 0, .02, 0);
    this.box(st.props, .34, .86, .34, dark, 0, .47, 0);
    this.box(st.props, .46, .04, .46, this.m(0x9a7a3a, .3, .9), 0, .92, 0);
    const ring = this.mesh(new THREE.TorusGeometry(.2, .008, 10, 64), this.glow(0xffd59a, 2.5), st.props, 0, .95, 0);
    ring.rotation.x = Math.PI / 2;
    // floating calling card
    const face = canvasTex(1024, 640, (c, w, h) => {
      c.fillStyle = '#0b0b0c'; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(255,217,154,.7)'; c.lineWidth = 6; c.strokeRect(28, 28, w - 56, h - 56);
      c.fillStyle = '#fff'; c.textAlign = 'center';
      c.font = '700 120px Helvetica, Arial, sans-serif'; c.fillText('EDGE', w / 2, 270);
      c.font = '500 40px Helvetica, Arial, sans-serif'; c.fillStyle = 'rgba(255,255,255,.75)';
      c.fillText('E H I K I O Y A   J A M E S   B I N I T I E', w / 2, 350);
      c.fillStyle = '#ffd59a'; c.font = '700 46px Helvetica, Arial, sans-serif';
      c.fillText('A B O U T   ·   C O N T A C T', w / 2, 470);
    });
    const card = this.contactCard = new THREE.Group(); card.position.set(0, 1.3, 0); st.props.add(card);
    this.box(card, .82, .52, .018, this.m(0x0b0b0c, .3, .5), 0, 0, 0);
    this.plane(card, .8, .5, new THREE.MeshBasicMaterial({ map: face, toneMapped: false }), 0, 0, .0095);
    const back = this.plane(card, .8, .5, new THREE.MeshBasicMaterial({ map: face, toneMapped: false }), 0, 0, -.0095); back.rotation.y = Math.PI;
    const cl = new THREE.PointLight(0xffd59a, 3, 3, 2); cl.position.set(0, 1.3, .4); st.props.add(cl);
    st.lights.push(cl);
    st.lights.push(this.spot(0xffe7c4, 14, V(-2.6, 4.2, .2), V(-3.7, .9, -1.0), .5, .7, true, 7));
    this.hitbox(st, .9, 1.7, .9, 0, .85, 0);
  }

  // ── optional GLB models ────────────────────────────────────
  loadModels() {
    const loader = new GLTFLoader(this.manager);
    const prep = o => o.traverse(n => { if (n.isMesh) { n.castShadow = n.receiveShadow = true; } });
    for (const [key, cfg] of Object.entries(MODELS)) {
      if (!cfg || !cfg.url || !this.stations[key]) continue;
      const st = this.stations[key];
      loader.load(cfg.url, gltf => {
        const m = gltf.scene; prep(m);
        const before = new THREE.Box3().setFromObject(st.props);
        const size = before.getSize(V()), mb = new THREE.Box3().setFromObject(m), ms = mb.getSize(V());
        const k = Math.max(size.x, size.z) / Math.max(ms.x, ms.z) * (cfg.scale || 1);
        m.scale.setScalar(k);
        const nb = new THREE.Box3().setFromObject(m), c = nb.getCenter(V());
        st.props.visible = false;
        const holder = new THREE.Group(); holder.add(m);
        m.position.set(-c.x, -nb.min.y + (key === 'next' ? 1.0 : 0), -c.z);
        holder.rotation.y = cfg.rotationY || 0;
        holder.position.set(...(cfg.offset || [0, 0, 0]));
        st.group.add(holder);
        if (key === 'next') this.drone = holder;
      }, undefined, e => console.warn('Model failed to load:', cfg.url, e));
    }
    for (const x of EXTRA_MODELS) {
      loader.load(x.url, gltf => {
        const m = gltf.scene; prep(m);
        if (x.height) { const b = new THREE.Box3().setFromObject(m); m.scale.setScalar(x.height / b.getSize(V()).y); }
        const b = new THREE.Box3().setFromObject(m);
        m.position.set(x.position[0], x.position[1] - b.min.y, x.position[2]);
        m.rotation.y = x.rotationY || 0; this.scene.add(m);
      }, undefined, e => console.warn('Model failed to load:', x.url, e));
    }
  }

  // ── animation + camera ─────────────────────────────────────
  tween(ms, fn) {
    return new Promise(res => this.anims.push({ t: 0, ms, fn, res }));
  }
  fly(pose, ms = 1500) {
    const p0 = this.camPos.clone(), l0 = this.camLook.clone();
    const mid = p0.clone().lerp(pose.pos, .5); mid.y += Math.min(.35, p0.distanceTo(pose.pos) * .06);
    return this.tween(ms, p => {
      const e = ease(p);
      // gentle arc: quadratic bezier through a raised midpoint
      const a = p0.clone().lerp(mid, e), b = mid.clone().lerp(pose.pos, e);
      this.camPos.copy(a.lerp(b, e));
      this.camLook.copy(l0.clone().lerp(pose.look, e));
    });
  }
  enter() { return this.fly(this.POSES.home, 2600); }
  goHome(ms = 1400) { return this.fly(this.POSES.home, ms); }
  goStation(key, ms = 1500) { return this.fly(this.stations[key].pose, ms); }
  setMode(m) { this.mode = m; }
  setSplit(on) { this.zoomTarget = on ? 1 : 0; }
  setPointer(x, y) { this.pointer.set(x, y); }
  pick(x, y) {
    this.raycaster.setFromCamera(new THREE.Vector2(x, y), this.cam);
    const hits = this.raycaster.intersectObjects(Object.values(this.stations).map(s => s.hit).filter(Boolean), false);
    return hits.length ? hits[0].object.userData.station : null;
  }
  setHover(key) { this.hover = key; }
  labelPos(key) {
    const p = this.stations[key].anchor.clone().project(this.cam);
    return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight, vis: p.z < 1 && Math.abs(p.x) < 1.1 && Math.abs(p.y) < 1.1 };
  }

  update(dt) {
    this.time += dt;
    const t = this.time;
    for (let i = this.anims.length - 1; i >= 0; i--) {
      const a = this.anims[i]; a.t += dt * 1000 * this.speed;
      const p = Math.min(1, a.t / a.ms); a.fn(p);
      if (p >= 1) { this.anims.splice(i, 1); a.res(); }
    }
    // idle life
    if (this.printHead) {
      this.printHead.position.x = Math.sin(t * 3.1) * .09 + Math.sin(t * 7.3) * .02;
      this.printBed.position.z = Math.cos(t * 2.3) * .06;
      this.printObj.scale.z = .55 + .45 * ((t * .03) % 1);
      this.spool.rotation.x = t * .4;
    }
    if (this.needle) { this.needle.position.y = .15 + Math.sin(t * 9) * .012; this.handWheel.rotation.x = t * 2.2; }
    if (this.rgb) { const c = new THREE.Color().setHSL((t * .08) % 1, 1, .5); for (const r of this.rgb) r.material.color.copy(c).multiplyScalar(2.5); this.pcLight.color.copy(c); }
    if (this.rbLeds) { const k = 2 + Math.sin(t * 2.2) * 1.2; for (const l of this.rbLeds) l.material.color.setRGB(.23 * k, .63 * k, 1 * k); }
    if (this.contactCard) { this.contactCard.position.y = 1.3 + Math.sin(t * 1.1 + 1) * .04; this.contactCard.rotation.y = Math.sin(t * .5) * .35; }
    if (this.drone) {
      this.drone.position.y = 1.35 + Math.sin(t * 1.3) * .07;
      this.drone.rotation.y = t * .35;
      if (this.droneGimbal) this.droneGimbal.rotation.y = -t * .35 + Math.sin(t * .6) * .6;
      if (this.droneShadow) this.droneShadow.scale.setScalar(1 - Math.sin(t * 1.3) * .08);
    }
    // hover: brighten the station's lights
    for (const st of Object.values(this.stations)) {
      const on = this.hover === st.key ? 1 : 0;
      st.glow = lerp(st.glow || 0, on, .1);
      for (const l of st.lights) { l.userData.base ??= l.intensity; l.intensity = l.userData.base * (1 + st.glow * .8); }
    }
    // camera: tweened pose + mouse-look + split zoom-out
    const look = this.mode === 'room' ? 1 : this.mode === 'menu' ? .4 : .15;
    this.look.lerp(this.pointer.clone().multiplyScalar(look), .06);
    this.zoomOut = lerp(this.zoomOut, this.zoomTarget, .07);
    const dir = this.camLook.clone().sub(this.camPos).normalize();
    const right = new THREE.Vector3().crossVectors(dir, V(0, 1, 0)).normalize();
    const pos = this.camPos.clone().addScaledVector(dir, -this.zoomOut * .9);
    pos.y += Math.sin(t * .9) * .008; // breathing
    const tgt = this.camLook.clone().addScaledVector(right, this.look.x * 1.1).add(V(0, this.look.y * .55, 0));
    this.cam.position.copy(pos); this.cam.lookAt(tgt);
    this.composer.render();
  }
}
