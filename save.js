/* save.js — sauvegardes localStorage à emplacements (1-3 + auto), validation des données, réglages */
var G = window.G = {};
(function () {
  const P = 'infinite_slot_', SET = 'infinite_settings_v2';
  const ok = d => d && typeof d === 'object' && d.heroes && d.heroes.nilo && d.heroes.teo && Array.isArray(d.frags) && d.flags && typeof d.map === 'string' && isFinite(d.x) && isFinite(d.y);
  G.Save = {
    slots: ['1', '2', '3'],
    raw(slot) { try { const r = localStorage.getItem(P + slot); return r ? JSON.parse(r) : null; } catch (e) { return null; } },
    read(slot) { const r = G.Save.raw(slot); return r && ok(r.d) ? r.d : null; },
    meta(slot) { const r = G.Save.raw(slot); if (!r) return null; if (!ok(r.d)) return { bad: 1 }; const d = r.d; return { t: r.t, play: d.play || 0, lv: Math.max(d.heroes.nilo.lv, d.heroes.teo.lv), frags: d.frags.length, map: d.map, final: !!d.flags.final_done }; },
    has(slot) { return !!G.Save.meta(slot); },
    any() { return ['1', '2', '3', 'auto'].some(s => { const m = G.Save.meta(s); return m && !m.bad; }); },
    write(slot, S) { try { localStorage.setItem(P + slot, JSON.stringify({ v: 2, t: Date.now(), d: S })); return true; } catch (e) { return false; } },
    clear(slot) { try { localStorage.removeItem(P + slot); } catch (e) {} },
    settings() { let s = {}; try { s = JSON.parse(localStorage.getItem(SET) || '{}') || {}; } catch (e) {} return Object.assign({ music: .6, sfx: .8, diff: 'normal' }, s); },
    saveSettings(s) { try { localStorage.setItem(SET, JSON.stringify(s)); } catch (e) {} }
  };
})();
