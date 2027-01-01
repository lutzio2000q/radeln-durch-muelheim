'use strict';
// Trecker zum Selberfahren: An elf Feldern steht einer am Rand bereit. Auf der Straße rollt er, auf Stoppeln und offenem Boden lässt sich der Grubber absenken; der Boden dahinter wird dunkel (felder.js).
// Das Modell benutzt auch der Trecker, der in felder.js allein seine Bahnen fährt. Vorn ist -z, der Nullpunkt liegt 50 cm vor der Hinterachse.
const Trecker = (() => {
  const PI = Math.PI, klemm = (v, a, b) => Math.min(b, Math.max(a, v)), dreh = a => Math.atan2(Math.sin(a), Math.cos(a)), RADSTAND = 2.45, HINTEN = .86, VORN = .6, BREITE = 5.6;
  // x, z, Blickrichtung in Grad, Frucht und Sorte des Felds daneben (werkzeuge/felder/5_stellplatz.py): Zu jeder Jahreszeit ist eines davon frei für den Grubber
  const PLAETZE = [[-1234.4, 4372.9, 58, 4, 0], [-2006.2, 7681.3, 338, 2, 0], [230.8, 2126.8, 253, 6, 1], [-1225, 6984.3, 125, 1, 0], [828.6, 972.4, 174, 1, 2], [-1252.5, 3960.4, 256, 6, 1], [-984.2, 3794, 309, 1, 1], [-457.5, -2499.5, 349, 2, 0], [-2847.3, -3506.3, 218, 4, 0], [-693.8, 1924.9, 105, 1, 3], [-7314.5, -1920.8, 346, 4, 3]].map(([x, z, k, art, sorte]) => ({ x, z, kurs: k * PI / 180, art, sorte }));
  // Andere Landfahrzeuge (Schlitten, Rikscha, Kutsche) melden sich mit art() an und laufen über dieselben Stellen im Spiel; fahr: das gerade benutzte, null beim Trecker.
  // Felder: von, bis (Kode für Mitfahrende), name, dem, innen, titel, knopf, kam { nah, fern, hoch, hochFern, vorn, auge, tief }, rad [x, y, z, Kurs], ab(R), aus(), schritt(…), bild(dt, R, faehrt), zeigen(j), kode(R), freund(a, dt, Stand), weg(a), blockt(x, z)
  const ARTEN = []; let fahr = null;
  let S = null, an = false, M = null, steht = null, unten = 0, senkt = false, ha = 0, gefahren = 0, letzte = null, feld = null, suche = 0, warnung = 0, ruettel = 0;

  // ---------- Modell
  const reifen = (r, b) => { const t = [[rohr, '#17181a', [0, 0, 0], [r * .95, b * .86, r * .95], [.9, 0, 0], [0, 0, PI / 2]], [rohr, '#b9b4a6', [0, 0, 0], [r * .56, b * .9, r * .56], LACK, [0, 0, PI / 2]], [rohr, '#5a564c', [0, 0, 0], [r * .2, b * .98, r * .2], MET, [0, 0, PI / 2]]]; for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2, s = i % 2 ? 1 : -1; t.push([kiste, '#1d1e20', [s * b * .23, Math.cos(a) * r * .95, Math.sin(a) * r * .95], [b * .54, r * .1, r * .09], [.9, 0, 0], [a, 0, 0]]); } return t; };
  let glasMat = null;
  /** Ein Trecker mit Grubber und Spritze; hemd: Farbe des Fahrers */
  function bauen(hemd = '#3b4a63') {
    const ROT = '#9c2a1f', GRAU = '#34383a', BLAU = '#2c5f86', g = new THREE.Group(), netz = (t, wo = g) => { const m = new THREE.Mesh(form(t), dingMat); m.castShadow = m.receiveShadow = true; wo.add(m); return m; }, spiegeln = f => [-1, 1].flatMap(f);
    netz([[kiste, GRAU, [0, .92, -.75], [.62, .5, 3.1], MET], [kiste, ROT, [0, 1.42, -1.62], [.80, .56, 1.75], LACK], [kiste, ROT, [0, 1.72, -1.5], [.66, .1, 1.5], LACK], [kiste, '#17191a', [0, 1.32, -2.51], [.66, .62, .04], PLA], [kiste, GRAU, [0, .7, -2.75], [.75, .42, .42], PLA], [kiste, GRAU, [0, VORN, -1.95], [1.5, .16, .16], MET], [kiste, GRAU, [0, .75, .95], [.7, .12, .7], MET], [rohr, '#26292b', [.48, 2.05, -.95], [.05, 1.35, .05], MET],
      [kiste, GRAU, [0, 1.36, .1], [1.26, .34, 1.4], PLA], [kiste, '#e8e6df', [0, 2.77, .04], [1.5, .14, 1.66], LACK], [kiste, '#ff9a1a', [.55, 2.9, .6], [.12, .14, .12], [.3, 0, .8]], [kiste, '#202426', [0, 1.66, -.5], [.5, .26, .16], PLA], [rohr, '#17191a', [0, 1.88, -.36], [.21, .03, .21], PLA, [.75, 0, 0]], [kiste, '#202426', [0, 1.6, .3], [.5, .14, .5], PLA], [kiste, '#202426', [0, 1.9, .54], [.48, .56, .1], PLA],
      ...spiegeln(s => [[kiste, '#fff3cf', [s * .24, 1.5, -2.53], [.15, .1, .03], [.2, 0, 1.2]], [kiste, '#17191a', [s * .405, 1.38, -1.6], [.012, .26, 1.1], PLA], [kiste, ROT, [s * .93, 1.76, .5], [.5, .06, 1.35], LACK], [kiste, ROT, [s * .93, 1.59, -.2], [.5, .34, .06], LACK, [-.45, 0, 0]], [kiste, GRAU, [s * .62, .62, -.5], [.24, .36, .55], PLA], ...[-.6, .66].map(z => [kiste, '#202426', [s * .64, 2.12, z], [.06, 1.2, .07], PLA]), [kiste, '#d8301c', [s * .95, 1.6, 1.2], [.2, .1, .03], [.3, 0, .5]], [kiste, '#202426', [s * 1.0, 2.35, -.72], [.26, .3, .04], PLA], [kiste, '#202426', [s * .8, 2.5, -.68], [.32, .03, .03], PLA]])]);
    glasMat ||= pbr({ color: '#1a2a30', roughness: .05, transparent: true, opacity: .34, depthWrite: false }, null, 'scheibe'); const glas = new THREE.Group(); for (const [b, h, t, x, z] of [[1.24, 1.02, .012, 0, -.62], [1.24, 1.02, .012, 0, .68], [.012, 1.02, 1.2, .65, .03], [.012, 1.02, 1.2, -.65, .03]]) { const m = new THREE.Mesh(kiste, glasMat); m.scale.set(b, h, t); m.position.set(x, 2.17, z); m.renderOrder = 2; glas.add(m); } g.add(glas);
    const fahrer = netz([[kugelF, hemd, [0, 2.0, .32], [.24, .33, .16], [.85, 0, 0]], [kugelF, '#c99b7c', [0, 2.46, .28], [.115, .145, .125], [.7, 0, 0]], [kugelF, '#26303c', [0, 2.52, .29], [.125, .1, .135], [.85, 0, 0]], [kiste, '#26303c', [0, 2.5, .13], [.2, .03, .14], [.85, 0, 0]], ...spiegeln(s => [[rohr, hemd, [s * .24, 2.0, .06], [.055, .5, .055], [.85, 0, 0], [1.25, 0, s * .15]], [rohr, '#33415a', [s * .13, 1.7, .05], [.08, .5, .08], [.85, 0, 0], [PI / 2, 0, 0]]])]);
    const hinten = netz(spiegeln(s => reifen(HINTEN, .52).map(e => [e[0], e[1], [e[2][0] + s * .93, e[2][1], e[2][2]], ...e.slice(3)]))); hinten.position.set(0, HINTEN, .5); const vorn = [-1, 1].map(s => { const h = new THREE.Group(); h.position.set(s * .86, VORN, -1.95); g.add(h); return [h, netz(reifen(VORN, .42), h)]; });
    // Grubber: Mitte und zwei Flügel, die für die Straße hochklappen
    const grubber = new THREE.Group(), zinken = (x0, x1, n) => [1.75, 2.35, 2.95].flatMap((z, k) => [[kiste, BLAU, [(x0 + x1) / 2, .78, z], [x1 - x0, .12, .12], LACK], ...Array.from({ length: n }, (_, i) => [kiste, '#4c4f50', [x0 + (i + .3 + k * .2) * (x1 - x0) / n, .40, z + .08], [.06, .76, .09], MET, [.25, 0, 0]])]).concat([[rohr, '#55524a', [(x0 + x1) / 2, .27, 3.55], [.27, x1 - x0 - .04, .27], MET, [0, 0, PI / 2]]]);
    netz([...zinken(-1.35, 1.35, 4), ...[-.9, .9].map(x => [kiste, BLAU, [x, .8, 2.3], [.12, .12, 1.7], LACK]), ...[-.9, .9].map(x => [kiste, BLAU, [x, .55, 3.3], [.08, .1, .8], LACK, [.5, 0, 0]]), [kiste, GRAU, [0, .85, 1.35], [.5, .1, .7], MET]], grubber); const fluegel = [-1, 1].map(s => { const h = new THREE.Group(); h.position.set(s * 1.38, .78, 0); const m = netz([...zinken(0, 1.4, 2).map(e => [e[0], e[1], [s * e[2][0], e[2][1] - .78, e[2][2]], ...e.slice(3)]), [kiste, BLAU, [s * .9, 0, 2.3], [.1, .1, 1.5], LACK], [kiste, BLAU, [s * .7, -.24, 3.27], [.08, .1, .85], LACK, [.6, 0, 0]]], h); grubber.add(h); return h; }); g.add(grubber);
    const spritze = netz([[kiste, '#e3e0d2', [0, 1.35, 1.75], [1.9, 1.25, .95], LACK], [kiste, BLAU, [0, .68, 1.75], [2.0, .16, 1.05], LACK], [kiste, '#8d9193', [0, 1.25, 2.32], [.9, 1.5, .1], MET], ...spiegeln(s => [[kiste, BLAU, [s * 5.7, 1.22, 2.5], [9.6, .07, .07], LACK], [kiste, BLAU, [s * 5.7, 1.5, 2.5], [9.6, .05, .05], LACK, [0, 0, -s * .03]], [kiste, BLAU, [s * .6, 1.36, 2.45], [.9, .4, .06], LACK], ...[1.6, 3.4, 5.2, 7, 8.8, 10.3].map(x => [kiste, BLAU, [s * x, 1.35, 2.5], [.04, .3, .04], LACK]), [kiste, '#d8301c', [s * 10.5, 1.3, 2.5], [.05, .3, .1], LACK]])]); szene.add(g);
    /** Räder nach gefahrenem Weg, Vorderräder nach dem Einschlag, tief: 0 Gerät angehoben, 1 in der Erde */
    function stellen(weg, winkel, tief, art = 'grubber') { hinten.rotation.x = -weg / HINTEN % (PI * 2); for (const [h, r] of vorn) { h.rotation.y = -winkel; r.rotation.x = -weg / VORN % (PI * 2); } grubber.visible = art === 'grubber'; spritze.visible = art === 'spritze'; grubber.position.y = .52 * (1 - tief) - .06 * tief; fluegel.forEach((h, i) => { h.rotation.z = (i ? 1 : -1) * 1.5 * (1 - Math.min(1, tief * 1.6)); }); }
    stellen(0, 0, 0); return { g, stellen, glas, fahrer, abbauen: () => { szene.remove(g); g.traverse(o => { if (o.geometry && o.geometry !== kiste) o.geometry.dispose(); }); } };
  }
  /** Hinterachse auf (x, y, z); Nicken und Neigen wie beim Rad */
  const setzen = (B, x, y, z, kurs, nick, neig) => { B.g.position.set(x + Math.sin(kurs) * .5, y, z - Math.cos(kurs) * .5); B.g.rotation.set(nick, -kurs, neig, 'YXZ'); };
  const hang = (x, z, k) => { const s = Math.sin(k), c = -Math.cos(k), h = (l, q) => H(x + s * l - c * q, z + c * l + s * q); return [Math.atan2(h(RADSTAND, 0) - h(0, 0), RADSTAND), Math.atan2(h(0, -.93) - h(0, .93), 1.86)]; };

  // ---------- Ein- und Aussteigen
  const tretknopf = t => { document.getElementById('gas').textContent = t; }, rechts = (p, q) => [p.x + Math.cos(p.kurs) * q, p.z + Math.sin(p.kurs) * q];
  /** Stelle neben dem Trecker, an der ein Rad stehen kann */
  function daneben(p) { for (const q of [-2.3, 2.3, -3.2, 3.2]) { const [x, z] = rechts(p, q); if (S.frei(x, z) && !imTrecker(p, x, z, .3)) return [x, z]; } return rechts(p, -2.3); }
  function einsteigen(p, R) { if (an || Kanu.wechselt) return; Kanu.blende(() => { S.stellen(p.x, p.z, p.kurs); an = true; steht = null; unten = 0; senkt = false; ha = gefahren = 0; letzte = null; tretknopf('Gas'); M ||= bauen(); S.melde(Felder.offen(p.art, p.sorte) || !p.art ? 'Fahr aufs Feld und senke dort den Grubber' : 'Auf den Feldern wächst gerade überall etwas, der Grubber hat Pause'); }); }
  function aussteigen(R) { if (Kanu.wechselt) return; Kanu.blende(() => { const p = { x: R.x, z: R.z, kurs: R.kurs, y: R.y }, l = ha; an = false; tretknopf('Treten'); const [x, z] = daneben(p); S.stellen(x, z, p.kurs); steht = p; S.melde(l > .01 ? `Feierabend: ${zahl(l)} Hektar gegrubbert` : 'Wieder auf dem Rad'); }); }
  /** Springen oder Zurücksetzen: Trecker bleibt nicht stehen, Rad wieder da */
  function ausleihen(R, [x, z, kurs], satz, f) { if (an || Kanu.an || Kanu.wechselt) return; Kanu.blende(() => { S.stellen(x, z, kurs); an = true; fahr = f; steht = null; tretknopf(f.knopf || 'Gas'); f.ab(R); S.melde(satz); }); }
  function absteigen([x, z, kurs], satz) { if (Kanu.wechselt) return; Kanu.blende(() => { S.stellen(x, z, kurs); S.melde(satz); }); }
  function abbrechen() { if (!an) return; an = false; if (fahr) { const f = fahr; fahr = null; f.aus(); } steht = null; tretknopf('Treten'); Klang.trecker(1, 0); }
  const imTrecker = (p, x, z, r) => { const dx = x - p.x, dz = z - p.z, l = dx * Math.sin(p.kurs) - dz * Math.cos(p.kurs), q = Math.abs(dx * Math.cos(p.kurs) + dz * Math.sin(p.kurs)); return l > -3.5 - r && l < 3.4 + r && q < 1.3 + r; }, zahl = v => v.toFixed(2).replace('.', ',');

  // ---------- Fahren
  const PUNKTE = [[3.2, 0], [3.1, .8], [3.1, -.8], [1.1, 1.15], [1.1, -1.15], [-.9, 1.2], [-.9, -1.2], [-3.3, 1.2], [-3.3, -1.2]], stoesst = (x, z, k) => { const s = Math.sin(k), c = -Math.cos(k); let n = 0; for (const [l, q] of PUNKTE) if (!S.frei(x + s * l - c * q, z + c * l + s * q)) n++; return n; };
  /** Statt des Fahrens mit dem Rad; true, solange man im Trecker sitzt */
  function schritt(dt, R, lenk, gas, kraft, brems, rueck) {
    if (!an) return false; if (Kanu.wechselt) { R.v *= 1 - Math.min(1, dt * 3); return true; } if (fahr) { fahr.schritt(dt, R, lenk, gas, kraft, brems, rueck); return true; }
    const v = R.v, w = Math.abs(v), fest = R.deck || untergrund(R.x, R.z) === 'strasse', max = senkt ? kraft ? 4.2 : 3.3 : fest ? kraft ? 13.9 : 10.6 : kraft ? 7.5 : 5; let a = 0; R.lenk += (lenk - R.lenk) * Math.min(1, dt * 3);
    if (gas) a += v < 0 ? 3.5 : klemm(1.9 * (1.03 - (v / max) ** 2), -2.4, 1.9); if (brems) { if (v > .15) a -= 4.4; else if (rueck) a -= v > -2.6 ? 1.4 : 0; } if (!gas && !(rueck && v <= .15)) a -= Math.sign(v) * (.8 + .07 * w + (senkt ? 1.5 : 0)); a -= 9.81 * Math.sin(R.nick) * (gas ? .12 : w > .3 ? .3 : 0);
    R.v = klemm(v + a * dt, -2.6, 14); if (!gas && !brems && Math.sign(R.v) !== Math.sign(v)) R.v = 0; if (brems && v > 0 && R.v < 0) R.v = 0; if (R.v < -.2) senkt = false;
    const winkel = R.lenk * .68 / (1 + w * .19), rate = R.v * Math.tan(winkel) / RADSTAND, kurs = dreh(R.kurs + rate * dt), s = Math.sin(kurs), c = -Math.cos(kurs); let x = R.x + s * R.v * dt, z = R.z + c * R.v * dt, k = kurs;
    if (w > .01 || Math.abs(R.v) > .01) { const n = stoesst(x, z, k); if (n && n > stoesst(R.x, R.z, R.kurs)) { if (w > 1) { R.stoesse++; ruettel = .4; } x = R.x; z = R.z; k = R.kurs; R.v = Math.abs(R.v) > .8 ? -R.v * .12 : 0; } }
    if (S.vonGrenze(x, z) > S.rand && S.vonGrenze(x, z) > S.vonGrenze(R.x, R.z)) { x = R.x; z = R.z; R.v = 0; if (performance.now() > warnung) { warnung = performance.now() + 4000; S.melde('Hier hört Mülheim auf'); } }
    const l = Math.hypot(x - R.x, z - R.z) * Math.sign(R.v || 1); R.weg += l; gefahren += Math.abs(l); R.x = x; R.z = z; R.kurs = k; R.winkel = winkel;
    const hier = fahrflaeche(x, z, R.y), hoch = (l, q) => { const h = fahrflaeche(x + Math.sin(k) * l + Math.cos(k) * q, z - Math.cos(k) * l + Math.sin(k) * q, R.y).y; return Math.abs(h - hier.y) > .9 ? hier.y : h; }; R.deck = hier.deck; R.unten = !!hier.unten; R.trog = hier.trog; R.y += (hier.y + (fest ? .1 : .02) - R.y) * Math.min(1, dt * 14); R.hub = 0;
    R.nick += (Math.atan2(hoch(RADSTAND, 0) - hoch(-.3, 0), RADSTAND + .3) - R.nick) * Math.min(1, dt * 7); R.neig += (Math.atan2(hoch(0, -.93) - hoch(0, .93), 1.86) + klemm(rate * R.v * .012, -.05, .05) - R.neig) * Math.min(1, dt * 7);
    unten += klemm((senkt ? 1 : 0) - unten, -dt * .9, dt * .9); R.steht = w < .3; R.brems = brems && v > .3; R.tritt = 0; R.gleitet = 0; R.last = gas ? .55 + .45 * (senkt ? 1 : 1 - w / max) : .2; grubbern(R); return true;
  }
  function grubbern(R) {
    if (unten < .8 || !senkt || R.v < .1) { letzte = null; return; } const p = [R.x - Math.sin(R.kurs) * 2.2, R.z + Math.cos(R.kurs) * 2.2]; if (!letzte) { letzte = p; return; } if (Math.hypot(p[0] - letzte[0], p[1] - letzte[1]) < 1.1) return;
    ha += Felder.arbeiten(letzte, p, R.kurs, BREITE) / 1e4; letzte = p;
  }

  // ---------- Bild
  function bild(dt, R, faehrt) {
    if (steht && Math.hypot(steht.x - R.x, steht.z - R.z) > 500) steht = null;
    if (an && fahr) { fahr.bild(dt, R, faehrt); if (M) M.g.visible = false; return; }
    if (an) {
      M ||= bauen(); M.g.visible = !MeinRad.schau; if (R.brems) ruettel = Math.max(ruettel, 0); ruettel = Math.max(0, ruettel - dt); const w = Math.abs(R.v), acker = !R.deck && untergrund(R.x, R.z) !== 'strasse', b = Math.sin(R.weg * 2.3) * Math.sin(R.weg * .9 + 1) * (acker ? .014 : .003) * Math.min(1, w / 2) + Math.sin(performance.now() * .16) * .0016;
      setzen(M, R.x, R.y + b, R.z, R.kurs, R.nick + b * .5, R.neig + Math.sin(R.weg * 1.7) * (acker ? .012 : .001) * Math.min(1, w / 2)); M.stellen(R.weg, R.winkel || 0, unten); const cab = kameraAnsicht() === 2 && faehrt && !Foto.an; M.glas.visible = M.fahrer.visible = !cab;
      Klang.trecker(faehrt ? klemm(.95 + (senkt ? .8 : 0) * Math.min(1, w) + w * (w > 6 ? .11 : .15) + (R.last || 0) * .35, .95, 2.5) : 1, faehrt ? .45 + .55 * (R.last || .2) : 0); if (!faehrt || Kanu.wechselt) return;
      if ((suche -= dt) < 0) { suche = .3; feld = Felder.brach(R.x - Math.sin(R.kurs) * 1.5, R.z + Math.cos(R.kurs) * 1.5); if (senkt && !feld && !Felder.brach(R.x + Math.sin(R.kurs) * 3, R.z - Math.cos(R.kurs) * 3)) senkt = false; }
      if (senkt) Tun.biete('Grubber heben', () => { senkt = false; }, -2); else if (feld && (w > .4 || gefahren < 25)) Tun.biete('Grubber senken', () => { senkt = true; }, -2); else if (w < .4) Tun.biete('Aussteigen', () => aussteigen(R), -1); return;
    }
    const P = steht && [steht] || PLAETZE; let p = null, d = 420; for (const q of P) { const e = Math.hypot(q.x - R.x, q.z - R.z); if (e < d) { d = e; p = q; } } if (!p || !kachelBei(p.x, p.z) || !fertigUm(p.x, p.z, 12)) { da = null; if (M) M.g.visible = false; return; }
    M ||= bauen(); da = p; M.g.visible = true; const [n, q] = hang(p.x, p.z, p.kurs); setzen(M, p.x, p.y ?? H(p.x, p.z) + .02, p.z, p.kurs, n, q); M.stellen(0, 0, 0); M.glas.visible = true; M.fahrer.visible = false;
    if (faehrt && !Kanu.an && !Fahrgast.dabei && !Aufzug.fahrt && Math.abs(R.v) < 6 && imTrecker(p, R.x, R.z, 2.2)) Tun.biete('Trecker fahren', () => einsteigen(p, R), .5);
  }
  let da = null; const kameraAnsicht = () => S ? S.kamera() : 0, blockt = (x, z) => !an && !!da && imTrecker(da, x, z, .25) || ARTEN.some(f => f.blockt && f.blockt(x, z));
  /** Vom Menü aus: an den ersten Platz, an dem gerade gegrubbert werden kann */
  let ziel = null; const start = () => { ziel = PLAETZE.find(p => Felder.offen(p.art, p.sorte)) || PLAETZE[0]; steht = null; return [...rechts(ziel, -2.3), ziel.kurs]; }, losfahren = R => einsteigen(ziel, R);
  const titel = () => fahr ? typeof fahr.titel === 'string' ? fahr.titel : fahr.titel() : senkt || ha > .005 ? `Trecker · ${zahl(ha)} Hektar` : feld ? 'Trecker · hier kannst du grubbern' : 'Trecker';

  // ---------- Mitfahrende: 30 mit gehobenem, 31 mit gesenktem Grubber
  const kode = R => fahr ? fahr.kode(R) : senkt ? 31 : 30, fremd = k => ARTEN.find(f => k >= f.von && k < f.bis);
  function freund(a, dt, x, y, z, kurs, neig, nick, lenk, v, k, nah) { const f = fremd(k); if (a.fahrArt !== f) { freundWeg(a); a.fahrArt = f; } if (f) { a.trecker = f.freund(a.trecker, a, dt, { x, y, z, kurs, neig, nick, lenk, v, kode: k, nah }); return; } if (!a.trecker) { if (!nah) return; a.trecker = bauen(JACKEN[a.nr]); a.trecker.weg = a.trecker.tief = 0; } const T = a.trecker; T.g.visible = nah; T.weg += v * dt; T.tief += klemm((k > 30.5 ? 1 : 0) - T.tief, -dt, dt); setzen(T, x, y, z, kurs, nick, neig); T.stellen(T.weg, lenk * .68 / (1 + v * .19), T.tief); }
  const freundWeg = a => { if (a.trecker) { a.trecker.abbauen(); a.trecker = null; } };
  return { art: f => (ARTEN.push(f), f), ausleihen, absteigen, istLand: k => k >= 30 && k < 40 || !!fremd(k), get fahr() { return fahr; }, bauen, schritt, bild, abbrechen, einsteigen, start, losfahren, titel, blockt, kode, freund, freundWeg, PLAETZE, PUNKTE, anbinden: s => { S = s; }, zeigen: j => { if (an && fahr) fahr.zeigen(j); else if (an && M) M.g.visible = j; }, get an() { return an; }, get tief() { return unten; }, get ha() { return ha; }, senken: j => { senkt = j; } };
})();
