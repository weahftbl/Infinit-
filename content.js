/* content.js — toutes les données : héros, compétences, objets, ennemis, régions, PNJ, quêtes, textes */
(function () {
  const C = G.C = {};
  const f = k => !!G.S.flags[k], nf = () => G.S.frags.length;
  C.heroes = {
    nilo: { id: 'nilo', n: 'Nilo', hp: [46, 13], pe: [22, 5], atk: [6, 1.6], mag: [10, 3.2], def: [3, 1.2], spd: [9, .5],
      look: { hair: '#2c5fb8', hair2: '#5b8ff0', skin: '#f3c9a0', cloth: '#2aa7a0', cloth2: '#1c7c78', pants: '#34415e', boots: '#5b4636', acc: '#f4d35e', style: 'neat', glasses: 1 },
      skills: [['eclat', 1], ['soin', 2], ['analyse', 3], ['bouclier', 5], ['tempete', 8]], wcol: '#ffd84a' },
    teo: { id: 'teo', n: 'Téo', hp: [55, 16], pe: [14, 3], atk: [10, 3.2], mag: [4, 1], def: [4, 1.4], spd: [11, .5],
      look: { hair: '#e2572c', hair2: '#ff9a3d', skin: '#e8b48a', cloth: '#f2b632', cloth2: '#c98a1a', pants: '#6b3a2a', boots: '#3a2a22', acc: '#d94a3a', style: 'spiky', band: 1 },
      skills: [['frappe', 1], ['cri', 2], ['tourbillon', 4], ['charge', 6], ['double', 9]], wcol: '#e8eef5' }
  };
  C.skills = {
    eclat: { n: 'Éclat', cost: 5, t: 'enemy', kind: 'mag', pow: 1.5, mg: 'bar', d: 'Trait de mana précis.' },
    soin: { n: 'Soin', cost: 6, t: 'ally', kind: 'heal', pow: 2.4, mg: 'bar', d: 'Soigne un allié.' },
    analyse: { n: 'Analyse', cost: 2, t: 'enemy', kind: 'scan', d: 'Révèle l\'ennemi et réduit sa défense.' },
    bouclier: { n: 'Bouclier', cost: 6, t: 'allies', kind: 'buff', buff: 'defUp', d: 'DEF de l\'équipe en hausse (3 tours).' },
    tempete: { n: 'Tempête de mana', cost: 12, t: 'enemies', kind: 'mag', pow: 1.15, mg: 'bar', d: 'Frappe tous les ennemis.' },
    frappe: { n: 'Frappe lourde', cost: 4, t: 'enemy', kind: 'atk', pow: 1.8, mg: 'bar', d: 'Un coup puissant.' },
    cri: { n: 'Cri de guerre', cost: 5, t: 'allies', kind: 'buff', buff: 'atkUp', d: 'ATK de l\'équipe en hausse (3 tours).' },
    tourbillon: { n: 'Tourbillon', cost: 8, t: 'enemies', kind: 'atk', pow: 1.05, mg: 'mash', d: 'Matraquez pour frapper tout le monde !' },
    charge: { n: 'Charge folle', cost: 6, t: 'enemy', kind: 'atk', pow: 2.6, recoil: .12, mg: 'bar', d: 'Énorme dégât, mais Téo se blesse.' },
    double: { n: 'Double lame', cost: 9, t: 'enemy', kind: 'atk', pow: 1.25, hits: 2, mg: 'bar', d: 'Deux coups enchaînés.' },
    duo: { n: 'Éclipse (Duo)', cost: 8, t: 'enemies', kind: 'duo', pow: 2.1, mg: 'bar', d: 'Technique conjointe, coûte 8 PE à chacun.' }
  };
  C.items = {};
  const I = (id, n, type, v, price, d) => C.items[id] = { n, type, v, price, d };
  I('potion', 'Potion', 'heal', 45, 20, 'Rend 45 PV.'); I('grande', 'Grande potion', 'heal', 130, 70, 'Rend 130 PV.');
  I('ether', 'Élixir', 'pe', 16, 35, 'Rend 16 PE.'); I('tonic', 'Tonique', 'healall', 55, 60, 'Soigne 55 PV aux deux héros.');
  I('bombe', 'Bombe lumineuse', 'dmg', 70, 45, 'Blesse tous les ennemis.'); I('plume', 'Plume de renaissance', 'revive', 50, 90, 'Ranime un héros à moitié.');
  const WP = (id, h, n, atk, price) => C.items[id] = { n, type: 'weapon', hero: h, atk, price, d: 'Arme de ' + (h === 'nilo' ? 'Nilo' : 'Téo') + ' · puissance +' + atk };
  WP('n0', 'nilo', 'Bâton d\'apprenti', 0, 0); WP('n1', 'nilo', 'Bâton de sève', 4, 160); WP('n2', 'nilo', 'Sceptre des dunes', 8, 320); WP('n3', 'nilo', 'Sceptre du givre', 12, 520); WP('n4', 'nilo', 'Trident de verre', 16, 760); WP('n5', 'nilo', 'Sceptre de forge', 20, 1000);
  WP('t0', 'teo', 'Épée de bois', 0, 0); WP('t1', 'teo', 'Lame de sève', 4, 160); WP('t2', 'teo', 'Cimeterre des dunes', 8, 320); WP('t3', 'teo', 'Lame du givre', 12, 520); WP('t4', 'teo', 'Lame des marées', 16, 760); WP('t5', 'teo', 'Lame de braise', 20, 1000);
  const CH = (id, n, st, price) => C.items[id] = { n, type: 'charm', st, price, d: Object.keys(st).map(k => ({ def: 'DEF', hp: 'PV', pe: 'PE', spd: 'VIT' }[k] + ' +' + st[k])).join(' · ') };
  CH('c1', 'Amulette de cuivre', { def: 3 }, 90); CH('c2', 'Pendentif de mousse', { hp: 25 }, 150); CH('c3', 'Bague du désert', { spd: 2, def: 2 }, 200);
  CH('c4', 'Broche de neige', { pe: 8 }, 220); CH('c5', 'Perle fendue', { hp: 30, def: 2 }, 300); CH('c6', 'Médaillon de forge', { def: 6 }, 400);
  // objets de quête (non utilisables)
  ['luciole', 'amphore', 'colis', 'engrenage', 'coquillage', 'bouteille', 'piece'].forEach(k => C.items[k] = { n: k, type: 'quest' });
  const OF = (id, n, st, price) => C.items[id] = { n, type: 'outfit', st, price };
  OF('o1', 'Tunique de mousse', { def: 3, hp: 15 }, 120); OF('o2', 'Manteau des dunes', { def: 5, spd: 1 }, 260); OF('o3', 'Cape de givre', { def: 7, hp: 25 }, 420); OF('o4', 'Veste des marées', { def: 9, pe: 6 }, 600); OF('o5', 'Cuirasse de braise', { def: 12, hp: 40 }, 850);
  C.items.c3.st.win = .12; C.items.c4.st.preg = 2; C.items.c5.st.win = .08; C.items.c6.st.preg = 2; C.items.o4.st.win = .1;
  for (const k in C.items) { const it = C.items[k]; if (it.st) it.d = Object.keys(it.st).map(q => ({ def: 'DEF +' + it.st[q], hp: 'PV +' + it.st[q], pe: 'PE +' + it.st[q], spd: 'VIT +' + it.st[q], win: 'Fenêtre de timing +' + Math.round(it.st[q] * 100) + '%', preg: '+' + it.st[q] + ' PE par tour' }[q])).join(' · '); }
  const FI = (id, n, price) => C.items[id] = { n, type: 'fish', price, d: 'Un poisson à revendre.' }; FI('poisson1', 'Petit poisson', 12); FI('poisson2', 'Beau poisson', 35); FI('poisson3', 'Poisson doré', 120); FI('poisson4', 'Anguille de verre', 200);
  C.shops = {
    village: ['potion', 'ether', 'bombe', 'c1', 'tonic:1', 'grande:2', 'plume:3'], syl: ['potion', 'n1', 't1', 'c2', 'o1'], sol: ['grande', 'n2', 't2', 'c3', 'o2'],
    niv: ['tonic', 'n3', 't3', 'c4', 'o3'], aq: ['plume', 'n4', 't4', 'c5', 'o4'], cen: ['ether', 'n5', 't5', 'c6', 'o5']
  };
  C.xpNeed = l => Math.round(16 * l + 2.2 * l * l);
  C.stat = (h, k, lv) => { const a = C.heroes[h][k]; return Math.round(a[0] + a[1] * (lv - 1)); };
  // Ennemis : stats de niveau 1 (multipliées selon la progression)
  const E = C.enemies = {};
  const EN = (id, n, kind, hp, atk, def, spd, xp, gold, pal, mv, d) => E[id] = { id, n, kind, hp, atk, def, spd, xp, gold, pal, mv, d };
  EN('gluant', 'Gluant des mousses', 'slime', 28, 7, 1, 5, 8, 6, ['#7be07b', '#4fb85a', '#d6ffd0'], [{ n: 'Éclaboussure', m: 1, w: 3 }, { n: 'Écrasement', m: 1.3, w: 1 }], 'Une gelée verte qui se nourrit de mousse. Inoffensive... en théorie.');
  EN('luciole', 'Chauve-souris luciole', 'bat', 20, 8, 0, 12, 9, 7, ['#6a4a8a', '#463060', '#ffe96a'], [{ n: 'Piqué', m: 1, w: 3 }, { n: 'Éblouissement', m: .6, w: 1, stun: 1 }], 'Son ventre brille dans le noir pour attirer ses proies.');
  EN('mante', 'Mante épineuse', 'mantis', 36, 10, 3, 9, 11, 9, ['#7fc43c', '#4c8a22', '#ff6a3a'], [{ n: 'Faux', m: 1, w: 3 }, { n: 'Double faux', m: .7, w: 2, hits: 2 }], 'Elle guette immobile dans les fougères géantes.');
  EN('scorpion', 'Scorpion de sable', 'scorpion', 34, 11, 4, 7, 11, 9, ['#d9a548', '#a8782a', '#ff5a3a'], [{ n: 'Pinces', m: 1, w: 3 }, { n: 'Dard venimeux', m: .8, w: 2, dot: 1 }], 'Son dard garde le goût des anciennes citernes.');
  EN('vautour', 'Vautour des dunes', 'vulture', 30, 10, 1, 11, 11, 9, ['#8a5a3a', '#5a3a26', '#f0d090'], [{ n: 'Serres', m: 1, w: 3 }, { n: 'Rafale', m: .6, w: 1, all: 1 }], 'Il tournoie au-dessus des ruines en attendant la chute.');
  EN('momie', 'Momie de poussière', 'mummy', 42, 9, 4, 4, 12, 10, ['#e8dcc0', '#b8a888', '#7affc8'], [{ n: 'Coup lent', m: 1.2, w: 3 }, { n: 'Bandelettes', m: .5, w: 2, stun: 1 }], 'Un gardien oublié, lié par ses propres bandelettes.');
  EN('loup', 'Loup des neiges', 'wolf', 36, 12, 2, 12, 12, 10, ['#e8eef8', '#aab8cc', '#5ad0ff'], [{ n: 'Morsure', m: 1, w: 3 }, { n: 'Bond glacé', m: 1.4, w: 1 }], 'Chasse en silence dans le blizzard.');
  EN('golem', 'Golem de givre', 'golem', 60, 12, 7, 3, 15, 12, ['#9ed4f0', '#6aa4c8', '#e8faff'], [{ n: 'Poing glacé', m: 1.1, w: 3 }, { n: 'Avalanche', m: .6, w: 1, all: 1 }], 'Un bloc de glace animé par l\'ancienne station.');
  EN('fee', 'Fée du givre', 'fairy', 24, 9, 1, 10, 10, 9, ['#cfeaff', '#8fc8ff', '#ffffff'], [{ n: 'Éclat de givre', m: .8, w: 2, all: 1 }, { n: 'Baiser gelé', m: 1, w: 2, stun: 1 }], 'Capricieuse, elle joue avec les voyageurs égarés.');
  EN('crabe', 'Crabe-casque', 'crab', 44, 10, 8, 5, 12, 10, ['#e8603a', '#a8381e', '#ffd0a0'], [{ n: 'Pince', m: 1, w: 3 }, { n: 'Carapace', m: 0, w: 1, guard: 1 }], 'Sa carapace résiste aux vagues... et aux épées.');
  EN('meduse', 'Méduse brillante', 'jelly', 26, 9, 1, 8, 10, 9, ['#ff9ad8', '#c060b0', '#ffe0f4'], [{ n: 'Décharge', m: .9, w: 2, stun: 1 }, { n: 'Piqûre', m: 1, w: 2 }], 'Ses ombrelles éclairent les grottes marines.');
  EN('poisson', 'Poisson-lame', 'fish', 28, 12, 2, 13, 11, 9, ['#5ac8e8', '#2a88b8', '#e8f8ff'], [{ n: 'Estoc', m: 1.1, w: 3 }, { n: 'Bond', m: 1.4, w: 1 }], 'Il saute hors de l\'eau pour embrocher les imprudents.');
  EN('automate', 'Automate rouillé', 'robot', 52, 12, 6, 5, 14, 12, ['#a86a3a', '#6a4a30', '#ff9a3a'], [{ n: 'Coup de pince', m: 1, w: 3 }, { n: 'Surcharge', m: 1.6, w: 1 }], 'Il répète sans fin son dernier ordre d\'atelier.');
  EN('salamandre', 'Salamandre de braise', 'lizard', 36, 12, 3, 8, 13, 11, ['#ff7a2a', '#c0401a', '#ffe040'], [{ n: 'Morsure', m: 1, w: 2 }, { n: 'Souffle brûlant', m: .7, w: 2, all: 1, dot: 1 }], 'Elle se prélasse dans les coulées de lave.');
  EN('fumee', 'Volute de fumée', 'smoke', 30, 9, 0, 9, 11, 10, ['#5a5560', '#38343f', '#ff4a3a'], [{ n: 'Suie', m: 1, w: 2 }, { n: 'Étouffement', m: .5, w: 2, drain: 1 }], 'Un nuage rancunier échappé des vieilles cheminées.');
  EN('garde', 'Garde figé', 'robot', 70, 14, 8, 6, 20, 15, ['#8a8aa8', '#5a5a78', '#c8a0ff'], [{ n: 'Hallebarde', m: 1.1, w: 3 }, { n: 'Immobilité', m: .5, w: 1, stun: 1 }], 'Une sentinelle du château, arrêtée dans le temps.');
  EN('mannequin', 'Mannequin d\'entraînement', 'dummy', 400, 0, 2, 1, 6, 0, ['#c8a060', '#8a6a3a', '#ff5a5a'], [{ n: 'Tremblement', m: 0, w: 1 }], 'Il encaisse tout sans rancune.');
  const BS = C.bosses = {};
  const BO = (id, n, kind, hp, atk, def, spd, pal, mv, ph, d, xp) => { E[id] = BS[id] = { id, n, kind, hp, atk, def, spd, xp, gold: 120, pal, mv, ph, d, boss: 1 }; };
  BO('veilleur', 'Veilleur des Racines', 'b_root', 300, 11, 5, 6, ['#6a4a2a', '#3a8a3a', '#ffe96a'], [{ n: 'Coup de racine', m: 1, w: 3 }, { n: 'Entrave', m: .6, w: 1, stun: 1 }, { n: 'Floraison sombre', m: .7, w: 1, all: 1 }, { n: 'Absorption de sève', m: 0, w: 1, heal: 1 }],
    { 50: ['Veilleur', 'La sève... se tarit... Je ne puis... laisser les racines changer !', { n: 'Sève empoisonnée', m: .6, w: 3, all: 1, dot: 1 }] }, 'Gardien de la forêt, ses racines se sont refermées sur lui-même.', 140);
  BO('colosse', 'Colosse du Réservoir', 'b_colossus', 340, 12, 8, 4, ['#b8905a', '#7a5a30', '#4ac8f0'], [{ n: 'Poing de pierre', m: 1, w: 3 }, { n: 'Éclaboussure boueuse', m: .6, w: 1, all: 1 }, { n: 'Écrasement', m: 1.7, w: 1 }, { n: 'Carapace de pierre', m: 0, w: 1, guard: 1 }],
    { 50: ['Colosse', 'Plus une goutte... Je dois garder ce qu\'il reste !', { n: 'Séisme', m: .8, w: 3, all: 1 }] }, 'Gardien des citernes, il ne laisse plus rien s\'écouler.', 150);
  BO('sentinelle', 'Sentinelle du Givre', 'b_sentinel', 320, 12, 7, 8, ['#c0e8ff', '#6aa8d8', '#ffffff'], [{ n: 'Lame de givre', m: 1, w: 3 }, { n: 'Gel', m: .6, w: 1, stun: 1 }, { n: 'Blizzard', m: .7, w: 1, all: 1 }],
    { 50: ['Sentinelle', 'Le froid est la seule paix. Que tout reste figé !', { n: 'Zéro absolu', m: .9, w: 3, all: 1 }] }, 'Chevalier de glace de la station en panne.', 150);
  BO('leviathan', 'Léviathan de Verre', 'b_leviathan', 360, 13, 6, 8, ['#9ae8ff', '#3a98c8', '#ffffff'], [{ n: 'Morsure de verre', m: 1, w: 3 }, { n: 'Reflet trompeur', m: .6, w: 1, drain: 1 }, { n: 'Raz-de-marée', m: .7, w: 1, all: 1 }],
    { 50: ['Léviathan', 'Les courants ont changé... Je ne reconnais plus la mer !', { n: 'Tourbillon fou', m: .9, w: 3, all: 1 }] }, 'Gardien des marées, translucide comme un vitrail.', 160);
  BO('titan', 'Titan de la Forge', 'b_titan', 420, 14, 9, 4, ['#6a5a58', '#c8401a', '#ffb030'], [{ n: 'Marteau', m: 1, w: 3 }, { n: 'Vapeur brûlante', m: .6, w: 1, all: 1, dot: 1 }, { n: 'Coup de forge', m: 1.8, w: 1 }],
    { 50: ['Titan', 'FOURNAISE... ARRÊTÉE ! JE... DOIS... CHAUFFER !', { n: 'Fonte', m: .9, w: 3, all: 1, dot: 1 }] }, 'Une machine géante qui forgeait la chaleur du monde.', 170);
  BO('conservateur', 'Le Conservateur', 'b_keeper', 560, 16, 8, 9, ['#e8e0ff', '#6a50b0', '#ffe9a0'], [{ n: 'Lame figée', m: 1, w: 3 }, { n: 'Sablier', m: .5, w: 2, drain: 1 }, { n: 'Immobilité', m: .6, w: 1, stun: 1 }],
    { 66: ['Conservateur', 'Vous ne comprenez pas ! Tout ce qui change finit par se briser !', { n: 'Éternel présent', m: .8, w: 3, all: 1 }], 33: ['Conservateur', 'Alors je vous figerai tous... pour votre bien.', { n: 'Arrêt du temps', m: 1.0, w: 3, all: 1, stun: 1 }] }, 'Protecteur d\'Infinite, devenu son geôlier.', 400);
  C.frags = {
    seve: { n: 'Éclat de Sève', col: '#6ee08a', d: 'Une larme de sève cristallisée qui bat comme un cœur.' }, dunes: { n: 'Prisme des Dunes', col: '#ffb347', d: 'Il décompose la lumière du désert en mille couleurs.' },
    aurore: { n: 'Cristal d\'Aurore', col: '#c9a0ff', d: 'Il garde la lueur d\'une aurore qui ne s\'éteint pas.' }, marees: { n: 'Perle des Marées', col: '#3fa9f5', d: 'On y entend le va-et-vient de tous les océans.' }, braise: { n: 'Cœur de Braise', col: '#ff5a36', d: 'Une braise immortelle, chaude comme une promesse.' }
  };
  // Régions : rect absolu [x,y,w,h], mise en page relative
  C.regions = {
    syl: { n: 'Sylvaria', music: 'sylvaria', mt: 'Whispers of the Forest', frag: 'seve', boss: 'veilleur', rect: [0, 0, 50, 32], bg: ['#16301f', '#3b7a46'], haze: '#9bf0a8', amb: 'syl', tier: 'giant',
      steps: ['Parlez à Maëlis, près du cristal de Sylvaria.', 'Réveillez les trois Veilleuses (pierres colorées) dans l\'ordre indiqué.', 'Affrontez le Veilleur des Racines dans le sanctuaire.', 'Ramassez l\'Éclat de Sève.', 'Rapportez l\'Éclat à Maëlis.'],
      lay: { base: 1, patches: [[16, 7, 3, 5], [0, 5, 3, 5]], lakes: [[38, 9, 5, 'water']], bt: 'tree', room: { x1: 14, y1: 0, x2: 36, y2: 9, g: [23, 26], side: 'b', bt: 4, floor: 16, boss: [25, 4] }, hub: [24, 27],
        bld: [['treehouse', 18, 20, 3, 2], ['treehouse', 30, 19, 3, 2], ['treehouse', 24, 15, 3, 2]], npcs: [['maelis', 26, 26], ['tiso', 19, 24], ['pimpa', 29, 24], ['orme', 31, 13], ['sombrelune', 3, 14]],
        chests: [['syl1', 8, 26, { gold: 60 }], ['syl2', 46, 5, { items: { potion: 2 } }], ['syl3', 12, 11, { items: { ether: 2 } }], ['syl4', 21, 13, { gold: 90 }], ['syl5', 5, 14, { items: { n1: 1 } }]],
        picks: [['luciole', 15, 18], ['luciole', 38, 23], ['luciole', 27, 12], ['luciole', 9, 5], ['luciole', 46, 15]], stones: [[0, 9, 18, '#ff7fb0'], [1, 44, 25, '#ffd84a'], [2, 40, 19, '#b07aff']], seq: [2, 0, 1],
        signs: [[22, 26, 'hint'], [16, 16, 'Ici dort la Racine-Mère. Tant que la sève monte, la forêt vit.']], secret: { box: [3, 14, 5, 14], ent: [4, 15] },
        decor: [['tree', 3, 50], ['tree', 0, 30], ['bush', 0, 40], ['rock', 0, 8]], spawns: [['gluant', 4], ['luciole', 3], ['mante', 3]] } },
    sol: { n: 'Solméria', music: 'solmeria', mt: 'Sands of Wonder', frag: 'dunes', boss: 'colosse', rect: [0, 34, 32, 32], bg: ['#e89a5a', '#e8c778'], haze: '#ffd890', amb: 'sol',
      steps: ['Parlez à Yasmina, au cœur de Solméria.', 'Ouvrez les trois vannes dans le bon ordre.', 'Affrontez le Colosse du Réservoir.', 'Ramassez le Prisme des Dunes.', 'Rapportez le Prisme à Yasmina.'],
      lay: { base: 2, patches: [[13, 6, 3, 5]], lakes: [[26, 24, 3, 'water']], bt: 'cliff2', cliffs: [[3, 13, 12, 14], [20, 17, 29, 18], [14, 22, 15, 29]], room: { x1: 6, y1: 0, x2: 26, y2: 9, g: [14, 17], side: 'b', bt: 5, floor: 11, boss: [16, 4] }, hub: [16, 16],
        bld: [['adobe', 8, 17, 3, 2], ['adobe', 20, 20, 3, 2], ['adobe', 5, 24, 3, 2]], npcs: [['yasmina', 17, 15], ['tarek', 11, 21], ['bahir', 24, 13], ['nahla', 6, 28], ['idris', 3, 5]],
        chests: [['sol1', 3, 30, { gold: 100 }], ['sol2', 29, 6, { items: { potion: 3 } }], ['sol3', 18, 29, { items: { tonic: 1 } }], ['sol4', 9, 11, { gold: 80 }], ['sol5', 5, 5, { items: { c3: 1 } }]],
        picks: [['amphore', 6, 30], ['amphore', 17, 26], ['amphore', 27, 29], ['amphore', 12, 25]], stones: [[0, 4, 20, '#3ad0e0'], [1, 28, 12, '#ffd84a'], [2, 24, 28, '#e86a3a']], seq: [1, 2, 0],
        signs: [[14, 15, 'hint'], [10, 25, 'Les ruines ensevelies abritent encore des amphores. Les anciens y puisaient l\'eau du Réservoir.']], secret: { box: [3, 5, 5, 5], ent: [4, 6] },
        decor: [['cactus', 5, 18], ['tree', 2, 10], ['pillar', 0, 12], ['rock', 1, 10], ['geyser', 0, 2]], spawns: [['scorpion', 4], ['vautour', 3], ['momie', 3]] } },
    niv: { n: 'Nivoria', music: 'nivoria', mt: 'Beyond the Snow', frag: 'aurore', boss: 'sentinelle', rect: [50, 0, 50, 32], bg: ['#a8c8e8', '#e8f2ff'], haze: '#e0f0ff', amb: 'niv',
      steps: ['Parlez à Ysolde, au village du Col.', 'Rallumez les trois brasiers de glace dans l\'ordre.', 'Affrontez la Sentinelle du Givre au palais.', 'Ramassez le Cristal d\'Aurore.', 'Rapportez le Cristal à Ysolde.'],
      lay: { base: 3, patches: [[19, 6, 3, 5]], lakes: [[12, 17, 5, 'ice'], [40, 21, 4, 'ice']], bt: 'cliff3', room: { x1: 15, y1: 0, x2: 35, y2: 9, g: [23, 26], side: 'b', bt: 3, floor: 11, boss: [25, 6] }, hub: [25, 27],
        bld: [['chalet', 20, 19, 3, 2], ['chalet', 34, 21, 3, 2], ['chalet', 12, 24, 3, 2], ['station', 40, 8, 4, 3], ['palace', 21, 1, 8, 3]], npcs: [['ysolde', 27, 26], ['gunnar', 14, 22], ['tilda', 37, 26], ['ingrid', 8, 12], ['olaf', 42, 12]],
        chests: [['niv1', 5, 28, { gold: 110 }], ['niv2', 46, 6, { items: { tonic: 1 } }], ['niv3', 18, 12, { items: { ether: 2 } }], ['niv4', 31, 25, { gold: 90 }], ['niv5', 4, 4, { items: { c4: 1 } }]],
        picks: [['colis', 10, 26], ['colis', 22, 22], ['colis', 35, 14], ['colis', 44, 28], ['engrenage', 6, 18], ['engrenage', 27, 10], ['engrenage', 46, 10]], stones: [[0, 8, 26, '#ff9a3a'], [1, 45, 24, '#ff9a3a'], [2, 30, 14, '#ff9a3a']], seq: [0, 2, 1],
        signs: [[28, 26, 'hint'], [18, 14, 'Le télécabine ne roule plus depuis que la station s\'est éteinte.']], secret: { box: [3, 4, 5, 4], ent: [4, 5] },
        decor: [['tree', 1, 60], ['tree', 5, 20], ['rock', 2, 12], ['icecrystal', 0, 10]], spawns: [['loup', 4], ['golem', 2], ['fee', 3]] } },
    aq: { n: 'Aquéria', music: 'aqueria', mt: 'Ocean of Dreams', frag: 'marees', boss: 'leviathan', rect: [68, 34, 32, 32], bg: ['#1c5a98', '#4ab8d8'], haze: '#a8e8ff', amb: 'aq',
      steps: ['Parlez à la Capitaine Marina, sur l\'île principale.', 'Réveillez les trois piliers de marée sur les îles.', 'Affrontez le Léviathan de Verre.', 'Ramassez la Perle des Marées.', 'Rapportez la Perle à Marina.'],
      lay: { base: 6, lakes: [[16, 17, 8, 'land'], [5, 11, 4, 'land'], [27, 12, 4, 'land'], [8, 27, 4, 'land'], [25, 26, 4, 'land'], [16, 3, 5, 'land']], bt: 'water', room: { x1: 9, y1: 0, x2: 23, y2: 7, g: [15, 17], side: 'b', bt: 1, floor: 2, boss: [16, 3] }, hub: [16, 17],
        bld: [['house', 12, 19, 3, 2], ['lighthouse', 20, 11, 2, 2], ['house', 5, 27, 3, 2]], npcs: [['marina', 17, 16], ['perle', 5, 12], ['nestor', 27, 13], ['lisa', 9, 25]],
        chests: [['aq1', 6, 28, { gold: 120 }], ['aq2', 26, 24, { items: { grande: 1 } }], ['aq3', 14, 20, { items: { ether: 2 } }], ['aq4', 4, 9, { gold: 100 }], ['aq5', 25, 28, { items: { c5: 1 } }]],
        picks: [['coquillage', 14, 14], ['coquillage', 6, 14], ['coquillage', 28, 15], ['coquillage', 10, 28], ['coquillage', 22, 22], ['bouteille', 26, 29]], stones: [[0, 3, 12, '#5ad0ff'], [1, 28, 10, '#5ad0ff'], [2, 24, 28, '#5ad0ff']], seq: [1, 0, 2],
        signs: [[18, 19, 'hint'], [12, 22, 'Le phare ne guide plus personne. Les courants ont changé.']], secret: { box: [23, 27, 25, 27], ent: [24, 28] },
        decor: [['palm', 2, 12], ['rock', 0, 8], ['boat', 0, 3], ['coral', 0, 12]], spawns: [['crabe', 4], ['meduse', 3], ['poisson', 3]] } },
    cen: { n: 'Cendrelune', music: 'cendrelune', mt: 'Embers of the Forge', frag: 'braise', boss: 'titan', rect: [20, 72, 60, 24], bg: ['#2a1418', '#7a2a1a'], haze: '#ff9a60', amb: 'cen',
      steps: ['Parlez à la contremaîtresse Vulcana, à la forge.', 'Actionnez les trois leviers de l\'installation.', 'Affrontez le Titan de la Forge.', 'Ramassez le Cœur de Braise.', 'Rapportez le Cœur à Vulcana.'],
      lay: { base: 12, patches: [[14, 8, 2, 4]], lakes: [[10, 16, 4, 'lava'], [52, 10, 4, 'lava']], bt: 'cliff6', room: { x1: 16, y1: 14, x2: 44, y2: 23, g: [28, 31], side: 't', bt: 6, floor: 14, boss: [30, 19] }, hub: [30, 5],
        bld: [['factory', 22, 1, 5, 3], ['factory', 35, 1, 5, 3], ['forge', 46, 4, 4, 3]], npcs: [['vulcana', 31, 6], ['rouillard', 20, 8], ['sam', 42, 9], ['embra', 12, 11]],
        chests: [['cen1', 4, 20, { gold: 130 }], ['cen2', 56, 19, { items: { tonic: 2 } }], ['cen3', 10, 8, { items: { ether: 2 } }], ['cen4', 50, 12, { gold: 120 }], ['cen5', 55, 4, { items: { c6: 1 } }]],
        picks: [['piece', 8, 4], ['piece', 26, 12], ['piece', 46, 13], ['piece', 56, 9]], stones: [[0, 6, 6, '#ff6a2a'], [1, 53, 15, '#ff6a2a'], [2, 36, 12, '#ff6a2a']], seq: [2, 1, 0],
        signs: [[28, 6, 'hint'], [20, 12, 'Vieux four n° 3. Arrêté depuis la panne générale.']], secret: { box: [54, 4, 56, 4], ent: [55, 5] },
        decor: [['tree', 4, 14], ['rock', 3, 18], ['machine', 0, 8], ['pipe', 0, 6]], spawns: [['automate', 4], ['salamandre', 3], ['fumee', 3]] } }
  };
  C.hints = {
    syl: 'Quand le jour se couche, la sève remonte : d\'abord la Veilleuse du Crépuscule (violette), puis celle de l\'Aube (rose), enfin celle du Midi (jaune).',
    sol: 'Pour que l\'eau revienne : ouvrez d\'abord la vanne du Nord (jaune), puis celle du Sud-Est (rouge), enfin celle de l\'Ouest (turquoise).',
    niv: 'Rallumez dans l\'ordre : le brasier du Col Ouest, puis celui du Centre, puis celui de l\'Est.',
    aq: 'Les marées montent à l\'est, puis à l\'ouest, puis au sud-est : éveillez les piliers dans cet ordre.',
    cen: 'Redémarrez en sens inverse : le levier du Centre, puis celui de l\'Est, puis celui de l\'Ouest.'
  };
  C.halls = { h1: { seq: [1, 2, 0], hint: 'Galerie des Sceaux : « Le temps passe d\'abord (Sablier), puis son reflet (Miroir), la couronne vient en dernier. »', names: ['Couronne', 'Sablier', 'Miroir'] }, h2: { seq: [0, 2, 1], hint: 'Chambre des Rouages : « Le Nord lance le mouvement, le Sud l\'entretient, le Centre l\'achève. »', names: ['Rouage du Nord', 'Rouage du Centre', 'Rouage du Sud'] } };
  C.stoneName = { h1: 'Sceau', h2: 'Rouage', syl: 'Veilleuse', sol: 'Vanne', niv: 'Brasier', aq: 'Pilier de marée', cen: 'Levier' };
  // Quêtes secondaires (3 par région)
  const Q = C.quests = {};
  const QD = (id, r, giver, n, d, obj, rw, o) => Q[id] = Object.assign({ id, r, giver, n, d, obj, rw }, o || {});
  QD('syl_lucioles', 'syl', 'pimpa', 'Lucioles égarées', 'Pimpa a perdu cinq lucioles de lumière dans la forêt.', { t: 'collect', item: 'luciole', n: 5 }, { g: 80, xp: 30, it: { ether: 2 } });
  QD('syl_gluants', 'syl', 'tiso', 'Mousses gloutonnes', 'Tiso veut qu\'on chasse trois Gluants qui rongent ses poutres.', { t: 'kill', kind: 'gluant', n: 3 }, { g: 60, xp: 30, it: { potion: 3 } });
  QD('syl_lettre', 'syl', 'orme', 'La lettre du lac', 'Orme a une lettre pour l\'ermite Sombrelune, caché derrière des lianes suspectes.', { t: 'talk', npc: 'sombrelune' }, { g: 50, xp: 35, it: { c2: 1 } });
  QD('sol_amphores', 'sol', 'nahla', 'Les amphores d\'argile', 'Nahla cherche quatre amphores dans les ruines ensevelies.', { t: 'collect', item: 'amphore', n: 4 }, { g: 120, xp: 40, it: { grande: 1 } });
  QD('sol_scorpions', 'sol', 'bahir', 'Chasseur de dards', 'Bahir veut que l\'on chasse trois scorpions de sable.', { t: 'kill', kind: 'scorpion', n: 3 }, { g: 100, xp: 40, it: { c3: 1 } });
  QD('sol_mirage', 'sol', 'tarek', 'Le mirage de l\'oasis', 'Tarek parle d\'un sage caché dans une oasis secrète, derrière une paroi fissurée.', { t: 'talk', npc: 'idris' }, { g: 90, xp: 45, it: { tonic: 1 } });
  QD('niv_colis', 'niv', 'gunnar', 'Colis du courrier', 'Gunnar a perdu quatre colis dans la neige.', { t: 'collect', item: 'colis', n: 4 }, { g: 110, xp: 45, it: { tonic: 1 } });
  QD('niv_loups', 'niv', 'ingrid', 'Meute affamée', 'Ingrid demande qu\'on chasse trois loups des neiges.', { t: 'kill', kind: 'loup', n: 3 }, { g: 100, xp: 50, it: { grande: 1 } });
  QD('niv_cable', 'niv', 'olaf', 'Le télécabine', 'Olaf a besoin de trois engrenages pour réparer le télécabine.', { t: 'collect', item: 'engrenage', n: 3 }, { g: 130, xp: 50, it: { c4: 1 } });
  QD('aq_coquillages', 'aq', 'perle', 'Collier de coquillages', 'Perle veut cinq coquillages nacrés pour son collier.', { t: 'collect', item: 'coquillage', n: 5 }, { g: 140, xp: 55, it: { ether: 3 } });
  QD('aq_crabes', 'aq', 'nestor', 'Crabes en colère', 'Nestor veut qu\'on chasse trois crabes-casques du port.', { t: 'kill', kind: 'crabe', n: 3 }, { g: 130, xp: 55, it: { grande: 1 } });
  QD('aq_bouteille', 'aq', 'lisa', 'Message dans une bouteille', 'Lisa jure qu\'une bouteille de son père a échoué sur l\'île du sud-est.', { t: 'collect', item: 'bouteille', n: 1 }, { g: 150, xp: 60, it: { plume: 1 } });
  QD('cen_pieces', 'cen', 'rouillard', 'Pièces détachées', 'Rouillard cherche quatre pièces détachées pour remettre un convoyeur en marche.', { t: 'collect', item: 'piece', n: 4 }, { g: 160, xp: 65, it: { tonic: 2 } });
  QD('cen_automates', 'cen', 'sam', 'Ferrailleurs fous', 'Sam veut qu\'on arrête trois automates rouillés.', { t: 'kill', kind: 'automate', n: 3 }, { g: 150, xp: 65, it: { c6: 1 } });
  QD('cen_four', 'cen', 'embra', 'Le four oublié', 'Embra veut qu\'on aille voir le vieux four n° 3, tout au bout de la ligne.', { t: 'visit', x: 20 + 8, y: 72 + 19, r: 40 }, { g: 140, xp: 60, it: { plume: 1 } });
  // PNJ
  const N = C.npcs = {};
  const L = (hair, skin, cloth, style, o) => Object.assign({ hair, hair2: hair, skin, cloth, cloth2: cloth, pants: '#4a4a5a', boots: '#3a2a22', acc: '#e8c860', style: style || 'neat' }, o || {});
  const NP = (id, n, look, talk, o) => N[id] = Object.assign({ id, n, look, talk }, o || {});
  // aide : lignes d'une doyenne de région
  const elder = (r, intro, hint, thanks, after) => () => !f('m_' + r) ? [...intro, { f: 'm_' + r }, { j: 'j_' + r }] : !S_().frags.includes(C.regions[r].frag) ? hint : !f('r_' + r) ? [...thanks, { rep: r }] : after;
  const S_ = () => G.S;
  NP('orlane', 'Doyenne Orlane', L('#d8d8e8', '#e8c0a0', '#8a4a9a', 'bun'), () => !f('briefed') ? [] : nf() >= 5 && !f('castle_open') ? ['Vous avez les cinq fragments ! Allez vite au château, la porte vous attend.'] : f('final_done') ? ['Le village n\'a jamais été aussi vivant. Merci, mes enfants.'] : nf() ? ['Déjà ' + nf() + ' fragment' + (nf() > 1 ? 's' : '') + ' ! Le village retrouve des couleurs. Continuez !'] : ['Cinq régions, cinq fragments. Choisissez l\'ordre qui vous plaira.']);
  NP('gaspard', 'Gaspard', L('#5a3a2a', '#e8b898', '#4a8a4a', 'hat', { beard: 1 }), () => ['Bienvenue à la boutique ! Tout ce qu\'il faut pour un aventurier.'], { shop: 'village' });
  NP('brindille', 'Brindille', L('#c8602a', '#f0c8a8', '#c84a4a', 'bun'), () => ['Auberge du Chêne Couché ! Un lit pour vous reposer et sauvegarder ?', ...(nf() >= 3 ? ['Les clients reviennent depuis que les fragments brillent !'] : [])], { inn: 1 });
  NP('lorrin', 'Papy Lorrin', L('#e8e8e8', '#e8c0a0', '#6a6a8a', 'bald', { beard: 1 }), () => f('final_done') ? ['Le Conservateur... il était mon ami, autrefois. Merci de l\'avoir libéré.'] : ['Autrefois, la porte du château s\'ouvrait chaque année pour la fête du Grand Accord...', 'Puis le Conservateur a décidé que ce serait mieux de ne plus rien changer.']);
  NP('fiorella', 'Fiorella', L('#7a3a8a', '#f0c8a8', '#f090c0', 'bun', { size: .8 }), () => nf() >= 2 ? ['La fontaine coule de nouveau ! Je lui ai fait un vœu !'] : ['La fontaine est toute sèche... elle exauce les vœux, d\'habitude !']);
  NP('rhea', 'Capitaine Rhéa', L('#2a2a3a', '#d8a888', '#5a6a9a', 'cap'), () => nf() >= 5 && !f('castle_open') ? ['Les cinq fragments ! Posez-les sur la porte, jeunes héros.'] : ['Ordre de la doyenne : personne n\'entre au château sans les cinq fragments.']);
  NP('moustache', 'Moustache', { kind: 'cat', cloth: '#e0a860' }, () => ['Miaou.']);
  NP('pip', 'Pip', { kind: 'wisp', cloth: '#ffe96a' }, () => G.S.tut >= 8 ? ['La faille est ouverte ! Retournez au village. Bonne chance, héros !'] : ['Je suis Pip ! Suivez les conseils en haut de l\'écran, je reste ici.']);
  NP('maelis', 'Maëlis', L('#4a8a3a', '#d8b898', '#3a7a4a', 'long'), elder('syl', ['Bienvenue, jeunes voyageurs. La forêt se fane : la sève ne monte plus dans les racines.', 'Trois Veilleuses, éparpillées, doivent être éveillées pour ouvrir le sanctuaire du Veilleur des Racines.', 'Lisez l\'inscription près du cristal. L\'Éclat de Sève est derrière ces racines.'],
    ['Les Veilleuses dorment toujours dans la forêt... Relisez l\'inscription près du cristal si besoin.'], ['L\'Éclat de Sève ! Vous avez sauvé notre forêt. Prenez ceci, avec ma gratitude.'], ['La sève coule à nouveau. Les arbres chantent votre nom.']));
  NP('tiso', 'Tiso', L('#8a5a2a', '#e8b898', '#8a6a3a', 'cap', { beard: 1 }), () => ['Les poutres de mon perchoir se font grignoter...'], { q: 'syl_gluants' });
  NP('pimpa', 'Pimpa', L('#ff90d0', '#f0d0b8', '#a060d0', 'bun', { size: .85 }), () => ['Je vends tout ce que les arbres m\'offrent !'], { shop: 'syl', q: 'syl_lucioles' });
  NP('orme', 'Orme', L('#6a6a6a', '#e0b898', '#4a6a8a', 'hat'), () => ['Le lac est calme... trop calme.'], { q: 'syl_lettre', qLines: ['Cette lettre est pour Sombrelune. Il vit derrière des lianes étranges, à l\'ouest. Cherchez ce qui brille un peu trop.'] });
  NP('sombrelune', 'Sombrelune', L('#3a3a5a', '#d0b090', '#5a3a7a', 'hood', { beard: 1 }), () => ['Peu de gens trouvent ma cachette. Le coffre à côté est à vous.'], { qt: 'syl_lettre', qtLines: ['Une lettre d\'Orme ? Il s\'inquiète toujours... Dites-lui que la forêt guérira. Merci !'] });
  NP('yasmina', 'Yasmina', L('#2a1a1a', '#b88860', '#d8883a', 'long'), elder('sol', ['Voyageurs ! Le système d\'irrigation ancestral s\'est arrêté. Le Colosse du Réservoir garde l\'eau et refuse de la rendre.', 'Ouvrez les trois vannes dans le bon ordre : l\'inscription près de moi vous guidera.', 'Alors le sanctuaire s\'ouvrira, et le Prisme des Dunes sera à vous.'],
    ['Les vannes sont dispersées dans le désert. Lisez bien l\'inscription !'], ['Le Prisme des Dunes ! L\'eau revient ! Prenez ce trésor pour vous remercier.'], ['L\'eau court de nouveau dans les canaux. Merci, héros !']));
  NP('tarek', 'Tarek', L('#6a4a2a', '#c89868', '#c84a4a', 'hat', { beard: 1 }), () => ['Épices, amulettes, souvenirs ! Tout se négocie.'], { shop: 'sol', q: 'sol_mirage', qLines: ['On dit qu\'un sage vit dans une oasis cachée, au nord-ouest. Cherchez une paroi fissurée et touchez-la.'] });
  NP('bahir', 'Bahir', L('#3a2a1a', '#b88860', '#8a8a4a', 'cap'), () => ['Les scorpions pullulent depuis la panne des canaux.'], { q: 'sol_scorpions' });
  NP('nahla', 'Nahla', L('#2a2a4a', '#c89868', '#4a9aa8', 'long'), () => ['J\'ai la danse, mais pas les amphores...'], { q: 'sol_amphores' });
  NP('idris', 'Sage Idris', L('#c8c8c8', '#b88860', '#e8e8d8', 'hood', { beard: 1 }), () => ['L\'oasis n\'est un mirage que pour ceux qui ne cherchent pas. Prenez le coffre.'], { qt: 'sol_mirage', qtLines: ['Tarek vous envoie ? Dites-lui que l\'oasis existe bel et bien. Merci d\'être venus.'] });
  NP('ysolde', 'Ysolde', L('#e8e8f8', '#e8c8b0', '#4a6aaa', 'long'), elder('niv', ['Bienvenue au Col, voyageurs. Notre ancienne station de montagne est tombée en panne, et le froid fige tout.', 'Rallumez les trois brasiers de glace dans l\'ordre de l\'inscription. Le palais s\'ouvrira alors.', 'La Sentinelle du Givre y garde le Cristal d\'Aurore.'],
    ['Les brasiers sont éteints. Suivez l\'inscription près de moi.'], ['Le Cristal d\'Aurore ! Les montagnes se réchauffent. Prenez ceci, avec notre reconnaissance.'], ['La station ronronne de nouveau. Merci.']));
  NP('gunnar', 'Gunnar', L('#a8682a', '#e8c0a0', '#5a7aaa', 'cap', { beard: 1 }), () => ['Facteur du Col. Enfin, quand je retrouve mon courrier...'], { q: 'niv_colis' });
  NP('tilda', 'Tilda', L('#e8a8c8', '#f0d0b8', '#8a4a6a', 'bun'), () => ['Bienvenue dans ma boutique de montagne !'], { shop: 'niv' });
  NP('ingrid', 'Ingrid', L('#d8b858', '#e8c0a0', '#6a8a6a', 'long'), () => ['Les loups sont descendus des cimes. Ils ont faim.'], { q: 'niv_loups' });
  NP('olaf', 'Olaf', L('#6a4a2a', '#e8b898', '#aa4a2a', 'cap', { beard: 1 }), () => ['Ce télécabine marchait comme une horloge, avant...'], { q: 'niv_cable' });
  NP('marina', 'Capitaine Marina', L('#2a4a8a', '#d8a888', '#2a8aaa', 'cap'), elder('aq', ['Ohé, matelots ! Les courants ont changé, et le mécanisme du phare ancestral ne répond plus.', 'Réveillez les trois piliers de marée, sur les îles, dans l\'ordre de l\'inscription.', 'Alors le passage vers l\'îlot du Léviathan de Verre s\'ouvrira. Il garde la Perle des Marées.'],
    ['Les piliers sont sur les îles. Prenez le pont et relisez l\'inscription au besoin !'], ['La Perle des Marées ! La mer se calme. Mille mercis, voici un trésor de capitaine.'], ['Les courants chantent de nouveau. Bon vent !']));
  NP('perle', 'Perle', L('#ff9a8a', '#f0c8a8', '#4ab8c8', 'bun'), () => ['La plage est pleine de trésors pour qui sait chercher.'], { q: 'aq_coquillages' });
  NP('nestor', 'Vieux Nestor', L('#cfcfcf', '#d8b090', '#8a7a5a', 'hat', { beard: 1 }), () => ['Poissons, filets, potions... tout pour la mer !'], { shop: 'aq', q: 'aq_crabes' });
  NP('lisa', 'Lisa', L('#aa5a2a', '#f0c8a8', '#e8e8f8', 'long', { size: .9 }), () => ['Mon papa est parti en mer il y a longtemps...'], { q: 'aq_bouteille' });
  NP('vulcana', 'Vulcana', L('#8a2a1a', '#c89070', '#aa3a2a', 'cap'), elder('cen', ['Étrangers ! L\'ancienne installation énergétique est à l\'arrêt, et toute la forge avec elle.', 'Actionnez les trois leviers dans l\'ordre indiqué, et la porte de l\'atelier central s\'ouvrira.', 'Le Titan de la Forge y garde le Cœur de Braise.'],
    ['Les leviers sont dispersés dans les ateliers. Lisez le panneau près de moi.'], ['Le Cœur de Braise ! La forge se rallume ! Prenez ceci, c\'est de la belle ouvrage.'], ['La forge chante. Merci, héros.']));
  NP('rouillard', 'Rouillard', L('#6a6a6a', '#c8a080', '#6a5a4a', 'cap', { beard: 1 }), () => ['Réparations, ferraille, bricoles !'], { shop: 'cen', q: 'cen_pieces' });
  NP('sam', 'Sam le Grincheux', L('#3a3a3a', '#c89878', '#8a8a9a', 'hat'), () => ['Ces automates font un vacarme du diable !'], { q: 'cen_automates' });
  NP('embra', 'Embra', L('#ff7a3a', '#e8b898', '#e8a83a', 'bun', { size: .8 }), () => ['Papa disait que le four n° 3 était le plus beau !'], { q: 'cen_four' });
  C.post = {
    orlane: ['Le village est en fête, mes enfants. Les cinq régions retrouvent leur équilibre grâce à vous.', 'Et le Conservateur veille désormais sur le Grand Accord, sans le figer.'],
    gaspard: ['Les affaires reprennent ! Les voyageurs affluent des cinq régions.'], brindille: ['L\'auberge ne désemplit pas depuis votre victoire !'], lorrin: ['Le Conservateur... mon vieil ami. Merci de l\'avoir libéré.'],
    fiorella: ['La fontaine chante, et je vous ai vu au château ! Vous êtes mes héros !'], rhea: ['La porte du château reste ouverte, désormais. Même les gardes sourient.'],
    maelis: ['Sylvaria resplendit : les Veilleuses dansent chaque soir, grâce à vous.'], yasmina: ['Les canaux de Solméria coulent, et les marchés débordent de couleurs !'], ysolde: ['Nivoria s\'est réchauffée : le télécabine fonctionne tous les jours.'],
    marina: ['Aquéria vous doit une fière chandelle : le phare brille de nouveau !'], vulcana: ['La forge de Cendrelune tourne à plein régime. Revenez nous voir !']
  };
  C.diff = { easy: { n: 'Facile', foe: .75, hp: .8, win: 1.3, xp: 1.4, lv: -1 }, normal: { n: 'Normal', foe: 1, hp: 1, win: 1, xp: 1, lv: 0 }, hard: { n: 'Difficile', foe: 1.25, hp: 1.25, win: .8, xp: .75, lv: 1 } };
  C.signs = { castle: 'Le château d\'Infinite s\'ouvrira devant celui qui portera les cinq fragments : Sève, Dunes, Aurore, Marées et Braise.' };
  C.tutHints = ['Déplacez-vous (flèches / WASD / joystick).', 'Maintenez COURIR (Maj) en marchant.', 'Sautez par-dessus le tronc (Espace / bouton saut).', 'Courez et sautez pour franchir le ruisseau !', 'Lisez le panneau (touche E / bouton A).', 'Ouvrez le coffre de la clairière.', 'Changez de héros (Tab / bouton ⇄).', 'Touchez le Gluant pour lancer un combat.', 'Traversez la faille lumineuse pour rentrer.'];
  C.journal = {
    j_start: 'Au château d\'Infinite, Téo a essayé d\'ouvrir la porte sans les cinq fragments. Une explosion magique nous a projetés dans une clairière inconnue.',
    j_village: 'De retour au village, la Doyenne Orlane nous a parlé du Grand Accord : cinq fragments liés à cinq régions maintenaient l\'équilibre du monde.',
    j_syl: 'Sylvaria : la sève ne monte plus. Maëlis nous a parlé des trois Veilleuses et du Veilleur des Racines.', j_sol: 'Solméria : les canaux sont à sec. Yasmina nous demande de rouvrir les trois vannes avant d\'affronter le Colosse.',
    j_niv: 'Nivoria : la station est en panne. Ysolde nous demande de rallumer trois brasiers de glace.', j_aq: 'Aquéria : les courants ont changé. Marina nous demande d\'éveiller trois piliers de marée.', j_cen: 'Cendrelune : l\'installation énergétique s\'est arrêtée. Vulcana nous guide vers trois leviers.',
    j_vision: 'À chaque fragment, une voix résonne : celle du Conservateur, qui veut figer le monde pour le protéger.', j_castle: 'Les cinq fragments sont réunis : la porte du château s\'est ouverte.', j_end: 'Le Conservateur est libéré. Le Grand Accord est rétabli, et Infinite peut enfin changer.'
  };
  C.objective = function () {
    const S = G.S;
    if (S.map === 'glade') return C.tutHints[Math.min(S.tut, C.tutHints.length - 1)];
    if (!f('briefed')) return 'Parlez à la Doyenne Orlane, à la mairie du village.';
    if (f('final_done')) return 'Le Grand Accord est rétabli. Explorez librement !';
    if (nf() >= 5) return f('castle_open') ? 'Affrontez le Conservateur au cœur du château.' : 'Retournez au château : la porte vous attend.';
    return 'Rapportez les fragments (' + nf() + '/5). Régions restantes : ' + Object.keys(C.regions).filter(r => !S.frags.includes(C.regions[r].frag)).map(r => C.regions[r].n).join(', ') + '.';
  };
  C.regionStep = r => { const S = G.S, R = C.regions[r]; return !f('m_' + r) ? 0 : !f('p_' + r) ? 1 : !f('b_' + r) ? 2 : !S.frags.includes(R.frag) ? 3 : !f('r_' + r) ? 4 : 5; };
  C.reports = { syl: { g: 200, it: { grande: 2 } }, sol: { g: 220, it: { tonic: 2 } }, niv: { g: 240, it: { grande: 2 } }, aq: { g: 260, it: { plume: 2 } }, cen: { g: 300, it: { tonic: 3, plume: 1 } } };
})();
