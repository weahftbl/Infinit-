/* engine.js — entrées, utilitaires, particules, caméra, sprites procéduraux (personnages, ennemis) */
(function () {
  G.W = 480; G.H = 270; G.TS = 16;
  const E = G.E = {};
  const U = G.U = {
    clamp: (v, a, b) => v < a ? a : v > b ? b : v, lerp: (a, b, t) => a + (b - a) * t, dist: (a, b, c, d) => Math.hypot(c - a, d - b),
    rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; },
    rand: (a, b) => a + Math.random() * (b - a), pick: (a, r) => a[Math.floor((r || Math.random)() * a.length)],
    dir8: (dx, dy) => ((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) % 8) + 8) % 8,
    rgb(c) { c = c.replace('#', ''); if (c.length === 3) c = c.split('').map(x => x + x).join(''); return [parseInt(c.substr(0, 2), 16), parseInt(c.substr(2, 2), 16), parseInt(c.substr(4, 2), 16)]; },
    mix(a, b, t) { const x = U.rgb(a), y = U.rgb(b); return 'rgb(' + [0, 1, 2].map(i => Math.round(x[i] + (y[i] - x[i]) * t)).join(',') + ')'; }
  };
  // ----- Canvas
  G.cv = document.getElementById('game'); G.cx = G.cv.getContext('2d'); G.cv.width = G.W; G.cv.height = G.H; G.cx.imageSmoothingEnabled = false;
  E.resize = function () {
    const w = window.innerWidth, h = window.innerHeight, s = Math.min(w / G.W, h / G.H);
    G.cv.style.width = Math.floor(G.W * s) + 'px'; G.cv.style.height = Math.floor(G.H * s) + 'px';
    const coarse = window.matchMedia && matchMedia('(pointer:coarse)').matches; document.body.classList.toggle('touch', !!coarse);
  };
  window.addEventListener('resize', E.resize); E.resize();
  // ----- Entrées
  E.held = {}; E.edge = {}; E.stick = { x: 0, y: 0 };
  const KM = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Enter: 'act', KeyE: 'act', KeyF: 'act', Space: 'jump', ShiftLeft: 'run', ShiftRight: 'run', Escape: 'menu', KeyI: 'menu', KeyM: 'menu', Tab: 'swap', KeyR: 'swap', KeyQ: 'swap' };
  E.press = (a, d) => { if (d) { if (!E.held[a]) E.edge[a] = true; E.held[a] = true; } else E.held[a] = false; };
  document.addEventListener('keydown', e => {
    const a = KM[e.code]; if (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (a && !e.repeat) E.press(a, 1); else if (a) E.held[a] = true;
    if (G.Audio) { G.Audio.init(); G.Audio.resume(); }
  });
  document.addEventListener('keyup', e => { const a = KM[e.code]; if (a) E.held[a] = false; });
  window.addEventListener('blur', () => { E.held = {}; E.stick = { x: 0, y: 0 }; });
  G.cv.addEventListener('pointerdown', () => { E.edge.tap = true; E.edge.actc = true; if (G.Audio) { G.Audio.init(); G.Audio.resume(); } });
  E.axis = function () {
    let x = 0, y = 0; if (E.held.left) x--; if (E.held.right) x++; if (E.held.up) y--; if (E.held.down) y++;
    x += E.stick.x; y += E.stick.y; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } return { x, y, l: Math.min(1, l) };
  };
  E.take = k => { const v = E.edge[k]; E.edge[k] = false; return !!v; };
  E.endFrame = () => { E.edge = {}; };
  // ----- Caméra
  G.cam = { x: 0, y: 0, shake: 0 };
  // ----- Particules
  E.parts = [];
  E.spawn = function (o) { if (E.parts.length > 700) E.parts.shift(); E.parts.push(Object.assign({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, life: 1, max: 1, s: 2, c: '#fff', add: 0, shape: 'sq' }, o, { max: o.life || 1 })); };
  E.burst = function (x, y, n, c, o) { o = o || {}; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = (o.sp || 50) * (.3 + Math.random()); E.spawn({ x, y, z: o.z || 0, vx: Math.cos(a) * s, vy: Math.sin(a) * s * .6, vz: (o.up || 30) * Math.random(), g: o.g == null ? 90 : o.g, life: (o.life || .6) * (.5 + Math.random()), s: o.s || 2, c: Array.isArray(c) ? U.pick(c) : c, add: o.add, sp: o.screen }); } };
  E.updParts = function (dt) {
    const P = E.parts; for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.life -= dt; if (p.life <= 0) { P.splice(i, 1); continue; } p.vz -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.z < 0 && p.g) { p.z = 0; p.vz *= -.3; } }
  };
  E.drawParts = function (c, ox, oy, screen) {
    for (const p of E.parts) {
      if (!!p.sp !== !!screen) continue; const a = Math.max(0, Math.min(1, p.life / p.max * 1.5)); c.globalAlpha = a; c.fillStyle = p.c;
      if (p.add) c.globalCompositeOperation = 'lighter';
      const x = Math.round(p.x - ox), y = Math.round(p.y - p.z - oy);
      if (p.shape === 'ring') { c.strokeStyle = p.c; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, p.s * (1 + (1 - a) * 3), 0, 6.28); c.stroke(); } else c.fillRect(x, y, p.s, p.s);
      c.globalCompositeOperation = 'source-over';
    }
    c.globalAlpha = 1;
  };
  // ----- Sprites
  const ell = (c, col, x, y, rx, ry) => { c.fillStyle = col; c.beginPath(); c.ellipse(Math.round(x), Math.round(y), rx, ry, 0, 0, 6.28); c.fill(); };
  E.ell = ell;
  E.shadow = (c, x, y, rx, ry, a) => { c.fillStyle = 'rgba(10,10,30,' + (a == null ? .3 : a) + ')'; c.beginPath(); c.ellipse(Math.round(x), Math.round(y), rx, ry, 0, 0, 6.28); c.fill(); };
  // Personnage vu de dessus incliné, 8 directions. o: {dir,a,t,z,s,flash,alpha,weapon,p}
  E.person = function (c, L, x, y, o) {
    const d = o.dir == null ? 2 : o.dir, a = o.a || 'idle', t = o.t || 0, sc = (L.size || 1) * (o.s || 1);
    if (L.kind === 'wisp') { const b = Math.sin(t * 3) * 2; E.shadow(c, x, y, 4, 2, .2); c.globalCompositeOperation = 'lighter'; ell(c, 'rgba(255,230,120,.35)', x, y - 12 + b, 8, 8); ell(c, '#fff6b0', x, y - 12 + b, 3, 3); c.globalCompositeOperation = 'source-over'; return; }
    if (L.kind === 'cat') { c.fillStyle = L.cloth; c.fillRect(x - 4, y - 6, 8, 5); c.fillRect(x + 2, y - 9, 4, 4); c.fillRect(x + 2, y - 11, 1, 2); c.fillRect(x + 5, y - 11, 1, 2); c.fillRect(x - 6, y - 8 + Math.sin(t * 2), 2, 4); return; }
    const down = d === 1 || d === 2 || d === 3, up = d === 5 || d === 6 || d === 7, side = !down && !up, left = d === 3 || d === 4 || d === 5;
    const sh = (d === 1 || d === 7) ? 1 : (d === 3 || d === 5) ? -1 : 0;
    const run = a === 'run', mv = a === 'walk' || run;
    let ph = mv ? Math.sin(t * (run ? 15 : 9.5)) : 0, bob = 0, armUp = 0, rot = 0, lean = 0, z = o.z || 0, sy = 1;
    if (mv) bob = Math.abs(ph) > .6 ? -1 : 0; else if (a === 'idle') bob = Math.sin(t * 2.2) > .3 ? -1 : 0;
    if (run) lean = 1;
    if (a === 'jump') { armUp = 1; } if (a === 'land') sy = .8;
    if (a === 'win') { z += Math.abs(Math.sin(t * 7)) * 5; armUp = 1; }
    if (a === 'cast') armUp = 1; if (a === 'lose') rot = Math.PI / 2;
    const fl = o.flash, P = (col, px, py, w, h) => { c.fillStyle = fl ? (fl > 1 ? '#ff7a7a' : '#fff') : col; c.fillRect(px, py, w, h); };
    c.save(); if (o.alpha != null) c.globalAlpha = o.alpha; c.translate(Math.round(x), Math.round(y - z));
    if (a === 'hurt') c.translate(left ? 2 : -2, 0); if (a === 'attack') { const p = o.p || 0; c.translate((left ? -1 : 1) * Math.sin(p * 3.14) * 6, 0); }
    c.scale(sc * (side && left ? -1 : 1), sc * sy); if (rot) { c.rotate(rot); c.translate(0, 0); }
    const lift = v => Math.max(0, v) * 2;
    // jambes
    if (side) { const s1 = mv ? ph * 2.5 : 0; P(L.pants, -2 + s1 + lean, -5, 2, 3); P(L.boots, -2 + s1 + lean, -2, 3, 2); P(L.pants, 0 - s1 + lean, -5, 2, 3); P(L.boots, 0 - s1 + lean, -2, 3, 2); }
    else { const lA = a === 'jump' ? 2 : lift(ph), lB = a === 'jump' ? 2 : lift(-ph); P(L.pants, -3, -5 - lA, 2, 3); P(L.boots, -3, -2 - lA, 2, 2); P(L.pants, 1, -5 - lB, 2, 3); P(L.boots, 1, -2 - lB, 2, 2); }
    // torse
    P(L.cloth, -4 + lean, -12 + bob, 8, 7); P(L.cloth2, -4 + lean, -7 + bob, 8, 1); if (L.acc && up) P(L.cloth2, -3, -11 + bob, 6, 4);
    if (L.acc && L.glasses) P(L.acc, -4 + lean, -12 + bob, 8, 1); if (L.acc && L.band) P(L.cloth2, -4 + lean, -10 + bob, 2, 3);
    // bras
    const swing = mv ? ph * 2 : 0, ay = armUp ? -14 : -11, ah = armUp ? 5 : 5;
    if (side) { P(L.cloth2, -1 + (mv ? -swing : 0), ay + bob + (armUp ? 0 : 0), 2, ah); P(L.skin, -1 + (mv ? -swing : 0), ay + ah + bob, 2, 1); }
    else { P(L.cloth2, -6, ay + bob + (armUp ? 0 : swing), 2, ah); P(L.skin, -6, ay + ah + bob + (armUp ? 0 : swing), 2, 1); P(L.cloth2, 4, ay + bob + (armUp ? 0 : -swing), 2, ah); P(L.skin, 4, ay + ah + bob + (armUp ? 0 : -swing), 2, 1); }
    if (a === 'defend') { P('#bfe4ff', -7, -14 + bob, 14, 2); P('#ffffff', -6, -14 + bob, 12, 1); }
    // tête
    const hy = bob + lean * 0, hx = lean;
    const sty = L.style, hair = L.hair, skin = L.skin;
    if (down) {
      P(skin, -4 + hx + sh, -18 + hy, 8, 6); P(hair, -5 + hx + sh, -21 + hy, 10, 4); P(hair, -5 + hx + sh, -18 + hy, 1, 3); P(hair, 4 + hx + sh, -18 + hy, 1, 3);
      const eye = a === 'hurt' || a === 'lose' ? 0 : 1; P('#222', -3 + hx + sh * 1, -16 + hy, 1, eye ? 2 : 1); P('#222', 2 + hx + sh, -16 + hy, 1, eye ? 2 : 1);
      if (L.glasses) { P('#f4d35e', -4 + hx + sh, -17 + hy, 3, 1); P('#f4d35e', 1 + hx + sh, -17 + hy, 3, 1); P('#f4d35e', -4 + hx + sh, -15 + hy, 3, 1); P('#f4d35e', 1 + hx + sh, -15 + hy, 3, 1); }
      if (L.beard) P(L.hair === '#e8e8e8' || L.hair === '#cfcfcf' ? '#ddd' : hair, -3 + hx + sh, -14 + hy, 6, 2); if (a === 'win' || a === 'cast') P('#c04040', -1 + hx + sh, -13 + hy, 2, 1);
    } else if (up) { P(hair, -5 + hx + sh, -21 + hy, 10, 9); P(L.hair2, -3 + hx + sh, -20 + hy, 3, 1); P(skin, -2, -12 + hy, 4, 1); }
    else { P(hair, -5 + hx, -18 + hy, 5, 5); P(skin, 0 + hx, -18 + hy, 5, 6); P(hair, -5 + hx, -21 + hy, 10, 4); P('#222', 3 + hx, -16 + hy, 1, a === 'hurt' ? 1 : 2); P(skin, 5 + hx, -15 + hy, 1, 1); if (L.glasses) P('#f4d35e', 2 + hx, -17 + hy, 3, 1); if (L.beard) P(hair, 0 + hx, -13 + hy, 4, 2); }
    if (sty === 'spiky') { P(hair, -4 + hx, -23 + hy, 2, 2); P(L.hair2, -1 + hx, -24 + hy, 2, 3); P(hair, 2 + hx, -23 + hy, 2, 2); P(L.hair2, 4 + hx - (side ? 1 : 0), -22 + hy, 2, 1); }
    if (sty === 'neat') P(L.hair2, -5 + hx + sh, -21 + hy, 6, 1);
    if (sty === 'bun') P(hair, -2 + hx, -24 + hy, 4, 3); if (sty === 'long') { P(hair, -5 + hx, -18 + hy, 1, 7); P(hair, 4 + hx, -18 + hy, 1, 7); }
    if (sty === 'hat') { P(L.cloth, -7 + hx, -21 + hy, 14, 2); P(L.cloth, -4 + hx, -25 + hy, 8, 4); } if (sty === 'cap') { P(L.cloth, -5 + hx, -22 + hy, 10, 3); P(L.cloth, 3 + hx, -20 + hy, 4, 1); }
    if (sty === 'hood') { P(L.cloth, -6 + hx, -22 + hy, 12, 5); P(L.cloth, -6 + hx, -18 + hy, 1, 6); P(L.cloth, 5 + hx, -18 + hy, 1, 6); } if (sty === 'bald') P(skin, -5 + hx, -21 + hy, 10, 3);
    if (L.band) P(L.acc, -5 + hx + sh, -19 + hy, 10, 1);
    // arme
    if (o.weapon && (a === 'attack' || a === 'cast' || a === 'idle' || a === 'defend' || a === 'win')) {
      const p = a === 'attack' ? o.p || 0 : -.2; c.save(); c.translate(5, -9); c.rotate(-1.9 + p * 2.8 + (a === 'cast' ? -.6 : 0));
      if (o.weapon === 'hammer') { P('#8a5a2a', 0, -1, 13, 2); P('#6a7484', 10, -7, 9, 11); P('#c8d0dc', 10, -7, 9, 2); } else if (L.glasses) { P('#8a5a2a', 0, -1, 14, 2); c.fillStyle = o.weapon; c.beginPath(); c.arc(16, 0, 3.2, 0, 6.28); c.fill(); } else { P('#8a5a2a', 0, -1, 3, 3); P('#d0d8e8', 3, -1, 12, 2); P('#fff', 3, -1, 12, 1); }
      c.restore();
    }
    if (a === 'defend') { c.globalAlpha = .35; c.fillStyle = '#9fd8ff'; c.beginPath(); c.arc(0, -11, 13, 0, 6.28); c.fill(); }
    c.restore(); c.globalAlpha = 1;
  };
  E.headerSprite = (id, c, x, y, s) => E.person(c, G.C.heroes[id].look, x, y, { dir: 2, a: 'idle', t: 0, s: s || 1 });
  // Ennemis & boss. o: {t,flash,s,a,p,face}
  E.enemy = function (c, kind, pal, x, y, o) {
    const t = o.t || 0, s = o.s || 1, fl = o.flash, f = o.face || -1, a = o.a || 'idle';
    const col = k => fl ? (fl > 1 ? '#ff7a7a' : '#fff') : pal[k], e = (k, px, py, rx, ry) => { c.fillStyle = col(k); c.beginPath(); c.ellipse(Math.round(px), Math.round(py), rx, ry, 0, 0, 6.28); c.fill(); }, P = (k, px, py, w, h) => { c.fillStyle = col(k); c.fillRect(Math.round(px), Math.round(py), w, h); };
    const bt = Math.sin(t * 3); c.save(); if (o.alpha != null) c.globalAlpha = o.alpha; c.translate(Math.round(x), Math.round(y)); c.scale(s * f, s); if (a === 'attack') c.translate(-Math.sin((o.p || 0) * 3.14) * 12, 0); if (a === 'die') { c.rotate(0); c.globalAlpha = Math.max(0, 1 - (o.p || 0)); }
    const eyes = (ex, ey, g) => { P(2, ex - 2, ey, 2, 3); P(2, ex + 1, ey, 2, 3); if (!fl) { c.fillStyle = '#111'; c.fillRect(ex - 1, ey + 1, 1, 2); c.fillRect(ex + 2, ey + 1, 1, 2); } };
    switch (kind) {
      case 'slime': e(1, 0, -6, 9 + bt * .6, 7 - bt * .6); e(0, 0, -8, 8, 5); e(2, -3, -11, 2, 1.5); eyes(-1, -9); break;
      case 'jelly': { const b = -14 + bt * 2; e(1, 0, b, 8, 6); e(0, 0, b - 1, 7, 4); for (let i = -6; i <= 6; i += 3) P(1, i, b + 4, 1, 8 + Math.sin(t * 4 + i) * 2); eyes(0, b - 1); } break;
      case 'smoke': e(0, -4 + bt, -8, 8, 7); e(1, 5, -6 - bt, 7, 6); e(0, -2, -13 + bt, 6, 5); P(2, -4, -9, 3, 2); P(2, 1, -9, 3, 2); break;
      case 'bat': case 'vulture': { const w = Math.sin(t * 12) * 5, b = -14 + bt * 2, k = kind === 'vulture' ? 1.3 : 1; E.shadow(c, 0, 0, 6 * k, 2, .25); e(0, 0, b, 5 * k, 4 * k); e(2, 0, b + 2, 3, 2); c.fillStyle = col(0); c.beginPath(); c.moveTo(-3, b); c.lineTo(-13 * k, b - 4 - w); c.lineTo(-9 * k, b + 4); c.fill(); c.beginPath(); c.moveTo(3, b); c.lineTo(13 * k, b - 4 - w); c.lineTo(9 * k, b + 4); c.fill(); P(2, -2, b - 1, 1, 1); P(2, 2, b - 1, 1, 1); if (kind === 'vulture') P(2, -1, b + 2, 3, 2); } break;
      case 'fairy': { const b = -16 + bt * 2, w = Math.sin(t * 14) * 3; c.globalAlpha *= .7; e(2, -7, b - 2 - w, 4, 6); e(2, 7, b - 2 + w, 4, 6); c.globalAlpha = o.alpha == null ? 1 : o.alpha; e(1, 0, b + 5, 3, 5); e(2, 0, b - 2, 3, 3); P(1, -1, b - 2, 1, 1); P(1, 1, b - 2, 1, 1); } break;
      case 'mantis': P(0, -2, -16, 4, 14); e(0, 0, -17, 4, 3); P(2, -2, -18, 1, 1); P(2, 1, -18, 1, 1); P(1, -8, -14 + bt, 6, 2); P(1, -9, -18 + bt, 2, 5); P(1, 3, -14 + bt, 6, 2); P(1, 7, -18 + bt, 2, 5); P(1, -4, -3, 2, 3); P(1, 2, -3, 2, 3); break;
      case 'scorpion': e(0, 0, -5, 8, 4); e(1, -10, -6, 3, 2); e(1, 10, -6, 3, 2); P(1, -8, -8, 4, 2); P(1, 4, -8, 4, 2); for (let i = 0; i < 4; i++) P(1, -5 + i * 3, -2, 1, 3); c.strokeStyle = col(1); c.lineWidth = 2; c.beginPath(); c.moveTo(7, -6); c.quadraticCurveTo(14, -10, 8 + bt, -16); c.stroke(); P(2, 7 + bt, -17, 3, 2); P(2, -2, -7, 1, 1); P(2, 1, -7, 1, 1); break;
      case 'crab': e(1, 0, -6, 10, 6); e(0, 0, -8, 9, 4); P(1, -13, -12 + bt, 4, 4); P(1, 9, -12 + bt, 4, 4); P(2, -4, -13, 1, 3); P(2, 3, -13, 1, 3); for (let i = 0; i < 3; i++) { P(1, -9 + i * 2, -1, 1, 3); P(1, 5 + i * 2, -1, 1, 3); } break;
      case 'fish': { const b = -14 + bt * 3; E.shadow(c, 0, 0, 6, 2, .2); e(0, 0, b, 9, 5); e(1, 0, b + 2, 7, 2); c.fillStyle = col(1); c.beginPath(); c.moveTo(8, b); c.lineTo(14, b - 4); c.lineTo(14, b + 4); c.fill(); P(2, -12, b - 1, 5, 2); P(2, -5, b - 2, 2, 2); } break;
      case 'wolf': e(0, 0, -8, 10, 6); e(1, 0, -6, 8, 3); e(0, -10, -12, 5, 4); P(0, -13, -17, 2, 3); P(0, -9, -17, 2, 3); P(2, -12, -13, 2, 1); P(2, 6, -12 + bt, 4, 2); for (const lx of [-6, -3, 3, 6]) P(1, lx, -3, 2, 4 - (Math.sin(t * 6 + lx) > .6 ? 1 : 0)); P(0, 9, -12, 5, 3); break;
      case 'lizard': e(0, 0, -6, 10, 4); e(0, -10, -8, 4, 3); P(2, -12, -9, 1, 1); for (let i = -6; i <= 6; i += 4) { P(2, i, -12 - Math.abs(Math.sin(t * 8 + i)) * 3, 2, 4); } P(1, 8, -6, 7, 2); for (const lx of [-6, -2, 3, 6]) P(1, lx, -3, 2, 3); break;
      case 'mummy': case 'golem': case 'robot': case 'guard': {
        const big = kind === 'golem'; P(0, -7, -22, 14, 14); P(1, -7, -12, 14, 2); P(1, -7, -16, 14, 1); P(0, -5, -30 + bt, 10, 8); P(2, -3, -27 + bt, 2, 2); P(2, 1, -27 + bt, 2, 2);
        P(1, -12, -21 + bt, 5, 11); P(1, 7, -21 - bt, 5, 11); P(1, -6, -8, 5, 8); P(1, 1, -8, 5, 8); if (kind === 'robot') { P(2, -2, -19, 4, 4); P(1, -3, -34 + bt, 1, 5); } if (big) { P(2, -4, -34, 2, 4); P(2, 2, -35, 2, 5); } if (kind === 'mummy') { P(2, -7, -20, 14, 1); P(2, -7, -17, 14, 1); P(2, -5, -28, 10, 1); }
      } break;
      case 'dummy': P(1, -1, -22, 2, 22); P(0, -8, -18, 16, 4); e(0, 0, -26, 6, 6); P(2, -5, -9, 10, 5); break;
      case 'b_root': { P(0, -12, -40, 24, 40); P(1, -22, -40, 12, 6); P(1, 10, -40, 12, 6); for (let i = -2; i <= 2; i++) { P(0, i * 9 - 2, -4, 4, 6); P(0, i * 10 - 3 + Math.sin(t + i) * 2, -52 + Math.abs(i), 6, 14); } e(1, 0, -52, 22, 14); e(1, -14, -58, 12, 8); e(1, 14, -56, 12, 8); P(2, -7, -30, 4, 5); P(2, 3, -30, 4, 5); P(0, -4, -22, 8, 2); } break;
      case 'b_colossus': P(0, -14, -40, 28, 30); P(1, -14, -26, 28, 3); P(1, -8, -10, 7, 10); P(1, 1, -10, 7, 10); P(0, -9, -52, 18, 14); P(1, -20, -40 + bt * 2, 8, 22); P(1, 12, -40 - bt * 2, 8, 22); P(2, -6, -46, 4, 3); P(2, 2, -46, 4, 3); P(2, -2, -36, 4, 20); P(2, -10, -30, 2, 12); break;
      case 'b_sentinel': P(0, -9, -40, 18, 28); P(1, -9, -20, 18, 3); P(1, -6, -12, 5, 12); P(1, 1, -12, 5, 12); e(0, 0, -48, 8, 8); P(2, -4, -48, 8, 2); c.fillStyle = col(2); c.beginPath(); c.moveTo(-9, -36); c.lineTo(-26, -50 + bt * 3); c.lineTo(-9, -26); c.fill(); c.beginPath(); c.moveTo(9, -36); c.lineTo(26, -50 - bt * 3); c.lineTo(9, -26); c.fill(); P(2, 14, -46, 3, 36); break;
      case 'b_leviathan': { for (let i = 0; i < 6; i++) e(i % 2 ? 0 : 1, 18 - i * 7, -10 - Math.sin(t * 2 + i) * 8 - i * 2, 9 - i, 8 - i * .6); e(0, -12, -34 + bt * 2, 12, 9); e(1, -18, -34 + bt * 2, 8, 5); P(2, -16, -39 + bt * 2, 3, 3); P(0, -10, -46 + bt * 2, 3, 8); P(0, -4, -46 + bt * 2, 3, 6); P(2, -22, -30 + bt * 2, 8, 1); } break;
      case 'b_titan': P(0, -16, -44, 32, 36); P(1, -16, -24, 32, 3); P(2, -8, -36, 16, 14); P(1, -10, -8, 8, 8); P(1, 2, -8, 8, 8); P(0, -9, -58, 18, 14); P(2, -5, -53, 3, 3); P(2, 2, -53, 3, 3); P(1, -26, -44 + bt * 2, 10, 26); P(1, 16, -44 - bt * 2, 10, 26); P(0, 22, -62 - bt * 2, 8, 20); P(1, 18, -64 - bt * 2, 16, 8); P(1, -4, -66, 2, 8); P(1, 2, -68, 2, 10); break;
      case 'b_keeper': { const b = -34 + bt * 3; c.globalCompositeOperation = 'lighter'; e(2, 0, b - 4, 24, 24); c.globalCompositeOperation = 'source-over'; c.fillStyle = col(1); c.beginPath(); c.moveTo(-14, b + 22); c.lineTo(0, b - 14); c.lineTo(14, b + 22); c.fill(); e(0, 0, b - 18, 7, 8); P(1, -4, b - 18, 8, 3); P(2, -2, b - 16, 1, 2); P(2, 1, b - 16, 1, 2); c.strokeStyle = col(2); c.lineWidth = 2; c.beginPath(); c.arc(0, b - 32, 10, 0, 6.28); c.stroke(); P(2, -3, b - 4, 6, 8); P(0, -1, b - 4, 2, 8); } break;
    }
    c.restore(); c.globalAlpha = 1;
  };
})();
