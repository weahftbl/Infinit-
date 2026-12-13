/* ui.js — interface : dialogues, menus, HUD, inventaire, carte, bestiaire, boutique, commandes tactiles */
(function () {
  const UI = G.UI = {}, C = G.C, E = G.E;
  const root = document.getElementById('ui');
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  G.lock = 0; const keyStack = [];
  document.addEventListener('keydown', e => { const h = keyStack[keyStack.length - 1]; if (h && h(e)) { e.preventDefault(); E.edge = {}; } });
  const fade = el('div', 'fade'); root.appendChild(fade);
  UI.fade = (black, ms) => new Promise(r => { fade.style.transition = 'opacity ' + (ms || 400) + 'ms'; fade.style.opacity = black ? 1 : 0; setTimeout(r, ms || 400); });
  UI.fadeNow = b => { fade.style.transition = 'none'; fade.style.opacity = b ? 1 : 0; };
  UI.flash = col => { const f = el('div', 'flashfx'); f.style.background = col || '#fff'; root.appendChild(f); setTimeout(() => f.remove(), 700); };
  // ---------- Dialogue
  UI.say = function (lines, o) {
    o = o || {}; lines = lines.map(l => typeof l === 'string' ? ['', l] : l);
    return new Promise(res => {
      G.lock++; const box = el('div', 'dlg panel'), nm = el('div', 'dname'), tx = el('div', 'dtext'), nx = el('div', 'dnext', '▼'); box.append(nm, tx, nx); root.appendChild(box);
      let i = 0, pos = 0, full = '', timer = null;
      const show = () => { const l = lines[i]; nm.textContent = l[0]; nm.style.display = l[0] ? 'block' : 'none'; full = l[1]; pos = 0; tx.textContent = ''; clearInterval(timer); timer = setInterval(() => { pos += 2; tx.textContent = full.slice(0, pos); if (pos >= full.length) { clearInterval(timer); timer = null; } }, 22); };
      const adv = () => { if (timer) { clearInterval(timer); timer = null; tx.textContent = full; return; } G.Audio.sfx('select'); i++; if (i >= lines.length) { end(); } else show(); };
      const kh = e => { if (['Enter', 'KeyE', 'Space', 'KeyF'].includes(e.code)) { adv(); return true; } return false; };
      const end = () => { clearInterval(timer); keyStack.splice(keyStack.indexOf(kh), 1); box.remove(); G.lock--; res(); };
      keyStack.push(kh); box.addEventListener('pointerdown', ev => { ev.preventDefault(); adv(); }); show();
    });
  };
  // ---------- Menu générique
  UI.menu = function (o) {
    return new Promise(res => {
      const box = el('div', 'menu panel ' + (o.cls || '')); if (o.title) box.appendChild(el('div', 'mtitle', esc(o.title))); const list = el('div', 'mlist'), desc = el('div', 'mdesc'); box.append(list, desc);
      const btns = o.items.map((it, i) => { const b = el('button', 'btn' + (it.off ? ' off' : ''), '<span>' + esc(it.label) + '</span>' + (it.sub ? '<small>' + esc(it.sub) + '</small>' : '')); b.onclick = () => choose(i); b.onmouseenter = () => setSel(i); list.appendChild(b); return b; });
      let sel = Math.max(0, o.items.findIndex(x => !x.off)); const setSel = i => { sel = i; btns.forEach((b, k) => b.classList.toggle('sel', k === i)); desc.textContent = (o.items[i] && o.items[i].desc) || ''; if (o.onFocus) o.onFocus(i); if (btns[i]) btns[i].scrollIntoView({ block: 'nearest' }); G.Audio.sfx('select'); };
      if (o.cancel) { const b = el('button', 'btn back', '← Retour'); b.onclick = () => choose(-1); box.appendChild(b); }
      const choose = i => { if (i >= 0 && o.items[i].off) { G.Audio.sfx('cancel'); return; } G.Audio.sfx(i < 0 ? 'cancel' : 'confirm'); keyStack.splice(keyStack.indexOf(kh), 1); box.remove(); res(i); };
      const kh = e => { const n = o.items.length; if (['ArrowDown', 'KeyS'].includes(e.code)) { setSel((sel + 1) % n); return true; } if (['ArrowUp', 'KeyW'].includes(e.code)) { setSel((sel + n - 1) % n); return true; } if (['Enter', 'KeyE', 'Space', 'KeyF'].includes(e.code)) { choose(sel); return true; } if (o.cancel && ['Escape', 'Backspace', 'KeyX'].includes(e.code)) { choose(-1); return true; } return false; };
      keyStack.push(kh); root.appendChild(box); setSel(sel);
    });
  };
  UI.choose = (title, opts) => UI.menu({ title, items: opts.map(x => ({ label: x })), cls: 'dmenu' });
  // ---------- Toasts / bannière
  const toasts = el('div', 'toasts'); root.appendChild(toasts);
  UI.toast = (t, ms) => { const e = el('div', 'toast panel', t); toasts.appendChild(e); setTimeout(() => e.remove(), ms || 2600); };
  UI.banner = (t, sub) => { const b = el('div', 'banner', '<h1>' + esc(t) + '</h1>' + (sub ? '<p>♪ ' + esc(sub) + '</p>' : '')); root.appendChild(b); setTimeout(() => b.remove(), 3600); };
  // ---------- HUD
  const hud = el('div', 'hud'); hud.innerHTML = '<div class="hp"></div><div class="hr"><div class="clock"></div><div class="rname"></div></div><div class="obj"></div>'; root.appendChild(hud);
  let hudCache = '';
  UI.hud = function () {
    const S = G.S; if (!S) return; const h = ['nilo', 'teo'].map(id => { const s = G.hs(id), v = S.heroes[id]; return '<div class="mini ' + (S.leader === id ? 'lead' : '') + '"><b>' + C.heroes[id].n + '</b> <small>Nv' + v.lv + '</small><div class="bar"><i style="width:' + (100 * v.hp / s.maxhp) + '%"></i></div><div class="bar pe"><i style="width:' + (100 * v.pe / s.maxpe) + '%"></i></div></div>'; }).join('');
    const hh = Math.floor(S.time / 60), mm = Math.floor(S.time % 60), rn = G.World.region, nm = rn && C.regions[rn] ? C.regions[rn].n : ({ village: 'Village', castle: 'Château', glade: 'Clairière', hall: 'Grand Salon', wild: 'Terres sauvages' }[rn] || '');
    const html = h + '|' + S.gold + '|' + hh + ':' + mm + '|' + nm + '|' + C.objective(); if (html === hudCache) return; hudCache = html;
    hud.querySelector('.hp').innerHTML = h + '<div class="gold">◈ ' + S.gold + '</div>'; hud.querySelector('.clock').textContent = (hh < 6 || hh >= 20 ? '☾ ' : '☀ ') + String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'); hud.querySelector('.rname').textContent = nm; hud.querySelector('.obj').textContent = '➤ ' + C.objective();
  };
  UI.showHud = v => { hud.style.display = v ? 'flex' : 'none'; if (v) { hudCache = ''; UI.hud(); } };
  UI.showHud(false);
  // ---------- HUD de combat
  const ch = el('div', 'chud'); root.appendChild(ch); ch.style.display = 'none'; let chc = '';
  UI.cShow = v => { ch.style.display = v ? 'flex' : 'none'; hud.style.display = v ? 'none' : (G.S && G.mode === 'world' ? 'flex' : 'none'); chc = ''; };
  UI.cHud = hs => { const h = hs.map(a => '<div class="cc ' + (a.hp <= 0 ? 'ko' : '') + '"><b>' + a.n + '</b> <small>Nv' + a.lv + '</small><div class="bar"><i style="width:' + (100 * a.hp / a.maxhp) + '%"></i></div><small>' + Math.round(a.hp) + '/' + a.maxhp + '</small><div class="bar pe"><i style="width:' + (100 * a.pe / a.maxpe) + '%"></i></div><small>' + Math.round(a.pe) + ' PE</small>' + ((a.st.stun > 0 ? ' 💫' : '') + (a.st.dot > 0 ? ' ☠' : '') + (a.st.atkUp > 0 ? ' ⚔' : '') + (a.st.defUp > 0 ? ' 🛡' : '')) + '</div>').join(''); if (h !== chc) { chc = h; ch.innerHTML = h; } };
  // ---------- Menu pause
  const TABS = [['status', 'Équipe'], ['inv', 'Sac'], ['quests', 'Quêtes'], ['journal', 'Journal'], ['map', 'Carte'], ['bestiary', 'Bestiaire'], ['frags', 'Fragments'], ['opts', 'Options']];
  UI.pause = function (startTab) {
    if (G.paused) return; G.paused = true; G.lock++; const box = el('div', 'pause panel'), tabs = el('div', 'tabs'), body = el('div', 'pbody'); box.append(tabs, body); root.appendChild(box); let tab = startTab || 'status';
    const close = () => { keyStack.splice(keyStack.indexOf(kh), 1); box.remove(); G.paused = false; G.lock--; hudCache = ''; };
    const kh = e => { if (['Escape', 'KeyM', 'KeyI'].includes(e.code)) { close(); return true; } if (e.code === 'ArrowRight') { go(1); return true; } if (e.code === 'ArrowLeft') { go(-1); return true; } return false; };
    const go = d => { let i = TABS.findIndex(t => t[0] === tab); tab = TABS[(i + d + TABS.length) % TABS.length][0]; draw(); };
    keyStack.push(kh); const draw = () => { tabs.innerHTML = ''; TABS.forEach(t => { const b = el('button', 'tab' + (t[0] === tab ? ' on' : ''), t[1]); b.onclick = () => { tab = t[0]; draw(); }; tabs.appendChild(b); }); const x = el('button', 'tab x', '✕'); x.onclick = close; tabs.appendChild(x); body.innerHTML = ''; PT[tab](body, draw, close); };
    draw();
  };
  const S_ = () => G.S, hname = id => C.heroes[id].n;
  const PT = {
    status(b, draw) {
      const S = S_(); ['nilo', 'teo'].forEach(id => { const s = G.hs(id), v = S.heroes[id], eq = S.equip[id], card = el('div', 'card'); const cv = el('canvas', 'avatar'); cv.width = 40; cv.height = 50; E.person(cv.getContext('2d'), C.heroes[id].look, 20, 44, { dir: 2, a: 'idle', t: 0, s: 1.7 });
        card.append(cv); const inf = el('div', 'cinfo', '<h3>' + hname(id) + ' <small>Niv ' + v.lv + '</small></h3><div>PV ' + v.hp + '/' + s.maxhp + ' · PE ' + v.pe + '/' + s.maxpe + '</div><div>ATK ' + s.atk + ' · MAG ' + s.mag + ' · DEF ' + s.def + ' · VIT ' + s.spd + '</div><div>XP ' + v.xp + '/' + C.xpNeed(v.lv) + '</div><div class="sk">' + C.heroes[id].skills.map(k => '<span class="' + (v.lv >= k[1] ? '' : 'lock') + '">' + C.skills[k[0]].n + (v.lv >= k[1] ? '' : ' (Nv' + k[1] + ')') + '</span>').join('') + '</div>'); card.append(inf);
        const mk = (slot, lab) => { const cur = eq[slot], bt = el('button', 'btn', lab + ' : ' + (cur ? C.items[cur].n : '—')); bt.onclick = () => equipMenu(id, slot, draw); inf.appendChild(bt); }; mk('w', 'Arme'); mk('o', 'Tenue'); mk('c', 'Accessoire'); b.appendChild(card); });
    },
    inv(b, draw) {
      const S = S_(); b.appendChild(el('h3', '', 'Sac — ◈ ' + S.gold)); const keys = Object.keys(S.inv).filter(k => S.inv[k] > 0 && C.items[k].type !== 'quest'); if (!keys.length) b.appendChild(el('p', 'mute', 'Votre sac est vide.'));
      keys.forEach(k => { const it = C.items[k], r = el('button', 'btn', '<span>' + it.n + ' ×' + S.inv[k] + '</span><small>' + (it.d || '') + '</small>'); r.onclick = async () => { if (['heal', 'pe', 'healall', 'revive'].includes(it.type)) { let ids = ['nilo', 'teo']; if (it.type !== 'healall') { const i = await UI.menu({ title: 'Sur qui ?', items: ids.map(h => ({ label: hname(h), sub: S.heroes[h].hp + '/' + G.hs(h).maxhp })), cancel: true }); if (i < 0) return draw(); ids = [ids[i]]; } ids.forEach(h => { const s = G.hs(h), v = S.heroes[h]; if (it.type === 'pe') v.pe = Math.min(s.maxpe, v.pe + it.v); else if (it.type === 'revive') { if (v.hp > 0) return; v.hp = Math.round(s.maxhp * it.v / 100); } else if (v.hp > 0) v.hp = Math.min(s.maxhp, v.hp + it.v); }); S.inv[k]--; G.Audio.sfx('heal'); } else if (['weapon', 'charm', 'outfit'].includes(it.type)) { { let hid = it.hero; if (!hid) { const hi = await UI.menu({ title: 'Équiper sur', items: [{ label: 'Nilo' }, { label: 'Téo' }], cancel: true }); if (hi < 0) return draw(); hid = ['nilo', 'teo'][hi]; } await equipMenu(hid, { weapon: 'w', outfit: 'o', charm: 'c' }[it.type], draw, k); } } draw(); }; b.appendChild(r); });
      const q = Object.keys(S.qc).filter(k => S.qc[k] > 0); if (q.length) b.appendChild(el('p', 'mute', 'Objets de quête : ' + q.map(k => k + ' ×' + S.qc[k]).join(', ')));
    },
    quests(b) {
      const S = S_(); b.appendChild(el('h3', '', 'Objectif principal')); b.appendChild(el('p', '', esc(C.objective())));
      Object.keys(C.regions).forEach(r => { const R = C.regions[r], st = C.regionStep(r); if (!S.flags['m_' + r] && !S.frags.length && st === 0 && !S.flags.briefed) return; b.appendChild(el('div', 'qrow', '<b>' + R.n + '</b> — ' + (st >= 5 ? '✔ Terminée' : (st + 1) + '/5 : ' + esc(R.steps[st])))); });
      b.appendChild(el('h3', '', 'Quêtes secondaires')); let n = 0; Object.values(C.quests).forEach(q => { const st = S.quests[q.id]; if (!st) return; n++; const prog = questProg(q); b.appendChild(el('div', 'qrow ' + (st.st === 'done' ? 'done' : ''), '<b>' + esc(q.n) + '</b> ' + (st.st === 'done' ? '✔' : '(' + prog.txt + ')') + '<br><small>' + esc(q.d) + '</small>')); }); if (!n) b.appendChild(el('p', 'mute', 'Parlez aux habitants pour trouver des quêtes.'));
    },
    journal(b) { const S = S_(); b.appendChild(el('h3', '', 'Journal')); S.journal.forEach(k => b.appendChild(el('p', 'jrow', esc(C.journal[k])))); },
    map(b) {
      const S = S_(), m = G.World.map; if (!m || m.id !== 'main') { b.appendChild(el('p', 'mute', 'La carte du monde n\'est pas disponible ici.')); return; }
      const sc = 3, cv = el('canvas', 'mapcv'); cv.width = m.w * sc; cv.height = m.h * sc; const c = cv.getContext('2d'); c.fillStyle = '#10102a'; c.fillRect(0, 0, cv.width, cv.height);
      const cols = ['#5dbb4a', '#3c8a43', '#e8c778', '#f0f6ff', '#a9dcf0', '#5ec7d8', '#2a6fb4', '#f0501e', '#8d8f9a', '#c9a26b', '#a56a3a', '#b8b4c4', '#4b4650', '#d9824b', '#6b7380', '#c9ad73', '#b9a98c', '#a3243a', '#14102a', '#cfdcec'];
      for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) { if (!S.rev || S.rev[(Math.floor(y / 4)) * 25 + Math.floor(x / 4)] !== '1') continue; c.fillStyle = m.b[y * m.w + x] ? '#555a66' : cols[m.g[y * m.w + x]]; c.fillRect(x * sc, y * sc, sc, sc); }
      c.fillStyle = '#fff'; c.font = 'bold 11px sans-serif'; c.textAlign = 'center'; Object.keys(C.regions).forEach(r => { const R = C.regions[r].rect, cx = (R[0] + R[2] / 2), cy = (R[1] + R[3] / 2); if (S.rev && S.rev[Math.floor(cy / 4) * 25 + Math.floor(cx / 4)] === '1') { c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(cx * sc - 32, cy * sc - 10, 64, 14); c.fillStyle = S.frags.includes(C.regions[r].frag) ? '#9aff9a' : '#fff'; c.fillText(C.regions[r].n, cx * sc, cy * sc); } });
      if (S.rev && S.rev[Math.floor(60 / 4) * 25 + 12] === '1') { c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(50 * sc - 24, 60 * sc - 10, 48, 14); c.fillStyle = '#ffe9a0'; c.fillText('Village', 50 * sc, 60 * sc); }
      const p = G.World.lead(); c.fillStyle = '#ff4a4a'; c.beginPath(); c.arc(p.x / 16 * sc, p.y / 16 * sc, 4, 0, 6.28); c.fill(); c.strokeStyle = '#fff'; c.stroke(); b.appendChild(cv); b.appendChild(el('p', 'mute', 'Le point rouge est votre position. Explorez pour révéler la carte.'));
    },
    bestiary(b) {
      const S = S_(), ids = Object.keys(C.enemies).filter(k => k !== 'mannequin'); b.appendChild(el('h3', '', 'Bestiaire (' + ids.filter(k => S.bestiary[k]).length + '/' + ids.length + ')')); const grid = el('div', 'grid'); const det = el('div', 'card det', 'Touchez une créature.');
      ids.forEach(k => { const d = C.enemies[k], v = S.bestiary[k], t = el('button', 'btn tile', v ? '' : '???'); if (v) { const cv = el('canvas'); cv.width = 70; cv.height = 70; E.enemy(cv.getContext('2d'), d.kind, d.pal, 35, 66, { s: d.boss ? .8 : 1.3, t: 0, face: -1 }); t.appendChild(cv); } t.onclick = () => { det.innerHTML = v ? '<h3>' + d.n + '</h3><p>' + esc(d.d) + '</p><small>Rencontré ' + v.seen + ' fois · Vaincu ' + v.killed + ' fois</small>' + (v.scan ? '<p>PV de base ' + d.hp + ' · ATK ' + d.atk + ' · DEF ' + d.def + '</p>' : '<p class="mute">Utilisez Analyse (Nilo) pour révéler ses stats.</p>') : '<p class="mute">Créature inconnue.</p>'; }; grid.appendChild(t); });
      b.append(grid, det);
    },
    frags(b) { const S = S_(); b.appendChild(el('h3', '', 'Fragments du Grand Accord (' + S.frags.length + '/5)')); Object.keys(C.frags).forEach(k => { const f = C.frags[k], own = S.frags.includes(k), reg = Object.values(C.regions).find(r => r.frag === k); b.appendChild(el('div', 'card frag', '<i class="gem" style="background:' + (own ? f.col : '#3a3a50') + ';box-shadow:0 0 ' + (own ? 14 : 0) + 'px ' + f.col + '"></i><div><b>' + (own ? f.n : '???') + '</b><br><small>' + (own ? esc(f.d) : 'Région : ' + reg.n) + '</small></div>')); }); },
    opts(b, draw, close) {
      const s = G.Save.settings(); b.appendChild(el('h3', '', 'Options')); const sl = (lab, key) => { const r = el('label', 'sl', lab + ' <input type="range" min="0" max="1" step="0.05" value="' + s[key] + '">'); r.querySelector('input').oninput = ev => { s[key] = +ev.target.value; G.Save.saveSettings(s); G.Audio.vol(); }; b.appendChild(r); }; sl('Musique', 'music'); sl('Effets', 'sfx');
      const dk = Object.keys(C.diff), db = el('button', 'btn', '<span>Difficulté : ' + C.diff[s.diff || 'normal'].n + '</span>'); db.onclick = async () => { const i = await UI.menu({ title: 'Difficulté', items: dk.map(k => ({ label: C.diff[k].n, sub: { easy: 'ennemis faibles · timing large · +XP', normal: 'équilibré', hard: 'ennemis forts · timing serré · -XP' }[k] })), cancel: true }); if (i < 0) return; const c = await UI.choose('Attention : la difficulté modifie la puissance des ennemis, les fenêtres de timing et l\'expérience gagnée. Confirmer ?', ['Confirmer', 'Annuler']); if (c === 0) { s.diff = dk[i]; G.Save.saveSettings(s); db.querySelector('span').textContent = 'Difficulté : ' + C.diff[s.diff].n; } }; b.appendChild(db);
      const sv = el('button', 'btn', 'Sauvegarder la partie'); sv.onclick = async () => { const k = await UI.slots('save'); if (k) { G.S.slot = k; G.Story.save(k); } }; b.appendChild(sv); const tt = el('button', 'btn', 'Retour au titre'); tt.onclick = () => { close(); G.Story.toTitle(); }; b.appendChild(tt);
      b.appendChild(el('p', 'mute', 'Clavier : flèches/WASD (ZQSD) déplacement · E/Entrée interagir · Maj courir · Espace sauter · Tab changer de héros · Échap menu.'));
    }
  };
  function questProg(q) { const S = S_(), o = q.obj, st = S.quests[q.id]; if (!st) return { n: 0, ok: false, txt: '' }; let n = 0, tot = 1; if (o.t === 'kill') { n = st.n || 0; tot = o.n; } else if (o.t === 'collect') { n = S.qc[o.item] || 0; tot = o.n; } else if (o.t === 'talk' || o.t === 'visit') { n = st.ok ? 1 : 0; tot = 1; } n = Math.min(n, tot); return { n, tot, ok: n >= tot, txt: n + '/' + tot }; }
  UI.questProg = questProg;
  async function equipMenu(hid, slot, redraw, pre) {
    const S = S_(), type = { w: 'weapon', o: 'outfit', c: 'charm' }[slot], keys = Object.keys(S.inv).filter(k => S.inv[k] > 0 && C.items[k].type === type && (slot !== 'w' || C.items[k].hero === hid)); const cur = S.equip[hid][slot]; const opts = [{ label: '— Retirer —' }].concat(keys.map(k => ({ label: C.items[k].n + ' ×' + S.inv[k], sub: C.items[k].d })));
    const i = await UI.menu({ title: hname(hid) + ' · ' + { w: 'Arme', o: 'Tenue', c: 'Accessoire' }[slot], items: opts, cancel: true }); if (i < 0) return redraw(); if (cur && !(slot === 'w' && (cur === 'n0' || cur === 't0'))) S.inv[cur] = (S.inv[cur] || 0) + 1; if (i === 0) S.equip[hid][slot] = slot === 'w' ? (hid === 'nilo' ? 'n0' : 't0') : null; else { const k = keys[i - 1]; S.inv[k]--; S.equip[hid][slot] = k; }
    const s = G.hs(hid), v = S.heroes[hid]; v.hp = Math.min(v.hp, s.maxhp); v.pe = Math.min(v.pe, s.maxpe); G.Audio.sfx('confirm'); redraw();
  }
  // ---------- Boutique
  UI.shop = async function (sid) {
    const S = S_(); G.lock++; let mode = 'buy';
    while (true) {
      const stock = C.shops[sid].filter(s => { const p = s.split(':'); return !p[1] || S.frags.length >= +p[1]; }).map(s => s.split(':')[0]);
      const i = await UI.menu({ title: 'Boutique — ◈ ' + S.gold + ' · ' + (mode === 'buy' ? 'Achat' : 'Vente'), cancel: true, items: [{ label: mode === 'buy' ? '➜ Passer en vente' : '➜ Passer en achat' }].concat(mode === 'buy' ? stock.map(k => ({ label: C.items[k].n, sub: '◈ ' + C.items[k].price, desc: C.items[k].d, off: S.gold < C.items[k].price })) : Object.keys(S.inv).filter(k => S.inv[k] > 0 && C.items[k].type !== 'quest' && C.items[k].price).map(k => ({ label: C.items[k].n + ' ×' + S.inv[k], sub: '◈ ' + Math.floor(C.items[k].price / 2) }))) });
      if (i < 0) break; if (i === 0) { mode = mode === 'buy' ? 'sell' : 'buy'; continue; }
      if (mode === 'buy') { const k = stock[i - 1]; S.gold -= C.items[k].price; S.inv[k] = (S.inv[k] || 0) + 1; G.Audio.sfx('coin'); } else { const k = Object.keys(S.inv).filter(k => S.inv[k] > 0 && C.items[k].type !== 'quest' && C.items[k].price)[i - 1]; S.inv[k]--; S.gold += Math.floor(C.items[k].price / 2); G.Audio.sfx('coin'); }
    }
    G.lock--;
  };
  // ---------- Titre, crédits
  UI.slots = async function (mode) {
    const ids = mode === 'load' ? ['1', '2', '3', 'auto'] : ['1', '2', '3'];
    const fmt = k => { const m = G.Save.meta(k), nm = k === 'auto' ? 'Sauvegarde auto' : 'Emplacement ' + k; if (!m) return { label: nm, sub: 'vide' }; if (m.bad) return { label: nm, sub: 'données corrompues', bad: 1 }; const d = new Date(m.t); return { label: nm, sub: 'Nv' + m.lv + ' · ' + m.frags + '/5 fragments · ' + Math.floor(m.play / 60) + ' min · ' + d.toLocaleDateString() }; };
    while (true) {
      const items = ids.map(k => { const f = fmt(k); f.off = mode === 'load' && (!G.Save.meta(k) || G.Save.meta(k).bad); return f; });
      const i = await UI.menu({ title: mode === 'load' ? 'Charger une partie' : mode === 'new' ? 'Nouvelle partie : choisissez un emplacement' : 'Sauvegarder la partie', items, cancel: true }); if (i < 0) return null; const k = ids[i];
      if (mode !== 'load' && G.Save.meta(k)) { const c = await UI.choose('Cet emplacement contient une sauvegarde. L\'écraser ?', ['Oui, écraser', 'Non']); if (c !== 0) continue; } return k;
    }
  };
  UI.title = function (h) {
    const t = el('div', 'title'); t.innerHTML = '<h1>INFINITE</h1><p>Un RPG de Nilo et Téo</p>'; const m = el('div', 'tmenu'); const add = (l, f, off) => { const b = el('button', 'btn' + (off ? ' off' : ''), l); b.onclick = () => { if (off) return; G.Audio.init(); G.Audio.resume(); G.Audio.sfx('confirm'); f(); }; m.appendChild(b); };
    add('Nouvelle partie', async () => { const k = await UI.slots('new'); if (!k) return; t.remove(); h.newGame(k); }); add('Continuer', async () => { const k = await UI.slots('load'); if (!k) return; t.remove(); h.cont(k); }, !G.Save.any()); add('Options', () => UI.optsOnly()); t.appendChild(m); t.appendChild(el('small', '', 'Appuyez sur un bouton pour commencer')); root.appendChild(t); return t;
  };
  UI.optsOnly = function () { const box = el('div', 'pause panel small'), body = el('div', 'pbody'); box.appendChild(body); root.appendChild(box); PT.opts(body, () => { }, () => { }); const x = el('button', 'btn', 'Fermer'); x.onclick = () => box.remove(); body.appendChild(x); body.querySelectorAll('.btn').forEach(b => { if (b.textContent.startsWith('Sauvegarder') || b.textContent.startsWith('Retour au titre')) b.remove(); }); };
  UI.credits = function (lines) { return new Promise(res => { const c = el('div', 'credits'), inner = el('div', 'cin', lines.map(l => '<p>' + esc(l) + '</p>').join('')); c.appendChild(inner); root.appendChild(c); const skip = () => { c.remove(); res(); }; c.onclick = skip; setTimeout(skip, 38000); }); };
  // ---------- Commandes tactiles
  const tc = el('div', 'touchc'); tc.innerHTML = '<div class="stick"><i></i></div><div class="btns"><button data-a="menu">☰</button><button data-a="swap">⇄</button><button data-a="run" class="tg">⇪</button><button data-a="jump">⤒</button><button data-a="act" class="big">A</button></div>'; root.appendChild(tc);
  const stick = tc.querySelector('.stick'), knob = stick.querySelector('i'); let sid = null;
  const sm = ev => { const r = stick.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let dx = (ev.clientX - cx) / (r.width / 2), dy = (ev.clientY - cy) / (r.height / 2); const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } E.stick = Math.hypot(dx, dy) < .18 ? { x: 0, y: 0 } : { x: dx, y: dy }; knob.style.transform = 'translate(' + dx * 30 + 'px,' + dy * 30 + 'px)'; };
  stick.addEventListener('pointerdown', ev => { sid = ev.pointerId; stick.setPointerCapture(sid); sm(ev); G.Audio.init(); G.Audio.resume(); }); stick.addEventListener('pointermove', ev => { if (ev.pointerId === sid) sm(ev); }); const se = ev => { if (ev.pointerId === sid) { sid = null; E.stick = { x: 0, y: 0 }; knob.style.transform = ''; } }; stick.addEventListener('pointerup', se); stick.addEventListener('pointercancel', se);
  tc.querySelectorAll('button').forEach(b => { const a = b.dataset.a; b.addEventListener('pointerdown', ev => { ev.preventDefault(); G.Audio.init(); G.Audio.resume(); if (a === 'run') { E.held.run = !E.held.run; b.classList.toggle('on', !!E.held.run); } else { E.press(a, 1); if (a === 'act') E.edge.tap = true; } }); b.addEventListener('pointerup', () => { if (a !== 'run') E.press(a, 0); }); });
  UI.touchVisible = v => { tc.classList.toggle('off', !v); };
  const ro = () => { const h = document.body.classList.contains('touch') && G.mode !== 'title' ? Math.min(180, window.innerHeight * .3) : 0; document.documentElement.style.setProperty('--ctl', h + 'px'); }; setInterval(ro, 500);
})();
