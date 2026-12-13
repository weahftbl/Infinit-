/* main.js — état du jeu, histoire, cinématiques, quêtes, énigmes, boucle principale */
(function () {
  const C = G.C, W = G.World, E = G.E, U = G.U, UI = G.UI, A = G.Audio, Story = G.Story = {};
  const wait = ms => new Promise(r => setTimeout(r, ms));
  G.mode = 'title';
  function newState() {
    const S = { v: 1, map: 'glade', leader: 'nilo', time: 9 * 60, gold: 30, flags: {}, frags: [], inv: { potion: 3 }, equip: { nilo: { w: 'n0', c: null }, teo: { w: 't0', c: null } },
      heroes: { nilo: { lv: 1, xp: 0, hp: 1, pe: 1 }, teo: { lv: 1, xp: 0, hp: 1, pe: 1 } }, quests: {}, qc: {}, opened: {}, taken: {}, defeated: {}, bestiary: {}, puz: {}, tips: {}, journal: [], tut: 0, tutF: {}, rev: '0'.repeat(600), grace: 0, play: 0, spawn: { map: 'main', x: 50, y: 58 } };
    S.slot = null; G.S = S; ['nilo', 'teo'].forEach(id => { const s = G.hs(id); S.heroes[id].hp = s.maxhp; S.heroes[id].pe = s.maxpe; }); return S;
  }
  // ---------- Utilitaires d'histoire
  const setFlag = k => { G.S.flags[k] = 1; };
  const addJ = k => { const S = G.S; if (!S.journal.includes(k)) { S.journal.push(k); UI.toast('📖 Journal mis à jour'); } };
  async function sayLines(lines, who) {
    let buf = []; const flush = async () => { if (buf.length) { const b = buf; buf = []; await UI.say(b); } };
    for (const l of lines) { if (typeof l === 'string') buf.push([who || '', l]); else if (Array.isArray(l)) buf.push(l); else { await flush(); if (l.f) setFlag(l.f); if (l.j) addJ(l.j); if (l.rep) await report(l.rep); } }
    await flush();
  }
  function giveXP(n) { const S = G.S; for (const id of ['nilo', 'teo']) { const s = S.heroes[id]; s.xp += n; while (s.xp >= C.xpNeed(s.lv) && s.lv < 100) { s.xp -= C.xpNeed(s.lv); s.lv++; const m = G.hs(id); s.hp = Math.min(m.maxhp, s.hp + 15); UI.toast('⬆ ' + C.heroes[id].n + ' niveau ' + s.lv + ' !'); } } }
  function giveItems(it) { const S = G.S; for (const k in it) { S.inv[k] = (S.inv[k] || 0) + it[k]; UI.toast('+ ' + C.items[k].n + (it[k] > 1 ? ' ×' + it[k] : '')); } }
  async function report(r) { const S = G.S, R = C.reports[r]; setFlag('r_' + r); S.gold += R.g; giveItems(R.it); UI.toast('+ ' + R.g + ' ◈'); giveXP(60); A.sfx('win'); if (S.frags.length >= 5 && !S.flags.allrep) { setFlag('allrep'); } }
  const place = () => { const p = W.lead(); G.S.x = p.x; G.S.y = p.y; };
  Story.save = function (slot, quiet) { place(); const S = G.S; if (slot && slot !== true) S.slot = slot; const a = S.slot ? G.Save.write(S.slot, S) : true, b = G.Save.write('auto', S); if (!quiet) UI.toast(a && b ? '💾 Partie sauvegardée' + (S.slot ? ' (emplacement ' + S.slot + ')' : '') : 'Sauvegarde impossible (stockage plein ou bloqué)'); return a && b; };
  Story.canSwap = () => !G.lock && G.mode === 'world';
  // ---------- Transitions et régions
  async function goMap(id, tx, ty, music) { G.lock++; await UI.fade(true, 350); W.load(id, tx, ty); if (music) A.play(music); await UI.fade(false, 450); G.lock--; }
  Story.region = function (rg) {
    const R = C.regions[rg]; const mus = R ? R.music : rg === 'glade' ? 'glade' : rg === 'hall' ? 'castle' : 'village'; A.amb({ syl: 'forest', sol: 'wind', niv: 'wind', aq: 'sea', cen: 'fire', hall: 'cave', glade: 'forest' }[rg] || null); if (G.mode === 'world' && !G.Combat.active) A.play(mus);
    if (R) UI.banner(R.n, R.mt); else if (rg === 'village') UI.banner('Village de Nilo et Téo'); else if (rg === 'castle') UI.banner('Château d\'Infinite'); else if (rg === 'hall') UI.banner('Le Grand Salon'); else if (rg === 'glade') UI.banner('Clairière mystérieuse');
  };
  // ---------- Combats
  async function fight(ids, o) {
    const S = G.S; o = Object.assign({ enemies: ids }, o || {}); G.mode = 'combat'; G.lock++; place(); UI.flash('#fff'); A.sfx('alert'); await UI.fade(true, 300);
    const rid = o.rid || (W.region && C.regions[W.region] ? W.region : 'syl'); o.rid = rid === 'hall' ? 'hall' : (C.regions[rid] ? rid : 'syl'); o.bg = C.regions[o.rid] ? C.regions[o.rid].bg : ['#1c1a3a', '#4a3a7a'];
    const p = G.Combat.start(o); await wait(60); UI.fade(false, 350); const res = await p;
    G.mode = 'world'; G.lock--; E.parts.length = 0; UI.showHud(true); S.grace = 3; A.play(W.map.id === 'glade' ? 'glade' : (C.regions[W.region] ? C.regions[W.region].music : 'village')); UI.fade(false, 400);
    if (res === 'lose') await lose(); return res;
  }
  async function lose() {
    const S = G.S; G.lock++; await UI.say([['', 'Nilo et Téo s\'effondrent... Une lumière douce les ramène en lieu sûr.']]); await UI.fade(true, 500); S.gold = Math.floor(S.gold * .9);
    ['nilo', 'teo'].forEach(id => { const m = G.hs(id); S.heroes[id].hp = Math.round(m.maxhp * .6); S.heroes[id].pe = Math.round(m.maxpe * .5); }); const sp = S.map === 'glade' ? { map: 'glade', x: 4, y: 13 } : S.spawn; W.load(sp.map, sp.x, sp.y); A.play(sp.map === 'glade' ? 'glade' : 'village'); await UI.fade(false, 600); G.lock--;
  }
  Story.contact = async function (e) {
    if (G.lock > 0 || G.mode !== 'world' || G.paused) return; const m = W.map, grp = [e];
    for (const o of m.ents) if (o.type === 'enemy' && o !== e && !o.dead && o.st !== 'stun' && grp.length < 3 && Math.hypot(o.x - e.x, o.y - e.y) < 60) grp.push(o);
    const res = await fight(grp.map(g => g.kind), { rid: e.rid === 'glade' ? 'syl' : e.rid });
    if (res === 'win') { grp.forEach(g => { G.S.defeated[g.eid] = G.S.time; g.dead = 1; E.burst(g.x, g.y - 10, 10, '#fff', { add: 1 }); }); if (m.id === 'glade') { G.S.tut = Math.max(G.S.tut, 8); A.sfx('frag'); UI.toast('✨ La faille de retour s\'ouvre !'); } }
    else if (res === 'flee') grp.forEach(g => { g.st = 'stun'; g.stun = 3; });
  };
  Story.killed = id => { const S = G.S; for (const q of Object.values(C.quests)) { const st = S.quests[q.id]; if (st && st.st === 'active' && q.obj.t === 'kill' && q.obj.kind === id && (st.n || 0) < q.obj.n) { st.n = (st.n || 0) + 1; UI.toast('⚔ ' + q.n + ' : ' + st.n + '/' + q.obj.n); } } };
  // ---------- Interactions
  Story.interact = async function (e) {
    if (G.lock > 0) return; const S = G.S, T = e.type; A.sfx('select');
    if (T === 'npc') return talk(e);
    if (T === 'chest') {
      if (S.opened[e.id]) { return UI.say([['', 'Le coffre est vide.']]); } S.opened[e.id] = 1; A.sfx('chest'); const c = e.content, out = []; if (c.gold) { S.gold += c.gold; out.push(c.gold + ' ◈'); } if (c.items) for (const k in c.items) { S.inv[k] = (S.inv[k] || 0) + c.items[k]; out.push(C.items[k].n + (c.items[k] > 1 ? ' ×' + c.items[k] : '')); }
      E.burst(e.x, e.y - 10, 16, ['#ffe96a', '#fff'], { add: 1, up: 60 }); if (e.tut) S.tut = Math.max(S.tut, 6); return UI.say([['', 'Vous trouvez : ' + out.join(', ') + ' !']]);
    }
    if (T === 'sign') { if (e.tut && S.tut === 4) S.tut = 5; return UI.say([['Panneau', e.text]]); }
    if (T === 'stone') return stone(e);
    if (T === 'gate') { if (e.open) return; return UI.say([['', 'Un passage scellé. Quelque chose doit être éveillé aux alentours...'], ['Nilo', C.stoneName[e.rid] ? 'Les ' + C.stoneName[e.rid].toLowerCase() + 's de la région doivent être activées dans le bon ordre.' : '']]); }
    if (T === 'secret') { if (e.open) return; setFlag('sec_' + e.rid); A.sfx('chest'); W.sync(); UI.toast('✨ Un passage secret s\'ouvre !'); return UI.say([['Téo', 'Ça bouge ! Il y avait un passage secret ici !']]); }
    if (T === 'crystal') {
      ['nilo', 'teo'].forEach(id => { const m = G.hs(id); S.heroes[id].hp = m.maxhp; S.heroes[id].pe = m.maxpe; }); S.spawn = { map: W.map.id, x: Math.floor(e.x / 16), y: Math.floor(e.y / 16) + 1 }; A.sfx('heal'); E.burst(e.x, e.y - 14, 24, ['#7affe8', '#fff'], { add: 1, up: 60 }); UI.flash('#7affe8'); Story.save(); return UI.say([['', 'Le cristal vous baigne de lumière. Vos forces sont restaurées et le point de retour est enregistré.']]);
    }
    if (T === 'door') return door(e);
    if (T === 'cdoor') return castleDoor();
    if (T === 'boss') return boss(e);
    if (T === 'fountain') return fountain();
    if (T === 'board') return board();
    if (T === 'fish') return fishing(e);
    if (T === 'stand') return timingStand();
    if (T === 'arena') return arena();
    if (T === 'racepost') return startRace();
    if (T === 'dummy') { const r = await fight(['mannequin'], { noFlee: 1, xpMul: .5, rid: 'syl' }); return; }
  };
  async function door(e) {
    const S = G.S; if (e.where === 'home') { await UI.say([['Nilo', 'Notre maison. Un peu de repos ne ferait pas de mal.'], ['Téo', 'Le lit est à moi !']]); const i = await UI.menu({ title: 'Maison', items: [{ label: 'Se reposer (gratuit)' }, { label: 'Sauvegarder' }, { label: 'Partir' }] }); if (i === 0) await rest(0); else if (i === 1) Story.save(); return; }
    if (e.where === 'shop') { await sayLines(C.npcs.gaspard.talk(), 'Gaspard'); return UI.shop('village'); }
    if (e.where === 'inn') { const i = await UI.menu({ title: 'Auberge du Chêne Couché', items: [{ label: 'Se reposer (20 ◈)', off: S.gold < 20 }, { label: 'Sauvegarder' }, { label: 'Partir' }] }); if (i === 0) { S.gold -= 20; await rest(1); } else if (i === 1) Story.save(); }
    if (e.where === 'mairie') return sayLines(['La mairie est fermée : la Doyenne reçoit dehors.'], 'Affiche');
  }
  async function rest(night) {
    const S = G.S; G.lock++; await UI.fade(true, 700); ['nilo', 'teo'].forEach(id => { const m = G.hs(id); S.heroes[id].hp = m.maxhp; S.heroes[id].pe = m.maxpe; }); if (night) { S.time = 7 * 60; for (const k in S.defeated) delete S.defeated[k]; W.sync(); } Story.save(); await UI.fade(false, 900); G.lock--; UI.toast('Vous vous sentez en pleine forme !');
  }
  async function fountain() {
    const S = G.S; if (S.frags.length < 2) return UI.say([['', 'La fontaine est à sec. Peut-être reviendra-t-elle quand le monde retrouvera son équilibre.']]);
    const i = await UI.menu({ title: 'Fontaine aux vœux', items: [{ label: 'Faire un vœu (10 ◈)', off: S.gold < 10 }, { label: 'Partir' }] }); if (i !== 0) return; S.gold -= 10; A.sfx('coin'); const r = Math.random(); E.burst(W.lead().x, W.lead().y - 20, 14, ['#bff', '#fff'], { add: 1, up: 50 });
    if (r < .45) return UI.say([['', 'L\'eau scintille... puis plus rien. Peut-être au prochain vœu !']]); if (r < .75) { S.inv.potion = (S.inv.potion || 0) + 1; return UI.say([['', 'Une Potion remonte à la surface !']]); } if (r < .95) { S.inv.ether = (S.inv.ether || 0) + 1; return UI.say([['', 'Un Élixir remonte à la surface !']]); } S.gold += 100; UI.say([['', 'La fontaine crache 100 pièces ! Quelle chance !']]);
  }
  async function board() {
    const S = G.S, txt = Object.keys(C.regions).map(r => C.regions[r].n + ' : ' + (C.regionStep(r) >= 5 ? 'terminée' : C.regions[r].steps[C.regionStep(r)])); await UI.say([['Tableau d\'annonces', 'Fragments récupérés : ' + S.frags.length + '/5.'], ['Tableau d\'annonces', txt.join(' — ')]]);
  }
  // ---------- Dialogue PNJ et quêtes
  async function talk(e) {
    const S = G.S, d = e.npc; let lines = d.talk(); if (S.flags.final_done && C.post[d.id] && !lines.some(l => l && l.rep)) lines = C.post[d.id]; G.talking = e; const sp = d.n;
    if (d.id === 'orlane' && !S.flags.briefed) { await briefing(); G.talking = null; return; }
    if (lines.length) await sayLines(lines, sp);
    if (d.qt) { const q = C.quests[d.qt], st = S.quests[d.qt]; if (st && st.st === 'active' && !st.ok) { st.ok = 1; await sayLines(d.qtLines, sp); UI.toast('✔ Objectif atteint : ' + q.n); } }
    if (d.q) await questTalk(d, sp);
    if (d.shop) { const i = await UI.menu({ title: sp, items: [{ label: 'Boutique' }, { label: 'Au revoir' }] }); if (i === 0) await UI.shop(d.shop); }
    if (d.inn) { const i = await UI.menu({ title: sp, items: [{ label: 'Se reposer (20 ◈)', off: S.gold < 20 }, { label: 'Sauvegarder' }, { label: 'Au revoir' }] }); if (i === 0) { S.gold -= 20; await rest(1); } else if (i === 1) Story.save(); }
    G.talking = null;
  }
  async function questTalk(d, sp) {
    const S = G.S, q = C.quests[d.q], st = S.quests[q.id], pr = UI.questProg(q);
    if (st && st.st === 'done') return;
    if (!st) { if (d.qLines) await sayLines(d.qLines, sp); await UI.say([[sp, q.d]]); const i = await UI.choose('Quête : ' + q.n, ['Accepter', 'Plus tard']); if (i === 0) { S.quests[q.id] = { st: 'active', n: 0 }; A.sfx('confirm'); UI.toast('📜 Nouvelle quête : ' + q.n); } return; }
    if (q.obj.t === 'visit' && !st.ok) { await UI.say([[sp, q.d + ' (Allez voir sur place.)']]); return; }
    if (pr.ok) { st.st = 'done'; const r = q.rw; S.gold += r.g; giveXP(r.xp); giveItems(r.it); A.sfx('win'); if (q.obj.t === 'collect') S.qc[q.obj.item] = Math.max(0, (S.qc[q.obj.item] || 0) - q.obj.n); UI.toast('✔ Quête terminée : ' + q.n + ' (+' + r.g + ' ◈)'); await UI.say([[sp, 'Merci infiniment ! Voilà votre récompense.']]); }
    else await UI.say([[sp, 'Alors, ça avance ? (' + pr.txt + ') ' + (q.obj.t === 'talk' ? 'Allez voir la personne concernée.' : '')]]);
  }
  Story.pick = function (e) {
    const S = G.S; if (e.item === 'spark') { e.dead = 1; const g = Math.round(U.rand(20, 60)); S.gold += g; A.sfx('coin'); UI.toast('✨ Étoile filante : +' + g + ' ◈'); if (Math.random() < .3) giveItems({ ether: 1 }); return; }
    S.taken[e.id] = 1; e.dead = 1; S.qc[e.item] = (S.qc[e.item] || 0) + 1; A.sfx('coin'); E.burst(e.x, e.y - 8, 10, ['#ffe96a', '#fff'], { add: 1 }); UI.toast('Trouvé : ' + ({ luciole: 'Luciole', amphore: 'Amphore', colis: 'Colis', engrenage: 'Engrenage', coquillage: 'Coquillage', bouteille: 'Bouteille', piece: 'Pièce détachée' }[e.item]) + ' (' + S.qc[e.item] + ')');
  };
  Story.sparkle = function () { const p = W.lead(), a = Math.random() * 6.28, d = U.rand(40, 90), x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d; if (W.solidAt(W.map, x, y, 0)) return; W.map.ents.push({ type: 'pick', item: 'spark', id: 'sp' + Math.random(), x, y, tx: 0, ty: 0, ttl: 40 }); UI.toast('🌠 Une étoile filante tombe près de vous !'); };
  // ---------- Énigmes
  async function stone(e) {
    const S = G.S, rid = e.rid, pz = S.puz[rid] = S.puz[rid] || { seq: [], lit: {}, solved: false }, nm = C.stoneName[rid];
    if (pz.solved) return UI.say([['', 'Les ' + nm.toLowerCase() + 's brillent. Le passage est ouvert.']]); if (pz.lit[e.sid]) return UI.say([['', 'Cette ' + nm.toLowerCase() + ' est déjà éveillée.']]);
    pz.lit[e.sid] = 1; pz.seq.push(e.sid); A.sfx('magic'); E.burst(e.x, e.y - 14, 16, [e.col, '#fff'], { add: 1, up: 60 });
    if (pz.seq.length === 3) { const sq = C.halls[rid] ? C.halls[rid].seq : C.regions[rid].lay.seq, ok = pz.seq.every((v, i) => v === sq[i]); if (ok) { pz.solved = true; setFlag('p_' + rid); A.sfx('frag'); UI.flash('#fff'); G.cam.shake = 10; W.sync(); await UI.say([['', 'Un grondement sourd résonne... Le passage vers le boss s\'est ouvert !']]); } else { pz.seq = []; pz.lit = {}; A.sfx('hurt'); UI.toast('✖ Mauvais ordre ! Les ' + nm.toLowerCase() + 's s\'éteignent.'); } }
  }
  // ---------- Boss et fragments
  const BI = {
    veilleur: [['Veilleur des Racines', 'Qui ose troubler le sommeil de la forêt ? La sève ne doit plus bouger... jamais !'], ['Téo', 'Il est énorme ! Allez, on lui parle... avec nos poings !']],
    colosse: [['Colosse du Réservoir', 'L\'eau est à moi. Je la garde pour toujours. Personne n\'y touchera.'], ['Nilo', 'Il ne comprend plus sa mission. Il faut l\'arrêter sans le blesser trop.']],
    sentinelle: [['Sentinelle du Givre', 'Le froid est la paix. Le mouvement est une erreur. Figez-vous.'], ['Téo', 'Brrr ! Ça fait froid dans le dos, même pour moi.']],
    leviathan: [['Léviathan de Verre', '...Les marées ont changé. Je ne reconnais plus la mer. Partez.'], ['Nilo', 'Il a peur. Mais il nous attaquera quand même.']],
    titan: [['Titan de la Forge', 'FOURNAISE... ARRÊTÉE... JE DOIS... CHAUFFER ! ÉCRASER LES INTRUS !'], ['Téo', 'Super. Un géant qui fait du bruit. Mon préféré.']],
    conservateur: [['Le Conservateur', 'Vous avez réuni les cinq fragments. Je les ai attendus, car je ne peux pas laisser le monde se briser.'], ['Nilo', 'Vous avez figé Infinite ! Plus rien ne peut changer, ni grandir.'], ['Le Conservateur', 'Changer, c\'est perdre. Je préfère tout garder, tel quel, pour l\'éternité.'], ['Téo', 'Alors on va vous montrer que changer, c\'est aussi... vivre !']]
  };
  const BO = {
    veilleur: [['Nilo', 'Ses racines se desserrent... la sève remonte déjà.'], ['Téo', 'Et voilà un joli fragment qui brille !']], colosse: [['Nilo', 'L\'eau jaillit à nouveau des citernes.'], ['Téo', 'Le prisme flotte au-dessus des ruines !']],
    sentinelle: [['Nilo', 'La glace fond doucement. Elle n\'était qu\'un gardien fatigué.'], ['Téo', 'Un cristal d\'Aurore ! Il brille comme un lever de soleil.']], leviathan: [['Nilo', 'La mer se calme. Il retrouve le chemin des courants.'], ['Téo', 'La perle flotte au milieu des vagues !']], titan: [['Nilo', 'Les rouages se remettent à tourner.'], ['Téo', 'Un cœur de braise ! Ça réchauffe les mains !']]
  };
  async function boss(e) {
    const S = G.S, id = e.boss; G.lock++; await UI.say(BI[id]); G.lock--; const res = await fight([id], { boss: 1, final: id === 'conservateur', rid: e.rid === 'hall' ? 'hall' : e.rid });
    if (res !== 'win') return; if (id === 'conservateur') return ending(); setFlag('b_' + e.rid); e.dead = 1; A.sfx('frag'); W.sync(); await UI.say(BO[id]); const og = { veilleur: 'o1', colosse: 'o2', sentinelle: 'o3', leviathan: 'o4', titan: 'o5' }[id]; if (og) giveItems({ [og]: 1 }); Story.save();
  }
  Story.fragment = async function (e) {
    const S = G.S, f = C.frags[e.frag]; if (S.frags.includes(e.frag)) return; e.dead = 1; S.frags.push(e.frag); G.lock++; A.sfx('frag'); UI.flash(f.col); G.cam.shake = 6; E.burst(e.x, e.y - 16, 40, [f.col, '#fff'], { add: 1, life: 1.4, sp: 100, up: 90 });
    UI.toast('✨ ' + f.n + ' obtenu ! (' + S.frags.length + '/5)', 4000); await wait(600);
    const vis = { 1: [['Voix lointaine', 'Un fragment de moins... Vous croyez réparer le monde, enfants ? Vous ne faites que le déranger.'], ['Téo', 'C\'est qui, cette voix ?'], ['Nilo', 'Le Conservateur... il sait ce que nous faisons.']], 2: [['Le Conservateur', 'Chaque changement est une blessure. Cessez, avant que tout ne se brise.']], 3: [['Le Conservateur', 'Vous êtes obstinés. Je vous attends au château.']], 4: [['Le Conservateur', 'Encore un... Mais vous ne savez pas ce que vous réveillez.']], 5: [['Le Conservateur', 'Les cinq... Alors venez. Je vous attends devant la porte.']] }[S.frags.length];
    if (S.frags.length === 1) addJ('j_vision'); await UI.say(vis);
    if (S.frags.length >= 5) { await UI.say([['Nilo', 'Les cinq fragments ! Retournons au château !'], ['Téo', 'Cette fois, on aura la clé de la porte !']]); }
    G.lock--; Story.save();
  };
  async function castleDoor() {
    const S = G.S;
    if (S.frags.length < 5) return UI.say([['', C.signs.castle], ['', 'Fragments : ' + S.frags.length + '/5. Les emplacements brillent un à un.']]);
    if (!S.flags.castle_open) { G.lock++; await UI.say([['Nilo', 'Les cinq fragments... ils vibrent !'], ['Téo', 'Cette fois, je n\'ai pas besoin de forcer !']]); A.sfx('frag'); UI.flash('#fff'); G.cam.shake = 12; setFlag('castle_open'); addJ('j_castle'); E.burst(W.lead().x, W.lead().y - 40, 60, ['#6ee08a', '#ffb347', '#c9a0ff', '#3fa9f5', '#ff5a36'], { add: 1, life: 2, sp: 110, up: 100 }); await wait(1200); await UI.say([['', 'La grande porte du château s\'ouvre dans un grondement.']]); G.lock--; return; }
    const i = await UI.menu({ title: 'Entrer dans le Grand Salon ? (affrontement final)', items: [{ label: 'Entrer' }, { label: 'Pas encore' }] }); if (i === 0) { Story.save(); await goMap('hall', 18, 60, 'castle'); }
  }
  async function ending() {
    const S = G.S; G.lock++; A.play('emotion'); setFlag('final_done'); addJ('j_end'); W.sync(); UI.flash('#fff');
    await UI.say([['Le Conservateur', '...Je ne voulais que protéger. J\'ai oublié que le monde n\'existe que pour changer.'], ['Nilo', 'Le Grand Accord ne fige rien : il garde l\'équilibre pendant que tout bouge.'], ['Téo', 'Et puis un monde qui ne bouge pas, c\'est ennuyeux à mourir !'], ['Le Conservateur', 'Alors laissez-moi veiller autrement. Reprenez vos fragments, rendez Infinite à ceux qui y vivent.'], ['', 'Les cinq fragments s\'élèvent, tracent un anneau de lumière, puis se dispersent vers leurs régions.']]);
    A.sfx('frag'); await UI.fade(true, 900); A.play('ending');
    await UI.credits(['INFINITE', '', 'ÉPILOGUE', '', 'Sylvaria : la sève remonte, les Veilleuses dansent chaque nuit.', 'Solméria : l\'eau court dans les canaux, les marchés débordent de couleurs.', 'Nivoria : le télécabine ronronne, les villages fument de joie.', 'Aquéria : le phare guide de nouveau les bateaux, et les enfants pêchent sur les quais.', 'Cendrelune : la forge chante, les rails portent de nouveau la chaleur du monde.', '', 'Au village, la fontaine coule, les lanternes brillent,', 'et Orlane a rouvert la fête du Grand Accord.', '', 'Nilo et Téo, plus soudés que jamais,', 'savent que certaines portes s\'ouvrent mieux à deux.', '', 'Le Conservateur veille désormais sur Infinite,', 'sans plus rien figer.', '', 'Un jeu entièrement généré par code :', 'graphismes, animations, musiques et effets sonores.', '', 'Merci d\'avoir joué !', '', '(Touchez pour continuer — le monde reste ouvert)']);
    S.heroes.nilo.hp = G.hs('nilo').maxhp; S.heroes.teo.hp = G.hs('teo').maxhp; W.load('main', 50, 48); A.play('village'); await UI.fade(false, 900); G.lock--; Story.save(); await UI.say([['Orlane', 'Le village est en fête, mes enfants ! Continuez d\'explorer : quêtes, secrets, pêche, course, arène... Le monde est à vous.'], ['Nilo', 'Alors, Téo, prêt pour une nouvelle aventure ?'], ['Téo', 'Toujours ! Mais cette fois, on frappe avant d\'entrer.']]);
  }
  Story.portal = async function (e) {
    if (G.lock > 0 || G.paused) return; const S = G.S; if (e.glade) { G.lock++; await UI.say([['Pip', 'La faille vous ramène au village. Bonne chance, héros !']]); G.lock--; await goMap('main', 53, 56, 'village'); await briefing(); return; }
    if (e.hall) { await goMap('main', 50, 47, 'village'); }
  };
  async function briefing() {
    const S = G.S; if (S.flags.briefed) return; G.lock++; const o = C.npcs.orlane.n;
    await UI.say([['Orlane', 'Nilo ! Téo ! Par tous les vents, on a entendu une explosion jusqu\'ici ! Vous êtes entiers ?'], ['Téo', 'Euh... oui. J\'ai peut-être touché à la porte du château.'], ['Orlane', 'Les cinq fragments. Cette porte ne s\'ouvre que pour eux. Et ce n\'est pas un hasard.'],
      ['Orlane', 'Il y a longtemps, un mécanisme ancestral appelé le Grand Accord maintenait l\'équilibre entre cinq régions : Sylvaria la forêt, Solméria le désert, Nivoria les montagnes, Aquéria l\'archipel et Cendrelune la forge.'],
      ['Orlane', 'Chaque région garde un fragment. Mais leurs mécanismes tombent en panne, l\'un après l\'autre. Quelqu\'un a figé Infinite : le Conservateur.'], ['Nilo', 'Le gardien d\'Infinite ? Il veut empêcher tout changement...'], ['Orlane', 'Allez où vous voulez, dans l\'ordre que vous voulez. Quand vous aurez les cinq fragments, revenez au château.'],
      ['Téo', 'Cinq régions, cinq boss, cinq fragments. Facile !'], ['Nilo', 'Rien n\'est jamais facile avec toi, Téo...']]);
    setFlag('briefed'); addJ('j_village'); UI.toast('🗺 Les cinq régions sont accessibles !'); Story.save(); G.lock--;
  }
  // ---------- Activités facultatives : pêche, défi de timing, course, arène
  const press = () => E.take('act') | E.take('tap') | E.take('jump') | E.take('actc');
  async function mini(spec) { G.lock++; const prev = G.mode; G.mode = 'mini'; E.edge = {}; const r = await new Promise(res => { G.mini = spec(res); }); G.mode = prev; G.mini = null; G.lock--; E.edge = {}; return r; }
  const dim = c => { c.fillStyle = 'rgba(5,5,30,.4)'; c.fillRect(0, 0, 480, 270); };
  const FISH = { syl: [['poisson1', .6], ['poisson2', .35], ['poisson3', .05]], sol: [['poisson1', .4], ['poisson2', .5], ['poisson3', .1]], aq: [['poisson1', .3], ['poisson2', .45], ['poisson3', .2], ['poisson4', .05]] };
  async function fishing(e) {
    const S = G.S, p = W.lead(); p.dir = U.dir8(e.x - p.x, e.y - p.y); S.fish = S.fish || 0;
    const r = await mini(res => { let st = 'wait', t = 0, wt = U.rand(1.5, 4); return {
      update(dt) { t += dt; W.t += dt; E.updParts(dt); if (st === 'wait') { if (press()) return res(null); if (t > wt) { st = 'bite'; t = 0; A.sfx('splash'); A.sfx('alert'); E.burst(p.x + 16, p.y - 4, 12, ['#bff', '#fff'], { life: .6 }); } } else if (st === 'bite') { if (press()) return res('ok'); if (t > .75) res(null); } },
      render(c) { W.render(c); dim(c); const bx = p.x + 16 - G.cam.x, by = p.y - 6 - G.cam.y + Math.sin(W.t * 4) * (st === 'bite' ? 3 : 1); c.fillStyle = '#ff5a4a'; c.beginPath(); c.arc(bx, by, 3, 0, 6.28); c.fill(); c.fillStyle = '#fff'; c.fillRect(bx - 1, by - 4, 2, 2); c.strokeStyle = '#ddd'; c.beginPath(); c.moveTo(p.x - G.cam.x, p.y - 20 - G.cam.y); c.lineTo(bx, by); c.stroke(); c.textAlign = 'center'; c.font = 'bold 16px sans-serif'; c.fillStyle = st === 'bite' ? '#ffe96a' : '#fff'; c.fillText(st === 'bite' ? '! ! !   APPUYEZ !' : 'Patientez... (appuyez trop tôt = raté)', 240, 60); } }; });
    if (!r) { await UI.say([['', 'Le poisson s\'est échappé...']]); return; }
    let x = Math.random(), k = 'poisson1'; for (const [id, pr] of FISH[e.rid]) { x -= pr; if (x <= 0) { k = id; break; } } S.inv[k] = (S.inv[k] || 0) + 1; S.fish++; A.sfx('chest'); await UI.say([['', 'Vous attrapez : ' + C.items[k].n + ' ! (' + S.fish + ' prises) Il se revend à la boutique.']]);
    if (S.fish === 5 && !S.flags.fish5) { setFlag('fish5'); S.gold += 150; UI.toast('🎣 Concours de pêche : 5 prises ! +150 ◈'); } if (S.fish === 15 && !S.flags.fish15) { setFlag('fish15'); giveItems({ plume: 1, grande: 2 }); UI.toast('🎣 Maître pêcheur ! Récompense obtenue'); }
  }
  async function timingStand() {
    const S = G.S; const i = await UI.menu({ title: 'Stand de Fiorella — Défi de timing', items: [{ label: 'Jouer (5 coups, gratuit)' }, { label: 'Meilleur score : ' + (S.bestTiming || 0) + '/10', off: true }, { label: 'Partir' }] }); if (i !== 0) return;
    const sc = await mini(res => { let n = 0, t = 0, z = .3 + Math.random() * .5, score = 0, msg = '', mt = 0, sp = 1.3, pend = 0; return {
      update(dt) { t += dt; mt -= dt; W.t += dt; const v = 1 - Math.abs((t * sp) % 2 - 1); if (pend > 0) { pend -= dt; if (pend <= 0) { if (n >= 5) return res(score); t = 0; z = .25 + Math.random() * .55; sp += .15; } return; } if (press()) { const d = Math.abs(v - z), q = d < .05 ? 2 : d < .14 ? 1 : 0; score += q; n++; msg = q === 2 ? 'PARFAIT !' : q === 1 ? 'Bien' : 'Raté'; mt = .9; pend = .7; A.sfx(q ? 'chest' : 'cancel'); } },
      render(c) { W.render(c); dim(c); const w = 260, x = 110, y = 140, v = 1 - Math.abs((t * sp) % 2 - 1); c.fillStyle = 'rgba(10,10,30,.85)'; c.fillRect(x - 6, y - 6, w + 12, 32); c.fillStyle = '#3a4a7a'; c.fillRect(x, y, w, 20); c.fillStyle = '#ffd84a'; c.fillRect(x + (z - .14) * w, y, .28 * w, 20); c.fillStyle = '#fff6a0'; c.fillRect(x + (z - .05) * w, y, .1 * w, 20); c.fillStyle = '#fff'; c.fillRect(x + v * w - 2, y - 6, 4, 32); c.textAlign = 'center'; c.font = 'bold 14px sans-serif'; c.fillText('Coup ' + Math.min(5, n + 1) + '/5 — Score ' + score + '/10', 240, 100); if (mt > 0) { c.font = 'bold 20px sans-serif'; c.fillStyle = '#ffe96a'; c.fillText(msg, 240, 190); } } }; });
    const g = sc * 10 + (sc === 10 ? 50 : 0); S.gold += g; if (sc > (S.bestTiming || 0)) S.bestTiming = sc; if (sc === 10 && !S.flags.timing10) { setFlag('timing10'); giveItems({ ether: 2 }); } await UI.say([['Fiorella', 'Score : ' + sc + '/10 ! Voici ' + g + ' pièces.' + (sc === 10 ? ' Parfait ! Un petit bonus !' : '')]]);
  }
  async function arena() {
    const S = G.S; S.arena = S.arena || {}; const ch = [['Les trois Gluants', ['gluant', 'gluant', 'gluant'], 0, 80], ['Brigands des terres', ['crabe', 'scorpion', 'loup'], 1, 160], ['Ligue des machines', ['golem', 'automate', 'salamandre'], 3, 320]];
    const i = await UI.menu({ title: 'Arène du village — Petits défis de combat', items: ch.map((c, k) => ({ label: c[0], sub: S.frags.length >= c[2] ? '◈ ' + c[3] + (S.arena[k] ? ' (déjà gagné)' : '') : 'Il faut ' + c[2] + ' fragment(s)', off: S.frags.length < c[2] })).concat([{ label: 'Partir' }]), cancel: true }); if (i < 0 || i >= ch.length) return;
    const r = await fight(ch[i][1], { noFlee: 1, rid: 'syl' }); if (r === 'win') { const g = S.arena[i] ? Math.round(ch[i][3] * .2) : ch[i][3]; S.arena[i] = 1; S.gold += g; UI.toast('🏆 Défi remporté ! +' + g + ' ◈'); }
  }
  function startRace() {
    const S = G.S; if (G.race) return; const cps = [[36, 58], [42, 70], [56, 70], [63, 58], [52, 50], [43, 58]].map(([x, y]) => [(x + .5) * 16, (y + 1) * 16]);
    UI.say([['Rhéa', 'Course du village ! Passez les 6 balises dans l\'ordre en moins de 40 secondes. Courez (Maj) et sautez !' + (S.bestRace ? ' Record : ' + S.bestRace.toFixed(1) + ' s.' : '')]]).then(() => { G.race = { cps, i: 0, t: 0, limit: 40 }; UI.toast('🏁 Partez !'); });
  }
  function tickRace(dt, p) {
    const r = G.race; if (!r) return; r.t += dt; const c = r.cps[r.i];
    if (Math.hypot(c[0] - p.x, c[1] - p.y) < 14) { r.i++; A.sfx('chest'); if (r.i >= r.cps.length) { const S = G.S, t = r.t; G.race = null; const g = Math.max(40, Math.round((r.limit - t) * 8)); S.gold += g; if (!S.bestRace || t < S.bestRace) S.bestRace = t; A.sfx('win'); UI.toast('🏁 Arrivée en ' + t.toFixed(1) + ' s ! +' + g + ' ◈'); if (t < 28 && !S.flags.race28) { setFlag('race28'); giveItems({ tonic: 1 }); } return; } }
    if (r.t > r.limit) { G.race = null; UI.toast('⏱ Temps écoulé... Réessayez !'); A.sfx('cancel'); }
  }
  // ---------- Début de partie
  async function intro() {
    G.mode = 'world'; const S = G.S; S.map = 'main'; W.reset(); W.load('main', 49, 48); S.tutF = {}; UI.showHud(false); A.play('village'); UI.fadeNow(true); G.lock++; await UI.fade(false, 1200);
    G.cam.y = W.lead().y - 135; G.camLock = false;
    await UI.say([['Nilo', 'Le château d\'Infinite ! Regarde ces cinq emplacements sur la porte : il faut cinq fragments mystérieux pour l\'ouvrir.'], ['Téo', 'Cinq fragments ? On n\'en a même pas un seul ! Et si on essayait quand même ?'], ['Nilo', 'Téo, non ! C\'est strictement interdit d\'essayer sans les cinq fragments !'], ['Téo', 'Juste un petit coup... Allez, une toute petite poussée !']]);
    const p = W.party[1]; p.a = 'run'; const door = { x: 50 * 16, y: 46 * 16 + 4 }; for (let i = 0; i < 60; i++) { p.dir = 6; p.y -= 1.2; p.x += (door.x - p.x) * .05; p.t += .1; W.update(.016); G.cam.y = W.lead().y - 135; await wait(16); }
    p.a = 'interact'; A.sfx('door'); await wait(500); A.sfx('boom'); UI.flash('#fff'); G.cam.shake = 14; E.burst(p.x, p.y - 20, 60, ['#fff', '#c9a0ff', '#ffe96a'], { add: 1, life: 1.2, sp: 140, up: 100 }); await wait(700); await UI.fade(true, 800);
    await UI.say([['Nilo', 'TÉOOOO !']]); S.map = 'glade'; W.load('glade', 4, 13); A.play('glade'); addJ('j_start'); UI.showHud(true); await UI.fade(false, 1200);
    await UI.say([['Pip', 'Aïe ! Une explosion de magie... et vous voilà ici, dans la clairière des Débuts. Je suis Pip, la luciole guide !'], ['Téo', 'Où est-ce qu\'on est ?'], ['Pip', 'Je vais vous apprendre à vous débrouiller. Suivez les conseils en haut de l\'écran !'], ['Nilo', 'Parfait. Un peu de calme pour réfléchir.']]);
    G.lock--; G.S.grace = 2;
  }
  Story.newGame = async function (slot) { newState(); G.S.slot = slot || '1'; W.reset(); await intro(); Story.save(null, true); };
  Story.cont = async function (slot) {
    const d = G.Save.read(slot); if (!d) { UI.toast('Sauvegarde illisible'); return Story.toTitle(); }
    const S = Object.assign(newState(), d); ['nilo', 'teo'].forEach(id => { S.equip[id] = Object.assign({ w: id === 'nilo' ? 'n0' : 't0', c: null, o: null }, d.equip && d.equip[id]); const m = G.hs(id); S.heroes[id].hp = Math.min(Math.max(1, +S.heroes[id].hp || 1), m.maxhp); S.heroes[id].pe = Math.min(Math.max(0, +S.heroes[id].pe || 0), m.maxpe); });
    S.slot = slot === 'auto' ? '1' : slot; ['qc', 'opened', 'taken', 'defeated', 'bestiary', 'puz', 'tips', 'quests', 'inv', 'tutF'].forEach(k => { if (!S[k] || typeof S[k] !== 'object') S[k] = {}; }); if (!Array.isArray(S.journal)) S.journal = []; if (typeof S.rev !== 'string' || S.rev.length !== 600) S.rev = '0'.repeat(600); G.S = S;
    W.reset(); G.mode = 'world'; try { W.load(S.map, Math.floor(S.x / 16), Math.floor(S.y / 16)); } catch (e) { S.map = 'main'; W.reset(); W.load('main', 50, 58); } A.play(S.map === 'glade' ? 'glade' : 'village'); UI.showHud(true); UI.fadeNow(true); await UI.fade(false, 800); UI.toast('Partie chargée');
  };
  Story.toTitle = function () { G.mode = 'title'; UI.showHud(false); startTitle(); };
  // ---------- Boucle principale
  let last = 0, hudT = 0, tcam = 0;
  function tick(dt) {
    const S = G.S, p = W.lead(), m = W.map;
    // tutoriel
    if (m.id === 'glade') { const f = S.tutF || {}, t = S.tut; if (t === 0 && (f.moved || 0) > .8) S.tut = 1; else if (t === 1 && f.ran) S.tut = 2; else if (t === 2 && f.jump) S.tut = 3; else if (t === 3 && p.x > 23.5 * 16) S.tut = 4; else if (t === 6 && f.swap) S.tut = 7; if (S.tut !== t) { A.sfx('chest'); UI.toast('✔ ' + C.tutHints[t]); } }
    // carte révélée
    if (m.id === 'main') { const cx = Math.floor(p.x / 64), cy = Math.floor(p.y / 64); let r = S.rev, ch = false; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const x = cx + i, y = cy + j; if (x < 0 || y < 0 || x >= 25 || y >= 24) continue; const k = y * 25 + x; if (r[k] === '0') { r = r.slice(0, k) + '1' + r.slice(k + 1); ch = true; } } if (ch) S.rev = r; }
    // quêtes "visiter"
    for (const q of Object.values(C.quests)) { const st = S.quests[q.id]; if (st && st.st === 'active' && q.obj.t === 'visit' && !st.ok && m.id === 'main' && Math.hypot(p.x / 16 - q.obj.x, p.y / 16 - q.obj.y) < q.obj.r / 16 * 3) { st.ok = 1; UI.toast('✔ Objectif atteint : ' + q.n); A.sfx('chest'); } }
    for (const e of m.ents) if (e.ttl) { e.ttl -= dt; if (e.ttl <= 0) e.dead = 1; }
    tickRace(dt, p); if (S.flags.final_done && m.id === 'main' && W.region === 'village' && Math.random() < dt * (W.night() > .2 ? .6 : .15)) { const fx = G.cam.x + U.rand(60, 420), fy = G.cam.y + U.rand(20, 100); E.burst(fx, fy, 30, U.pick([['#ff7aa0', '#fff'], ['#7ad0ff', '#fff'], ['#ffe96a', '#fff']]), { add: 1, g: 40, up: 0, sp: 70, life: 1.2 }); A.sfx('magic'); }
    hudT -= dt; if (hudT < 0) { hudT = .25; UI.hud(); }
  }
  function frame(ts) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts; const cx = G.cx;
    try {
      if (G.mode === 'world') { if (!G.paused) { W.update(dt); tick(dt); } W.render(cx); if (G.race) { cx.fillStyle = 'rgba(10,10,30,.7)'; cx.fillRect(190, 30, 100, 18); cx.fillStyle = '#ffe96a'; cx.font = 'bold 12px sans-serif'; cx.textAlign = 'center'; cx.fillText('🏁 ' + (G.race.limit - G.race.t).toFixed(1) + ' s  ' + G.race.i + '/' + G.race.cps.length, 240, 43); } }
      else if (G.mode === 'mini' && G.mini) { G.mini.update(dt); G.mini.render(cx); }
      else if (G.mode === 'combat') { G.Combat.update(dt); G.Combat.render(cx); }
      else if (G.mode === 'title') { W.t += dt; tcam += dt; G.cam.x = U.clamp(34 * 16 + Math.sin(tcam * .1) * 200 + 40, 0, 1600 - G.W); G.cam.y = 44 * 16 + Math.sin(tcam * .13) * 60; E.updParts(dt); W.render(cx, { noParty: true, ambient: [255, 205, 160] }); }
    } catch (e) { console.error(e); }
    E.endFrame();
  }
  function startTitle() {
    newState(); G.S.time = 17.5 * 60; W.reset(); G.mode = 'title'; W.load('main', 50, 58); W.region = 'village'; A.play('title'); UI.touchVisible(false);
    UI.title({ newGame: k => { UI.touchVisible(true); Story.newGame(k); }, cont: k => { UI.touchVisible(true); Story.cont(k); } });
  }
  document.addEventListener('visibilitychange', () => { A.suspend(document.hidden); if (!document.hidden) last = performance.now(); });
  window.addEventListener('error', e => console.error(e.message));
  // Raccourci de débogage (console) : G.debug.*
  G.debug = { fragments() { G.S.frags = ['seve', 'dunes', 'aurore', 'marees', 'braise']; }, tp(x, y) { W.lead().x = x * 16; W.lead().y = y * 16; } };
  UI.touchVisible(false); startTitle(); requestAnimationFrame(frame);
})();
