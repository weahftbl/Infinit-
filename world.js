/* world.js — génération des cartes, tuiles, objets, collisions, IA des ennemis, rendu vue de dessus inclinée, lumière */
(function () {
  const W = G.World = {}, TS = 16, E = G.E, U = G.U, C = G.C;
  // Tuiles : 0 herbe 1 forêt 2 sable 3 neige 4 glace 5 eau peu profonde 6 eau profonde 7 lave 8 roche 9 terre 10 planches 11 dalles 12 cendre 13 sable rouge 14 métal 15 sable mouillé 16 pavés 17 tapis 18 vide 19 neige tassée
  const PAL = [['#5dbb4a', '#54ad45', '#7bd35e'], ['#3c8a43', '#357d3c', '#4fa650'], ['#e8c778', '#dcb968', '#f4dc9a'], ['#f0f6ff', '#e0ebf7', '#ffffff'], ['#a9dcf0', '#97cfe8', '#d5f2fc'], ['#5ec7d8', '#52b8cc', '#9ae6ef'], ['#2a6fb4', '#2463a6', '#3b86c8'], ['#f0501e', '#ff7a2a', '#ffd23a'], ['#8d8f9a', '#7e808b', '#a8aab4'], ['#c9a26b', '#bd9660', '#dcb882'], ['#a56a3a', '#955d32', '#bf8650'], ['#b8b4c4', '#a9a5b7', '#cfcbdb'], ['#4b4650', '#403b45', '#5f5966'], ['#d9824b', '#cc7440', '#eea06a'], ['#6b7380', '#5d6572', '#8791a0'], ['#c9ad73', '#bd9f66', '#ddc58f'], ['#b9a98c', '#ab9b7e', '#cdbfa5'], ['#a3243a', '#912034', '#c4455b'], ['#14102a', '#100c22', '#241c44'], ['#cfdcec', '#c0cfe2', '#e8f0fa']];
  const BL = { 1: ['#9a9ca8', '#6e707c'], 2: ['#c8683a', '#8a4226'], 3: ['#cfeaff', '#8ac0e0'], 4: ['#6a4a2a', '#3e2a16'], 5: ['#cfcad8', '#8e8aa0'], 6: ['#4a3a3a', '#2a2020'], 7: ['#2f8a3a', '#1c5a28'] };
  const SOL = { tree: 1, rock: 1, cactus: 1, pillar: 1, palm: 1, icecrystal: 1, machine: 1, boat: 1, geyser: 1, bush: 2, pipe: 2, coral: 0 };
  const hash = (a, b, s) => { let x = (a * 374761393 + b * 668265263 + (s || 0) * 2246822519) | 0; x = (x ^ (x >>> 13)) * 1274126177 | 0; return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
  W.maps = {}; W.map = null; W.party = []; W.near = null; W.region = 'village'; W.t = 0;
  const inb = (m, x, y) => x >= 0 && y >= 0 && x < m.w && y < m.h;
  function mk(id, w, h, base) { return { id, w, h, g: new Uint8Array(w * h).fill(base), s: new Uint8Array(w * h), b: new Uint8Array(w * h), keep: new Uint8Array(w * h), res: new Uint8Array(w * h), pm: new Uint8Array(w * h), ents: [], seed: id.length * 977, regs: [] }; }
  function setT(m, x, y, t) { if (!inb(m, x, y)) return; const i = y * m.w + x; m.g[i] = t; m.s[i] = (t === 6 || t === 7) ? 1 : 0; }
  function blk(m, x, y, t) { if (!inb(m, x, y)) return; const i = y * m.w + x; m.b[i] = t; m.s[i] = 1; }
  function res(m, x, y, r) { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (inb(m, x + i, y + j)) m.res[(y + j) * m.w + x + i] = 1; }
  function blob(m, cx, cy, r, t, onlyDeep) { for (let y = Math.floor(cy - r - 2); y <= cy + r + 2; y++) for (let x = Math.floor(cx - r - 2); x <= cx + r + 2; x++) { if (!inb(m, x, y)) continue; const d = Math.hypot(x - cx, y - cy), rr = r * (.88 + .24 * hash(x, y, m.seed)); if (d < rr && (!onlyDeep || m.g[y * m.w + x] === 6)) setT(m, x, y, t); } }
  function carve(m, x1, y1, x2, y2, w, t, hfirst) {
    const cell = (x, y) => { for (let k = 0; k < w; k++) for (const [ox, oy] of [[k, 0], [0, k]]) { } };
    const put = (x, y) => { for (let a = 0; a < w; a++) for (let b = 0; b < w; b++) { const xx = x + a, yy = y + b; if (!inb(m, xx, yy)) continue; const i = yy * m.w + xx; if (m.keep[i]) continue; const wasW = m.g[i] === 6 || m.g[i] === 5 && t !== 5; m.g[i] = (m.g[i] === 6 || m.g[i] === 7) ? 10 : (m.g[i] === 5 ? 10 : t); m.s[i] = 0; m.b[i] = 0; m.pm[i] = 1; } };
    let x = x1, y = y1; const mv = (tx, ty) => { while (x !== tx || y !== ty) { put(x, y); if (x !== tx) x += Math.sign(tx - x); else y += Math.sign(ty - y); } };
    if (hfirst === false) { mv(x1, y2); mv(x2, y2); } else { mv(x2, y1); mv(x2, y2); } put(x2, y2);
  }
  function add(m, o) { const e = Object.assign({ tx: o.tx, ty: o.ty }, o); if (e.x == null) { e.x = (o.tx + .5) * TS; e.y = (o.ty + 1) * TS - 1; } m.ents.push(e); return e; }
  function solidT(m, x, y, v) { if (inb(m, x, y)) m.s[y * m.w + x] = v; }
  function bld(m, style, tx, ty, w, h, o) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { solidT(m, tx + i, ty + j, 1); if (inb(m, tx + i, ty + j)) { m.keep[(ty + j) * m.w + tx + i] = 1; m.b[(ty + j) * m.w + tx + i] = 0; } }
    res(m, tx + (w >> 1), ty + h, 1);
    return add(m, Object.assign({ type: 'bld', style, tx, ty, w, h, x: (tx + w / 2) * TS, y: (ty + h) * TS }, o));
  }
  function scatter(m, rect, type, v, n, rng) {
    const [x1, y1, x2, y2] = rect; let placed = 0, tries = n * 12;
    while (placed < n && tries-- > 0) {
      const x = x1 + 2 + Math.floor(rng() * (x2 - x1 - 3)), y = y1 + 2 + Math.floor(rng() * (y2 - y1 - 3)), i = y * m.w + x, g = m.g[i];
      if (m.s[i] || m.pm[i] || m.res[i] || m.b[i] || m.keep[i]) continue;
      if (type === 'coral' ? g !== 5 : (g === 5 || g === 6 || g === 7 || g === 10 || g === 4 && type !== 'icecrystal')) continue;
      if (type === 'palm' && g !== 2 && g !== 15) continue; if (type === 'boat' && g !== 5) continue;
      const sv = SOL[type]; if (sv) m.s[i] = sv; add(m, { type, v, tx: x, ty: y }); placed++;
    }
  }
  // ---------- Génération de la carte principale
  function buildMain() {
    const m = mk('main', 100, 96, 0), rng = U.rng(777), S = G.S;
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (x < 1 || y < 1 || x >= m.w - 1 || y >= m.h - 1) blk(m, x, y, 7);
    for (const rid in C.regions) genRegion(m, rid, C.regions[rid], rng);
    // village
    const vx = 34, vy = 48; for (let y = vy; y < vy + 24; y++) for (let x = vx; x < vx + 32; x++) setT(m, x, y, 0);
    blob(m, 50, 60, 6, 16); [[37, 52, 4, 3, 'home'], [56, 51, 5, 3, 'mairie'], [37, 61, 4, 3, 'shop'], [57, 61, 5, 3, 'inn'], [44, 67, 3, 3, 'house'], [52, 67, 3, 3, 'house']].forEach(([x, y, w, h, st]) => {
      const b = bld(m, st === 'house' ? 'house' : 'house', x, y, w, h, { sign: st, roof: { home: '#3a8ad0', mairie: '#9a3ab0', shop: '#3aa04a', inn: '#d04a3a', house: '#c0503a' }[st] });
      if (st !== 'house') add(m, { type: 'door', where: st, tx: x + (w >> 1), ty: y + h, it: 1, x: (x + (w >> 1) + .5) * TS, y: (y + h + 1) * TS - 4 });
    });
    for (const [x, y] of [[49, 59], [50, 59], [49, 60], [50, 60]]) solidT(m, x, y, 1); add(m, { type: 'fountain', x: 50 * TS, y: 61 * TS, tx: 49, ty: 59, it: 1 });
    add(m, { type: 'board', tx: 46, ty: 54, it: 1 }); add(m, { type: 'dummy', tx: 62, ty: 67, it: 1 }); solidT(m, 46, 54, 1); solidT(m, 62, 67, 1);
    for (const [x, y] of [[44, 58], [55, 58]]) { add(m, { type: 'stall', tx: x, ty: y }); solidT(m, x, y, 1); }
    for (const [x, y, st] of [[47, 52, 'lamp'], [53, 52, 'lamp'], [46, 63, 'lamp'], [54, 63, 'lamp']]) { add(m, { type: 'lamp', tx: x, ty: y, minF: 0 }); solidT(m, x, y, 1); }
    add(m, { type: 'stand', tx: 41, ty: 66, it: 1 }); solidT(m, 41, 66, 1); add(m, { type: 'arena', tx: 63, ty: 62, it: 1 }); solidT(m, 63, 62, 1); add(m, { type: 'racepost', tx: 43, ty: 56, it: 1 }); solidT(m, 43, 56, 1);
    // château
    const cs = bld(m, 'castle', 44, 36, 12, 9, {}); add(m, { type: 'cdoor', tx: 50, ty: 45, it: 1 }); add(m, { type: 'sign', tx: 47, ty: 46, text: C.signs.castle, it: 1 }); solidT(m, 47, 46, 1);
    for (let x = 44; x < 56; x++) { setT(m, x, 45, 11); setT(m, x, 46, 11); } for (let y = 45; y < 58; y++) { setT(m, 50, y, 16); setT(m, 51, y, 16); m.pm[y * m.w + 50] = m.pm[y * m.w + 51] = 1; }
    // chemins entre zones
    carve(m, 34, 60, 16, 50, 2, 9); carve(m, 36, 50, 36, 30, 2, 9, true); carve(m, 36, 30, 24, 27, 2, 9, true); carve(m, 24, 30, 75, 30, 2, 9, true); carve(m, 64, 50, 64, 30, 2, 9, true); carve(m, 64, 30, 75, 27, 2, 9, true);
    carve(m, 66, 60, 84, 51, 2, 9); carve(m, 50, 72, 50, 77, 2, 9);
    for (const n of C.regions && ['syl', 'sol', 'niv', 'aq', 'cen']) { const R = C.regions[n], h = R.lay.hub; carve(m, R.rect[0] + h[0], R.rect[1] + h[1], R.rect[0] + h[0], R.rect[1] + h[1], 2, 9); }
    // PNJ village
    [['orlane', 58, 55], ['gaspard', 39, 65], ['brindille', 59, 65], ['lorrin', 45, 61], ['fiorella', 52, 63], ['rhea', 52, 46], ['moustache', 54, 56]].forEach(([id, x, y]) => addNpc(m, id, x, y));
    scatter(m, [2, 2, 98, 94], 'tree', 0, 0, rng); wildDecor(m, rng); m.reach = reachFrom(m, 50, 62);
    m.enemiesDone = true; spawnVillageWild(m, rng); m.fishPending = true;
    return m;
  }
  function wildDecor(m, rng) {
    // arbres et buissons dans les zones libres hors régions
    for (let k = 0; k < 900; k++) {
      const x = 2 + Math.floor(rng() * 96), y = 2 + Math.floor(rng() * 92), i = y * m.w + x; if (m.g[i] !== 0 || m.s[i] || m.pm[i] || m.res[i] || m.b[i] || m.keep[i]) continue;
      if (x > 33 && x < 67 && y > 33 && y < 73) { if (rng() < .75) continue; } const t = rng() < .35 ? 'bush' : 'tree'; m.s[i] = SOL[t]; add(m, { type: t, v: rng() < .3 ? 1 : 0, tx: x, ty: y });
    }
  }
  function spawnVillageWild() { }
  function addNpc(m, id, x, y) { const d = C.npcs[id]; if (!d) return; m.s[y * m.w + x] = 0; return add(m, { type: 'npc', id, npc: d, tx: x, ty: y, it: 1, look: d.look, dir: 2, hx: (x + .5) * TS, hy: (y + 1) * TS - 1, wt: Math.random() * 3 }); }
  function genRegion(m, rid, R, rng) {
    const L = R.lay, [rx, ry, rw, rh] = R.rect, A = (x, y) => [rx + x, ry + y], pt = { syl: 9, sol: 9, niv: 19, aq: 10, cen: 14 }[rid], pts = [];
    for (let y = ry; y < ry + rh; y++) for (let x = rx; x < rx + rw; x++) setT(m, x, y, L.base);
    (L.patches || []).forEach(([t, n, a, b]) => { for (let k = 0; k < n; k++) blob(m, rx + rng() * rw, ry + rng() * rh, a + rng() * (b - a), t); });
    // zone mer
    if (rid === 'aq') { for (const [x, y, r] of L.lakes) blob(m, rx + x, ry + y, r + 1.8, 5, true); }
    (L.lakes || []).forEach(([x, y, r, k]) => { const ax = rx + x, ay = ry + y; if (k === 'water') { blob(m, ax, ay, r + 1.2, 5); blob(m, ax, ay, r * .7, 6); } else if (k === 'ice') blob(m, ax, ay, r, 4); else if (k === 'lava') { blob(m, ax, ay, r + 1.5, 8); blob(m, ax, ay, r, 7); } else { blob(m, ax, ay, r, 15); blob(m, ax, ay, r - 1.1, 2); if (r > 6) blob(m, ax, ay, r * .45, 0); } });
    const bt = { cliff2: 2, cliff3: 3, cliff6: 6, tree: 7 }[L.bt];
    if (bt) for (let y = ry; y < ry + rh; y++) for (let x = rx; x < rx + rw; x++) if (x < rx + 1 || y < ry + 1 || x >= rx + rw - 1 || y >= ry + rh - 1) { if (m.b[y * m.w + x] === 0) blk(m, x, y, bt); }
    (L.cliffs || []).forEach(([x1, y1, x2, y2]) => { for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) blk(m, rx + x, ry + y, 2); });
    // salle du boss
    const Ro = L.room, gate = []; let gx, gy;
    if (Ro) {
      const x1 = rx + Ro.x1, x2 = rx + Ro.x2, y1 = ry + Ro.y1, y2 = ry + Ro.y2;
      for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) { const edge = x === x1 || x === x2 || y === y1 || y === y2, i = y * m.w + x; if (edge) { blk(m, x, y, Ro.bt); m.keep[i] = 1; } else { setT(m, x, y, Ro.floor); m.b[i] = 0; m.s[i] = 0; m.pm[i] = 1; m.keep[i] = 1; } }
      const wy = Ro.side === 'b' ? y2 : y1; for (let x = Ro.g[0]; x <= Ro.g[1]; x++) gate.push([rx + x, wy]);
      gy = Ro.side === 'b' ? y2 + 1 : y1 - 1; gx = rx + ((Ro.g[0] + Ro.g[1]) >> 1);
      add(m, { type: 'gate', rid, cells: gate, open: false, it: 1, x: (gx + .5) * TS, y: (gy + (Ro.side === 'b' ? 1 : 0)) * TS, tx: gx, ty: gy });
      pts.push([gx, gy]); for (const [x, y] of gate) { m.keep[y * m.w + x] = 1; }
      for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) m.res[y * m.w + x] = 1;
    }
    const hub = A(...L.hub); res(m, hub[0], hub[1], 3);
    (L.bld || []).forEach(([st, x, y, w, h]) => { if (st === 'palace') { bld(m, st, rx + x, ry + y, w, h, { rid }); return; } const e = bld(m, st, rx + x, ry + y, w, h, { rid }); pts.push([rx + x + (w >> 1), ry + y + h + 1]); });
    (L.npcs || []).forEach(([id, x, y]) => { res(m, rx + x, ry + y, 1); if (!(L.secret && inBox(L.secret.box, x, y))) pts.push([rx + x, ry + y + 1]); });
    (L.chests || []).forEach(([id, x, y]) => { res(m, rx + x, ry + y, 1); if (!(L.secret && inBox(L.secret.box, x, y))) pts.push([rx + x, ry + y + 1]); });
    (L.picks || []).forEach(([it, x, y]) => { res(m, rx + x, ry + y, 1); pts.push([rx + x, ry + y]); });
    (L.stones || []).forEach(([s, x, y]) => { res(m, rx + x, ry + y, 1); pts.push([rx + x, ry + y + 1]); });
    (L.signs || []).forEach(([x, y]) => { res(m, rx + x, ry + y, 1); pts.push([rx + x, ry + y + 1]); });
    let sec; if (L.secret) { const [bx1, by1, bx2, by2] = L.secret.box, ex = rx + L.secret.ent[0], ey = ry + L.secret.ent[1]; sec = { ex, ey }; for (let y = by1 - 1; y <= by2 + 1; y++) for (let x = bx1 - 1; x <= bx2 + 1; x++) { const ax = rx + x, ay = ry + y, inside = x >= bx1 && x <= bx2 && y >= by1 && y <= by2; if (inside) { setT(m, ax, ay, L.base === 6 ? 2 : (L.base === 12 ? 14 : (L.base === 2 ? 11 : 1))); m.s[ay * m.w + ax] = 0; m.res[ay * m.w + ax] = 1; m.pm[ay * m.w + ax] = 1; m.keep[ay * m.w + ax] = 1; } else { blk(m, ax, ay, { syl: 4, sol: 2, niv: 3, aq: 1, cen: 6 }[rid]); m.keep[ay * m.w + ax] = 1; m.res[ay * m.w + ax] = 1; } } pts.push([ex, ey + 1]); }
    // réseau de chemins
    const conn = [hub], rest = pts.filter(p => !(p[0] === hub[0] && p[1] === hub[1]));
    while (rest.length) { let bi = 0, bd = 1e9, bc = null; rest.forEach((p, i) => conn.forEach(c => { const d = Math.abs(p[0] - c[0]) + Math.abs(p[1] - c[1]); if (d < bd) { bd = d; bi = i; bc = c; } })); const p = rest.splice(bi, 1)[0]; carve(m, bc[0], bc[1], p[0], p[1], 2, pt, rng() < .5); conn.push(p); }
    // objets
    if (sec) { add(m, { type: 'secret', rid, id: rid + '_sec', tx: sec.ex, ty: sec.ey, it: 1, x: (sec.ex + .5) * TS, y: (sec.ey + 1) * TS - 1 }); }
    (L.decor || []).forEach(([t, v, n]) => scatter(m, [rx, ry, rx + rw, ry + rh], t === 'tree' && rid === 'aq' ? 'palm' : t, v, n, rng));
    const hz = hub; add(m, { type: 'crystal', rid, tx: hz[0], ty: hz[1], it: 1 }); solidT(m, hz[0], hz[1], 1);
    (L.npcs || []).forEach(([id, x, y]) => addNpc(m, id, rx + x, ry + y));
    (L.chests || []).forEach(([id, x, y, c]) => { add(m, { type: 'chest', id, content: c, tx: rx + x, ty: ry + y, it: 1 }); solidT(m, rx + x, ry + y, 1); });
    (L.picks || []).forEach(([it, x, y], i) => add(m, { type: 'pick', id: rid + '_p' + i, item: it, tx: rx + x, ty: ry + y }));
    (L.stones || []).forEach(([s, x, y, col]) => { add(m, { type: 'stone', rid, sid: s, col, tx: rx + x, ty: ry + y, it: 1 }); solidT(m, rx + x, ry + y, 1); });
    (L.signs || []).forEach(([x, y, tx]) => { add(m, { type: 'sign', rid, tx: rx + x, ty: ry + y, text: tx === 'hint' ? C.hints[rid] : tx, it: 1 }); solidT(m, rx + x, ry + y, 1); });
    if (Ro) { const b = Ro.boss; add(m, { type: 'boss', rid, boss: R.boss, tx: rx + b[0], ty: ry + b[1], it: 1 }); }
    if (rid === 'sol') add(m, { type: 'geyser', tx: rx + 22, ty: ry + 21 }), solidT(m, rx + 22, ry + 21, 1);
    if (rid === 'niv') add(m, { type: 'cab', x: 0, y: 99999, a: [rx * TS + 43 * TS, 11 * TS], b: [rx * TS + 13 * TS, 22 * TS] });
    if (rid === 'cen') add(m, { type: 'cart', x: 0, y: (ry + 8) * TS + 8, xa: (rx + 4) * TS, xb: (rx + 56) * TS });
    m.regs.push({ rid, rect: R.rect, spawns: L.spawns, hub });
  }
  const inBox = (b, x, y) => x >= b[0] - 1 && x <= b[2] + 1 && y >= b[1] - 1 && y <= b[3] + 1;
  function reachFrom(m, sx, sy) {
    const r = new Uint8Array(m.w * m.h), q = [[sx, sy]]; r[sy * m.w + sx] = 1;
    while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (!inb(m, nx, ny)) continue; const i = ny * m.w + nx; if (r[i] || m.s[i] === 1) continue; r[i] = 1; q.push([nx, ny]); } }
    return r;
  }
  function addFish(m) {
    const rng = U.rng(1234);
    [['syl', 1], ['sol', 1], ['aq', 2]].forEach(([rid, n]) => { const R = C.regions[rid], [rx, ry, rw, rh] = R.rect, hub = [rx + R.lay.hub[0], ry + R.lay.hub[1]], reach = reachFrom(m, hub[0], hub[1]); let k = 0, tries = 4000;
      while (k < n && tries--) { const x = rx + 2 + Math.floor(rng() * (rw - 4)), y = ry + 2 + Math.floor(rng() * (rh - 4)), i = y * m.w + x, g = m.g[i]; if (!reach[i] || m.s[i] || m.res[i] || m.keep[i] || m.b[i] || g === 5 || g === 6 || g === 10) continue; if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => m.g[(y + dy) * m.w + x + dx] === 5 || m.g[(y + dy) * m.w + x + dx] === 6)) continue; add(m, { type: 'fish', rid, tx: x, ty: y, it: 1 }); m.s[i] = 1; k++; } });
  }
  function spawnEnemies(m) {
    addFish(m);
    const rng = U.rng(4242);
    for (const rg of m.regs) {
      const R = C.regions[rg.rid]; if (!rg.spawns) continue; const [rx, ry, rw, rh] = rg.rect, reach = reachFrom(m, rg.hub[0] + rg.rect[0] * 0 + 0, rg.hub[1]);
      rg.spawns.forEach(([kind, n]) => { let k = 0, tries = 500; while (k < n && tries--) { const x = rx + 3 + Math.floor(rng() * (rw - 6)), y = ry + 3 + Math.floor(rng() * (rh - 6)), i = y * m.w + x; if (!reach[i] || m.s[i] || m.res[i] || m.keep[i]) continue; if (Math.hypot(x - rg.hub[0], y - rg.hub[1]) < 9) continue; if (kind === 'poisson' && m.g[i] !== 5) { } add(m, { type: 'enemy', kind, eid: 'e_' + rg.rid + '_' + kind + k, hx: (x + .5) * TS, hy: (y + .5) * TS, x: (x + .5) * TS, y: (y + .5) * TS, st: 'idle', t: Math.random() * 3, dir: 2, rid: rg.rid }); k++; } });
    }
  }
  // ---------- Carte du tutoriel (clairière) et du hall
  function buildGlade() {
    const m = mk('glade', 44, 26, 1), rng = U.rng(55);
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) { if (x < 1 || y < 1 || x >= m.w - 1 || y >= m.h - 1) blk(m, x, y, 7); }
    blob(m, 10, 13, 5, 0); blob(m, 34, 13, 6, 0);
    for (let y = 1; y < m.h - 1; y++) { for (const x of [21, 22]) { setT(m, x, y, 5); m.s[y * m.w + x] = 3; } }
    carve(m, 3, 13, 40, 13, 2, 9); for (const x of [21, 22]) { setT(m, x, 13, 5); setT(m, x, 14, 5); m.s[13 * m.w + x] = 3; m.s[14 * m.w + x] = 3; m.pm[13 * m.w + x] = 1; m.pm[14 * m.w + x] = 1; }
    res(m, 3, 13, 2); res(m, 40, 13, 2); res(m, 14, 13, 2);
    scatter(m, [2, 2, 42, 24], 'tree', 0, 40, rng); scatter(m, [2, 2, 42, 24], 'bush', 0, 14, rng);
    add(m, { type: 'log', tx: 15, ty: 13 }); solidT(m, 15, 13, 2); solidT(m, 15, 14, 2); add(m, { type: 'log', tx: 15, ty: 14 });
    add(m, { type: 'sign', tx: 9, ty: 12, text: 'Bienvenue dans la clairière ! Appuyez sur E (ou A) devant un panneau pour le lire.', it: 1, tut: 4 }); solidT(m, 9, 12, 1);
    add(m, { type: 'chest', id: 'glade1', content: { items: { potion: 2 }, gold: 30 }, tx: 28, ty: 11, it: 1, tut: 5 }); solidT(m, 28, 11, 1);
    addNpc(m, 'pip', 5, 12); addNpc(m, 'pip', 5, 12).skip = 1; m.ents.pop();
    add(m, { type: 'enemy', kind: 'gluant', eid: 'glade_slime', hx: 33 * TS, hy: 13 * TS, x: 33 * TS, y: 13 * TS, st: 'idle', t: 0, dir: 2, rid: 'glade', tut: 1 });
    add(m, { type: 'portal', to: { map: 'main', x: 53, y: 56 }, tx: 40, ty: 13, x: 40.5 * TS, y: 13.5 * TS, r: 14, glade: 1 });
    m.reach = reachFrom(m, 4, 13); m.glade = 1; return m;
  }
  function buildHall() {
    const m = mk('hall', 36, 66, 11), rng = U.rng(9);
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) { if (x < 2 || y < 2 || x >= m.w - 2 || y >= m.h - 2) { blk(m, x, y, 5); m.keep[y * m.w + x] = 1; } else setT(m, x, y, y < 25 ? 17 - 6 * (x < 16 || x > 19 ? 1 : 0) : y < 44 ? 16 : 11); }
    for (let y = 2; y < 25; y++) for (const x of [17, 18]) setT(m, x, y, 17);
    for (const wy of [43, 25]) for (let x = 2; x < m.w - 2; x++) { blk(m, x, wy, 5); m.keep[wy * m.w + x] = 1; }
    for (const [rid, wy] of [['h1', 43], ['h2', 25]]) add(m, { type: 'gate', rid, cells: [16, 17, 18, 19].map(x => [x, wy]), open: false, it: 1, x: 18 * TS, y: (wy + 2) * TS, tx: 18, ty: wy + 1 });
    for (const [x, y] of [[6, 48], [30, 48], [6, 56], [30, 56], [6, 32], [30, 32], [6, 38], [30, 38], [8, 10], [27, 10], [8, 18], [27, 18]]) { add(m, { type: 'pillar', tx: x, ty: y }); solidT(m, x, y, 1); }
    const st = (rid, sid, x, y, col) => { add(m, { type: 'stone', rid, sid, col, tx: x, ty: y, it: 1 }); solidT(m, x, y, 1); }, sg = (x, y, t) => { add(m, { type: 'sign', tx: x, ty: y, text: t, it: 1 }); solidT(m, x, y, 1); }, ch = (id, x, y, c) => { add(m, { type: 'chest', id, content: c, tx: x, ty: y, it: 1 }); solidT(m, x, y, 1); };
    st('h1', 0, 8, 52, '#ffd84a'); st('h1', 1, 28, 52, '#9ae6ff'); st('h1', 2, 18, 47, '#ff9ae6'); sg(15, 56, C.halls.h1.hint); ch('hall1', 4, 46, { items: { grande: 2 }, gold: 150 }); ch('hall2', 32, 58, { items: { ether: 3 } });
    st('h2', 0, 18, 28, '#ffa040'); st('h2', 1, 18, 34, '#ffa040'); st('h2', 2, 18, 40, '#ffa040'); sg(14, 41, C.halls.h2.hint); ch('hall3', 4, 30, { items: { plume: 2, tonic: 2 } }); ch('hall4', 32, 38, { gold: 300 });
    add(m, { type: 'crystal', tx: 18, ty: 61, it: 1 }); solidT(m, 18, 61, 1); add(m, { type: 'crystal', tx: 12, ty: 22, it: 1 }); solidT(m, 12, 22, 1);
    add(m, { type: 'portal', to: { map: 'main', x: 50, y: 47 }, tx: 18, ty: 63, x: 18.5 * TS, y: 63.5 * TS, r: 14, hall: 1 });
    add(m, { type: 'boss', rid: 'hall', boss: 'conservateur', tx: 18, ty: 8, it: 1 }); add(m, { type: 'altar', tx: 18, ty: 4 });
    [['garde', 10, 54], ['garde', 26, 54], ['garde', 18, 50], ['automate', 10, 36], ['garde', 26, 34], ['fumee', 18, 31], ['automate', 24, 40]].forEach(([k, x, y], i) => add(m, { type: 'enemy', kind: k, eid: 'hall' + i, hx: x * TS, hy: y * TS, x: x * TS, y: y * TS, st: 'idle', t: 0, dir: 2, rid: 'hall' }));
    m.reach = reachFrom(m, 18, 62); m.hall = 1; return m;
  }
  // ---------- Peinture du sol
  function paintGround(m) {
    const cv = document.createElement('canvas'); cv.width = m.w * TS; cv.height = m.h * TS; const c = cv.getContext('2d'); m.cv = cv;
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) paintTile(m, c, x, y);
  }
  function paintTile(m, c, x, y) {
    const t = m.g[y * m.w + x], p = PAL[t] || PAL[0], px = x * TS, py = y * TS; c.fillStyle = p[(x + y) % 2 && t !== 18 ? 1 : 0]; c.fillRect(px, py, TS, TS);
    c.fillStyle = p[0]; for (let k = 0; k < 4; k++) { const h = hash(x * 7 + k, y * 13, 3); c.fillRect(px + Math.floor(h * 14), py + Math.floor(hash(x, y * 5 + k, 4) * 14), 2, 2); }
    c.fillStyle = p[2]; for (let k = 0; k < 3; k++) c.fillRect(px + Math.floor(hash(x + k, y, 5) * 15), py + Math.floor(hash(x, y + k, 6) * 15), 1, 1);
    if ((t === 0 || t === 1) && hash(x, y, 8) < .09) { c.fillStyle = ['#ffd84a', '#ff7fb0', '#fff', '#b07aff'][Math.floor(hash(x, y, 9) * 4)]; c.fillRect(px + 5 + Math.floor(hash(x, y, 10) * 6), py + 5 + Math.floor(hash(x, y, 11) * 6), 2, 2); }
    if (t === 16 || t === 11) { c.fillStyle = 'rgba(0,0,0,.1)'; c.fillRect(px, py + 7, TS, 1); c.fillRect(px + 7 + (y % 2) * 4, py, 1, 7); c.fillRect(px + 3, py + 8, 1, 8); }
    if (t === 10) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(px, py + 5, TS, 1); c.fillRect(px, py + 11, TS, 1); }
    if (t === 14) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(px, py, TS, 1); c.fillRect(px, py, 1, TS); c.fillStyle = '#9aa4b4'; c.fillRect(px + 2, py + 2, 1, 1); c.fillRect(px + 13, py + 13, 1, 1); }
    if (t === 17) { c.fillStyle = '#e8c860'; c.fillRect(px, py, 1, TS); c.fillRect(px + 15, py, 1, TS); }
    if (t === 13 || t === 2) { c.fillStyle = 'rgba(0,0,0,.06)'; c.fillRect(px + (y % 3) * 3, py + 4, 9, 1); }
    // bords
    const nb = (dx, dy) => { const xx = x + dx, yy = y + dy; return inb(m, xx, yy) ? m.g[yy * m.w + xx] : t; };
    const water = u => u === 5 || u === 6, edge = (col, f) => { c.fillStyle = col; if (f(nb(0, -1))) c.fillRect(px, py, TS, 1); if (f(nb(0, 1))) c.fillRect(px, py + 15, TS, 1); if (f(nb(-1, 0))) c.fillRect(px, py, 1, TS); if (f(nb(1, 0))) c.fillRect(px + 15, py, 1, TS); };
    if (t === 5) edge('rgba(255,255,255,.7)', u => !water(u)); if (t === 6) edge('rgba(255,255,255,.25)', u => u === 5); if (t === 7) edge('rgba(255,220,80,.6)', u => u !== 7);
    if (t === 9 || t === 19) edge('rgba(0,0,0,.14)', u => u !== t && u !== 10 && u !== 5); if (t === 10) edge('rgba(0,0,0,.3)', u => u !== 10);
    if ((t === 2 || t === 15) && (nb(0, 1) === 5 || nb(1, 0) === 5)) { c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(px, py + 14, TS, 2); }
    if (t === 4) { c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(px + 3, py + 3, 5, 1); c.fillRect(px + 9, py + 9, 4, 1); }
  }
  // ---------- API
  W.reset = () => { W.maps = {}; W.map = null; };
  W.get = id => W.maps[id] || (W.maps[id] = (() => { const m = id === 'main' ? buildMain() : id === 'glade' ? buildGlade() : buildHall(); if (id === 'main') spawnEnemies(m); paintGround(m); return m; })());
  W.load = function (id, tx, ty) {
    const m = W.get(id); W.map = m; const S = G.S; S.map = id; const x = (tx + .5) * TS, y = (ty + .5) * TS;
    const lead = S.leader, other = lead === 'nilo' ? 'teo' : 'nilo';
    W.party = [mkP(lead, x, y), mkP(other, x, y + 8)]; W.party.forEach(p => p.hist = []);
    G.cam.x = U.clamp(x - G.W / 2, 0, m.w * TS - G.W); G.cam.y = U.clamp(y - G.H / 2, 0, m.h * TS - G.H); W.region = null; W.sync(true);
  };
  const mkP = (id, x, y) => ({ id, x, y, z: 0, vz: 0, dir: 2, a: 'idle', t: 0, land: 0, ix: 0, hist: [], look: C.heroes[id].look, vx: 0, vy: 0 });
  W.lead = () => W.party[0];
  W.swap = function () { if (W.party.length < 2) return; W.party.reverse(); G.S.leader = W.party[0].id; W.party.forEach(p => p.hist = []); G.Audio.sfx('select'); E.burst(W.party[0].x, W.party[0].y - 10, 10, ['#fff', '#ffe96a'], { add: 1, life: .4 }); };
  W.regionAt = function (tx, ty) {
    if (W.map.id !== 'main') return W.map.id; for (const k in C.regions) { const r = C.regions[k].rect; if (tx >= r[0] && ty >= r[1] && tx < r[0] + r[2] && ty < r[1] + r[3]) return k; }
    if (tx >= 34 && tx < 66 && ty >= 48 && ty < 72) return 'village'; if (tx >= 40 && tx < 60 && ty >= 32 && ty < 48) return 'castle'; return 'wild';
  };
  function solidAt(m, x, y, z) {
    for (const [dx, dy] of [[-4, -2], [4, -2], [-4, 2], [4, 2]]) { const tx = Math.floor((x + dx) / TS), ty = Math.floor((y + dy) / TS); if (!inb(m, tx, ty)) return true; const v = m.s[ty * m.w + tx]; if (v === 1 || v === 2 && z < 6 || v === 3 && z < 3) return true; }
    return false;
  }
  W.solidAt = solidAt;
  function npcBlock(m, x, y, self) { for (const e of m.ents) if (e.type === 'npc' && e !== self && Math.hypot(e.x - x, e.y - y) < 7) return true; return false; }
  function unstick(m, p) {
    if (!solidAt(m, p.x, p.y, 0)) return; for (let r = 2; r < 80; r += 2) for (let a = 0; a < 16; a++) { const x = p.x + Math.cos(a / 16 * 6.28) * r, y = p.y + Math.sin(a / 16 * 6.28) * r; if (!solidAt(m, x, y, 0)) { p.x = x; p.y = y; return; } }
  }
  const SURF = { 2: 'sand', 13: 'sand', 15: 'sand', 12: 'sand', 3: 'snow', 19: 'snow', 4: 'snow', 5: 'water', 10: 'wood', 11: 'stone', 16: 'stone', 17: 'stone', 14: 'metal' };
  W.sync = function (init) {
    const m = W.map, S = G.S; if (!m) return;
    for (const e of m.ents) {
      if (e.type === 'gate') { const o = !!S.flags['p_' + e.rid]; if (o && !e.open) { e.open = true; for (const [x, y] of e.cells) { m.b[y * m.w + x] = 0; m.s[y * m.w + x] = 0; if (!init) E.burst((x + .5) * TS, (y + .5) * TS, 14, ['#fff', '#ffe96a', '#9ae6ef'], { add: 1, life: 1, up: 50 }); } } }
      if (e.type === 'secret') { const o = !!S.flags['sec_' + e.rid]; if (o && !e.open) { e.open = true; m.b[e.ty * m.w + e.tx] = 0; m.s[e.ty * m.w + e.tx] = 0; if (!init) E.burst(e.x, e.y - 8, 16, ['#fff', '#ffe96a'], { add: 1 }); } else if (!o) { m.b[e.ty * m.w + e.tx] = { syl: 4, sol: 2, niv: 3, aq: 1, cen: 6 }[e.rid]; m.s[e.ty * m.w + e.tx] = 1; } }
      if (e.type === 'pick' && S.taken[e.id]) e.dead = 1;
      if (e.type === 'boss') e.dead = e.rid === 'hall' ? !!S.flags.final_done : !!S.flags['b_' + e.rid];
      if (e.type === 'enemy' && S.defeated[e.eid] != null) { e.dead = S.time - S.defeated[e.eid] < 360 || e.rid === 'glade' || e.rid === 'hall'; if (!e.dead && e.gone) { e.gone = 0; e.x = e.hx; e.y = e.hy; e.st = 'idle'; } }
    }
    if (m.id === 'main') for (const rid in C.regions) { const R = C.regions[rid]; if (S.flags['b_' + rid] && !S.frags.includes(R.frag) && !m.ents.some(e => e.type === 'fragpick' && e.rid === rid)) { const b = R.lay.room.boss; add(m, { type: 'fragpick', rid, frag: R.frag, tx: R.rect[0] + b[0], ty: R.rect[1] + b[1], it: 0 }); } }
  };
  // ---------- Mise à jour
  let histT = 0, stepT = 0, rainT = 0, randT = 40;
  W.update = function (dt) {
    const m = W.map, S = G.S; if (!m) return; W.t += dt; S.time = (S.time + dt * 3) % 1440; S.play = (S.play || 0) + dt; const lock = G.lock > 0;
    const p = W.lead(), ax = E.axis(); S.grace = Math.max(0, (S.grace || 0) - dt);
    // saut
    if (!lock && E.take('jump') && p.z === 0) { p.vz = 170; G.Audio.sfx('jump'); S.tutF = S.tutF || {}; S.tutF.jump = 1; E.burst(p.x, p.y, 5, '#ddd', { life: .3, sp: 20, up: 10 }); }
    p.z += p.vz * dt; p.vz -= 520 * dt; if (p.z <= 0 && p.vz < 0) { if (p.z < 0 || p.vz < -100) { p.land = .14; G.Audio.sfx('land'); E.burst(p.x, p.y, 4, '#ddd', { life: .25, sp: 18, up: 8 }); } p.z = 0; p.vz = 0; unstick(m, p); }
    if (p.z < 0) p.z = 0; p.land = Math.max(0, p.land - dt);
    let mvng = false, run = false;
    if (!lock && ax.l > .12) {
      run = !!E.held.run; let sp = (run ? 96 : 58) * (p.z > 0 ? 1 : 1), g = m.g[Math.floor(p.y / TS) * m.w + Math.floor(p.x / TS)]; if (g === 5 && p.z === 0) sp *= .75; if (p.z > 0) sp = Math.max(sp, p.runJ || sp); if (p.z === 0) p.runJ = sp;
      const vx = ax.x * sp, vy = ax.y * sp; let nx = p.x + vx * dt, ny = p.y + vy * dt;
      if (!solidAt(m, nx, p.y, p.z) && !npcBlock(m, nx, p.y)) p.x = nx; if (!solidAt(m, p.x, ny, p.z) && !npcBlock(m, p.x, ny)) p.y = ny;
      p.dir = U.dir8(ax.x, ax.y); mvng = true; S.tutF = S.tutF || {}; S.tutF.moved = (S.tutF.moved || 0) + dt; if (run) S.tutF.ran = 1;
      stepT -= dt * (run ? 1.6 : 1); if (stepT < 0 && p.z === 0) { stepT = .3; G.Audio.sfx('step', SURF[g] || 'grass'); if (g === 5) E.burst(p.x, p.y, 3, '#bff', { life: .4, up: 20 }); }
    }
    p.t += dt * (mvng ? 1 : .6); p.a = p.z > 0.5 ? 'jump' : p.land > 0 ? 'land' : p.ix > 0 ? 'interact' : mvng ? (run ? 'run' : 'walk') : 'idle'; p.ix = Math.max(0, p.ix - dt);
    p.mv = mvng; p.run = run;
    // historique + compagnon
    histT += dt; while (histT > 1 / 30) { histT -= 1 / 30; p.hist.unshift({ x: p.x, y: p.y, z: p.z, dir: p.dir, a: p.a }); if (p.hist.length > 40) p.hist.pop(); }
    const f = W.party[1];
    if (f) {
      const h = p.hist[Math.min(p.hist.length - 1, 9)] || { x: p.x, y: p.y, z: 0, dir: p.dir, a: 'idle' }; let ox = f.x, oy = f.y;
      if (!(mvng || p.z > 0)) { const dd = Math.hypot(f.x - p.x, f.y - p.y); if (dd < 12) { const a = dd < .1 ? 1.2 : Math.atan2(f.y - p.y, f.x - p.x); const nx = f.x + Math.cos(a) * 36 * dt, ny = f.y + Math.sin(a) * 36 * dt; if (!solidAt(m, nx, ny, 0)) { f.x = nx; f.y = ny; } } else if (dd > 15) { const a = Math.atan2(p.y - f.y, p.x - f.x); const nx = f.x + Math.cos(a) * 50 * dt, ny = f.y + Math.sin(a) * 50 * dt; if (!solidAt(m, nx, ny, 0)) { f.x = nx; f.y = ny; } } }
      else { f.x = h.x; f.y = h.y; }
      f.z = mvng || p.z > 0 ? h.z : 0; const mv = Math.hypot(f.x - ox, f.y - oy) / Math.max(dt, .001);
      if (mv > 8) { f.dir = U.dir8(f.x - ox, f.y - oy); f.a = f.z > .5 ? 'jump' : mv > 75 ? 'run' : 'walk'; f.t += dt; } else { f.a = f.z > .5 ? 'jump' : 'idle'; f.t += dt * .6; f.dir = p.dir; }
      if (Math.hypot(f.x - p.x, f.y - p.y) > 120) { f.x = p.x; f.y = p.y + 8; p.hist.length = 0; }
    }
    // caméra
    const tx = p.x - G.W / 2, ty = p.y - G.H / 2 + 10; if (!G.camLock) { G.cam.x += (tx - G.cam.x) * Math.min(1, dt * 6); G.cam.y += (ty - G.cam.y) * Math.min(1, dt * 6); }
    G.cam.x = U.clamp(G.cam.x, 0, Math.max(0, m.w * TS - G.W)); G.cam.y = U.clamp(G.cam.y, 0, Math.max(0, m.h * TS - G.H)); G.cam.shake = Math.max(0, G.cam.shake - dt * 30);
    // entités
    let near = null, nd = 1e9; const fx = Math.cos(p.dir * Math.PI / 4), fy = Math.sin(p.dir * Math.PI / 4);
    for (const e of m.ents) {
      if (e.dead) continue;
      if (e.type === 'enemy') updEnemy(e, dt, p, m, lock);
      else if (e.type === 'npc') { e.wt += dt; if (e.id === 'pip') { } if (G.talking === e) { } else { const d = Math.hypot(p.x - e.x, p.y - e.y); if (d < 70 && d > 0) e.dir = U.dir8(p.x - e.x, p.y - e.y); } }
      else if (e.type === 'pick' && !lock && Math.hypot(e.x - p.x, e.y - p.y) < 10) { G.Story.pick(e); }
      else if (e.type === 'fragpick' && !lock && Math.hypot(e.x - p.x, e.y - 6 - p.y) < 14) { G.Story.fragment(e); }
      else if (e.type === 'portal' && !lock && Math.hypot(e.x - p.x, e.y - p.y) < e.r && (!e.glade || S.tut >= 8)) { G.Story.portal(e); }
      else if (e.type === 'cab') { const k = (Math.sin(W.t * .25) + 1) / 2; e.cx = U.lerp(e.a[0], e.b[0], k); e.cy = U.lerp(e.a[1], e.b[1], k); } else if (e.type === 'cart') { const k = (Math.sin(W.t * .2) + 1) / 2; e.x = U.lerp(e.xa, e.xb, k); }
      else if (e.type === 'geyser' && (W.t % 6) < 1.2 && Math.random() < .6) E.spawn({ x: e.x + U.rand(-2, 2), y: e.y, z: 6, vx: U.rand(-8, 8), vz: U.rand(70, 120), g: 160, life: .7, s: 2, c: '#bff0ff' });
      if (e.it && !lock && e.type !== 'enemy') { const ex = e.x, ey = e.y - (e.type === 'npc' || e.type === 'boss' ? 2 : 6), d = Math.hypot(ex - p.x, ey - p.y); const lim = e.type === 'door' || e.type === 'cdoor' ? 16 : 22; if (d < lim) { const dot = ((ex - p.x) * fx + (ey - p.y) * fy) / (d || 1); if (dot > -.3 && d < nd) { nd = d; near = e; } } }
    }
    W.near = near;
    if (!lock) { if (E.take('swap')) { if (G.Story.canSwap()) { W.swap(); S.tutF = S.tutF || {}; S.tutF.swap = 1; } } if (E.take('act') && near) { p.ix = .4; G.Story.interact(near); } else if (E.take('menu')) G.UI.pause(); }
    // région
    const rg = W.regionAt(Math.floor(p.x / TS), Math.floor(p.y / TS)); if (rg !== W.region) { W.region = rg; G.Story.region(rg); }
    for (const r in C.regions) { /* révélation de carte gérée dans main */ }
    W.sync(); ambient(dt, p, rg); E.updParts(dt);
    randT -= dt; if (randT < 0 && !lock && m.id === 'main') { randT = U.rand(50, 90); G.Story.sparkle(); }
  };
  function updEnemy(e, dt, p, m, lock) {
    e.t += dt; const S = G.S; if (lock) return; const d = Math.hypot(p.x - e.x, p.y - e.y), def = C.enemies[e.kind], sp = 30 + def.spd * 2.2;
    if (e.st === 'stun') { e.stun -= dt; if (e.stun <= 0) e.st = 'return'; return; }
    const step = (tx, ty, s) => { const a = Math.atan2(ty - e.y, tx - e.x), nx = e.x + Math.cos(a) * s * dt, ny = e.y + Math.sin(a) * s * dt; let mv = false; if (!solidAt(m, nx, e.y, 0)) { e.x = nx; mv = true; } if (!solidAt(m, e.x, ny, 0)) { e.y = ny; mv = true; } e.dir = U.dir8(Math.cos(a), Math.sin(a)); return mv; };
    if (e.st === 'idle') { if (!e.tx || Math.hypot(e.tx - e.x, e.ty - e.y) < 3 || e.t > e.nt) { e.tx = e.hx + U.rand(-28, 28); e.ty = e.hy + U.rand(-28, 28); e.nt = e.t + U.rand(2, 4); e.wait = Math.random() < .4; } if (!e.wait) step(e.tx, e.ty, 12); if (d < 62 && S.grace <= 0 && !(e.tut === 1 && S.tut < 7) && p.z < 5) { e.st = 'chase'; G.Audio.sfx('alert'); E.burst(e.x, e.y - 20, 4, '#ffe96a', { life: .5, up: 40, g: 0 }); } }
    else if (e.st === 'chase') { step(p.x, p.y, sp); if (d > 150 || S.grace > 0) e.st = 'return'; if (d < 11 && S.grace <= 0 && p.z < 8) G.Story.contact(e); }
    else if (e.st === 'return') { step(e.hx, e.hy, 30); if (Math.hypot(e.hx - e.x, e.hy - e.y) < 4) e.st = 'idle'; if (d < 62 && S.grace <= 0) e.st = 'chase'; }
  }
  // ambiance
  function ambient(dt, p, rg) {
    const c = G.cam, R = C.regions[rg], k = R ? R.amb : rg === 'village' ? 'vil' : rg === 'hall' ? 'hall' : null, night = nightF();
    const r = () => Math.random(); if (!k) return;
    if (k === 'syl' && r() < dt * (3 + night * 8)) E.spawn({ x: c.x + r() * G.W, y: c.y + r() * G.H, z: r() * 10, vx: U.rand(-6, 6), vy: U.rand(-6, 6), vz: U.rand(-3, 3), life: U.rand(2, 4), s: 2, c: '#d8ff7a', add: 1 });
    if (k === 'sol' && r() < dt * 8) E.spawn({ x: c.x - 5, y: c.y + r() * G.H, vx: U.rand(60, 110), vy: U.rand(-5, 5), life: 3, s: 1, c: '#f4dc9a' });
    if (k === 'niv' && r() < dt * 22) E.spawn({ x: c.x + r() * G.W, y: c.y - 4, vx: U.rand(-10, 10), vy: U.rand(30, 50), life: 5, s: 1 + (r() < .3 ? 1 : 0), c: '#fff' });
    if (k === 'aq' && r() < dt * 5) E.spawn({ x: c.x + r() * G.W, y: c.y + r() * G.H, life: .6, s: 1, c: '#fff', add: 1 });
    if (k === 'cen' && r() < dt * 10) E.spawn({ x: c.x + r() * G.W, y: c.y + G.H + 4, vx: U.rand(-8, 8), vy: -U.rand(20, 40), life: 4, s: r() < .5 ? 2 : 1, c: r() < .7 ? '#ff9a3a' : '#7a6a70', add: 0 });
    if (k === 'hall' && r() < dt * 4) E.spawn({ x: c.x + r() * G.W, y: c.y + r() * G.H, vx: U.rand(-4, 4), vy: -U.rand(2, 8), life: 4, s: 1, c: '#c8a0ff', add: 1 });
    if (k === 'vil' && r() < dt * (1.2 + G.S.frags.length * .6)) E.spawn({ x: c.x + r() * G.W, y: c.y - 4, vx: U.rand(-12, 12), vy: U.rand(8, 16), life: 8, s: 2, c: U.pick(['#ffb0d0', '#ffe0a0']) });
  }
  const KF = [[0, [95, 105, 175]], [5, [110, 110, 180]], [6.5, [255, 190, 150]], [8, [255, 255, 255]], [17, [255, 255, 255]], [18.5, [255, 180, 120]], [20, [120, 110, 180]], [22, [95, 105, 175]], [24, [95, 105, 175]]];
  function amb() { const h = G.S.time / 60; for (let i = 1; i < KF.length; i++) if (h <= KF[i][0]) { const a = KF[i - 1], b = KF[i], t = (h - a[0]) / (b[0] - a[0]); return [0, 1, 2].map(k => Math.round(a[1][k] + (b[1][k] - a[1][k]) * t)); } return [255, 255, 255]; }
  function nightF() { const a = amb(); return 1 - (a[0] + a[1] + a[2]) / 765; }
  W.night = nightF; W.hour = () => G.S.time / 60;
  // ---------- Rendu
  const P = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); }, ell = E.ell;
  const tri = (c, col, x1, y1, x2, y2, x3, y3) => { c.fillStyle = col; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.fill(); };
  const OBJ = {
    tree(c, e, t) {
      const x = e.x | 0, y = e.y | 0, v = e.v | 0, sw = Math.sin(t * 1.4 + e.tx);
      if (v === 0) { P(c, '#6b4426', x - 2, y - 9, 4, 9); ell(c, '#2f8a3a', x + 1, y - 16, 10, 8); ell(c, '#43b04a', x, y - 19, 9, 8); ell(c, '#78dd62', x - 3, y - 22, 4, 3); }
      else if (v === 1) { P(c, '#5a3a22', x - 1, y - 6, 3, 6); for (let i = 0; i < 3; i++) tri(c, i % 2 ? '#2f7a4a' : '#378a52', x, y - 30 + i * 7, x - 9 + i, y - 17 + i * 6 + 0, x + 9 - i, y - 17 + i * 6); }
      else if (v === 2) { P(c, '#8a5a2a', x - 1, y - 12, 3, 12); ell(c, '#4aa83a', x - 5, y - 14, 6, 2 + sw * .5); ell(c, '#4aa83a', x + 5, y - 14, 6, 2 - sw * .5); ell(c, '#6ac84a', x, y - 16, 5, 3); }
      else if (v === 3) { P(c, '#5a3a1e', x - 5, y - 14, 10, 14); P(c, '#4a2e16', x - 7, y - 3, 4, 3); P(c, '#4a2e16', x + 3, y - 3, 4, 3); ell(c, '#1f6a34', x + 2, y - 24, 17, 12); ell(c, '#2f8a3a', x, y - 28, 16, 12); ell(c, '#4fb84a', x - 4, y - 33, 9, 6); ell(c, '#7be07b', x - 6, y - 36, 4, 2); }
      else if (v === 4) { P(c, '#2a2226', x - 1, y - 14, 3, 14); P(c, '#2a2226', x - 6, y - 18, 7, 2); P(c, '#2a2226', x + 2, y - 22, 6, 2); P(c, '#2a2226', x - 7, y - 22, 2, 5); P(c, '#3a2e32', x, y - 10, 1, 8); }
      else { P(c, '#5a3a22', x - 1, y - 6, 3, 6); for (let i = 0; i < 3; i++) { tri(c, '#2f6a50', x, y - 30 + i * 7, x - 9 + i, y - 17 + i * 6, x + 9 - i, y - 17 + i * 6); tri(c, '#f4f8ff', x, y - 30 + i * 7, x - 6 + i, y - 22 + i * 6, x + 6 - i, y - 22 + i * 6); } }
    },
    bush(c, e) { ell(c, '#2f8a3a', e.x, e.y - 4, 7, 5); ell(c, '#4fb84a', e.x - 1, e.y - 6, 6, 4); if (e.tx % 3 === 0) P(c, '#ff7fb0', e.x + 2, e.y - 8, 2, 2); },
    rock(c, e) { ell(c, '#6e707c', e.x, e.y - 4, 8, 6); ell(c, '#9a9ca8', e.x - 1, e.y - 6, 7, 5); ell(c, '#c0c2cc', e.x - 3, e.y - 8, 3, 2); },
    cactus(c, e) { const x = e.x | 0, y = e.y | 0; P(c, '#2f8a4a', x - 2, y - 18, 4, 18); P(c, '#3fa65a', x - 2, y - 18, 1, 18); P(c, '#2f8a4a', x - 7, y - 13, 5, 3); P(c, '#2f8a4a', x - 7, y - 17, 3, 5); P(c, '#2f8a4a', x + 2, y - 10, 5, 3); P(c, '#2f8a4a', x + 5, y - 14, 3, 5); },
    palm(c, e, t) { OBJ.tree(c, Object.assign({}, e, { v: 2 }), t); },
    pillar(c, e) { const x = e.x | 0, y = e.y | 0; P(c, '#cfc09a', x - 5, y - 22, 10, 22); P(c, '#a8996e', x - 5, y - 6, 10, 2); P(c, '#e8dcb8', x - 6, y - 24, 12, 3); P(c, '#a8996e', x - 6, y - 2, 12, 2); if (e.tx % 2) P(c, '#8a7a56', x - 5, y - 22, 10, 5); },
    icecrystal(c, e, t) { const x = e.x | 0, y = e.y | 0; tri(c, '#bfe8ff', x - 5, y, x - 2, y - 18, x + 1, y); tri(c, '#8ac8f0', x - 1, y, x + 3, y - 24, x + 7, y); tri(c, 'rgba(255,255,255,.6)', x + 3, y - 24, x + 4, y - 6, x + 1, y); },
    machine(c, e, t) { const x = e.x | 0, y = e.y | 0; P(c, '#5a5560', x - 8, y - 16, 16, 16); P(c, '#7a7580', x - 8, y - 16, 16, 3); P(c, '#ff7a2a', x - 5, y - 10, 4, 4); P(c, '#3a363c', x + 2, y - 22, 4, 8); P(c, '#aaa', x + 2 + Math.sin(t) , y - 26 - (t * 8 % 6), 2, 2); },
    pipe(c, e) { P(c, '#6a6470', e.x - 8, e.y - 6, 16, 4); P(c, '#8a8490', e.x - 8, e.y - 6, 16, 1); P(c, '#3a363c', e.x - 1, e.y - 7, 2, 6); },
    boat(c, e, t) { const x = e.x | 0, y = (e.y + Math.sin(t + e.tx) * 1) | 0; P(c, '#7a4a26', x - 9, y - 5, 18, 5); P(c, '#a8683a', x - 9, y - 5, 18, 2); P(c, '#5a3a1e', x - 1, y - 20, 2, 16); tri(c, '#f4f4f4', x + 1, y - 20, x + 8, y - 8, x + 1, y - 8); },
    coral(c, e) { P(c, '#ff7a9a', e.x - 3, e.y - 6, 2, 6); P(c, '#ff9ab0', e.x, e.y - 9, 2, 9); P(c, '#ff7a9a', e.x + 3, e.y - 5, 2, 5); },
    geyser(c, e) { ell(c, '#6a6470', e.x, e.y - 3, 7, 4); ell(c, '#3a98c8', e.x, e.y - 4, 4, 2); },
    log(c, e) { P(c, '#6b4426', e.x - 8, e.y - 6, 16, 6); P(c, '#8a5a2a', e.x - 8, e.y - 6, 16, 2); ell(c, '#c8a060', e.x - 8, e.y - 3, 2, 3); },
    altar(c, e, t) { P(c, '#8e8aa0', e.x - 8, e.y - 6, 16, 6); P(c, '#cfcad8', e.x - 6, e.y - 10, 12, 4); const k = Math.sin(t * 2) * 2; c.globalCompositeOperation = 'lighter'; ell(c, 'rgba(255,230,150,.5)', e.x, e.y - 20 + k, 10, 10); c.globalCompositeOperation = 'source-over'; tri(c, '#ffe9a0', e.x, e.y - 28 + k, e.x - 4, e.y - 20 + k, e.x + 4, e.y - 20 + k); tri(c, '#ffd070', e.x, e.y - 12 + k, e.x - 4, e.y - 20 + k, e.x + 4, e.y - 20 + k); },
    sign(c, e) { P(c, '#6b4426', e.x - 1, e.y - 9, 3, 9); P(c, '#c8a060', e.x - 7, e.y - 17, 14, 9); P(c, '#8a6a3a', e.x - 7, e.y - 9, 14, 1); P(c, '#5a3a1e', e.x - 5, e.y - 14, 10, 1); P(c, '#5a3a1e', e.x - 5, e.y - 12, 7, 1); },
    board(c, e) { P(c, '#6b4426', e.x - 8, e.y - 8, 2, 8); P(c, '#6b4426', e.x + 6, e.y - 8, 2, 8); P(c, '#c8a060', e.x - 9, e.y - 20, 18, 12); P(c, '#fff', e.x - 6, e.y - 18, 5, 4); P(c, '#ffd84a', e.x + 1, e.y - 16, 5, 5); },
    dummy(c, e) { P(c, '#8a6a3a', e.x - 1, e.y - 14, 2, 14); P(c, '#c8a060', e.x - 5, e.y - 12, 10, 3); ell(c, '#d8b070', e.x, e.y - 17, 4, 4); P(c, '#d94a3a', e.x - 3, e.y - 9, 6, 4); },
    stall(c, e) { P(c, '#8a5a2a', e.x - 9, e.y - 8, 18, 8); P(c, '#e8d8b0', e.x - 8, e.y - 7, 16, 2); P(c, '#d94a3a', e.x - 10, e.y - 18, 20, 5); for (let i = 0; i < 5; i++) P(c, '#fff', e.x - 10 + i * 4, e.y - 18, 2, 5); P(c, '#ffb040', e.x - 5, e.y - 10, 3, 3); P(c, '#6ac84a', e.x + 1, e.y - 10, 3, 3); },
    lamp(c, e, t) { P(c, '#4a4a5a', e.x - 1, e.y - 20, 2, 20); P(c, '#ffe9a0', e.x - 3, e.y - 24, 6, 5); P(c, '#4a4a5a', e.x - 4, e.y - 25, 8, 2); },
    fountain(c, e, t) { const x = e.x, y = e.y; ell(c, '#8e8aa0', x, y - 6, 17, 10); ell(c, '#b8b4c4', x, y - 8, 16, 9); const flow = G.S.frags.length >= 2; ell(c, flow ? '#5ec7d8' : '#7a766a', x, y - 9, 12, 6); P(c, '#cfcad8', x - 2, y - 24, 4, 16); if (flow) { for (let i = 0; i < 3; i++) P(c, '#bff', x - 1 + Math.sin(t * 4 + i) * 3, y - 28 + ((t * 20 + i * 5) % 12), 2, 2); } },
    door(c, e) { },
    cdoor(c, e) { },
    crystal(c, e, t) { const x = e.x | 0, y = e.y | 0, k = Math.sin(t * 2) * 2; ell(c, '#6a6a7a', x, y - 2, 7, 3); c.globalCompositeOperation = 'lighter'; ell(c, 'rgba(120,255,230,.35)', x, y - 14 + k, 11, 11); c.globalCompositeOperation = 'source-over'; tri(c, '#7affe8', x, y - 26 + k, x - 5, y - 14 + k, x + 5, y - 14 + k); tri(c, '#3ad0c0', x, y - 4 + k, x - 5, y - 14 + k, x + 5, y - 14 + k); tri(c, '#c8fff6', x, y - 26 + k, x - 1, y - 14 + k, x + 3, y - 14 + k); },
    chest(c, e) { const x = e.x | 0, y = e.y | 0, o = G.S.opened[e.id]; P(c, '#7a4a26', x - 7, y - 8, 14, 8); P(c, '#a8683a', x - 7, y - 8, 14, 2); P(c, '#e8c040', x - 1, y - 6, 2, 3); if (o) { P(c, '#a8683a', x - 7, y - 15, 14, 4); P(c, '#ffe08a', x - 5, y - 11, 10, 3); } else { P(c, '#8a5a2a', x - 7, y - 13, 14, 6); P(c, '#e8c040', x - 7, y - 13, 14, 1); P(c, '#e8c040', x - 1, y - 9, 2, 2); } },
    stone(c, e, t) { const x = e.x | 0, y = e.y | 0, pz = G.S.puz[e.rid], lit = pz && pz.lit && pz.lit[e.sid] || pz && pz.solved, k = lit ? Math.sin(t * 5) : 0; P(c, '#6a6a7a', x - 5, y - 14, 10, 14); P(c, '#8a8a9a', x - 5, y - 14, 10, 3); P(c, '#4a4a5a', x - 6, y - 2, 12, 2); c.globalCompositeOperation = 'lighter'; if (lit) ell(c, e.col, x, y - 16 + k, 9, 9); c.globalCompositeOperation = 'source-over'; P(c, lit ? e.col : '#3a3a4a', x - 3, y - 11, 6, 6); P(c, lit ? '#fff' : '#5a5a6a', x - 1, y - 9, 2, 2); },
    pick(c, e, t) { const x = e.x | 0, y = e.y | 0, b = Math.sin(t * 3 + e.tx) * 2, k = e.item; c.globalCompositeOperation = 'lighter'; ell(c, 'rgba(255,240,150,.4)', x, y - 8 + b, 8, 8); c.globalCompositeOperation = 'source-over';
      if (k === 'luciole') { ell(c, '#fff6a0', x, y - 8 + b, 3, 3); P(c, '#fff', x - 1, y - 9 + b, 1, 1); } else if (k === 'amphore') { P(c, '#c8683a', x - 3, y - 12 + b, 6, 8); P(c, '#a8482a', x - 2, y - 14 + b, 4, 2); } else if (k === 'colis') { P(c, '#c8a060', x - 4, y - 10 + b, 8, 7); P(c, '#d94a3a', x - 4, y - 7 + b, 8, 1); } else if (k === 'engrenage' || k === 'piece') { ell(c, '#9aa4b4', x, y - 8 + b, 4, 4); P(c, '#4a4a5a', x - 1, y - 9 + b, 2, 2); } else if (k === 'coquillage') { ell(c, '#ffd0e0', x, y - 7 + b, 4, 3); P(c, '#ff9ab0', x - 1, y - 9 + b, 2, 3); } else { P(c, '#bfe8ff', x - 2, y - 11 + b, 4, 7); P(c, '#8a5a2a', x - 1, y - 13 + b, 2, 2); } },
    fragpick(c, e, t) { const x = e.x | 0, y = e.y | 0, col = C.frags[e.frag].col, b = Math.sin(t * 2) * 3; c.globalCompositeOperation = 'lighter'; ell(c, col, x, y - 16 + b, 16, 16); ell(c, '#fff', x, y - 16 + b, 6, 6); c.globalCompositeOperation = 'source-over'; tri(c, col, x, y - 28 + b, x - 6, y - 16 + b, x + 6, y - 16 + b); tri(c, '#ffffff', x, y - 4 + b, x - 6, y - 16 + b, x + 6, y - 16 + b); },
    gate(c, e, t) { if (e.open) return; const [x1, y1] = e.cells[0], n = e.cells.length, rid = e.rid; for (let i = 0; i < n; i++) { const x = (x1 + i) * TS, y = e.cells[0][1] * TS; const col = { syl: '#3a8a3a', sol: '#4ac8f0', niv: '#9ed4f0', aq: '#4ab8d8', cen: '#ff7a2a' }[rid]; c.globalCompositeOperation = 'lighter'; P(c, col, x + 2, y - 4, 12, 10); c.globalCompositeOperation = 'source-over'; P(c, 'rgba(255,255,255,.35)', x + 4, y - 4 + (t * 10 % 10), 2, 3); } },
    secret(c, e, t) { if (e.open) return; const k = (Math.sin(t * 3) + 1) / 2; c.globalCompositeOperation = 'lighter'; P(c, 'rgba(255,240,150,' + (.15 + k * .25) + ')', e.tx * TS, e.ty * TS - 8, 16, 16); c.globalCompositeOperation = 'source-over'; },
    boss(c, e, t) { const R = C.enemies[e.boss]; E.shadow(c, e.x, e.y, 18, 6, .3); E.enemy(c, R.kind, R.pal, e.x, e.y, { t, s: e.boss === 'conservateur' ? 1 : .85, face: -1 }); },
    enemy(c, e, t) { const d = C.enemies[e.kind]; E.shadow(c, e.x, e.y, 7, 3, .3); E.enemy(c, d.kind, d.pal, e.x, e.y, { t: e.t, s: .9, face: Math.cos(e.dir * Math.PI / 4) > 0 ? 1 : -1 }); if (e.st === 'chase') { P(c, '#ff4a3a', e.x - 1, e.y - 36, 2, 5); P(c, '#ff4a3a', e.x - 1, e.y - 29, 2, 2); } if (e.st === 'stun') { P(c, '#ffe96a', e.x - 4 + Math.sin(t * 8) * 4, e.y - 26, 2, 2); } },
    cab(c, e) { }, cart(c, e) { P(c, '#6a5a50', e.x - 6, e.y - 8, 12, 6); P(c, '#8a7a70', e.x - 6, e.y - 8, 12, 2); P(c, '#ff9a3a', e.x - 4, e.y - 10, 8, 2); P(c, '#222', e.x - 5, e.y - 2, 3, 2); P(c, '#222', e.x + 2, e.y - 2, 3, 2); },
    portal(c, e, t) { const on = !e.glade || G.S.tut >= 8; if (!on && e.glade) return; c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) ell(c, 'rgba(160,220,255,.3)', e.x, e.y - 12, 10 + i * 3 + Math.sin(t * 3 + i) * 2, 16 + i * 3); c.globalCompositeOperation = 'source-over'; ell(c, '#e8f8ff', e.x, e.y - 12, 4, 10); },
    npc(c, e, t) { E.shadow(c, e.x, e.y, 6, 3, .3); E.person(c, e.look, e.x, e.y, { dir: e.dir, a: 'idle', t: e.wt }); },
    bld(c, e, t) { drawBld(c, e, t); }
  };
  OBJ.fish = (c, e, t) => { P(c, '#6b4426', e.x - 5, e.y - 14, 2, 14); P(c, '#8a5a2a', e.x - 5, e.y - 14, 12, 2); c.strokeStyle = '#ddd'; c.lineWidth = 1; c.beginPath(); c.moveTo(e.x + 7, e.y - 13); c.lineTo(e.x + 9, e.y - 4); c.stroke(); const b = Math.sin(t * 3) * 1; ell(c, '#ff5a4a', e.x + 9, e.y - 4 + b, 2, 2); };
  OBJ.stand = (c, e) => { P(c, '#8a5a2a', e.x - 9, e.y - 8, 18, 8); P(c, '#ffd84a', e.x - 10, e.y - 18, 20, 5); for (let i = 0; i < 5; i++) P(c, '#d94a3a', e.x - 10 + i * 4, e.y - 18, 2, 5); P(c, '#fff', e.x - 2, e.y - 14, 4, 4); };
  OBJ.arena = (c, e) => { P(c, '#6b4426', e.x - 1, e.y - 8, 3, 8); P(c, '#8a8a9a', e.x - 9, e.y - 22, 18, 12); P(c, '#d0d8e8', e.x - 6, e.y - 20, 2, 8); P(c, '#d0d8e8', e.x + 4, e.y - 20, 2, 8); P(c, '#d94a3a', e.x - 3, e.y - 18, 6, 2); };
  OBJ.racepost = (c, e, t) => { P(c, '#6b4426', e.x - 1, e.y - 18, 2, 18); const w = Math.sin(t * 4) * 1; for (let i = 0; i < 4; i++) { P(c, i % 2 ? '#fff' : '#222', e.x + 1 + i * 3, e.y - 18 + w, 3, 3); P(c, i % 2 ? '#222' : '#fff', e.x + 1 + i * 3, e.y - 15 + w, 3, 3); } };
  function drawBld(c, e, t) {
    const w = e.w * TS, x0 = e.tx * TS, yb = (e.ty + e.h) * TS, st = e.style, nt = nightF();
    const wc = { house: '#efe0b8', adobe: '#e0b070', chalet: '#b0703c', factory: '#7a7480', forge: '#6a6470', station: '#a8b0c0', palace: '#e0ecff', lighthouse: '#f4f4f4', treehouse: '#8a5a2a' }[st] || '#e8d8b0';
    if (st === 'castle') {
      const H = 44, rw = w; P(c, '#a8a4bc', x0, yb - H, rw, H); P(c, '#8e8aa4', x0, yb - 6, rw, 6); for (let x = x0; x < x0 + rw; x += 8) P(c, '#c8c4dc', x, yb - H - 5, 5, 6); P(c, '#6a6688', x0 + 2, yb - H - 28, 26, 28); P(c, '#6a6688', x0 + rw - 28, yb - H - 28, 26, 28);
      for (const tx of [x0 + 2, x0 + rw - 28]) { P(c, '#c8c4dc', tx, yb - H - 34, 26, 8); tri(c, '#7a3ab0', tx - 2, yb - H - 34, tx + 13, yb - H - 58, tx + 28, yb - H - 34); P(c, '#ffe9a0', tx + 11, yb - H - 20, 4, 8); }
      P(c, '#3a2a4a', x0 + rw / 2 - 12, yb - 26, 24, 26); ell(c, '#3a2a4a', x0 + rw / 2, yb - 26, 12, 8); P(c, '#6a5a3a', x0 + rw / 2 - 1, yb - 26, 2, 26);
      const fr = ['seve', 'dunes', 'aurore', 'marees', 'braise'], S = G.S; fr.forEach((k, i) => { const fx = x0 + rw / 2 - 24 + i * 12, fy = yb - 36, own = S.frags.includes(k); ell(c, own ? C.frags[k].col : '#4a4660', fx, fy, 4, 4); if (own) { c.globalCompositeOperation = 'lighter'; ell(c, C.frags[k].col, fx, fy, 8, 8); c.globalCompositeOperation = 'source-over'; } });
      if (S.flags.castle_open) { P(c, '#ffe9a0', x0 + rw / 2 - 10, yb - 24, 20, 24); c.globalCompositeOperation = 'lighter'; ell(c, 'rgba(255,230,150,.5)', x0 + rw / 2, yb - 12, 22, 20); c.globalCompositeOperation = 'source-over'; }
      return;
    }
    if (st === 'treehouse') { const x = e.x | 0; P(c, '#5a3a1e', x - 7, yb - 34, 14, 34); P(c, '#4a2e16', x - 10, yb - 4, 5, 4); P(c, '#4a2e16', x + 5, yb - 4, 5, 4); ell(c, '#1f6a34', x + 3, yb - 52, 24, 14); ell(c, '#2f8a3a', x, yb - 56, 22, 14); P(c, '#a8683a', x - 14, yb - 40, 28, 6); P(c, '#c88a4a', x - 12, yb - 54, 24, 14); tri(c, '#c0503a', x - 15, yb - 54, x, yb - 66, x + 15, yb - 54); P(c, nt > .3 ? '#ffe9a0' : '#7ad0f0', x - 3, yb - 50, 6, 6); return; }
    if (st === 'lighthouse') { const x = e.x | 0; P(c, '#f4f4f4', x - 9, yb - 44, 18, 44); for (let i = 0; i < 3; i++) P(c, '#d94a3a', x - 9, yb - 40 + i * 14, 18, 6); P(c, '#4a4a5a', x - 11, yb - 48, 22, 4); P(c, '#ffe9a0', x - 6, yb - 58, 12, 10); tri(c, '#d94a3a', x - 8, yb - 58, x, yb - 68, x + 8, yb - 58); if (nt > .2 || true) { c.globalCompositeOperation = 'lighter'; const a = t * 1.2; tri(c, 'rgba(255,240,160,' + (.12 + nt * .25) + ')', x, yb - 53, x + Math.cos(a) * 60, yb - 53 + Math.sin(a) * 25 - 12, x + Math.cos(a) * 60, yb - 53 + Math.sin(a) * 25 + 12); c.globalCompositeOperation = 'source-over'; } return; }
    const H = st === 'palace' ? 30 : 22, rd = e.h * 9 + 4, roof = e.roof || { house: '#c0503a', adobe: '#d8a060', chalet: '#f4f8ff', factory: '#5a5660', forge: '#4a4650', station: '#7a8aa0', palace: '#bfe0ff' }[st];
    P(c, wc, x0, yb - H, w, H); P(c, 'rgba(0,0,0,.18)', x0, yb - 5, w, 5); P(c, 'rgba(0,0,0,.12)', x0 + w - 3, yb - H, 3, H);
    if (st === 'adobe' || st === 'factory' || st === 'forge') { P(c, roof, x0 - 1, yb - H - rd, w + 2, rd); P(c, 'rgba(255,255,255,.18)', x0 - 1, yb - H - rd, w + 2, 3); P(c, 'rgba(0,0,0,.2)', x0 - 1, yb - H - 3, w + 2, 3); }
    else { P(c, roof, x0 - 2, yb - H - rd, w + 4, rd); P(c, 'rgba(255,255,255,.22)', x0 - 2, yb - H - rd, w + 4, rd / 2); P(c, 'rgba(0,0,0,.25)', x0 - 2, yb - H - 3, w + 4, 3); P(c, 'rgba(0,0,0,.18)', x0 - 2, yb - H - rd / 2, w + 4, 1); }
    if (st === 'factory') { P(c, '#3a363c', x0 + 4, yb - H - rd - 12, 6, 12); P(c, '#3a363c', x0 + w - 12, yb - H - rd - 16, 6, 16); for (let i = 0; i < 3; i++) ell(c, 'rgba(180,180,190,' + (.5 - i * .15) + ')', x0 + w - 9 + Math.sin(t + i) * 3, yb - H - rd - 20 - i * 7 - (t * 6 % 4), 4 + i, 3 + i); }
    if (st === 'forge') { c.globalCompositeOperation = 'lighter'; ell(c, 'rgba(255,140,40,.45)', x0 + w / 2, yb - 8, 20, 12); c.globalCompositeOperation = 'source-over'; P(c, '#ff9a3a', x0 + w / 2 - 6, yb - 12, 12, 10); }
    if (st === 'palace') { for (const dx of [4, w / 2 - 3, w - 10]) tri(c, '#8ac8f0', x0 + dx, yb - H - rd, x0 + dx + 3, yb - H - rd - 20, x0 + dx + 6, yb - H - rd); }
    if (st === 'station') { P(c, '#4a4a5a', x0 + w - 6, yb - H - rd - 20, 3, 20); P(c, '#4a4a5a', x0 + w - 12, yb - H - rd - 20, 15, 2); }
    if (e.sign) { P(c, '#8a5a2a', x0 + w / 2 - 6, yb - H - 6, 12, 5); P(c, '#fff', x0 + w / 2 - 5, yb - H - 5, 10, 3); }
    if (e.w >= 3 || st === 'house') { const dx = x0 + (e.w >> 1) * TS + 4; P(c, '#5a3a1e', dx, yb - 13, 8, 13); P(c, '#8a5a2a', dx, yb - 13, 8, 2); P(c, '#e8c040', dx + 6, yb - 6, 1, 2); }
    const wl = nt > .25; for (const dx of [4, w - 12]) if (dx > 2) { P(c, wl ? '#ffe9a0' : '#7ad0f0', x0 + dx, yb - 16, 7, 6); P(c, 'rgba(0,0,0,.3)', x0 + dx, yb - 13, 7, 1); P(c, 'rgba(0,0,0,.3)', x0 + dx + 3, yb - 16, 1, 6); }
  }
  const vig = (() => { const cv = document.createElement('canvas'); cv.width = G.W; cv.height = G.H; const c = cv.getContext('2d'); const g = c.createRadialGradient(G.W / 2, G.H / 2, 90, G.W / 2, G.H / 2, 300); g.addColorStop(0, 'rgba(0,0,20,0)'); g.addColorStop(1, 'rgba(0,0,20,.5)'); c.fillStyle = g; c.fillRect(0, 0, G.W, G.H); return cv; })();
  W.render = function (c, opts) {
    const m = W.map; if (!m) return; opts = opts || {}; const cam = G.cam, t = W.t, sx = cam.shake ? (Math.random() - .5) * cam.shake : 0, sy = cam.shake ? (Math.random() - .5) * cam.shake : 0;
    const ox = Math.round(cam.x + sx), oy = Math.round(cam.y + sy), R = C.regions[W.region];
    c.fillStyle = '#10102a'; c.fillRect(0, 0, G.W, G.H);
    c.drawImage(m.cv, ox, oy, G.W, G.H, 0, 0, G.W, G.H);
    c.save(); c.translate(-ox, -oy);
    const tx1 = Math.max(0, Math.floor(ox / TS) - 1), tx2 = Math.min(m.w - 1, Math.ceil((ox + G.W) / TS) + 1), ty1 = Math.max(0, Math.floor(oy / TS) - 2), ty2 = Math.min(m.h - 1, Math.ceil((oy + G.H) / TS) + 6);
    // animation eau / lave
    for (let y = ty1; y <= ty2; y++) for (let x = tx1; x <= tx2; x++) { const g = m.g[y * m.w + x]; if (g === 5 || g === 6) { const k = Math.sin(t * 2 + x * .9 + y * 1.3); if (k > .6) { c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x * TS + 3 + ((t * 6 + y * 3) % 8), y * TS + 6, 4, 1); } } else if (g === 7) { c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,120,30,' + (.12 + .1 * Math.sin(t * 3 + x + y)) + ')'; c.fillRect(x * TS, y * TS, TS, TS); c.globalCompositeOperation = 'source-over'; } }
    // liste des entités
    const list = []; for (const e of m.ents) { if (e.dead) continue; if (e.type === 'cab') continue; if (e.x < ox - 60 || e.x > ox + G.W + 60 || e.y < oy - 20 || e.y > oy + G.H + 110) continue; list.push(e); }
    if (!opts.noParty) for (const p of W.party) list.push({ type: 'hero', p, x: p.x, y: p.y });
    list.sort((a, b) => a.y - b.y); let i = 0;
    for (const e of list) { if (e.type === 'hero') E.shadow(c, e.p.x, e.p.y, 6 - Math.min(2, e.p.z / 10), 3, .3 - Math.min(.15, e.p.z / 80)); else if (e.type === 'boss' || e.type === 'chest' || e.type === 'stone') { } }
    for (let ty = ty1; ty <= ty2; ty++) {
      for (let tx = tx1; tx <= tx2; tx++) { const b = m.b[ty * m.w + tx]; if (!b) continue; const col = BL[b], bx = tx * TS, by = ty * TS; const below = ty + 1 < m.h && m.b[(ty + 1) * m.w + tx]; if (!below) { P(c, col[1], bx, by + 8, TS, 8); P(c, 'rgba(0,0,0,.2)', bx, by + 8, TS, 2); P(c, 'rgba(255,255,255,.08)', bx + ((tx * 5) % 9), by + 11, 3, 1); } P(c, col[0], bx, by - 8, TS, 16); const hh = hash(tx, ty, 2); if (hh < .3) P(c, 'rgba(255,255,255,.16)', bx + 3, by - 5 + Math.floor(hh * 20), 5, 2); P(c, 'rgba(255,255,255,.18)', bx, by - 8, TS, 1); if (b === 7) { P(c, '#4fb84a', bx + 2, by - 6, 4, 3); P(c, '#4fb84a', bx + 9, by, 5, 3); } }
      while (i < list.length && list[i].y <= (ty + 1) * TS) { const e = list[i++]; if (e.type === 'hero') { const p = e.p; E.person(c, p.look, p.x, p.y, { dir: p.dir, a: p.a, t: p.t, z: p.z, weapon: null }); } else OBJ[e.type] && OBJ[e.type](c, e, t); }
    }
    while (i < list.length) { const e = list[i++]; if (e.type === 'hero') E.person(c, e.p.look, e.p.x, e.p.y, { dir: e.p.dir, a: e.p.a, t: e.p.t, z: e.p.z }); else OBJ[e.type] && OBJ[e.type](c, e, t); }
    // silhouette si masqué
    for (const p of W.party) { const tx = Math.floor(p.x / TS), ty = Math.floor(p.y / TS); let occ = false; for (let k = 1; k <= 2 && !occ; k++) { const j = (ty + k) * m.w + tx; if (inb(m, tx, ty + k) && (m.b[j] || m.s[j] === 1 && !(m.pm[j]))) occ = true; } if (occ) { c.globalAlpha = .4; E.person(c, p.look, p.x, p.y, { dir: p.dir, a: p.a, t: p.t, z: p.z }); c.globalAlpha = 1; } }
    // télécabine
    for (const e of m.ents) if (e.type === 'cab') { if (e.a[0] < ox - 400 || e.a[0] > ox + 800) continue; c.strokeStyle = '#2a2a3a'; c.lineWidth = 1; c.beginPath(); c.moveTo(e.a[0], e.a[1] - 40); c.lineTo(e.b[0], e.b[1] - 40); c.stroke(); const x = e.cx, y = e.cy - 40; if (x) { P(c, '#d94a3a', x - 8, y + 2, 16, 10); P(c, '#bfe8ff', x - 6, y + 4, 12, 4); P(c, '#2a2a3a', x - 1, y - 4, 2, 6); E.shadow(c, x, e.cy + 6, 8, 3, .15); } }
    if (G.race) G.race.cps.forEach((p, k) => { const on = k === G.race.i, done = k < G.race.i; P(c, done ? '#777' : on ? '#7aff9a' : '#ffe96a', p[0] - 1, p[1] - 22, 2, 22); P(c, done ? '#999' : on ? '#2ac86a' : '#d94a3a', p[0] + 1, p[1] - 22, 9, 6); if (on) { c.globalCompositeOperation = 'lighter'; ell(c, 'rgba(120,255,160,.4)', p[0], p[1] - 10, 12, 12); c.globalCompositeOperation = 'source-over'; } });
    E.drawParts(c, 0, 0, false);
    // lumières
    const night = nightF(); if (night > .08) { c.globalCompositeOperation = 'lighter'; for (const e of list) { let r = 0, col = 'rgba(255,220,140,'; if (e.type === 'lamp') r = 34; else if (e.type === 'crystal') { r = 30; col = 'rgba(120,255,230,'; } else if (e.type === 'stone' && G.S.puz[e.rid] && G.S.puz[e.rid].lit) r = 0; else if (e.type === 'bld' && (e.style === 'house' || e.style === 'chalet' || e.style === 'adobe')) r = 24; if (!r) continue; const lx = e.x, ly = e.type === 'bld' ? e.y - 8 : e.y - 14, g = c.createRadialGradient(lx, ly, 2, lx, ly, r); g.addColorStop(0, col + (.45 * night * 1.8).toFixed(2) + ')'); g.addColorStop(1, col + '0)'); c.fillStyle = g; c.fillRect(lx - r, ly - r, r * 2, r * 2); } c.globalCompositeOperation = 'source-over'; }
    c.restore(); E.drawParts(c, 0, 0, true);
    // éclairage jour/nuit
    const a = opts.ambient || amb(); if (a[0] + a[1] + a[2] < 760) { c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgb(' + a.join(',') + ')'; c.fillRect(0, 0, G.W, G.H); c.globalCompositeOperation = 'source-over'; }
    // brume de profondeur (haut de l'écran) + vignette : effet "tilt-shift"
    const hz = R ? R.haze : '#cfe8ff', gr = c.createLinearGradient(0, 0, 0, 70); gr.addColorStop(0, U.mix(hz, '#ffffff', .1).replace('rgb', 'rgba').replace(')', ',' + (.3 * (1 - night * .7)) + ')')); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, G.W, 70);
    c.drawImage(vig, 0, 0);
    // prompt d'interaction
    if (W.near && G.lock <= 0) { const e = W.near, bx = Math.round(e.x - ox), by = Math.round(e.y - oy - (e.type === 'npc' ? 34 : e.type === 'boss' ? 70 : 26) + Math.sin(t * 6) * 1.5); c.fillStyle = '#fff'; c.beginPath(); c.arc(bx, by, 6, 0, 6.28); c.fill(); c.fillStyle = '#2a2a5a'; c.font = 'bold 9px sans-serif'; c.textAlign = 'center'; c.fillText(e.type === 'npc' || e.type === 'boss' ? '…' : '!', bx, by + 3); }
  };
})();
