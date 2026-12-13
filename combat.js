/* combat.js — combats au tour par tour avec actions interactives (timing, matraquage, parade) */
(function () {
  const K = G.Combat = { active: false }, C = G.C, E = G.E, U = G.U;
  const dset = () => C.diff[G.Save.settings().diff] || C.diff.normal;
  G.hs = function (id) {
    const S = G.S, h = S.heroes[id], lv = h.lv, eq = S.equip[id], w = C.items[eq.w] || { atk: 0 }, st = {};
    [eq.c, eq.o].forEach(k => { if (k && C.items[k]) for (const q in C.items[k].st) st[q] = (st[q] || 0) + C.items[k].st[q]; });
    return { lv, maxhp: C.stat(id, 'hp', lv) + (st.hp || 0), maxpe: C.stat(id, 'pe', lv) + (st.pe || 0), atk: C.stat(id, 'atk', lv) + w.atk, mag: C.stat(id, 'mag', lv) + w.atk, def: C.stat(id, 'def', lv) + (st.def || 0), spd: C.stat(id, 'spd', lv) + (st.spd || 0), win: st.win || 0, preg: st.preg || 0 };
  };
  K.level = boss => { const S = G.S, avg = (S.heroes.nilo.lv + S.heroes.teo.lv) / 2; return Math.max(1, Math.max(2 + 2 * S.frags.length, Math.round(avg * .85)) + (boss ? 2 : 0) + dset().lv); };
  let sync = 0, waits = [], mg = null, fx = [], texts = [], A = [], hl = null, banner = null, flash = null, tip = null, zoom = 1, ctxInfo = null, T = 0;
  const wait = s => new Promise(r => waits.push({ t: s, r }));
  const pressed = () => E.take('act') | E.take('tap') | E.take('jump') | E.take('actc');
  const heroes = () => A.filter(a => a.side === 'h'), foes = () => A.filter(a => a.side === 'e'), alive = l => l.filter(a => a.hp > 0);
  const dmgf = (atk, mult, def) => Math.max(1, Math.round(atk * mult * 100 / (100 + def * 2.5) * (.92 + Math.random() * .16)));
  const eff = (a, k) => k === 'atk' ? a.atk * (a.st.atkUp > 0 ? 1.35 : 1) : k === 'def' ? a.def * (a.st.defUp > 0 ? 1.4 : 1) * (a.st.weak > 0 ? .75 : 1) * (a.st.guard > 0 ? 2.2 : 1) : a[k];
  K.update = function (dt) {
    T += dt; const w = waits; waits = []; for (const x of w) { x.t -= dt; if (x.t <= 0) x.r(); else waits.push(x); }
    if (mg) mg.upd(dt); fx = fx.filter(f => (f.t += dt) < f.d); texts = texts.filter(t => (t.t += dt) < 1.1); if (flash) { flash.a -= dt * 3; if (flash.a <= 0) flash = null; }
    for (const a of A) { if (a.at != null) a.at += dt; a.t += dt; if (a.cur != null && a.at > a.dur) { a.a = a.hp <= 0 && a.side === 'h' ? 'lose' : 'idle'; a.cur = null; } if (a.fl > 0) a.fl -= dt; if (a.die != null) a.die += dt * 1.5; if (a.mv) { a.mv.t += dt; const p = Math.min(1, a.mv.t / a.mv.d), s = Math.sin(p * Math.PI); a.ox = a.mv.dx * s; a.oy = a.mv.dy * s; a.oz = a.mv.h * s; if (p >= 1) { a.mv = null; a.ox = a.oy = a.oz = 0; } } }
    zoom += (1 - zoom) * Math.min(1, dt * 4); G.cam.shake = Math.max(0, G.cam.shake - dt * 30); E.updParts(dt); G.UI.cHud(heroes());
  };
  function move(a, t, h, d, off) { a.mv = { t: 0, d: d || .6, dx: t.x - a.x + (off == null ? (a.side === 'h' ? -38 : 38) : off), dy: t.y - a.y, h: h || 0 }; }
  function anim(a, name, dur) { a.a = name; a.at = 0; a.dur = dur; a.cur = name; }
  function pop(a, txt, col, big) { texts.push({ x: a.x + U.rand(-6, 6), y: a.y - (a.side === 'e' ? 50 * (a.sc || 1) : 56), txt, col: col || '#fff', t: 0, big }); }
  function say(txt, ms) { banner = { txt, t: 0, d: ms || 1.4 }; }
  const shake = n => { G.cam.shake = n; };
  const addSync = n => { const was = sync; sync = Math.max(0, Math.min(100, sync + n)); if (was < 100 && sync >= 100) { G.Audio.sfx('sync'); say('SYNCHRO MAX ! Le Duo est gratuit et dévastateur !', 1.8); } };
  const flashS = (col, a) => { flash = { col, a: a || .6 }; };
  function slash(a, col) { fx.push({ k: 'slash', x: a.x, y: a.y - 20, t: 0, d: .3, c: col || '#fff' }); E.burst(a.x, a.y - 20, 12, [col || '#fff', '#ffe96a'], { add: 1, life: .5, sp: 80 }); }
  function magicFx(a, col) { fx.push({ k: 'ring', x: a.x, y: a.y - 20, t: 0, d: .5, c: col }); E.burst(a.x, a.y - 20, 22, [col, '#fff'], { add: 1, life: .7, sp: 90, up: 70 }); }
  // ----- mini-jeux
  function tipOnce(k, txt) { const S = G.S; if (!S.tips[k]) { S.tips[k] = 1; tip = { txt, t: 0 }; } }
  let curHero = 'teo';
  function playBar(narrow) {
    tipOnce('bar', 'Appuyez (E / tap) quand le curseur est dans la zone dorée !');
    return new Promise(res => { E.edge = {}; const z = .52 + Math.random() * .34, sp = (1.25 + Math.random() * .3) * (narrow ? 1.25 : 1), wn = dset().win * (1 + (G.hs(curHero).win || 0)) * (narrow ? .8 : 1); mg = { type: 'bar', t: 0, v: 0, z, wn, upd(dt) { this.t += dt; this.v = 1 - Math.abs((this.t * sp) % 2 - 1); if (pressed()) done(Math.abs(this.v - z) < .055 * wn ? 2 : Math.abs(this.v - z) < .15 * wn ? 1 : 0); else if (this.t > 2.6) done(0); } }; const done = q => { mg.res = q; mg.end = T; setTimeout(() => { }, 0); const m0 = mg; mg = null; fx.push({ k: 'bar', t: 0, d: .5, q, z, v: m0.v }); res(q); }; });
  }
  function playMash(n) {
    tipOnce('mash', 'Matraquez ! Appuyez le plus vite possible !');
    return new Promise(res => { E.edge = {}; let c = 0; mg = { type: 'mash', t: 0, c: 0, upd(dt) { this.t += dt; while (pressed()) { c++; this.c = c; E.burst(240, 135, 2, '#ffe96a', { add: 1, life: .3, screen: 0 }); } if (this.t > 2.2 || c >= n * 1.4) { const q = c / n; mg = null; res(q >= 1 ? 2 : q >= .6 ? 1 : 0); } } }; });
  }
  function playRing(dur) {
    tipOnce('ring', 'PARADE (E / A) : contre si parfait · ESQUIVE (Espace / ⤒) : aucun dégât si parfait !');
    dur *= dset().win >= 1.3 ? 1.2 : dset().win < 1 ? .85 : 1;
    return new Promise(res => { E.edge = {}; mg = { type: 'ring', t: 0, dur, r: 44, upd(dt) { this.t += dt; this.r = 44 - 34 * (this.t / dur); const d = Math.abs(this.r - 10), wn = dset().win; let q = null, k = 'parry'; if (E.take('jump')) { k = 'dodge'; q = d < 3.5 * wn ? 2 : d < 9 * wn ? 1 : 0; } else if (pressed()) q = d < 3.5 * wn ? 2 : d < 9 * wn ? 1 : 0; else if (this.t > dur + .2) q = 0; if (q != null) { mg = null; res({ q, k }); } } }; });
  }
  // ----- construction
  function heroActor(id, i) { const S = G.S, h = S.heroes[id], st = G.hs(id); return Object.assign({ side: 'h', id, n: C.heroes[id].n, hp: h.hp, pe: h.pe, x: i ? 95 : 140, y: i ? 205 : 170, st: {}, a: 'idle', t: Math.random() * 3, sc: 2.1, look: C.heroes[id].look }, st); }
  function foeActor(id, i, n, boss) {
    const d = C.enemies[id], L = K.level(d.boss), df = dset(), m = (1 + .24 * (L - 1)) * (d.boss ? .55 : 1) * df.foe, hm = (1 + (d.boss ? .1 : .22) * (L - 1)) * df.hp; const xs = n === 1 ? [345] : n === 2 ? [320, 385] : [300, 360, 410], ys = n === 1 ? [150] : n === 2 ? [125, 175] : [115, 160, 195];
    return { side: 'e', id, def: d, n: d.n, kind: d.kind, pal: d.pal, boss: d.boss, hp: Math.round(d.hp * hm), maxhp: Math.round(d.hp * hm), atk: d.atk * m, def_: d.def, defv: d.def * m * (d.boss ? .85 : 1), spd: d.spd, st: {}, a: 'idle', t: Math.random() * 3, x: xs[i], y: ys[i], sc: d.boss ? 1.5 : 1.7, moves: d.mv.slice(), phd: {}, lv: L };
  }
  const gdef = a => a.side === 'h' ? eff(a, 'def') : a.defv * (a.st.weak > 0 ? .75 : 1) * (a.st.guard > 0 ? 2.2 : 1);
  K.start = async function (o) {
    const S = G.S; K.active = true; sync = 0; A = []; E.parts.length = 0; fx = []; texts = []; hl = null; banner = null; tip = null; zoom = 1.3; ctxInfo = o; waits = []; mg = null;
    const ids = o.enemies; ['nilo', 'teo'].forEach((id, i) => A.push(heroActor(id, i))); ids.forEach((id, i) => A.push(foeActor(id, i, ids.length)));
    foes().forEach(f => { const b = S.bestiary[f.id] = S.bestiary[f.id] || { seen: 0, killed: 0 }; b.seen++; });
    G.Audio.play(o.music || (o.boss ? (o.final ? 'final' : 'boss_' + o.rid) : 'battle')); G.UI.cShow(true);
    const bg = o.bg || ['#1a2a4a', '#4a8a5a']; K.bg = bg; K.rid = o.rid;
    if (o.intro) { say(o.intro, 2); }
    await wait(.6); let result = 'win', round = 0;
    while (true) {
      round++; const order = A.filter(a => a.hp > 0).sort((a, b) => (b.spd + Math.random() * 3) - (a.spd + Math.random() * 3));
      let fled = false;
      for (const a of order) {
        if (a.hp <= 0) continue; if (!alive(foes()).length || !alive(heroes()).length) break;
        for (const k of ['atkUp', 'defUp', 'weak', 'guard']) if (a.st[k] > 0) a.st[k]--;
        if (a.st.dot > 0) { a.st.dot--; const d = Math.max(2, Math.round(a.maxhp * .06)); hurt(a, d, '#c8ff6a'); await wait(.5); if (a.hp <= 0) { await kill(a); continue; } }
        if (a.st.stun > 0) { a.st.stun--; pop(a, 'Étourdi', '#ffe96a'); await wait(.6); continue; }
        if (a.side === 'h') { const r = await heroTurn(a); if (r === 'flee') { fled = true; break; } } else await foeTurn(a);
        if (!alive(foes()).length || !alive(heroes()).length) break; await wait(.25);
      }
      if (fled) { result = 'flee'; break; }
      if (!alive(foes()).length) { result = 'win'; break; } if (!alive(heroes()).length) { result = 'lose'; break; }
    }
    if (result === 'win') await victory(); else if (result === 'lose') await defeat(o); else { say('Vous prenez la fuite !', 1.2); await wait(1); }
    heroes().forEach(h => { const s = S.heroes[h.id]; s.hp = Math.max(1, Math.round(h.hp > 0 ? h.hp : (result === 'win' ? h.maxhp * .25 : 1))); s.pe = Math.round(h.pe); });
    await G.UI.fade(true, 300); K.active = false; G.UI.cShow(false); E.parts.length = 0; G.cam.shake = 0; return result;
  };
  function hurt(a, d, col, crit) { a.hp = Math.max(0, a.hp - d); a.fl = .25; pop(a, '' + d, col || (a.side === 'h' ? '#ff8a8a' : '#fff'), crit); }
  async function kill(a) { if (a.side === 'e') { a.die = 0; G.Audio.sfx('boom'); E.burst(a.x, a.y - 15, 28, a.pal, { life: .9, sp: 90, up: 80 }); await wait(.7); } else { anim(a, 'lose', 99); a.a = 'lose'; await wait(.4); } }
  // ----- tour des héros
  async function pick(list, title) {
    const l = alive(list); if (l.length === 1 && l[0].side === 'e') return l[0];
    const i = await G.UI.menu({ title, items: l.map(a => ({ label: a.n, sub: a.hp + '/' + a.maxhp })), cancel: true, cls: 'cmenu', onFocus: i => { hl = l[i]; } }); hl = null; return i < 0 ? null : l[i];
  }
  async function heroTurn(a) {
    const S = G.S, other = heroes().find(h => h !== a); curHero = a.id; const pg = G.hs(a.id).preg; if (pg) a.pe = Math.min(a.maxpe, a.pe + pg);
    while (true) {
      const duoOk = other.hp > 0 && !!S.flags.briefed && (sync >= 100 || (a.pe >= 8 && other.pe >= 8)), hamOk = !!S.flags.briefed;
      const i = await G.UI.menu({ title: a.n + ' — que faire ?', items: [{ label: 'Attaque' }, { label: 'Compétence' }, { label: 'Duo : Éclipse', off: !duoOk, sub: sync >= 100 ? 'SYNCHRO MAX' : '8 PE chacun' }, { label: 'Défendre', sub: '+4 PE' }, { label: 'Objet' }, { label: 'Fuir' }], cancel: false, cls: 'cmenu', head: a.id, onFocus: () => { hl = null; } });
      if (i === 0) {
        const k = await G.UI.menu({ title: 'Attaque', items: [{ label: 'Attaque sautée', sub: 'timing', desc: 'Bondissez sur l\'ennemi : appuyez dans la zone dorée.' }, { label: 'Marteau', sub: hamOk ? 'zone étroite · étourdit' : 'après le tutoriel', off: !hamOk, desc: 'Écrasement x1,8 ; étourdit parfois.' }], cancel: true, cls: 'cmenu' }); if (k < 0) continue;
        const t = await pick(foes(), 'Cible'); if (!t) continue; await doAttack(a, t, k === 0 ? { n: 'Saut', kind: 'atk', pow: 1.05, mg: 'bar', t: 'enemy', jump: 1 } : { n: 'Marteau', kind: 'atk', pow: 1.8, mg: 'bar', t: 'enemy', hammer: 1, narrow: 1 }, true); a.pe = Math.min(a.maxpe, a.pe + 2); return;
      }
      if (i === 1) { const r = await skillMenu(a); if (r) return; continue; }
      if (i === 2) { await doDuo(a, other); return; }
      if (i === 3) { a.st.def = 1; a.defending = true; anim(a, 'defend', 1.2); a.pe = Math.min(a.maxpe, a.pe + 4); pop(a, 'Garde', '#bfe4ff'); await wait(.6); return; }
      if (i === 4) { if (await itemMenu(a)) return; continue; }
      if (i === 5) { if (ctxInfo.boss || ctxInfo.noFlee) { say('Impossible de fuir ce combat !', 1.3); continue; } const ch = U.clamp(.55 + (a.spd - U.pick(foes().map(f => f.spd))) * .03, .3, .9); if (Math.random() < ch) return 'flee'; say('La fuite échoue !', 1); await wait(.7); return; }
    }
  }
  async function skillMenu(a) {
    const S = G.S, lv = S.heroes[a.id].lv, list = C.heroes[a.id].skills.filter(s => lv >= s[1]).map(s => C.skills[s[0]]).map((s, i) => Object.assign({ key: C.heroes[a.id].skills.filter(x => lv >= x[1])[i][0] }, s));
    const i = await G.UI.menu({ title: 'Compétences', items: list.map(s => ({ label: s.n, sub: s.cost + ' PE', off: a.pe < s.cost, desc: s.d })), cancel: true, cls: 'cmenu' }); if (i < 0) return false; const s = list[i];
    let t = null; if (s.t === 'enemy') { t = await pick(foes(), 'Cible'); if (!t) return false; } else if (s.t === 'ally') { t = await pick(heroes().filter(h => h.hp > 0), 'Qui soigner ?'); if (!t) return false; }
    a.pe -= s.cost; await doSkill(a, t, s); return true;
  }
  async function itemMenu(a) {
    const S = G.S, keys = Object.keys(S.inv).filter(k => S.inv[k] > 0 && ['heal', 'pe', 'healall', 'dmg', 'revive'].includes(C.items[k].type)); if (!keys.length) { say('Aucun objet utilisable.', 1); return false; }
    const i = await G.UI.menu({ title: 'Objets', items: keys.map(k => ({ label: C.items[k].n + ' ×' + S.inv[k], desc: C.items[k].d })), cancel: true, cls: 'cmenu' }); if (i < 0) return false; const k = keys[i], it = C.items[k]; let t = null;
    if (it.type === 'heal' || it.type === 'pe') { t = await pick(heroes().filter(h => h.hp > 0), 'Sur qui ?'); if (!t) return false; } else if (it.type === 'revive') { const d = heroes().filter(h => h.hp <= 0); if (!d.length) { say('Personne à ranimer.', 1); return false; } t = d[0]; }
    S.inv[k]--; G.Audio.sfx(it.type === 'dmg' ? 'boom' : 'heal');
    if (it.type === 'heal') { const v = Math.min(it.v, t.maxhp - t.hp); t.hp += v; pop(t, '+' + v, '#7aff9a'); E.burst(t.x, t.y - 20, 14, '#7aff9a', { add: 1, up: 50 }); }
    else if (it.type === 'healall') heroes().filter(h => h.hp > 0).forEach(h => { const v = Math.min(it.v, h.maxhp - h.hp); h.hp += v; pop(h, '+' + v, '#7aff9a'); E.burst(h.x, h.y - 20, 12, '#7aff9a', { add: 1, up: 50 }); });
    else if (it.type === 'pe') { t.pe = Math.min(t.maxpe, t.pe + it.v); pop(t, '+' + it.v + ' PE', '#7ab8ff'); }
    else if (it.type === 'revive') { t.hp = Math.round(t.maxhp * it.v / 100); t.a = 'idle'; t.cur = null; pop(t, 'Ranimé', '#fff'); E.burst(t.x, t.y - 20, 20, '#fff', { add: 1, up: 60 }); }
    else if (it.type === 'dmg') { flashS('#fff', .7); shake(8); for (const f of alive(foes())) { hurt(f, it.v, '#ffe96a'); if (f.hp <= 0) await kill(f); } }
    await wait(.7); return true;
  }
  function qMult(q, p) { return q === 2 ? 1.5 : q === 1 ? 1.2 : .8; }
  function qText(q) { return q === 2 ? 'PARFAIT !' : q === 1 ? 'Bien' : 'Raté'; }
  async function doAttack(a, t, s, basic) {
    const kind = s.kind === 'mag' ? 'mag' : 'atk', targets = s.t === 'enemies' ? alive(foes()) : [t], hits = s.hits || 1;
    const q = await (s.mg === 'mash' ? playMash(9) : playBar(s.narrow)); addSync(q === 2 ? 14 : q === 1 ? 6 : -10);
    if (kind === 'mag') { G.Audio.sfx('magic'); anim(a, 'cast', .7); magicFx(a, C.heroes[a.id].wcol); await wait(.35); }
    else if (s.t === 'enemy') { move(a, targets[0], s.jump ? 42 : 0, .65); if (s.jump) G.Audio.sfx('jump'); if (s.hammer) a.ham = 1; anim(a, 'attack', .65); await wait(.33); }
    else { anim(a, 'attack', .6); G.Audio.sfx('hit'); await wait(.25); }
    for (let h = 0; h < hits; h++) {
      for (const tt of targets) {
        if (tt.hp <= 0) continue; let d = dmgf(eff(a, kind), s.pow * qMult(q), gdef(tt)); const crit = q === 2; if (tt.st.guard > 0 && !s.hammer) d = Math.round(d * .5);
        hurt(tt, d, crit ? '#ffe96a' : '#fff', crit); if (crit) pop(a, qText(q), '#ffe96a'); slash(tt, kind === 'mag' ? C.heroes[a.id].wcol : '#fff'); tt.a = 'hurt'; tt.at = 0; tt.dur = .3; tt.cur = 'hurt'; G.Audio.sfx(crit ? 'crit' : 'hit');
        if (s.jump) fx.push({ k: 'ring', x: tt.x, y: tt.y, t: 0, d: .4, c: '#fff' }); if (s.hammer) { fx.push({ k: 'ring', x: tt.x, y: tt.y, t: 0, d: .5, c: '#ffd84a' }); E.burst(tt.x, tt.y, 14, ['#8a8a9a', '#fff'], { life: .5, sp: 70 }); if (tt.hp > 0 && Math.random() < (q === 2 ? .8 : .4)) { tt.st.stun = 1; pop(tt, 'Étourdi !', '#ffe96a'); } }
      }
      shake(q === 2 ? 9 : 5); if (hits > 1 && h < hits - 1) await wait(.3);
    }
    if (s.recoil) { const r = Math.round(a.maxhp * s.recoil); hurt(a, r, '#ff8a8a'); }
    if (!basic && q === 0) pop(a, 'Raté', '#aaa');
    a.ham = 0; await wait(.45); for (const tt of targets) if (tt.hp <= 0 && tt.die == null) await kill(tt);
  }
  async function doSkill(a, t, s) {
    if (s.kind === 'atk' || s.kind === 'mag') return doAttack(a, t, s, false);
    if (s.kind === 'heal') { const q = await playBar(); const v = Math.round(a.mag * s.pow * (q === 2 ? 1.3 : q === 1 ? 1.1 : .9)); anim(a, 'cast', .7); G.Audio.sfx('heal'); magicFx(a, '#7aff9a'); await wait(.4); const h = Math.min(v, t.maxhp - t.hp); t.hp += h; pop(t, '+' + h, '#7aff9a'); E.burst(t.x, t.y - 20, 18, '#7aff9a', { add: 1, up: 60 }); await wait(.5); return; }
    if (s.kind === 'scan') { anim(a, 'cast', .6); G.Audio.sfx('magic'); magicFx(a, '#9ae6ff'); t.st.weak = 3; const b = G.S.bestiary[t.id]; if (b) b.scan = 1; pop(t, 'DEF -25%', '#9ae6ff'); say(t.n + ' — PV ' + t.hp + '/' + t.maxhp + ' · ATK ' + Math.round(t.atk) + ' · DEF ' + Math.round(t.defv), 2.2); await wait(1.4); return; }
    if (s.kind === 'buff') { anim(a, 'cast', .7); G.Audio.sfx('magic'); heroes().filter(h => h.hp > 0).forEach(h => { h.st[s.buff] = 3; magicFx(h, s.buff === 'atkUp' ? '#ffb04a' : '#9fd8ff'); pop(h, s.buff === 'atkUp' ? 'ATK ↑' : 'DEF ↑', s.buff === 'atkUp' ? '#ffb04a' : '#9fd8ff'); }); await wait(.8); }
  }
  async function doDuo(a, b) {
    const free = sync >= 100; if (!free) { a.pe -= 8; b.pe -= 8; } say('Technique Duo : ÉCLIPSE !', 1.6); const q = await playBar(); G.Audio.sfx('magic'); anim(a, 'attack', .8); anim(b, 'cast', .8);
    move(a, { x: 330, y: 150 }, 55, .9, 0); move(b, { x: 330, y: 150 }, 40, .9, 0); b.mv.dx = 300 - b.x; b.mv.dy = 0; a.mv.dx = 300 - a.x - 25; a.mv.dy = 150 - a.y; zoom = 1.3; fx.push({ k: 'ring', x: 330, y: 140, t: 0, d: .9, c: '#c8a0ff' }); await wait(.45); flashS('#fff', .85);
    for (const tt of alive(foes())) { const d = dmgf(eff(a, 'atk') + b.mag, 2.1 * qMult(q) * (free ? 1.5 : 1), gdef(tt)); hurt(tt, d, '#ffe96a', true); slash(tt, '#ffe96a'); magicFx(tt, '#c8a0ff'); tt.a = 'hurt'; tt.at = 0; tt.dur = .3; tt.cur = 'hurt'; }
    if (free) sync = 0; else addSync(q === 2 ? 10 : 0); shake(16); G.Audio.sfx('crit'); await wait(.9); for (const tt of foes()) if (tt.hp <= 0 && tt.die == null) await kill(tt);
  }
  // ----- tour des ennemis
  async function foeTurn(f) {
    let n = 1; for (let k = 0; k < n; k++) { if (f.hp <= 0 || !alive(heroes()).length) return; await foeAct(f); if (k === 0 && f.boss && Object.keys(f.phd).length && Math.random() < .3) { n = 2; say(f.n + ' enchaîne !', 1); await wait(.5); } }
  }
  async function foeAct(f) {
    let mv = f.moves.slice(); const tot = mv.reduce((s, m) => s + m.w, 0); let r = Math.random() * tot, m = mv[0]; for (const x of mv) { r -= x.w; if (r <= 0) { m = x; break; } }
    for (const th in (f.def.ph || {})) if (f.hp / f.maxhp * 100 <= +th && !f.phd[th]) { f.phd[th] = 1; const p = f.def.ph[th]; say(p[0] + ' : ' + p[1], 2.6); flashS('#a070ff', .5); shake(10); f.moves.push(p[2]); await wait(1.8); }
    const tg = alive(heroes()), heavy = f.boss && (m.m >= 1.5 || m.all);
    if (heavy) { say('⚠ ' + f.n + ' prépare ' + m.n + ' !', 1.3); flashS('#ff4a3a', .25); pop(f, '!', '#ff4a3a', true); await wait(.8); } else { say(m.n, 1.1); await wait(.35); }
    if (m.guard) { f.st.guard = 2; pop(f, 'Garde !', '#bfe4ff'); await wait(.6); return; }
    if (m.heal) { const h = Math.round(f.maxhp * .08); f.hp = Math.min(f.maxhp, f.hp + h); pop(f, '+' + h, '#7aff9a'); magicFx(f, '#7aff9a'); G.Audio.sfx('heal'); await wait(.7); return; }
    if (m.m === 0) { pop(f, '...', '#fff'); await wait(.4); return; }
    const targets = m.all ? tg : [U.pick(tg.slice().sort((x, y) => x.hp - y.hp).slice(0, 2))], hits = m.hits || 1;
    for (let h = 0; h < hits; h++) {
      move(f, targets[0], 0, .7, 45); anim(f, 'attack', .5); await wait(.3); const rr = await playRing(.8 + Math.random() * .25 - f.spd * .01), q = rr.q, kd = rr.k;
      for (const t of targets) {
        if (t.hp <= 0) continue; let d = dmgf(f.atk, m.m / (hits > 1 ? 1.2 : 1), gdef(t)); const mult = kd === 'dodge' ? (q === 2 ? 0 : q === 1 ? .35 : 1.1) : (q === 2 ? .12 : q === 1 ? .5 : 1); d = Math.round(d * mult * (t.defending ? .5 : 1));
        if (kd === 'dodge' && q === 2) { G.Audio.sfx('dodge'); pop(t, 'ESQUIVE !', '#9fd8ff'); move(t, t, 24, .45, 0); addSync(10); continue; }
        if (kd === 'parry' && q === 2) { G.Audio.sfx('block'); pop(t, 'PARADE !', '#9fd8ff'); E.burst(t.x + 20, t.y - 20, 14, ['#fff', '#9fd8ff'], { add: 1, life: .4 }); anim(t, 'defend', .5); addSync(14); }
        else { G.Audio.sfx('hurt'); anim(t, 'hurt', .35); shake(q === 1 ? 4 : 7); slash(t, '#ff6a4a'); addSync(q === 1 ? 3 : -8); }
        d = Math.max(1, d); hurt(t, d, q === 2 ? '#9fd8ff' : '#ff8a8a');
        if (mult >= .9) { if (m.stun && Math.random() < .8) { t.st.stun = 1; pop(t, 'Étourdi !', '#ffe96a'); } if (m.dot) { t.st.dot = 3; pop(t, 'Poison', '#c8ff6a'); } if (m.drain) { const v = Math.min(t.pe, 8); t.pe -= v; pop(t, '-' + v + ' PE', '#7ab8ff'); } }
        if (kd === 'parry' && q === 2 && !m.all && f.hp > 0) { const cd = dmgf(eff(t, 'atk'), .7, gdef(f)); await wait(.3); move(t, f, 0, .5); anim(t, 'attack', .4); hurt(f, cd, '#9fd8ff'); slash(f, '#9fd8ff'); pop(t, 'Contre !', '#ffe96a'); G.Audio.sfx('hit'); }
      }
      await wait(.5); for (const t of targets) if (t.hp <= 0 && t.a !== 'lose') await kill(t); if (f.hp <= 0 && f.die == null) await kill(f); if (!alive(heroes()).length) break;
    }
    heroes().forEach(h => { h.defending = false; });
  }
  async function victory() {
    const S = G.S, fs = foes(); G.Audio.play('ending'); G.Audio.sfx('win'); heroes().forEach(h => { if (h.hp > 0) anim(h, 'win', 99); });
    const L = K.level(ctxInfo.boss); let xp = 0, gold = 0; const drops = {}; fs.forEach(f => { const b = S.bestiary[f.id]; b.killed++; xp += Math.round(f.def.xp * (1 + .25 * (L - 1))); gold += Math.round(f.def.gold * (1 + .2 * (L - 1))); if (Math.random() < .3 && !f.boss) drops.potion = (drops.potion || 0) + 1; G.Story.killed(f.id); });
    xp = Math.round(xp * dset().xp * (ctxInfo.xpMul || 1));
    S.gold += gold; for (const k in drops) S.inv[k] = (S.inv[k] || 0) + drops[k]; const lines = [['', 'Victoire ! +' + xp + ' PX, +' + gold + ' pièces' + (Object.keys(drops).length ? ' · Potion ×' + drops.potion : '')]];
    for (const h of heroes()) { const s = S.heroes[h.id]; s.xp += xp; while (s.xp >= C.xpNeed(s.lv) && s.lv < 100) { s.xp -= C.xpNeed(s.lv); s.lv++; const ns = G.hs(h.id); s.hp = Math.min(ns.maxhp, s.hp + 15); h.maxhp = ns.maxhp; h.maxpe = ns.maxpe; lines.push(['', C.heroes[h.id].n + ' passe au niveau ' + s.lv + ' !']); C.heroes[h.id].skills.filter(k => k[1] === s.lv).forEach(k => lines.push(['', C.heroes[h.id].n + ' apprend ' + C.skills[k[0]].n + ' !'])); G.Audio.sfx('frag'); } }
    await wait(.8); await G.UI.say(lines, { narr: 1 });
  }
  async function defeat(o) { G.Audio.stop(); G.Audio.sfx('lose'); await wait(1.2); }
  // ----- rendu
  const BGDRAW = {
    syl: c => { for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(10,40,20,.55)'; c.fillRect(i * 60 - 10, 60 - (i % 3) * 8, 26, 90); c.beginPath(); c.ellipse(i * 60 + 3, 60 - (i % 3) * 8, 34, 26, 0, 0, 6.28); c.fill(); } },
    sol: c => { c.fillStyle = 'rgba(180,90,40,.5)'; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(i * 130 - 40, 140); c.quadraticCurveTo(i * 130 + 30, 70, i * 130 + 120, 140); c.fill(); } c.fillStyle = '#ffe9a0'; c.beginPath(); c.arc(380, 50, 22, 0, 6.28); c.fill(); },
    niv: c => { c.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(i * 120 - 30, 140); c.lineTo(i * 120 + 40, 40 + (i % 2) * 20); c.lineTo(i * 120 + 110, 140); c.fill(); } },
    aq: c => { c.fillStyle = 'rgba(255,255,255,.35)'; for (let y = 90; y < 140; y += 8) c.fillRect(0, y, 480, 1); c.fillStyle = '#ffe9a0'; c.beginPath(); c.arc(100, 60, 18, 0, 6.28); c.fill(); },
    cen: c => { c.fillStyle = 'rgba(40,10,10,.8)'; c.beginPath(); c.moveTo(60, 140); c.lineTo(160, 40); c.lineTo(260, 140); c.fill(); c.beginPath(); c.moveTo(280, 140); c.lineTo(380, 60); c.lineTo(480, 140); c.fill(); c.fillStyle = '#ff7a2a'; c.fillRect(150, 40, 20, 6); },
    hall: c => { c.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 40; i++) c.fillRect((i * 97) % 480, (i * 53) % 130, 2, 2); }
  };
  K.render = function (c) {
    const bg = K.bg || ['#1a2a4a', '#4a8a5a'], sx = (Math.random() - .5) * G.cam.shake, sy = (Math.random() - .5) * G.cam.shake;
    c.save(); c.translate(240 + sx, 135 + sy); c.scale(zoom, zoom); c.translate(-240 + Math.sin(T * .5) * 3, -135);
    const g = c.createLinearGradient(0, 0, 0, 140); g.addColorStop(0, bg[0]); g.addColorStop(1, U.mix(bg[0], bg[1], .7)); c.fillStyle = g; c.fillRect(-20, -20, 520, 160);
    (BGDRAW[K.rid] || BGDRAW.syl)(c);
    const fg = c.createLinearGradient(0, 130, 0, 290); fg.addColorStop(0, bg[1]); fg.addColorStop(1, U.mix(bg[1], '#000000', .45)); c.fillStyle = fg; c.fillRect(-20, 130, 520, 170);
    c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 1; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(240 + (i - 4) * 12, 132); c.lineTo(240 + (i - 4) * 90, 290); c.stroke(); } for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(0, 132 + i * i * 4.5); c.lineTo(480, 132 + i * i * 4.5); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,.08)'; c.beginPath(); c.ellipse(340, 170, 130, 38, 0, 0, 6.28); c.fill(); c.beginPath(); c.ellipse(120, 195, 90, 28, 0, 0, 6.28); c.fill();
    const L = A.slice().sort((a, b) => a.y - b.y);
    for (const a of L) {
      if (a.side === 'h') { const hx = a.x + (a.ox || 0), hy = a.y + (a.oy || 0); E.shadow(c, hx, hy, 14, 5, .35); const p = a.a === 'attack' ? Math.min(1, a.at / .5) : 0; E.person(c, a.look, hx, hy, { dir: 0, a: a.oz > 4 && a.a === 'idle' ? 'jump' : a.a, t: a.t, s: a.sc, z: (a.oz || 0), weapon: a.ham ? 'hammer' : C.heroes[a.id].wcol, p, flash: a.fl > 0 && Math.floor(a.fl * 20) % 2 ? 1 : 0 }); }
      else { if (a.die != null && a.die > 1) continue; const ex = a.x + (a.ox || 0), ey = a.y + (a.oy || 0); E.shadow(c, ex, ey, 16 * (a.boss ? 1.6 : 1), 5, .3); E.enemy(c, a.kind, a.pal, ex, ey, { t: a.t, s: a.sc, a: a.die != null ? 'die' : a.a, p: a.die != null ? a.die : Math.min(1, (a.at || 0) / .5), flash: a.fl > 0 && Math.floor(a.fl * 20) % 2 ? 1 : 0, face: -1 }); if (a.st.stun > 0) { c.fillStyle = '#ffe96a'; c.fillRect(a.x - 4 + Math.sin(T * 8) * 5, a.y - 60 * (a.sc || 1) * .8, 3, 3); } }
    }
    for (const f of fx) { const k = f.t / f.d; if (f.k === 'slash') { c.strokeStyle = f.c; c.lineWidth = 3 - k * 2; c.globalAlpha = 1 - k; c.beginPath(); c.moveTo(f.x - 18 + k * 8, f.y - 18); c.lineTo(f.x + 18 - k * 8, f.y + 18); c.stroke(); c.globalAlpha = 1; } else if (f.k === 'ring') { c.strokeStyle = f.c; c.globalAlpha = 1 - k; c.lineWidth = 3; c.beginPath(); c.arc(f.x, f.y, 6 + k * 34, 0, 6.28); c.stroke(); c.globalAlpha = 1; } }
    E.drawParts(c, 0, 0, false);
    for (const a of foes()) if (a.hp > 0 && (hl === a || a.hp < a.maxhp || a.boss)) { const w = a.boss ? 70 : 34, x = a.x - w / 2, y = a.y - (a.boss ? 98 : 52); c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(x - 1, y - 1, w + 2, 6); c.fillStyle = '#e84a4a'; c.fillRect(x, y, w * a.hp / a.maxhp, 4); c.fillStyle = '#ff9a9a'; c.fillRect(x, y, w * a.hp / a.maxhp, 1); }
    if (hl && hl.hp > 0) { c.fillStyle = '#ffe96a'; const y = hl.y - (hl.side === 'e' ? (hl.boss ? 108 : 62) : 62) + Math.sin(T * 8) * 3; c.beginPath(); c.moveTo(hl.x - 6, y - 8); c.lineTo(hl.x + 6, y - 8); c.lineTo(hl.x, y); c.fill(); }
    for (const t of texts) { const k = t.t / 1.1; c.globalAlpha = 1 - k * k; c.fillStyle = '#000'; c.font = 'bold ' + (t.big ? 18 : 13) + 'px sans-serif'; c.textAlign = 'center'; c.fillText(t.txt, t.x + 1, t.y - k * 26 + 1); c.fillStyle = t.col; c.fillText(t.txt, t.x, t.y - k * 26); } c.globalAlpha = 1;
    c.restore();
    // mini-jeux (par-dessus, hors zoom)
    if (mg) {
      if (mg.type === 'bar') { const x = 130, y = 232, w = 220; c.fillStyle = 'rgba(10,10,30,.8)'; c.fillRect(x - 3, y - 3, w + 6, 18); c.fillStyle = '#3a4a7a'; c.fillRect(x, y, w, 12); c.fillStyle = '#ffd84a'; c.fillRect(x + (mg.z - .15 * mg.wn) * w, y, .3 * mg.wn * w, 12); c.fillStyle = '#fff6a0'; c.fillRect(x + (mg.z - .055 * mg.wn) * w, y, .11 * mg.wn * w, 12); c.fillStyle = '#fff'; c.fillRect(x + mg.v * w - 2, y - 4, 4, 20); }
      if (mg.type === 'mash') { const x = 130, y = 232, w = 220; c.fillStyle = 'rgba(10,10,30,.8)'; c.fillRect(x - 3, y - 3, w + 6, 18); c.fillStyle = '#ffb04a'; c.fillRect(x, y, w * Math.min(1, mg.c / 12), 12); c.fillStyle = '#fff'; c.font = 'bold 12px sans-serif'; c.textAlign = 'center'; c.fillText('MATRAQUEZ !', 240, y - 8); }
      if (mg.type === 'ring') { const hh = heroes().filter(h => h.hp > 0)[0] || heroes()[0], x = hh.x, y = hh.y - 30; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 10, 0, 6.28); c.stroke(); c.strokeStyle = mg.r < 14 ? '#7aff9a' : '#ff6a6a'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, Math.max(2, mg.r), 0, 6.28); c.stroke(); }
    }
    for (const f of fx) if (f.k === 'bar') { c.globalAlpha = 1 - f.t / f.d; c.fillStyle = f.q === 2 ? '#ffe96a' : f.q === 1 ? '#fff' : '#aaa'; c.font = 'bold 16px sans-serif'; c.textAlign = 'center'; c.fillText(qText(f.q), 240, 222 - f.t * 20); c.globalAlpha = 1; }
    if (banner) { banner.t += 1 / 60; if (banner.t > banner.d) banner = null; else { c.fillStyle = 'rgba(10,10,30,.75)'; const w = Math.min(460, banner.txt.length * 7 + 30); c.fillRect(240 - w / 2, 14, w, 24); c.fillStyle = '#fff'; c.font = 'bold 12px sans-serif'; c.textAlign = 'center'; c.fillText(banner.txt, 240, 31); } }
    if (tip) { tip.t += 1 / 60; if (tip.t > 3.2) tip = null; else { c.fillStyle = 'rgba(10,10,30,.8)'; c.fillRect(30, 200, 420, 18); c.fillStyle = '#ffe96a'; c.font = '11px sans-serif'; c.textAlign = 'center'; c.fillText(tip.txt, 240, 213); } }
    c.fillStyle = 'rgba(10,10,30,.7)'; c.fillRect(8, 8, 96, 13); c.fillStyle = sync >= 100 ? '#ffe96a' : '#c8a0ff'; c.fillRect(9, 9, 94 * sync / 100, 11); c.fillStyle = '#fff'; c.font = 'bold 8px sans-serif'; c.textAlign = 'left'; c.fillText('SYNCHRO ' + Math.round(sync) + '%', 13, 18);
    if (flash) { c.globalAlpha = Math.max(0, flash.a); c.fillStyle = flash.col; c.fillRect(0, 0, 480, 270); c.globalAlpha = 1; }
  };
  K.flash = flashS; K.say = say;
})();
