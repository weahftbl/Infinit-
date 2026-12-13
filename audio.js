/* audio.js — musique et effets 100% synthétisés (Web Audio API) */
(function () {
  let ac = null, master, mus, sfx, tg = null, cur = null, timer = null, step = 0, next = 0, nbuf;
  const A = G.Audio = {};
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  const hash = (a, b) => { let x = (a * 374761393 + b * 668265263) | 0; x = (x ^ (x >>> 13)) * 1274126177 | 0; return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
  A.init = function () {
    if (ac) return;
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.connect(ac.destination);
      mus = ac.createGain(); sfx = ac.createGain(); mus.connect(master); sfx.connect(master);
      nbuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      A.vol();
    } catch (e) { ac = null; }
  };
  A.vol = function () { if (!ac) return; const s = G.Save.settings(); mus.gain.value = s.music * .32; sfx.gain.value = s.sfx * .55; };
  A.resume = function () { if (ac && ac.state === 'suspended') ac.resume(); };
  function tone(f, t, d, type, v, dest, slide) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g); g.connect(dest || sfx); o.start(t); o.stop(t + d + .05);
  }
  function noise(t, d, v, hp, dest) {
    const s = ac.createBufferSource(); s.buffer = nbuf; const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
    const g = ac.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    s.connect(f); f.connect(g); g.connect(dest || sfx); s.start(t); s.stop(t + d + .05);
  }
  const SF = {
    step: (t, k) => { if (k === 'sand') noise(t, .07, .1, 600); else if (k === 'snow') noise(t, .09, .12, 2500); else if (k === 'stone') tone(300, t, .04, 'square', .05); else if (k === 'metal') tone(520, t, .05, 'square', .05); else if (k === 'wood') tone(140, t, .06, 'triangle', .18); else if (k === 'water') noise(t, .14, .2, 900); else noise(t, .05, .12, 1500); },
    dodge: t => { noise(t, .18, .25, 2000); tone(500, t, .15, 'sine', .1, 0, 1200); }, splash: t => noise(t, .25, .25, 700), sync: t => [660, 880, 1320].forEach((f, i) => tone(f, t + i * .06, .2, 'triangle', .18)), jump: t => tone(300, t, .16, 'square', .12, 0, 620), land: t => noise(t, .08, .2, 400),
    select: t => tone(660, t, .06, 'square', .1), confirm: t => { tone(520, t, .08, 'square', .12); tone(780, t + .07, .1, 'square', .12); },
    cancel: t => tone(330, t, .1, 'square', .1, 0, 200), hit: t => { noise(t, .15, .5, 600); tone(160, t, .15, 'sawtooth', .25, 0, 60); },
    crit: t => { noise(t, .25, .6, 400); tone(220, t, .25, 'sawtooth', .3, 0, 50); tone(880, t, .15, 'square', .15); },
    block: t => { tone(900, t, .12, 'triangle', .3); noise(t, .06, .3, 3000); }, heal: t => [523, 659, 784, 1046].forEach((f, i) => tone(f, t + i * .07, .2, 'sine', .2)),
    chest: t => [392, 523, 659, 784].forEach((f, i) => tone(f, t + i * .08, .15, 'square', .12)), magic: t => { tone(400, t, .4, 'sine', .2, 0, 1600); noise(t, .3, .15, 5000); },
    hurt: t => { tone(200, t, .2, 'sawtooth', .25, 0, 80); noise(t, .12, .3, 800); }, door: t => tone(120, t, .3, 'triangle', .3, 0, 60),
    frag: t => [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone(f, t + i * .12, .5, 'triangle', .22)), boom: t => { noise(t, .8, .8, 100); tone(90, t, .7, 'sawtooth', .4, 0, 25); },
    win: t => [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, t + i * .12, .25, 'square', .14)), lose: t => [392, 330, 262, 196].forEach((f, i) => tone(f, t + i * .25, .4, 'triangle', .2)),
    alert: t => { tone(880, t, .08, 'square', .12); tone(1180, t + .08, .1, 'square', .12); }, coin: t => { tone(988, t, .06, 'square', .1); tone(1319, t + .06, .2, 'square', .1); }
  };
  A.sfx = function (n, k) { if (!ac || !SF[n]) return; try { SF[n](ac.currentTime, k); } catch (e) {} };
  // Pistes : bpm, tonique MIDI, mode, progression (degrés), son du lead, batterie
  const MA = [0, 2, 4, 5, 7, 9, 11], MI = [0, 2, 3, 5, 7, 8, 10], PH = [0, 1, 4, 5, 7, 8, 10], LY = [0, 2, 4, 6, 7, 9, 11], PE = [0, 2, 4, 7, 9, 12, 14];
  const TR = {
    title: { bpm: 84, root: 57, mode: MI, prog: [0, 5, 3, 4], lead: 'triangle', seed: 3 },
    village: { bpm: 104, root: 60, mode: MA, prog: [0, 4, 5, 3], lead: 'triangle', seed: 5, drums: 1 },
    sylvaria: { bpm: 78, root: 55, mode: MA, prog: [0, 5, 3, 4], lead: 'sine', seed: 7 },
    solmeria: { bpm: 96, root: 62, mode: PH, prog: [0, 1, 0, 4], lead: 'sawtooth', seed: 9, drums: 1 },
    nivoria: { bpm: 70, root: 64, mode: PE, prog: [0, 3, 5, 2], lead: 'sine', seed: 13 },
    aqueria: { bpm: 88, root: 59, mode: LY, prog: [0, 1, 4, 0], lead: 'triangle', seed: 17 },
    cendrelune: { bpm: 112, root: 52, mode: MI, prog: [0, 0, 5, 6], lead: 'square', seed: 19, drums: 2 },
    glade: { bpm: 90, root: 62, mode: MA, prog: [0, 3, 4, 0], lead: 'triangle', seed: 21 },
    battle: { bpm: 140, root: 57, mode: MI, prog: [0, 5, 6, 4], lead: 'square', seed: 23, drums: 2 },
    boss: { bpm: 150, root: 54, mode: PH, prog: [0, 1, 5, 4], lead: 'sawtooth', seed: 29, drums: 2 },
    final: { bpm: 132, root: 50, mode: MI, prog: [0, 6, 5, 4], lead: 'sawtooth', seed: 31, drums: 2 },
    ending: { bpm: 76, root: 60, mode: MA, prog: [0, 4, 5, 3], lead: 'triangle', seed: 37 }
  };
  const BR = { syl: [55, MA], sol: [62, PH], niv: [64, MI], aq: [59, LY], cen: [52, MI] }; let sd0 = 40;
  for (const r in BR) TR['boss_' + r] = { bpm: 148 + sd0 % 7, root: BR[r][0] - 5, mode: BR[r][1], prog: [0, 1, 5, 4], lead: 'sawtooth', seed: sd0++, drums: 2 };
  TR.castle = { bpm: 92, root: 50, mode: MI, prog: [0, 5, 2, 4], lead: 'sawtooth', seed: 61, drums: 1 }; TR.emotion = { bpm: 64, root: 62, mode: MA, prog: [0, 5, 3, 4], lead: 'sine', seed: 67 };
  // ambiances (vent, mer, forêt, feu, caverne)
  let ambN = null, ambK = null, ambT = null;
  A.amb = function (kind) {
    if (!ac || kind === ambK) return; ambK = kind; if (ambN) { const o = ambN; try { o.g.gain.setTargetAtTime(0, ac.currentTime, .4); } catch (e) {} setTimeout(() => { try { o.s.stop(); o.l.stop(); } catch (e) {} }, 1800); ambN = null; } clearInterval(ambT); if (!kind) return;
    const cfg = { wind: ['bandpass', 500, .2], sea: ['lowpass', 420, .25], fire: ['lowpass', 220, .12], forest: ['bandpass', 3000, .025], cave: ['lowpass', 160, .12] }[kind];
    if (cfg) { const s = ac.createBufferSource(); s.buffer = nbuf; s.loop = true; const f = ac.createBiquadFilter(); f.type = cfg[0]; f.frequency.value = cfg[1]; const g = ac.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(cfg[2], ac.currentTime, 1); const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = .13; lg.gain.value = cfg[1] * .35; l.connect(lg); lg.connect(f.frequency); l.start(); s.connect(f); f.connect(g); g.connect(sfx); s.start(); ambN = { s, g, l }; }
    if (kind === 'forest') ambT = setInterval(() => { if (Math.random() < .5) { const t = ac.currentTime, b = 1800 + Math.random() * 1400; tone(b, t, .08, 'sine', .05); tone(b * 1.25, t + .1, .08, 'sine', .05); } }, 1700);
    if (kind === 'fire') ambT = setInterval(() => noise(ac.currentTime, .05, .12, 3000), 350);
  };
  A.suspend = v => { if (ac) { if (v) ac.suspend(); else ac.resume(); } };
  function nt(T, deg) { const m = T.mode; return T.root + 12 * Math.floor(deg / 7) + m[((deg % 7) + 7) % 7]; }
  function sched() {
    if (!ac || !cur) return; const T = TR[cur], sd = 60 / T.bpm / 2;
    while (next < ac.currentTime + .3) {
      const i = step % 8, bar = Math.floor(step / 8), cd = T.prog[bar % T.prog.length], t = next;
      if (i === 0 || i === 4) tone(mtof(nt(T, cd - 7)), t, sd * 3.5, T.drums ? 'sawtooth' : 'triangle', T.drums ? .16 : .22, tg);
      if (i % 2 === 0) tone(mtof(nt(T, cd + 7 + [0, 2, 4, 2][(i / 2) | 0])), t, sd * 1.6, 'sine', .11, tg);
      const hh = hash(T.seed, (bar % 4) * 8 + i);
      if (i === 0 || hh < .5) { const d = cd + 7 + [0, 1, 2, 4, 3, -1, 2, 5][Math.floor(hash(T.seed + 1, (bar % 4) * 8 + i) * 8)]; tone(mtof(nt(T, d) + 12), t, sd * (hh < .25 ? 2.2 : 1.1), T.lead, .1, tg); }
      if (T.drums) { if (i === 0 || i === 4) { tone(120, t, .12, 'sine', .35, tg, 40); } if (T.drums > 1 && (i === 2 || i === 6)) noise(t, .1, .22, 1800, tg); if (i % 2) noise(t, .03, .07, 7000, tg); }
      next += sd; step++;
    }
  }
  A.play = function (n) {
    if (!ac || n === cur || !TR[n]) { return; }
    if (tg) { const o = tg; o.gain.setTargetAtTime(0, ac.currentTime, .25); setTimeout(() => { try { o.disconnect(); } catch (e) {} }, 1500); }
    tg = ac.createGain(); tg.gain.value = 1; tg.connect(mus); cur = n; step = 0; next = ac.currentTime + .15;
    if (!timer) timer = setInterval(sched, 80);
  };
  A.stop = function () { if (tg) { tg.gain.setTargetAtTime(0, ac.currentTime, .3); } cur = null; };
  A.cur = () => cur;
})();
