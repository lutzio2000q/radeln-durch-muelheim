'use strict';
// Mitfahren in Bus, Straßenbahn, S-Bahn und Zug: an jeder Haltestelle einsteigen, solange der Wagen hält, und an jeder anderen wieder aussteigen. Die Fahrzeuge selbst fahren in verkehr.js nach dem Fahrplan; hier wird nur gewartet, angesagt und ein- und ausgestiegen.
const Mitnahme = (() => {
  let V = null, L = null, teil = 0, wunsch = false, ansage = -1, steckt = 0, dunkel = null, spiel = {}, melde = () => {};
  const n = () => L.M.bei.length, halt = i => { const h = Fahrplan.halte[L.M.ids[Math.min(i, L.M.ids.length - 1)]]; return h ? { n: h[0], x: h[1] / 10, z: h[2] / 10 } : { n: L.M.ziel }; }, kurz = s => s.replace('Mülheim Hauptbahnhof', 'Hauptbahnhof');
  const art = M => M.art === 0 ? M.abruf ? 'Taxibus ' : 'Bus ' : M.art === 1 && M.linie[0] !== 'U' ? 'Straßenbahn ' : '';
  /** Lage eines Wagens: Mitte, Boden, Kurs, Länge, halbe Breite */
  function lage(v, t = 0) {
    if (v.F) return { x: v.mx, y: v.m.position.y, z: v.mz, kurs: v.rumpf, l: v.F.LANG, b: v.F.HALB, boden: v.klein ? .3 : .42, tuer: v.klein ? 0 : .66 };
    let s = v.s; for (let i = 0; i < t; i++) s -= v.teile[i].L; const T = v.teile[t], o = v.linie.weg.ort(Math.max(0, s - T.L / 2)); return { x: T.m.position.x, y: T.m.position.y, z: T.m.position.z, kurs: Math.atan2(o.ux, -o.uz), l: T.L, b: v.teile[0].L === Stadtbahn.L ? Stadtbahn.B : v.tram ? 1.2 : 1.45, boden: v.teile[0].L === Stadtbahn.L ? Stadtbahn.BODEN + .02 : v.tram ? .45 : .95, tuer: v.teile[0].L === Stadtbahn.L ? (t % 2 ? .2 : -.2) : 0 };
  }
  /** Punkt im Wagen: a nach vorn, q nach rechts */
  const an = (o, a, q) => [o.x + Math.sin(o.kurs) * a + Math.cos(o.kurs) * q, o.z - Math.cos(o.kurs) * a + Math.sin(o.kurs) * q], quer = (o, x, z) => (x - o.x) * Math.cos(o.kurs) + (z - o.z) * Math.sin(o.kurs), laengs = (o, x, z) => (x - o.x) * Math.sin(o.kurs) - (z - o.z) * Math.cos(o.kurs);
  const wagen = {
    platz: () => { const o = lage(V, teil), [x, z] = an(o, o.tuer, .1); return [x, o.y + o.boden, z, o.kurs]; }, mitte: () => { const o = lage(V, V.F ? 0 : 0); return [o.x, o.y + .6, o.z, o.kurs]; },
    get blick() { return V.F ? [[12, 6.4], [23, 13]] : V.tram ? [[17, 7.5], [32, 17]] : [[24, 9], [42, 20]]; }, bug: () => { const o = lage(V, 0), [x, z] = an(o, o.l / 2 + .25, 0); return [x, o.y + (V.F ? V.klein ? 1.4 : 2.1 : V.tram ? 2.2 : 2.7), z]; }, neig: 1.2, auge: 1.2, tempo: () => V.v, get steuert() { return Fuehrerstand.an; },
    titel: () => Fuehrerstand.an ? Fuehrerstand.titel : [art(L.M) + L.M.linie, L.steht ? kurz(halt(L.hi).n) : L.hi < n() ? 'Nächster Halt: ' + kurz(halt(L.hi).n) : L.M.ziel]
  };
  const grund = (x, z, y) => { const h = Leben.hoehe(x, z, y); return Math.abs(h - y) < 2.5 ? h : H(x, z); };
  /** Wo man neben der Tür steht: auf der Seite mit dem Haltestellenmast, etwa so weit vom Wagen wie er */
  function draussen(o, i) {
    const h = halt(i); let q = h.x == null ? 0 : quer(o, h.x, h.z); if (Math.abs(q) < o.b || Math.abs(q) > 12) q = o.b + 1.6; let s = Math.sign(q), best = null; const halle = !V.F && Unten.schiene(o.x, o.z), steig = (x, z) => Unten.boden(x, z, o.y + o.boden);
    if (halle) { const da = r => [0, -2, 2].filter(a => steig(...an(o, o.tuer + a, r * (o.b + 1.3)))).length; if (da(-s) > da(s)) s = -s; } // in der Station zählt, auf welcher Seite der Bahnsteig liegt
    for (const a of [0, -2, 2, -4, 4]) for (const w of [klemme(Math.abs(q) - .5, o.b + 1, o.b + 3.4), o.b + 1.3, o.b + 2.2, o.b + 3.2]) { const [x, z] = an(o, o.tuer + a, s * w), u = untergrund(x, z); const p = (halle ? steig(x, z) ? 0 : 50 : u === 'haus' || u === 'wasser' ? 50 : u === 'strasse' && V.F ? 1.5 : 0) + Math.abs(a) * .4 + Math.abs(w - Math.abs(q) + .5) * .3; if (!best || p < best[0]) best = [p, a, w]; }
    const [, a, w] = best, tuer = an(o, o.tuer, s * (o.b + .35)), ziel = an(o, o.tuer + a, s * w); return [tuer, ziel].map(([x, z]) => [x, grund(x, z, o.y), z]);
  }
  const klemme = (v, a, b) => Math.min(b, Math.max(a, v));
  function einsteigen(v, t, R) { V = v; L = v.linie; teil = t; L.mit = L.gast = true; L.ab = L.hi; wunsch = false; ansage = -1; steckt = 0; const o = lage(v, t), s = Math.sign(quer(o, R.x, R.z)) || 1, [x, z] = an(o, o.tuer, s * (o.b + .5)); Fahrgast.ein(wagen, [[x, grund(x, z, R.y), z]], R); melde(art(L.M) + L.M.linie + ' nach ' + L.M.ziel); }
  // ---------- Vom Menü aus mit der U18: vom Rhein-Ruhr-Zentrum bis zum Hauptbahnhof, alle neun Haltestellen
  let holt = null;
  const linie = () => Fahrplan.muster.filter(M => M.linie === 'U18' && !/Essen/.test(M.ziel));
  function bahnsteig() { const M = linie()[0]; if (!M) return null; const [x, z, ux, uz] = Fahrplan.punktBei(M, M.bei[0]); return [x + uz * 3.5, z - ux * 3.5, Math.atan2(ux, -uz), 81.2]; } // Mitte des Bahnsteigs zwischen den Gleisen
  function abholen(R) {
    holt = { t: 0, x: R.x, z: R.z }; if (!Verkehr.linien.some(v => !v.F && v.linie.M.linie === 'U18' && v.linie.hi === 0 && !/Essen/.test(v.linie.M.ziel))) rufen(linie()[0], 0, 75); else melde('Gleich kommt die U 18');
  }
  function rufen(M, i, nah) { melde(Verkehr.rufen(M, i, nah) ? 'Die U 18 kommt gleich' : 'Das Gleis ist gerade belegt, gleich geht es'); }
  let steigTakt = 0, steig = null, rufTakt = 0, wahl = null, ruf = null; const gerufen = new Map();
  /** Der Zug hält: von selbst einsteigen */
  function zusteigen(dt, R) {
    holt.t += dt; if (holt.t > 120 || Math.hypot(R.x - holt.x, R.z - holt.z) > 25) { holt = null; return false; }
    for (const v of Verkehr.linien) if (!v.F && v.linie.M.linie === 'U18' && v.linie.steht && v.linie.hi === 0 && !/Essen/.test(v.linie.M.ziel)) { const d = v.teile.map((_, t) => { const o = lage(v, t); return Math.hypot(o.x - R.x, o.z - R.z); }), t = d.indexOf(Math.min(...d)); if (d[t] > 40) continue; holt = null; einsteigen(v, t, R); return true; }
    return false;
  }
  function weg() { Fuehrerstand.ab(); if (L) L.mit = L.gast = false; V = L = null; nacht(false); knopf(); }
  // ---------- Selbst fahren: zweiter Knopf neben dem zum Aussteigen
  let text = '', tun = null; const uebernehmen = () => { if (tun) tun(); };
  function knopf(t = '', f = null) { tun = f; if (t === text) return; text = t; const b = document.getElementById('b-fahren'); b.hidden = !t; b.firstElementChild.textContent = t; }
  /** An der Endstation: derselbe Zug fährt in die andere Richtung zurück */
  function wenden() {
    const hier = kurz(halt(L.hi).n), passt = m => m.linie === L.M.linie && m.nr !== L.M.nr && m.ids.length > 2 && kurz(Fahrplan.halte[m.ids[0]][0]) === hier, M = Fahrplan.muster.filter(passt).sort((a, b) => b.ids.length - a.ids.length)[0], v = Verkehr.zuege.find(Z => passt(Z.linie.M) && Z.linie.steht && !Z.linie.hi && !Z.linie.mit) || M && Verkehr.rufen(M, 0, 1); /* steht dort schon ein Zug bereit, nimmt man den */ if (!v) { melde('Das Gegengleis ist gerade belegt, gleich geht es'); return; }
    L.mit = L.gast = false; V = v; L = v.linie; teil = 0; L.mit = true; L.ab = L.hi; v.v = 0; ansage = -1; Fuehrerstand.nehmen(v); melde('Zurück nach ' + kurz(L.M.ziel));
  }
  function aussteigen() {
    if (!V || !Fahrgast.sitzt) return; const o = lage(V, teil), tief = (V.F ? V.tief ? 20 : 0 : V.tief) || 0; if (tief > 8 && !Unten.schiene(o.x, o.z)) { const h = halt(L.hi); weg(); spiel.reisen(h.x ?? o.x, h.z ?? o.z, null); return; } // unter der Erde ohne gebaute Station: oben an der Haltestelle weiter
    L.gast = true; const p = draussen(o, L.hi), l = L; Fahrgast.aus(p, o.kurs, () => { l.gast = l.mit = false; if (L === l) weg(); });
  }
  /** Auf freier Strecke oder an der Stadtgrenze: am nächsten Weg neben den Gleisen weiter */
  function absetzen() { if (!V || !Fahrgast.sitzt) return; const o = lage(V, teil), w = naechsterWeg(o.x, o.z, w => w.k > AUTOBAHN && w.k < BAHN && w.k !== TREPPE, 900); if (!w) return; weg(); Fahrgast.abbrechen(); spiel.reisen(w.x, w.z, null); }
  // ---------- Im Tunnel: Blick des Fahrers auf Röhre, Lampen, Schienen und Bahnsteige, als einfaches Bild über dem Spiel
  let da = 0, malt = 0;
  function nacht(an) {
    if (!dunkel) { if (!an) return; dunkel = document.createElement('canvas'); dunkel.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity 1s;pointer-events:none;z-index:-1'; document.getElementById('hud').prepend(dunkel); }
    if (an !== da) { da = an; dunkel.style.opacity = an ? 1 : 0; malt = an ? 1e9 : 1.2; }
  }
  function tunnel(dt) {
    if (!dunkel || malt <= 0) return; malt -= dt; const b = Math.min(960, innerWidth), h = Math.round(b * innerHeight / innerWidth); if (dunkel.width !== b || dunkel.height !== h) { dunkel.width = b; dunkel.height = h; }
    const g = dunkel.getContext('2d'), s = V ? V.F ? V.sIst || 0 : V.s : 0, mx = b / 2, my = h * .47, f = h * .62, B = 2.5, O = 2.4, U = -2.1; // halbe Breite, Decke und Boden von den Augen aus
    const p = (x, y, z) => [mx + x / z * f, my - y / z * f], viereck = (farbe, ...e) => { g.fillStyle = farbe; g.beginPath(); e.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...p(...q))); g.fill(); }, NAH = .9, WEIT = 90, licht = z => Math.max(0, 1 - z / 70);
    g.fillStyle = '#050607'; g.fillRect(0, 0, b, h); const stufen = []; for (let z = WEIT; z > NAH; z *= .84) stufen.push(z); stufen.push(NAH); // von hinten nach vorn
    const halte = V ? L.M.bei.map((q, i) => [q - s - 14, q - s + 26, i]).filter(q => q[1] > NAH && q[0] < WEIT) : [], steig = z => halte.some(q => z > q[0] && z < q[1]);
    for (let i = 0; i + 1 < stufen.length; i++) {
      const a = stufen[i], c = stufen[i + 1], l = licht((a + c) / 2), S = steig((a + c) / 2), t = (r, gr, bl) => `rgb(${r * l | 0},${gr * l | 0},${bl * l | 0})`, R = S ? B + 3.2 : B;
      viereck(t(58, 62, 64), [-B, U, a], [-B, O, a], [-B, O, c], [-B, U, c]); viereck(t(40, 43, 45), [-B, O, a], [R, O, a], [R, O, c], [-B, O, c]); viereck(t(46, 42, 38), [-B, U, a], [B, U, a], [B, U, c], [-B, U, c]);
      if (S) { viereck(t(206, 204, 196), [R, U + 1, a], [R, O, a], [R, O, c], [R, U + 1, c]); viereck(t(150, 148, 142), [B - .5, U + 1, a], [R, U + 1, a], [R, U + 1, c], [B - .5, U + 1, c]); viereck(t(90, 90, 88), [B - .5, U, a], [B - .5, U + 1, a], [B - .5, U + 1, c], [B - .5, U, c]); viereck(t(235, 235, 225), [B - .5, U + 1.01, a], [B - .3, U + 1.01, a], [B - .3, U + 1.01, c], [B - .5, U + 1.01, c]); }
      else viereck(t(64, 68, 70), [B, U, a], [B, O, a], [B, O, c], [B, U, c]);
      for (const x of [-.72, .72]) viereck(t(150, 154, 158), [x - .05, U + .03, a], [x + .05, U + .03, a], [x + .05, U + .03, c], [x - .05, U + .03, c]);
    }
    for (let z = 84 - s % 6; z > NAH; z -= 6) { const l = licht(z); viereck(`rgba(22,24,25,${l})`, [-B, O, z], [-B, O - .12, z], [B, O - .12, z], [B, O, z]); } // Fugen
    for (let z = 84 - s % 1.2; z > 1.4; z -= 1.2) if (z < 26) viereck(`rgba(92,84,74,${licht(z) * .8})`, [-1.2, U + .01, z], [1.2, U + .01, z], [1.2, U + .01, z - .3], [-1.2, U + .01, z - .3]); // Schwellen
    for (let z = 96 - s % 12; z > NAH; z -= 12) for (const x of [-B + .1, B - .1]) { if (x > 0 && steig(z)) continue; const [X, Y] = p(x, 1.2, z), r = f * .16 / z, G = g.createRadialGradient(X, Y, 0, X, Y, r * 9); G.addColorStop(0, 'rgba(255,236,190,.75)'); G.addColorStop(1, 'rgba(255,220,160,0)'); g.fillStyle = G; g.fillRect(X - r * 9, Y - r * 9, r * 18, r * 18); g.fillStyle = '#fff4d8'; g.fillRect(X - r * .5, Y - r * 1.4, r, r * 2.8); }
    for (const [u, o, i] of halte) { for (let z = o; z > Math.max(NAH, u); z -= 5) viereck('rgba(255,250,232,.95)', [B + .6, O - .05, z], [B + 2.2, O - .05, z], [B + 2.2, O - .05, z - 3], [B + .6, O - .05, z - 3].map((v, k) => k === 2 ? Math.max(NAH, v) : v)); const z = Math.max(4.6, o - 14); if (z > 45) continue; const [X, Y] = p(B - .3, 1.75, z), [X2, Y2] = p(B + 2.9, 1.15, z), w = X2 - X, k = Y2 - Y; g.fillStyle = '#0d3b86'; g.fillRect(X, Y, w, k); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.font = `700 ${k * .52}px Overpass,sans-serif`; g.fillText(kurz(halt(i).n), X + w / 2, Y + k * .54, w * .9); }
  }

  function mitfahrt(dt, zeit, faehrt) {
    if (Fahrgast.dabei !== wagen) return weg(); if (!Fahrgast.sitzt) return; if (L.gast) L.gast = false; const rand = Fahrplan.rand(L.M), letzter = L.hi >= n() - 1 && !rand, h = L.hi >= n() ? 'Stadtgrenze' : kurz(halt(L.hi).n); nacht((V.F ? V.tief ? 20 : 0 : V.tief) > 12); tunnel(dt);
    if (Fuehrerstand.an) {
      Fuehrerstand.bild(dt, zeit, faehrt, V.tief > 2 || !!Unten.schiene(V.x, V.z)); if (L.steht) { steckt = 0; Tun.biete('Aussteigen · ' + h, aussteigen); } else { steckt = V.v < .1 ? steckt + dt : 0; if (steckt > 40) Tun.biete('Hier aussteigen', aussteigen); }
      if (L.steht && L.hi >= n() - 1) knopf('Zurückfahren', wenden); else knopf('Fahrer übernimmt', () => { Fuehrerstand.ab(); melde('Der Fahrer übernimmt wieder'); }); return;
    }
    if (Fuehrerstand.darf(V) && L.hi < n()) knopf('Selbst fahren', () => Fuehrerstand.nehmen(V)); else knopf();
    if (L.hi >= n() && !rand) { aussteigen(); return; } // hinter dem letzten Halt auf der Karte
    if (!L.steht && ansage !== L.hi) { ansage = L.hi; melde((letzter ? L.M.weiter ? 'Letzter Halt auf der Karte: ' : 'Endstation: ' : 'Nächster Halt: ') + h); if (Klang.gong) Klang.gong(); }
    if (L.hi >= n()) { if (V.s > L.M.lang - 40 || spiel.vonGrenze(lage(V).x, lage(V).z) > 30) absetzen(); else Tun.biete('Hier aussteigen', absetzen); return; } // Zug auf dem Weg aus der Stadt hinaus
    if (L.steht) { steckt = 0; if (wunsch || letzter) aussteigen(); else Tun.biete('Aussteigen · ' + h, aussteigen); return; }
    steckt = V.v < .3 ? steckt + dt : 0; if (steckt > 25) Tun.biete('Hier aussteigen', aussteigen); else Tun.biete(wunsch ? 'Hält: ' + h : 'Halten · ' + h, () => { wunsch = !wunsch; if (wunsch) { melde('Wagen hält: ' + h); if (Klang.gong) Klang.gong(); } });
  }
  function bild(dt, R, zeit, faehrt) {
    if (V) return mitfahrt(dt, zeit, faehrt); if (holt && faehrt && !Fahrgast.dabei && zusteigen(dt, R)) return; tunnel(dt); if (!faehrt || Fahrgast.dabei || Aufzug.fahrt || !Fahrplan.da || Math.abs(R.v) > 5) return; let best = null;
    for (const v of Verkehr.linien) {
      const l = v.linie; if (!l.steht || l.hi >= l.M.bei.length - (Fahrplan.rand(l.M) ? 0 : 1) || v.tief > 2) continue; const zahl = v.F ? 1 : v.teile.length, nah = Fahrplan.mast && Fahrplan.mast.includes(l.M.ids[l.hi]) ? 20 : 6.5; // am richtigen Mast reicht es, dass der Wagen in der Nähe hält
      for (let t = 0; t < zahl; t++) { const o = lage(v, t), q = quer(o, R.x, R.z), a = laengs(o, R.x, R.z), d = Math.hypot(Math.max(0, Math.abs(q) - o.b), Math.max(0, Math.abs(a) - o.l / 2) * (l.M.art === 2 ? .4 : 1)); /* am Zug zählt ein Stück vor und hinter ihm noch mit */ if (d < nah && Math.abs(R.y - o.y) < 2.6 && (!best || d < best[0])) best = [d, v, t]; }
    }
    if (best) { const [d, v, t] = best, M = v.linie.M; v.linie.lockt = .6; Tun.biete(`Einsteigen · ${M.linie} ${kurz(M.ziel).replace(' Bahnhof', '')}`, () => einsteigen(v, t, R), 1 + d * .1); return; }
    if ((steigTakt -= dt) < 0) { steigTakt = .4; steig = Verkehr.steig(R); } if (steig) { if (!steig.da) { const { M, i } = steig; Tun.biete('U 18 rufen · ' + (/Essen/.test(M.ziel) ? 'Essen' : 'Hauptbahnhof'), () => { rufen(M, i); steigTakt = 0; }, 5); } return; }
    if (ruf && (ruf.t += dt) < 150 && Verkehr.linien.includes(ruf.v) && ruf.v.linie.hi <= ruf.i && !ruf.v.linie.steht) return; if (ruf) { ruf = null; rufTakt = 0; } // erst ankommen lassen
    if ((rufTakt -= dt) < 0) { rufTakt = .8; const l = Fahrplan.rufbar(R).filter(a => !Verkehr.kommt(a.M, a.i)), oft = a => gerufen.get(a.k) || 0; wahl = l.reduce((b, a) => !b || oft(a) < oft(b) ? a : b, null); } // wer schon da war, kommt nach den anderen wieder an die Reihe
    if (wahl) { const { M, i, k, a, gleis } = wahl; Tun.biete(`${M.linie} rufen · ${kurz(M.ziel).replace(' Bahnhof', '')}`, () => { const v = Verkehr.herbei(M, i, a), n = art(M) + M.linie; gerufen.set(k, (gerufen.get(k) || 0) + 1); wahl = null; if (v) ruf = { v, i, t: 0 }; melde(v ? `${n} nach ${kurz(M.ziel)} kommt gleich${gleis ? ' auf Gleis ' + gleis : ''}` : 'Hier ist gerade kein Platz, gleich geht es'); }, 6); }
  }
  return { bild, knopf, aussteigen, bahnsteig, /** für Prüfungen: sofort in diesen Zug */ probe: v => einsteigen(v, 0, spiel.R || window.spiel.R), abholen, uebernehmen, melder: s => { spiel = s; melde = s.melde; Fuehrerstand.melder(s); }, get wagen() { return V; } };
})();
