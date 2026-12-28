'use strict';
// Müllabfuhr und Paketboten: Tonnen am Straßenrand, ein Müllwagen mit zwei Leuten, Lieferwagen mit Boten. Die Wagen fahren wie die Autos (verkehr.js), alles nur rund um den Spieler und nur auf dem eigenen Gerät.
const Dienste = (() => {
  const zz = (a, b) => a + Math.random() * (b - a), wink = d => Math.atan2(Math.sin(d), Math.cos(d)), klemme = (v, a, b) => Math.max(a, Math.min(b, v));
  const WEIT = 120, MAXT = 90, BOTEN = FERN || stufe === 'niedrig' ? 1 : 2;
  /** Vorn ist die Vorderachse; RAD = Achsabstand, VORN = Überhang davor */
  const MASSE = { muell: { LANG: 9, HALB: 1.25, VORN: 1.45, RAD: 4.6 }, paket: { LANG: 5.9, HALB: 1, VORN: .95, RAD: 3.6 } };
  let netze = null, pakete = null, leute = [], liegen = [], uhr = 0, naechster = 0, halb = new THREE.Object3D(), voll = 0;

  // ---------- Kalender: Wochentag und Woche in Mülheim. Der echte Abfuhrkalender ist nicht offen verfügbar, die Tage sind gleichmäßig auf die Straßen verteilt.
  let kal = null; const TAGE = new Map();
  function kalender() { if (kal && uhr < kal.bis) return kal; const d = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Berlin' })), tag = d.getDay(); if (kal && kal.tag !== tag) TAGE.clear(); return kal = { tag, woche: Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5 + 3) / 7), bis: uhr + 60 }; }
  /** Was wird heute in dieser Straße geleert? 0 Restmüll, 1 Gelbe Tonne, 2 Papier, -1 nichts. Montag bis Freitag, jede Straße an zwei Tagen */
  function abfuhr(name) {
    const { tag, woche } = kalender(); let a = TAGE.get(name); if (a == null) { let h = 7; for (const c of String(name)) h = (h * 31 + c.charCodeAt(0)) % 100003; const eins = h % 5 + 1, zwei = (eins + 1 + (h >> 3) % 2) % 5 + 1; a = tag === eins ? 0 : tag === zwei ? 1 + (woche + (h >> 4)) % 2 : -1; TAGE.set(name, a); } return a;
  }

  // ---------- Formen: vorn ist +x, rechts +z, Mitte im Ursprung
  const TON = f => [[kiste, '#33383b', [0, .5, 0], [.46, .80, .50], PLA], [kiste, '#33383b', [-.01, .86, 0], [.52, .10, .56], PLA], [kiste, f, [.0, .95, 0], [.56, .07, .58], PLA], [kiste, f, [-.27, .93, 0], [.07, .05, .44], PLA], ...[-.23, .23].map(z => [rohr, '#17191b', [-.2, .1, z], [.1, .06, .1], PLA, [Math.PI / 2, 0, 0]])];
  function muellwagen() {
    const L = 9, B = 1.25, o = '#e06a12', w = '#dfe2df', d = '#1a1d1f', glas = [.07, .1, 0], hinten = -L / 2, t = [[kiste, d, [-.2, .78, 0], [L - 1.2, .3, 1.1], PLA]];
    { const G = new THREE.BoxGeometry(1, 1, 1, 1, 4, 1), p = G.attributes.position; for (let i = 0; i < p.count; i++) if (p.getX(i) > 0) p.setX(i, .5 - Math.max(0, p.getY(i)) * .16); G.computeVertexNormals(); t.push([G, o, [L / 2 - .95, 1.68, 0], [1.9, 2.36, B * 2 - .06], LACK]); }
    t.push([kiste, '#0d1114', [L / 2 - .055, 2.02, 0], [.05, 1.12, B * 1.82], glas, [0, 0, .06]], [kiste, d, [L / 2 - .01, .78, 0], [.10, .5, B * 1.9], PLA], [kiste, w, [L / 2 - .01, 1.26, 0], [.03, .12, B * 1.5], LACK]);
    for (const z of [-1, 1]) t.push([kiste, '#10161a', [L / 2 - .85, 2.05, z * (B - .025)], [1.15, .86, .03], glas], [kiste, d, [L / 2 - .1, 2.2, z * (B + .16)], [.1, .62, .2], PLA], [kiste, '#fff6dc', [L / 2 + .045, .8, z * .92], [.03, .18, .34], [.2, 0, 9]], [kiste, '#c01010', [hinten - .01, 1.02, z * 1.1], [.04, .3, .16], [.3, 0, 1.4]]);
    const P = new THREE.Shape(), r = .3; P.moveTo(-B, 1.02); P.lineTo(B, 1.02); P.lineTo(B, 3.38 - r); P.quadraticCurveTo(B, 3.38, B - r, 3.38); P.lineTo(-B + r, 3.38); P.quadraticCurveTo(-B, 3.38, -B, 3.38 - r); P.closePath(); t.push([new THREE.ExtrudeGeometry(P, { depth: 1, bevelEnabled: false, curveSegments: 4 }).rotateY(Math.PI / 2), w, [hinten + 2.1, 0, 0], [L - 4.2, 1, 1], LACK]);
    for (let i = 0; i < 5; i++) for (const z of [-1, 1]) t.push([kiste, '#c9cdca', [hinten + 2.5 + i * 1.02, 2.2, z * (B + .02)], [.09, 2.1, .06], LACK]); for (const z of [-1, 1]) t.push([kiste, o, [hinten + 4.5, 1.35, z * (B + .012)], [4.6, .3, .03], LACK]); // Rippen und Streifen
    { const S = new THREE.Shape(); S.moveTo(0, .92); S.lineTo(2.12, .92); S.lineTo(2.12, 3.42); S.lineTo(1.3, 3.42); S.lineTo(.06, 2.3); S.closePath(); t.push([new THREE.ExtrudeGeometry(S, { depth: 1, bevelEnabled: false }), o, [hinten, 0, -B + .02], [1, 1, B * 2 - .04], LACK]); } // Lader mit schräger Rückwand
    t.push([kiste, '#0c0e0f', [hinten - .005, 1.66, 0], [.05, 1.0, B * 1.62], PLA], [kiste, '#8a9092', [hinten - .10, 1.06, 0], [.16, .12, B * 1.7], MET], ...[-.55, .55].map(z => [kiste, '#8a9092', [hinten - .16, 1.2, z], [.05, .36, .5], MET])); // Öffnung und Schüttung
    for (const z of [-1, 1]) { t.push([kiste, '#6f7678', [hinten - .24, .48, z * 1.04], [.46, .05, .42], MET], [rohr, '#d8c21e', [hinten - .07, 1.75, z * (B - .05)], [.018, 1.1, .018], MET]); for (let i = 0; i < 4; i++) t.push([kiste, i % 2 ? '#f2f2f0' : '#c5161d', [hinten + .02, 1.16 + i * .28, z * (B - .09)], [.05, .28, .16], [.4, 0, .15]]); } // Trittbretter, Griffe, Warnstreifen
    for (const x of [L / 2 - 1.45, L / 2 - 5.4, L / 2 - 6.7]) for (const z of [-1, 1]) t.push([kiste, d, [x, .74, z * (B - .16)], [1.16, .66, .2], PLA], [rohr, '#191b1d', [x, .5, z * (B - .16)], [.5, .3, .5], [.85, 0, 0], [Math.PI / 2, 0, 0]], [rohr, '#a7adae', [x, .5, z * (B - .15)], [.26, .31, .26], MET, [Math.PI / 2, 0, 0]]);
    return t;
  }
  function lieferwagen(f) {
    const L = 5.9, B = 1, d = '#1a1d1f', glas = [.07, .1, 0], h = -L / 2, t = [], S = new THREE.Shape(); S.moveTo(0, .42); S.lineTo(L, .42); S.lineTo(L, 1.05); S.lineTo(L - .72, 1.32); S.lineTo(L - 1.62, 2.42); S.lineTo(L - 2.1, 2.62); S.lineTo(.08, 2.62); S.lineTo(0, 2.4); S.closePath();
    t.push([new THREE.ExtrudeGeometry(S, { depth: 1, bevelEnabled: false }), f, [h, 0, -B + .02], [1, 1, B * 2 - .04], LACK], [kiste, '#0d1114', [L / 2 - 1.155, 1.88, 0], [.05, 1.30, B * 1.72], glas, [0, 0, .686]], [kiste, d, [L / 2 - .02, .55, 0], [.14, .3, B * 1.92], PLA], [kiste, d, [h + .0, .5, 0], [.1, .22, B * 1.9], PLA], [kiste, d, [L / 2 - .01, .9, 0], [.04, .16, B * 1.1], PLA]);
    for (const z of [-1, 1]) t.push([kiste, '#10161a', [L / 2 - 1.75, 1.78, z * (B - .008)], [.78, .62, .03], glas], [kiste, d, [L / 2 - 1.36, 1.62, z * (B + .13)], [.14, .3, .2], PLA], [kiste, d, [L / 2 - 2.32, 1.5, z * (B - .012)], [.02, 1.9, .02], PLA], [kiste, d, [L / 2 - 3.5, 1.5, z * (B - .012)], [.02, 1.9, .02], PLA], [kiste, '#fff6dc', [L / 2 - .03, .92, z * .74], [.09, .2, .28], [.2, 0, 9]], [kiste, '#c01010', [h - .012, 1.1, z * .9], [.04, .5, .12], [.3, 0, 1.4]],
      [kiste, '#b98a52', [-1.55, 1.62, z * (B - .012)], [.86, .72, .02], LACK], [kiste, '#8e6335', [-1.55, 1.62, z * (B - .006)], [.10, .72, .02], LACK], [kiste, '#8e6335', [-1.55, 1.86, z * (B - .006)], [.86, .03, .02], LACK]); // Paket als Zeichen, keine echte Marke
    t.push([kiste, d, [h - .008, 1.55, 0], [.02, 1.9, .02], PLA]); for (const x of [L / 2 - .95, L / 2 - 4.55]) for (const z of [-1, 1]) t.push([rohr, '#191b1d', [x, .35, z * (B - .12)], [.35, .23, .35], [.85, 0, 0], [Math.PI / 2, 0, 0]], [rohr, '#a7adae', [x, .35, z * (B - .11)], [.2, .24, .2], MET, [Math.PI / 2, 0, 0]]);
    return t;
  }
  const LICHT = [.3, 0, 7], formen = {}, FARBEN = ['#e9ebe9', '#2c4a63', '#e9ebe9', '#5b6a52'];
  function formVon(P) {
    const s = P.dienst + (P.dienst === 'paket' ? P.farbe % 4 : ''); if (formen[s]) return formen[s]; const M = MASSE[P.dienst], x = M.LANG / 2, b = M.HALB, y = P.dienst === 'muell' ? .8 : 1.02, blink = []; for (const z of [-1, 1]) blink.push([kiste, '#ff9a1c', [x + .02, y - (P.dienst === 'muell' ? 0 : .12), z * (b - .08)], [.05, .14, .12], LICHT], [kiste, '#ff9a1c', [-x - .03, y + .1, z * (b - .1)], [.05, .14, .14], LICHT]);
    const rund = P.dienst === 'muell' ? [[rohr, '#ff9a1c', [x - .7, 3.0, -.8], [.1, .18, .1], LICHT], [rohr, '#ff9a1c', [-x + 1.6, 3.5, .8], [.1, .18, .1], LICHT]] : null;
    return formen[s] = { g: form(P.dienst === 'muell' ? muellwagen() : lieferwagen(FARBEN[P.farbe % 4])), blink: form(blink), rund: rund && form(rund) };
  }

  // ---------- Plätze einer Kachel: für jede Hausnummer die Stelle für die Tonne am Straßenrand und der Weg zur Tür
  function plaetze(T) {
    if (T.dienst) return T.dienst; const aus = T.dienst = { tonnen: [], tueren: [] }, autos = []; for (const n of ['auto0', 'auto1', 'auto2']) { const L = T.dinge[n]; if (L) for (let i = 0; i < L.length; i += 8) autos.push([L[i], L[i + 2]]); }
    const wege = T.wege.filter(w => w.k === WOHN && w.n && !w.h && w.b >= 3.4);
    for (const [p, n] of T.hausnr) {
      let best = null, bd = 22; for (const w of wege) for (let i = 1; i < w.p.length; i++) { const a = w.p[i - 1], b = w.p[i], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < .5) continue; const f = klemme(((p[0] - a[0]) * dx + (p[2] - a[1]) * dz) / (l * l), 0, 1), x = a[0] + dx * f, z = a[1] + dz * f, d = Math.hypot(p[0] - x, p[2] - z); if (d < bd && ((x - p[0]) * n[0] + (z - p[2]) * n[1]) / d > .1) { bd = d; best = { w, x, z, ux: dx / l, uz: dz / l }; } }
      if (!best || bd < best.w.b / 2 + .9) continue; const { w, x, z, ux, uz } = best, s = (p[0] - x) * -uz + (p[2] - z) * ux > 0 ? 1 : -1, o = w.b / 2 + .55;
      for (const e of [0, 1.7, -1.7, 3.4, -3.4]) {
        const u = x + ux * e - uz * s * o, v = z + uz * e + ux * s * o; if (autos.some(a => Math.hypot(a[0] - u, a[1] - v) < 3.3) || /haus|wasser/.test(untergrund(u, v)) || aus.tonnen.some(t => Math.hypot(t.x - u, t.z - v) < .75)) continue; const quer = naechsterWeg(u, v, q => q !== w && q.k <= ZUFAHRT, 3.5); if (quer && quer.d < quer.w.b / 2 + 1) continue;
        aus.tonnen.push({ x: u, z: v, y: Leben.hoehe(u, v, null), kurs: Math.atan2(uz * s, -ux * s) + zz(-.12, .12), n: w.n, w, um: 0, zahl: Math.random() < .3 ? 2 : 1 });
        const tx = p[0] + n[0] * .75, tz = p[2] + n[1] * .75, l = Math.hypot(tx - u, tz - v); let gut = true; for (let q = .6; q < l && gut; q += .4) gut = untergrund(u + (tx - u) * q / l, v + (tz - v) * q / l) !== 'haus'; if (gut) aus.tueren.push({ x: u, z: v, tx, tz, n: w.n, w, kurs: Math.atan2(-n[0], n[1]) }); break;
      }
    }
    return aus;
  }
  function* rundum(x, z, weit) { for (const T of kacheln.values()) if (T.fertig && T.wege && !T.leer && T.hausnr && abstand(T, x, z) < weit) { const neu = !T.dienst; if (neu && ++voll > 1) continue; yield plaetze(T); } }

  // ---------- Leute: gehen in geraden Stücken, sehen aus wie die Spaziergänger (leben.js zeichnet sie)
  const mensch = (P, saat, extra) => { const W = { art: 'mann', gr: zz(.97, 1.05), ph: Math.random() * 6, weite: 0, v: 0, sitz: 0, kurs: P.kurs, x: P.x, y: P.y, z: P.z, saat, von: P, ...extra }; leute.push(W); return W; };
  function lauf(W, x, z, v, dt, R) {
    const dx = x - W.x, dz = z - W.z, d = Math.hypot(dx, dz), g = Math.min(d, v * dt); if (d > .02) { W.x += dx / d * g; W.z += dz / d * g; W.kurs += wink(Math.atan2(dx, -dz) - W.kurs) * Math.min(1, dt * 9); }
    const rx = W.x - R.x, rz = W.z - R.z, r = Math.hypot(rx, rz); if (r < .62 && r > .01 && Math.abs(W.y - R.y) < 1.6) { W.x = R.x + rx / r * .62; W.z = R.z + rz / r * .62; }
    W.v = dt ? g / dt : 0; W.ph += W.v * dt * 4.3 / W.gr; W.weite += (Math.min(1.1, W.v / 1.3) - W.weite) * Math.min(1, dt * 8); boden(W, dt); return d - g < .06;
  }
  function boden(W, dt) { const y = Leben.hoehe(W.x, W.z, null); W.y += (y - W.y) * (Math.abs(y - W.y) > 1.5 ? 1 : Math.min(1, dt * 12)); }
  function ruhig(W, dt) { W.v = 0; W.weite += (0 - W.weite) * Math.min(1, dt * 8); }

  // ---------- Wagen: P läuft in der Liste der Autos mit
  function werden(P, art) {
    P.dienst = art; P.masse = MASSE[art] || Rettung.MASSE[art]; P.taxi = false; P.links = false; P.eile = 1; P.punkte = []; P.steht = false; P.naechst = zz(8, 40); P.stand = 0; const F = P.masse, o = Leben.punkt(P.q); P.hx = P.x - o.ux * F.RAD; P.hz = P.z - o.uz * F.RAD; P.hy = P.y;
    if (Rettung.MASSE[art]) { P.teile = Rettung.bauen(art); P.m = P.teile.g; P.blink = P.teile.warn; koerper(P, 0); return P; } const f = formVon(P), g = P.m = new THREE.Group(), k = new THREE.Mesh(f.g, dingMat); k.castShadow = k.receiveShadow = true; g.add(k); P.blink = new THREE.Mesh(f.blink, dingMat); P.blink.visible = false; g.add(P.blink); if (f.rund) { P.rund = new THREE.Mesh(f.rund, dingMat); g.add(P.rund); } szene.add(g);
    if (art === 'muell') P.sorte = abfuhr(P.q.w.n); if (art === 'muell') P.team = [-1, 1].map(s => mensch(P, 2 + Math.random(), { s, tut: 'mit' })); else P.saat = 3 + Math.random(); koerper(P, 0); return P;
  }
  function weg(P) { szene.remove(P.m); leute = leute.filter(W => W.von !== P); if (P.team) for (const W of P.team) if (W.tonne) ablegen(W.tonne); }
  const ablegen = t => { t.traeger = null; t.hoch = 0; };
  /** Punkt am Wagen: v Meter hinter der Hinterkante (negativ: davor), q nach rechts */
  function hinten(P, v, q) { const F = P.masse, dx = (P.x - P.hx) / F.RAD, dz = (P.z - P.hz) / F.RAD, l = F.LANG - F.VORN - F.RAD + v; return [P.hx - dx * l - dz * q, P.hz - dz * l + dx * q]; }
  /** Hinterachse nachziehen, Aufbau stellen, Punkte für die anderen Autos */
  function koerper(P, dt) {
    const F = P.masse; let dx = P.x - P.hx, dz = P.z - P.hz; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; P.hx = P.x - dx * F.RAD; P.hz = P.z - dz * F.RAD; const y = Leben.hoehe(P.hx, P.hz, P.h); P.hy += (y - P.hy) * (Math.abs(y - P.hy) > 2 || !dt ? 1 : Math.min(1, dt * 10)); P.nick = Math.atan2(P.y - P.hy, F.RAD); P.rumpf = Math.atan2(dx, -dz);
    const k = F.LANG / 2 - (F.LANG - F.VORN - F.RAD); P.mx = P.hx + dx * k; P.mz = P.hz + dz * k; P.m.position.set(P.mx, P.hy + (P.y - P.hy) * k / F.RAD, P.mz); P.m.rotation.set(0, Math.atan2(-dz, dx), P.nick, 'YXZ');
    P.punkte.length = 0; for (const e of P.dienst === 'muell' ? [3.2, .6, -2, -3.4] : F.LANG > 8 ? [F.LANG / 2 - 1.5, 0, 1.5 - F.LANG / 2] : [1.6, -1.6]) P.punkte.push({ x: P.mx + dx * e, z: P.mz + dz * e, y: P.y, v: P.v, kurs: P.rumpf, eile: 1, dienst: true, von: P, wart: 0, haelt: P.steht, blau: P.blau });
    P.blink.visible = P.steht && uhr * 1.5 % 1 < .5; if (P.rund) P.rund.visible = uhr * 2.2 % 1 < .55;
  }
  /** Abstand der nächsten Haltestelle voraus: bei mehreren Tonnen die nächste */
  function voraus(P, liste, soll) {
    const fx = Math.sin(P.kurs), fz = -Math.cos(P.kurs), halb = P.q.w.b / 2 + 1.6; let best = 99, wer = null; for (const e of liste) { const ex = e.x - P.x, ez = e.z - P.z, vor = ex * fx + ez * fz + soll; if (vor < -.8 || vor > 45 || vor > best || Math.abs(ex * -fz + ez * fx) > halb + 1.2) continue; best = vor; wer = e; } return [best, wer];
  }
  function tempo(P, soll, dt, R) {
    if (P.steht) { P.anAmpel = true; P.wart = 0; return 0; } if (P.teile) return Rettung.tempo(P, soll, dt, R);
    if ((P.sicht = (P.sicht || 0) - dt) <= 0) {
      P.sicht = .25; P.bei = null; if (P.dienst === 'muell') { const l = []; for (const D of rundum(P.x, P.z, 50)) for (const t of D.tonnen) if (!t.leer && !t.um && !t.traeger && abfuhr(t.n) === P.sorte && Math.hypot(t.x - P.x, t.z - P.z) < 50) l.push(t); P.bei = voraus(P, l, 8.4)[1]; P.leerlauf = l.length ? 0 : (P.leerlauf || 0) + .25; }
      else if (P.weg2 > P.naechst) { const l = P.tuer && !P.tuer.war ? [P.tuer] : []; if (!l.length) for (const D of rundum(P.x, P.z, 50)) for (const t of D.tueren) if (!t.war && t.n === P.q.w.n && Math.hypot(t.x - P.x, t.z - P.z) < 48) l.push(t); const [d, t] = voraus(P, l, 2); if (t && (P.tuer || d > 12)) P.bei = P.tuer = t; else P.tuer = null; }
    }
    if (P.dienst === 'muell') soll = Math.min(soll, P.bei ? 4.2 : 6.5); if (!P.bei) return soll; const fx = Math.sin(P.kurs), fz = -Math.cos(P.kurs), d = (P.bei.x - P.x) * fx + (P.bei.z - P.z) * fz + (P.dienst === 'muell' ? 8.4 : 2);
    if (d < .5 && P.v < .9) { anhalten(P, R); return 0; } return Math.min(soll, Math.sqrt(2 * 1.5 * Math.max(0, d - .1)) + .15);
  }
  function anhalten(P) {
    P.steht = true; P.stand = 0; if (P.dienst === 'paket') { const t = P.tuer; t.war = true; const [x, z] = hinten(P, -.3, 1.35); P.bote = mensch(P, P.saat, { x, z, tut: 'packt', t: zz(1.4, 2.4), tuer: t }); boden(P.bote, 1); return; }
    const l = []; for (const D of rundum(P.x, P.z, 40)) for (const t of D.tonnen) if (!t.leer && !t.um && !t.traeger && abfuhr(t.n) === P.sorte) { const [hx, hz] = hinten(P, .6, 0); if (Math.hypot(t.x - hx, t.z - hz) < 7) l.push([Math.hypot(t.x - hx, t.z - hz), t]); }
    P.liste = l.sort((a, b) => a[0] - b[0]).slice(0, 4).map(e => e[1]);
  }
  /** Müllwerker: hin zur Tonne, zur Schüttung schieben, leeren, zurückstellen */
  function werker(P, W, dt, R) {
    const steig = () => { const [x, z] = hinten(P, .26, W.s * 1.04); W.x = x; W.z = z; W.y = P.hy + .5 - Math.sin(P.nick) * 3; W.kurs = P.rumpf; ruhig(W, dt); }, t = W.tonne;
    if (W.tut === 'mit') { steig(); if (!P.steht || !P.liste) return; if (P.liste.length) { let i = 0; const seite = e => { const [x, z] = hinten(P, 0, W.s); const [x2, z2] = hinten(P, 0, -W.s); return Math.hypot(e.x - x, e.z - z) < Math.hypot(e.x - x2, e.z - z2); }; i = P.liste.findIndex(seite); if (i < 0) { if (P.stand < 2.5 && P.liste.length < 2) return; i = 0; } W.tonne = P.liste.splice(i, 1)[0]; W.tonne.traeger = W; W.ort = [W.tonne.x, W.tonne.z, W.tonne.kurs]; W.tut = 'hin'; boden(W, 1); } return; }
    if (W.tut === 'hin') { const d = Math.hypot(W.ort[0] - W.x, W.ort[1] - W.z) || 1; if (lauf(W, W.ort[0] - (W.ort[0] - W.x) / d * .55, W.ort[1] - (W.ort[1] - W.z) / d * .55, 1.9, dt, R)) { W.tut = 'schiebt'; } return; }
    const schieben = () => { t.x = W.x + Math.sin(W.kurs) * .52; t.z = W.z - Math.cos(W.kurs) * .52; t.kurs = W.kurs; t.y = W.y; t.kipp = .32; };
    if (W.tut === 'schiebt') { const [x, z] = hinten(P, 1.05, W.s * .55); const da = lauf(W, x, z, 1.55, dt, R); schieben(); if (da) { W.tut = 'leert'; W.t = 0; } return; }
    if (W.tut === 'leert') { W.t += dt; ruhig(W, dt); W.kurs += wink(P.rumpf - W.kurs) * Math.min(1, dt * 6); boden(W, dt); const h = W.t < 1.6 ? W.t / 1.6 : W.t < 2.7 ? 1 : Math.max(0, 1 - (W.t - 2.7) / 1.3), s = h * h * (3 - 2 * h), [x, z] = hinten(P, .42 - s * .15, W.s * .55); t.x = x; t.z = z; t.kurs = P.rumpf; t.y = W.y + s * 1.25; t.kipp = -s * 2.35 + (W.t > 1.6 && W.t < 2.7 ? Math.sin(W.t * 26) * .09 : 0); if (W.t > 1 && !W.laut) { W.laut = true; Klang.klappern(Math.hypot(P.x - R.x, P.z - R.z)); } if (W.t > 4) { t.kipp = 0; t.leer = true; W.laut = false; W.tut = 'zurueck'; } return; }
    if (W.tut === 'zurueck') { const da = lauf(W, W.ort[0] + (W.x - W.ort[0]) * .001, W.ort[1], 1.7, dt, R) || Math.hypot(W.x - W.ort[0], W.z - W.ort[1]) < .6; schieben(); if (da) { t.x = W.ort[0]; t.z = W.ort[1]; t.kurs = W.ort[2] + zz(-.5, .5); t.y = Leben.hoehe(t.x, t.z, null); t.kipp = 0; t.traeger = null; W.tonne = null; W.tut = P.liste.length ? 'mit' : 'heim'; if (W.tut === 'mit') { W.tonne = P.liste.shift(); W.tonne.traeger = W; W.ort = [W.tonne.x, W.tonne.z, W.tonne.kurs]; W.tut = 'hin'; } } return; }
    if (W.tut === 'heim') { const [x, z] = hinten(P, .15, W.s * 1.1); if (lauf(W, x, z, 1.9, dt, R)) W.tut = 'mit'; }
  }
  /** Paketbote: Paket holen, zur Tür, klingeln, abgeben oder hinlegen, zurück */
  function bote(P, W, dt, R) {
    const t = W.tuer; W.sitz = W.paket ? -.55 : 0;
    if (W.tut === 'packt') { ruhig(W, dt); W.kurs = P.rumpf + Math.PI * .5 * -1; if ((W.t -= dt) < 0) { W.paket = zz(.75, 1.25); W.tut = 'rand'; } return; }
    if (W.tut === 'rand') { if (lauf(W, t.x, t.z, 1.75, dt, R)) W.tut = 'tuer'; return; } if (W.tut === 'tuer') { if (lauf(W, t.tx, t.tz, 1.75, dt, R)) { W.tut = 'klingelt'; W.t = zz(3, 5.5); Klang.tuerklingel(Math.hypot(W.x - R.x, W.z - R.z)); } return; }
    if (W.tut === 'klingelt') { ruhig(W, dt); W.kurs += wink(t.kurs - W.kurs) * Math.min(1, dt * 6); if ((W.t -= dt) < 0) { if (Math.random() < .6) { liegen.push({ x: W.x + Math.sin(W.kurs) * .42, z: W.z - Math.cos(W.kurs) * .42, y: W.y, kurs: W.kurs + zz(-.3, .3), g: W.paket, bis: uhr + 240 }); if (liegen.length > 5) liegen.shift(); } W.paket = 0; W.tut = 'zurueck'; } return; }
    if (W.tut === 'zurueck') { if (lauf(W, t.x, t.z, 2.0, dt, R)) W.tut = 'wagen'; return; } const [x, z] = hinten(P, -3.9, 1.3); if (lauf(W, x, z, 1.8, dt, R)) { leute = leute.filter(e => e !== W); P.bote = P.tuer = P.bei = null; P.sicht = 0; P.steht = false; P.naechst = P.weg2 + zz(35, 110); }
  }
  /** Jeder Wagen in jedem Bild, nach dem Fahren */
  function takt(P, dt, R) {
    koerper(P, dt); if (P.teile) return Rettung.takt(P, dt, R); if (P.steht) P.stand += dt; if (P.dienst === 'muell') { for (const W of P.team) werker(P, W, dt, R); if (P.steht && !P.liste.length && P.team.every(W => W.tut === 'mit') && P.stand > 1.2) { P.steht = false; P.bei = null; P.sicht = 0; } } else if (P.bote) bote(P, P.bote, dt, R);
  }
  /** Neue Wagen, wenn gerade keiner in der Nähe ist; machen(q) baut ein Auto an dieser Stelle */
  function bestand(R, zeit, neu, autos, machen, sichtbar) {
    for (const P of autos) if (P.leerlauf > 50 && !sichtbar(P.x, P.z)) P.weg = true; // hier gibt es nichts mehr zu holen
    if (uhr < naechster && !neu) return null; const { tag } = kalender(), da = a => autos.filter(P => P.dienst === a).length, setze = (art, gewicht) => { for (let n = 0; n < (neu ? 12 : 4); n++) { const q = Leben.stelle(R.x, R.z, neu ? 30 : 62, 115, gewicht); if (!q) return null; if (q.w.einbahn) q.r = 1; const o = Leben.punkt(q); if (!neu && sichtbar(o.x, o.z) || [...autos, ...Verkehr.fahrzeuge].some(a => Math.hypot(a.x - o.x, a.z - o.z) < 15) || Math.hypot(o.x - R.x, o.z - R.z) < 22 || autos.some(a => a.dienst === art && Math.hypot(a.x - o.x, a.z - o.z) < 90)) continue; return werden(machen(q), art); } return null; };
    const breit = (w, b) => w.k === WOHN && w.n && !w.h && w.b >= b; naechster = uhr + 6;
    if (zeit !== 2 && tag > 0 && tag < 6 && !da('muell')) { const P = setze('muell', w => breit(w, 4.4) && abfuhr(w.n) >= 0 ? 1 : 0); if (P) return P; }
    if (zeit !== 2 && tag > 0 && da('paket') < BOTEN) return setze('paket', w => breit(w, 4) ? 1 : 0); return null;
  }
  /** Ist hier ein Wagen im Weg? */
  function trifft(P, x, z, y) { const dx = x - P.mx, dz = z - P.mz, F = P.masse; if (dx * dx + dz * dz > 30 || Math.abs(P.y - y) > 2.4) return false; const s = Math.sin(P.rumpf), c = -Math.cos(P.rumpf); return Math.abs(dx * s + dz * c) < F.LANG / 2 + .1 && Math.abs(dx * -c + dz * s) < F.HALB + .12; }

  // ---------- Bild
  function aufbauen() { const inst = (g, n) => { const m = new THREE.InstancedMesh(g, dingMat, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.count = 0; m.visible = false; szene.add(m); return m; }; netze = ['#4a5054', '#e2b714', '#2360a8'].map(f => inst(form(TON(f)), MAXT)); pakete = inst(form([[kiste, '#b98a52', [0, .14, 0], [.44, .28, .32], PLA], [kiste, '#8e6335', [0, .14, 0], [.06, .286, .326], PLA]]), 8); halb.rotation.order = 'YXZ'; }
  const NAHT = FERN ? 70 : 110; let reihe = [], stand = [1e9, 0, 0];
  function bild(dt, R, zeit) {
    uhr += dt; if (!netze) { if (!vorrat.nah0) return; aufbauen(); } voll = 0; const x0 = Math.round(R.x / 200) * 200, z0 = Math.round(R.z / 200) * 200;
    if (uhr > stand[2] || Math.hypot(R.x - stand[0], R.z - stand[1]) > 12) { stand = [R.x, R.z, uhr + 2]; reihe = []; for (const D of rundum(R.x, R.z, NAHT)) for (const t of D.tonnen) { t.sorte = abfuhr(t.n); if (t.sorte < 0) continue; const d = Math.hypot(t.x - R.x, t.z - R.z); if (d < NAHT) reihe.push([d, t]); } reihe = reihe.sort((a, b) => a[0] - b[0]).map(e => e[1]); if (voll > 1) stand[2] = uhr + .1; }
    const n = [0, 0, 0], dazu = (m, i, x, y, z, kurs, kipp, seit, g = 1) => { halb.position.set(x - x0, y, z - z0); halb.rotation.set(0, Math.PI / 2 - kurs, 0); if (kipp || seit) { halb.rotation.set(0, Math.PI / 2 - kurs, 0); halb.rotateZ(-kipp); halb.rotateX(seit); } halb.scale.setScalar(g); halb.updateMatrix(); m.setMatrixAt(i, halb.matrix); };
    for (const t of reihe) {
      if (!t.traeger && !t.um && dt) { const dx = t.x - R.x, dz = t.z - R.z; if (dx * dx + dz * dz < .3 && Math.abs(R.y - t.y) < 1 && Math.abs(R.v) > .7) { t.um = .01; t.seit = Math.sin(R.kurs) * Math.cos(t.kurs) + Math.cos(R.kurs) * Math.sin(t.kurs) > 0 ? 1 : -1; t.fx = Math.sin(R.kurs) * R.v * .22 + dx; t.fz = -Math.cos(R.kurs) * R.v * .22 + dz; Klang.klappern(0); } } // umgefahren
      if (t.um && t.um < 1) { const a = Math.min(1, t.um + dt * 2.6); t.x += t.fx * (a - t.um); t.z += t.fz * (a - t.um); t.um = a; t.y = Leben.hoehe(t.x, t.z, null); }
      for (let k = 0; k < (t.traeger ? 1 : t.zahl); k++) { const m = netze[t.sorte]; if (n[t.sorte] >= MAXT) break; const q = k * .7, um = k ? 0 : t.um; dazu(m, n[t.sorte]++, t.x + (k ? (t.ox ?? t.x) - t.x : 0) + Math.cos(t.kurs) * q, t.y + um * um * .24, t.z + (k ? (t.oz ?? t.z) - t.z : 0) + Math.sin(t.kurs) * q, t.kurs + (k ? .1 : 0), k ? 0 : t.kipp || 0, um * um * 1.52 * (t.seit || 0)); }
    }
    netze.forEach((m, i) => { m.position.set(x0, 0, z0); m.count = n[i]; m.visible = n[i] > 0; if (n[i]) m.instanceMatrix.needsUpdate = true; });
    let p = 0; liegen = liegen.filter(e => e.bis > uhr && Math.hypot(e.x - R.x, e.z - R.z) < 130); for (const e of liegen) if (p < 8) dazu(pakete, p++, e.x, e.y, e.z, e.kurs, 0, 0, e.g); for (const W of leute) if (W.paket && p < 8) dazu(pakete, p++, W.x + Math.sin(W.kurs) * .36, W.y + .98, W.z - Math.cos(W.kurs) * .36, W.kurs, 0, 0, W.paket); pakete.position.set(x0, 0, z0); pakete.count = p; pakete.visible = p > 0; if (p) pakete.instanceMatrix.needsUpdate = true;
  }
  return { bild, bestand, tempo, takt, weg, trifft, abfuhr, plaetze, werden, /* für rettung.js */ mensch, lauf, ruhig, boden, hinten, voraus, rundum, gehtHeim: W => { leute = leute.filter(e => e !== W); }, get leute() { return leute; }, get reihe() { return reihe; } };
})();
