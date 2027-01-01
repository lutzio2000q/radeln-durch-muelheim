'use strict';
// Heißluftballon: zieht bei gutem Wetter mit dem Wind über die Stadt, von einem Rand zum anderen. Uhr und Datum bestimmen Weg, Höhe und Farben, deshalb sehen ihn in der Gruppe alle an derselben Stelle.
// Mitfahren: Auf einer Wiese an der Ruhr steht ein zweiter. Brenner an heißt steigen, Ventil auf sinken; lenken kann man nur über die Höhe, weil der Wind oben anders weht als unten. Gelandet wird auf jeder freien Wiese, das Rad hängt außen am Korb.
const Ballon = (() => {
  const PI = Math.PI, DAUER = 4200, TEMPO = 4.1, MITTE = [-2600, 900], HUELLE = 10.6, klemm = (v, a, b) => Math.min(b, Math.max(a, v));
  const MUSTER = [['#c8302a', '#f3efe4', '#c8302a', '#e8a91c'], ['#1f5fa8', '#f3efe4', '#58a8d8', '#f3efe4'], ['#e8a91c', '#c8302a', '#e8762a', '#7a2f86'], ['#2f8f4e', '#f0d23c', '#2f8f4e', '#f3efe4']];
  let zug = null /* der Ballon, der nach der Uhr vorbeizieht */, uhr = 0, gruss = 0; const zufall = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  /** Halbmesser der Hülle auf der Höhe f: 0 unten an der Öffnung, 1 am Scheitel */
  const form = f => f < .42 ? 1.5 + (HUELLE - 1.5) * Math.sin(f / .42 * PI / 2) ** .92 * (.94 + .06 * f / .42) : HUELLE * Math.sqrt(Math.max(0, 1 - ((f - .42) / .58) ** 2.15));
  function hautNetz(farben) {
    const N = FERN ? 24 : 32, M = 18, HOCH = 24, p = [], c = [], I = [], f = new THREE.Color(); for (let j = 0; j < N; j++) { f.set(farben[(j >> 1) % farben.length]); const v0 = p.length / 3; for (let i = 0; i <= M; i++) for (const e of [0, .5, 1]) { const h = (i / M) ** .9, a = (j + e) / N * 2 * PI, r = form(h) * (e === .5 ? 1.022 : 1); p.push(Math.sin(a) * r, h * HOCH, Math.cos(a) * r); const d = h > .9 ? .85 : 1; c.push(f.r * d, f.g * d, f.b * d); }
      for (let i = 0; i < M; i++) for (let e = 0; e < 2; e++) { const a = v0 + i * 3 + e; I.push(a, a + 1, a + 4, a, a + 4, a + 3); } } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); G.setIndex(I); G.computeVertexNormals(); return G;
  }
  const kiste = (b, h, t, x, y, z) => new THREE.BoxGeometry(b, h, t).translate(x, y, z), rohr = (a, b, r, n = 5) => new THREE.CylinderGeometry(1, 1, 1, n).applyMatrix4(Mannschaft.stab(new THREE.Vector3(...a), new THREE.Vector3(...b), r));
  /** y = 0 am Korbboden, die Hülle beginnt auf 4,6 m */
  function bauen(leute) {
    const g = new THREE.Group(); const T = [], KF = '#61421f'; for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const f = i % 2 ? KF : '#75522b', d = i % 2 ? .07 : .085; T.push([kiste(1.7, .123, d, 0, .061 + i * .122, s * .62), f], [kiste(d, .123, 1.24, s * .85, .061 + i * .122, 0), f]); } /* Geflecht */ for (const s of [-1, 1]) T.push( [rohr([-.88, 1.12, s * .64], [.88, 1.12, s * .64], .05), '#3b2a1b'], [rohr([s * .87, 1.12, -.64], [s * .87, 1.12, .64], .05), '#3b2a1b']); T.push([kiste(1.7, .06, 1.24, 0, .03, 0), '#4a3219']);
    for (const s of [-1, 1]) for (const t of [-1, 1]) { T.push([rohr([s * .8, 1.1, t * .58], [s * .5, 2.3, t * .4], .025), '#b9bec3'], [rohr([s * .5, 2.3, t * .4], [s * 1.35, 4.7, t * 1.0], .012, 4), '#55595c']); } T.push([kiste(1.05, .05, .85, 0, 2.3, 0), '#8b9196'], [new THREE.CylinderGeometry(.14, .17, .5, 8).translate(-.2, 2.55, 0), '#c4c9cc'], [new THREE.CylinderGeometry(.14, .17, .5, 8).translate(.2, 2.55, 0), '#c4c9cc']);
    if (leute) [[-.45, .1, '#f2b705', .2], [.15, -.25, '#2f7de0', .6], [.5, .2, '#d3302a', -.5]].forEach(([x, z, f, d]) => { T.push([new THREE.CapsuleGeometry(.16, .55, 4, 8).translate(x, 1.02, z), f], [new THREE.SphereGeometry(.115, 8, 6).translate(x, 1.62, z), '#c98f6b'], [new THREE.SphereGeometry(.12, 8, 4, 0, 7, 0, 1.3).translate(x, 1.64, z), '#3a281c'], [rohr([x + .17, 1.25, z], [x + .3, 1.14, z + d], .045), f]); });
    const korb = new THREE.Mesh(Wehre.netz(T), pbr({ vertexColors: true, roughness: .8 })), huelle = new THREE.Mesh(new THREE.BufferGeometry(), pbr({ vertexColors: true, roughness: .62, side: THREE.DoubleSide })); huelle.position.y = 4.6; korb.castShadow = huelle.castShadow = true;
    const flamme = new THREE.Mesh(new THREE.ConeGeometry(.3, 2.3, 8, 1, true).translate(0, 3.9, 0), new THREE.MeshBasicMaterial({ color: '#ffb04a', transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending })), schein = new THREE.Mesh(huelle.geometry, new THREE.MeshBasicMaterial({ color: '#ffb25e', vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); schein.scale.set(1.004, 1, 1.004); /* Die Hülle leuchtet von innen in ihren Farben */ schein.position.y = 4.6;
    g.add(korb, huelle, flamme, schein); for (const o of g.children) o.layers.enable(1); szene.add(g); let art = -1; const B = { g, glut: 0 };
    B.malen = (x, y, z, dreh, muster, an, zeit, dt) => {
      if (muster !== art) { art = muster; huelle.geometry.dispose(); schein.geometry = huelle.geometry = hautNetz(MUSTER[art]); } g.visible = true; g.position.set(x, y, z); flamme.visible = an; flamme.scale.set(1, .8 + Math.random() * .4, 1); B.glut += ((an ? .85 + Math.random() * .15 : 0) - B.glut) * Math.min(1, dt * (an ? 9 : 4)); schein.material.opacity = B.glut * [.06, .4, .85, .16][zeit]; schein.visible = B.glut > .01; };
    return B;
  }
  /** Fahrt Nummer n: Richtung des Windes am Tag, seitlicher Versatz, Höhe */
  const fahrt = n => { const tag = Math.floor(n * DAUER / 86400), w = -.35 + zufall(tag) * 1.9 /* meist von Westen nach Osten */, v = (zufall(n + .5) - .5) * 2000; return { w, v, art: Math.floor(zufall(n + .25) * MUSTER.length), hoch: 255 + zufall(n + .75) * 110 /* über NN, auch auf den Höhen mit Abstand */ }; };
  function stelle(t) { const n = Math.floor(t / DAUER), s = t - n * DAUER, F = fahrt(n), d = (s - DAUER / 2) * TEMPO, ux = Math.sin(F.w + PI / 2 - .35), uz = -Math.cos(F.w + PI / 2 - .35), q = F.v + Math.sin(s / 900) * 260; return { F, s, x: MITTE[0] + ux * d - uz * q, z: MITTE[1] + uz * d + ux * q, y: F.hoch + Math.sin(s / 410) * 45 + Math.sin(s / 173 + 1) * 14 }; }
  const brennt = s => { const a = s % 21; return a < 3.2 || a > 6 && a < 7.4; };
  function vorbei(dt, R, zeit, melde) {
    const gut = heiter(zeit); if (!gut) { if (zug) zug.g.visible = false; return 0; }
    zug ||= bauen(true); const { tag, sek } = Fahrplan.jetzt(), P = stelle(tag * 86400 + sek), an = brennt(P.s); zug.malen(P.x, P.y, P.z, 0, P.F.art, an, zeit, dt); zug.g.rotation.set(Math.sin(uhr * .31) * .012, P.s * .004, Math.cos(uhr * .27) * .012);
    const w = Math.hypot(P.x - R.x, P.y - R.y, P.z - R.z); if (melde && w < 520 && uhr > gruss) { gruss = uhr + 900; melde('Schau mal nach oben, ein Heißluftballon'); } return an ? klemm(1 - w / 750, 0, 1) ** 2 : 0;
  }
  const heiter = zeit => zeit < 2 && Wetter.art !== 'gewitter' && !(Jahr.wetter && (Jahr.wetter.trueb || Jahr.wetter.nebel));

  // ---------- Selbst mitfahren
  const WIESE = [-3568, 0], DECKE = 480, SCHNELL = FERN ? [1, 3] : [1, 3, 8], dreh = a => Math.atan2(Math.sin(a), Math.cos(a)), $ = id => document.getElementById(id), fremd = new Map(); let S = {}, E = null, leute = null, tafel = null, ui = false, unter = '', halten = 0, jacke = null;
  const bereitstellen = () => { E = { ...(E || {}), x: WIESE[0], z: WIESE[1], y: H(...WIESE), kurs: 1.3, v: 0, vy: 0, schub: 1, steht: true, an: false, mit: false, not: 0, not2: null, frei: true, auto: 0, um: false, warten: 0, satz: 0, schein: 0, tempo: 0, art: (Mit.ich ? Mit.ich.nr : Fahrplan.jetzt().tag) % MUSTER.length }; E.B ||= bauen(false); };
  /** Was hier im Weg ist: über welcher Höhe man frei fährt und ob Platz zum Landen ist */
  function darunter(x, z) {
    const h0 = H(x, z); let hoch = h0, frei = !!kachelBei(x, z), lo = h0, hi = h0;
    for (let i = 0; i < 17; i++) { const r = i ? i < 9 ? 5 : 11.5 : 0, a = i * PI / 4 + (i > 8 ? .39 : 0), u = x + Math.sin(a) * r, o = z - Math.cos(a) * r, h = H(u, o), d = dachHoehe(u, o), f = fahrflaeche(u, o, h + 40); hoch = Math.max(hoch, h, d + 1, f.unten ? h : f.y); if (d > h + 2) frei = false; if (r < 6) { lo = Math.min(lo, h); hi = Math.max(hi, h); if (untergrund(u, o) || f.y > h + .6) frei = false; } }
    for (const [, b, , s, art] of Vogelwelt.baumListe(x, z, 13)) { hoch = Math.max(hoch, b + (art === 'b5' ? 23 : 13.5) * s); frei = false; } const d = Strom.hoch(x, z, 18); if (d > hoch) { hoch = d; frei = false; } return { hoch, frei: frei && hi - lo < 1.7, h: h0 };
  }
  const neben = (q, l = 0) => { const c = Math.cos(E.kurs), s = Math.sin(E.kurs); return [E.x + c * q + s * l, E.z + s * q - c * l]; };
  const wagen = {
    innen: true, platz: () => { const [x, z] = neben(1.12); return [x, E.y + .3, z, E.kurs]; }, mitte: () => [E.x, E.y, E.z, E.kurs], blick: [[42, 15], [88, 40]], auge: FERN && innerHeight > innerWidth ? 7 : 9.5, neig: 7,
    bug: () => { const q = E.kurs + Fahrgast.seite; return [E.x - Math.sin(q) * .34, E.y + 1.78, E.z + Math.cos(q) * .34]; }, tempo: () => E.tempo,
    titel: () => { if (E.steht) return ['Heißluftballon', S.ortsteil(E.x, E.z) || 'am Boden']; const s = S.ortsteil(E.x, E.z), n = S.strasse(E.x, E.z); if (n !== unter && performance.now() > halten) { unter = n; halten = performance.now() + 1200; } return [unter || s || 'Ballonfahrt', (unter && s ? s + ' · ' : '') + 'im Heißluftballon']; }
  };
  const start = () => { bereitstellen(); E.gerufen = true; const x = WIESE[0] + 3.4, z = WIESE[1] + 7.5; return [x, z, Math.atan2(WIESE[0] - x, z - WIESE[1])]; };
  function einsteigen(R) { if (!E || !E.steht) return; E.mit = true; E.auto = 1; E.warten = 7; E.schub = 1; const [x, z] = neben(3.2), [a, b] = neben(1.7); Fahrgast.ein(wagen, [[x, H(x, z), z], [a, H(a, b), b]], R); S.melde(FERN ? '„Brenner“ halten: steigen. „Sinken“ halten: herunter' : '↑ Brenner an: steigen. ↓ Ventil auf: sinken'); }
  function aussteigen() { const weit = [7.8, -7.8, 6, -6, 4.4, -4.4].find(q => S.frei(...neben(q))) || 7.8 /* so weit, dass die Kamera nicht im Korb steht */, s = Math.sign(weit), [a, b] = neben(s * 1.9), [x, z] = neben(weit); E.ab = 75; Fahrgast.aus([[a, H(a, b), b], [x, H(x, z), z]], E.kurs + s * PI / 2, null); }
  /** Aus der Luft geradewegs auf die nächste Straße darunter */
  const landen = () => S.reisen(E.x, E.z, null);
  /** Wind in der Höhe h über dem Boden: unten schwach, oben kräftig und weiter nach rechts gedreht */
  const wind = h => [fahrt(Math.floor((Fahrplan.jetzt().tag * 86400 + 43200) / DAUER)).w + PI / 2 - .35 + klemm((h - 130) / 260, -.5, 1.1), 1.1 + Math.min(h, 420) * .0125];
  function fahren(dt, gas, brems) {
    const u0 = H(E.x, E.z), h = E.y - u0; if (E.auto) { if (gas || brems) E.auto = 0; else if ((E.warten -= dt) < 0) { gas = true; if (h > 110) E.auto = 0; } }
    if ((E.not -= dt) < 0) { E.not = .25; const s = Math.sin(E.kurs), c = -Math.cos(E.kurs), v = E.v * E.schub, L = [0, v * 3, v * 7].map(l => darunter(E.x + s * l, E.z + c * l)); E.frei = L[0].frei; E.mind = Math.max(...L.map(D => D.frei ? D.h : D.hoch + 6)); }
    if (E.steht) { E.an = gas; E.vy += ((gas ? 1.6 : 0) - E.vy) * Math.min(1, dt * .5); if (!gas || E.vy < .5) { E.v = 0; return; } E.steht = false; if (!E.satz) { E.satz = 1; E.hinweis = 14; } }
    const rest = E.y - E.mind, lande = E.frei && E.mind < u0 + .5; let soll = gas ? 3.4 : brems ? -3 : 0; E.an = gas; if (soll < 0) { soll = Math.max(soll, -Math.max(lande ? .5 : 0, rest * .15)); if (rest < 3 && !lande && (E.schein -= dt) < 0) { E.schein = 9; S.melde('Hier ist kein Platz zum Landen. Lass dich bis zu einer freien Wiese treiben'); } } if (rest < 0 && !(lande && brems)) { soll = Math.max(soll, Math.min(3.4, .6 - rest * .4)); E.an = true; } if (E.y > DECKE && soll > 0) { soll = 0; E.an = false; if (E.satz < 2) { E.satz = 2; S.melde('Höher geht es nicht'); } }
    if (!soll && !E.an) E.an = uhr % 17 < 1.5; E.vy += (soll - E.vy) * Math.min(1, dt * (soll > E.vy ? .7 : .55)); E.y += E.vy * dt; if (E.hinweis && (E.hinweis -= dt) < 0) { E.hinweis = 0; S.melde('Weiter oben weht der Wind aus einer anderen Richtung. So lenkst du den Ballon'); }
    if (E.y <= u0 + .04 && E.vy <= 0 && lande) { E.y = u0; E.v = E.vy = 0; E.steht = true; E.an = false; E.schub = 1; S.melde('Sanft gelandet'); return; }
    if (h < 70) E.schub = 1; let [k, v] = wind(h); const a = k, vor = [E.x + Math.sin(a) * 650, E.z - Math.cos(a) * 650]; if (!E.um && S.vonGrenze(...vor) > 60 && S.vonGrenze(E.x + Math.sin(E.kurs) * 650, E.z - Math.cos(E.kurs) * 650) > 60) { E.um = true; S.melde('Am Stadtrand dreht der Wind'); } if (E.um) { k = Math.atan2(MITTE[0] - E.x, E.z - MITTE[1]); if (Math.hypot(E.x - MITTE[0], E.z - MITTE[1]) < 2200) E.um = false; }
    E.v += (v - E.v) * Math.min(1, dt * .35); E.kurs += dreh(k - E.kurs) * Math.min(1, dt * .12 * E.schub); E.x += Math.sin(E.kurs) * E.v * E.schub * dt; E.z -= Math.cos(E.kurs) * E.v * E.schub * dt;
  }
  function schild() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 192; const q = c.getContext('2d'); q.fillStyle = '#c8302a'; q.fillRect(0, 0, 512, 192); q.strokeStyle = q.fillStyle = '#fff'; q.lineWidth = 8; q.strokeRect(10, 10, 492, 172); q.textAlign = 'center'; q.font = '800 62px Overpass,sans-serif'; q.fillText('BALLONFAHRT', 256, 92, 450); q.font = '600 36px Overpass,sans-serif'; q.fillText('hier einsteigen', 256, 146); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    tafel = new THREE.Group(); const x = WIESE[0] + 5.6, z = WIESE[1] + 4.6, m = pbr({ map: t, roughness: .5 }); for (const s of [0, PI]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(1.6, .6), m); o.position.set(0, 1.5, 0); o.rotation.y = s; o.translateZ(.03); tafel.add(o); } tafel.add(new THREE.Mesh(Wehre.netz([[rohr([-.7, -.2, 0], [-.7, 1.75, 0], .03), '#8b9196'], [rohr([.7, -.2, 0], [.7, 1.75, 0], .03), '#8b9196']]), pbr({ vertexColors: true, roughness: .5 }))); tafel.position.set(x, H(x, z), z); tafel.rotation.y = 2.4 - PI / 2; szene.add(tafel);
  }
  function bild(dt, R, zeit, melde, faehrt, gas, brems, freunde) {
    uhr += dt; let laut = vorbei(dt, R, zeit, melde); const mit = !!E && Fahrgast.dabei === wagen, sitzt = mit && Fahrgast.sitzt, amPlatz = Math.hypot(R.x - WIESE[0], R.z - WIESE[1]);
    if (E && E.mit && !mit) { E.mit = false; if (!E.ab) E.ab = .01; } if (E && !mit && E.ab && ((E.ab -= dt) < 0 || Math.hypot(R.x - E.x, R.z - E.z) > 260)) { E.ab = 0; E.gerufen = false; bereitstellen(); }
    if (!E && amPlatz < 900 && fertigUm(...WIESE, 20)) bereitstellen(); if (amPlatz < 300 && !tafel && fertigUm(...WIESE, 12)) schild(); if (tafel) tafel.visible = amPlatz < 300;
    if (E) {
      const da = mit || E.gerufen || E.ab > 0 || heiter(zeit) && amPlatz < (FERN ? 1400 : 2600), x0 = E.x, z0 = E.z; if (E.steht && !mit && Math.abs(E.y - H(E.x, E.z)) > .05) E.y = H(E.x, E.z); if (sitzt && dt) fahren(dt, gas, brems); else E.an = false; if (dt) E.tempo += (Math.min(60, Math.hypot(E.x - x0, E.z - z0) / dt) - E.tempo) * Math.min(1, dt * 2);
      if (!da) E.B.g.visible = false; else { const w = E.steht ? .004 : .014; E.B.malen(E.x, E.y, E.z, 0, E.art, E.an, zeit, dt); E.B.g.rotation.set(Math.sin(uhr * .6) * w, -E.kurs, Math.cos(uhr * .47) * w, 'YXZ'); if (E.an) laut = Math.max(laut, klemm(1 - Math.hypot(E.x - R.x, E.z - R.z) / 300, 0, 1) * .9); }
      if (da && Math.hypot(E.x - R.x, E.z - R.z) < 220) { leute ||= new Mannschaft.Gruppe(2); leute.leeren(E.x, E.z); const [a, b] = neben(-.42, -.12), [c, d] = neben(.38, .16); if (weitVon(a, b) > 1.3) leute.dazu(E.an ? 'brenner' : 'korb', (uhr * .15) % 1, a, E.y + .06, b, E.kurs + (E.an ? .5 : -.5), PILOT, .3); if (sitzt && weitVon(c, d) > 1.3) { const f = MeinRad.bau(MeinRad.wahl).jacke || JACKEN[Mit.ich ? Mit.ich.nr : 0]; if (jacke?.f !== f) jacke = { f, c: new THREE.Color(f) }; leute.dazu('korb', (uhr * .17 + .4) % 1, c, E.y + .06, d, E.kurs + .15, jacke.c, .62); } leute.fertig(); } else if (leute) { leute.leeren(R.x, R.z); leute.fertig(); }
      if (sitzt) { if (E.steht) Tun.biete('Aussteigen', aussteigen); else if (E.y - H(E.x, E.z) > 90) { const i = SCHNELL.indexOf(E.schub), m = SCHNELL[(i + 1) % SCHNELL.length]; Tun.biete(m === 1 ? 'Normales Tempo' : m > 3 ? 'Noch schneller' : 'Schneller', () => { E.schub = m; S.melde({ 1: 'Normales Tempo', 3: 'Dreimal so schnell', 8: 'Achtmal so schnell' }[m]); }); } }
      else if (faehrt && !mit && da && E.steht && !Fahrgast.dabei && !Kanu.an && !Trecker.an && Math.abs(R.v) < 5 && Math.hypot(E.x - R.x, E.z - R.z) < 9) Tun.biete('Ballonfahrt', () => einsteigen(R), 2);
    }
    if (ui !== sitzt) { ui = sitzt; document.body.classList.toggle('flug', ui); $('gas').textContent = ui ? 'Brenner' : 'Treten'; $('bremse').textContent = ui ? 'Sinken' : 'Bremse'; if (!ui) $('b-landen').hidden = true; } if (ui && $('b-landen').hidden === !E.steht) $('b-landen').hidden = E.steht; Klang.brenner(laut);
    const da = new Set(); for (const f of freunde || []) if (f.ballon != null) { let F = fremd.get(f.id); if (!F) fremd.set(f.id, F = bauen(true)); const c = Math.cos(f.kurs), s = Math.sin(f.kurs); F.malen(f.x - c * 1.12, f.y - .3, f.z - s * 1.12, 0, f.ballon % MUSTER.length, brennt(uhr + f.id.length * 5), zeit, dt); F.g.rotation.set(0, -f.kurs, 0); da.add(f.id); } for (const [id, F] of fremd) if (!da.has(id)) F.g.visible = false; // Mitfahrende in ihrem eigenen Ballon
  }
  const PILOT = new THREE.Color('#2b5d8c'), AUGE = new THREE.Vector3(), weitVon = (x, z) => kam.position.distanceTo(AUGE.set(x, E.y + 1.6, z)); // wer vor der Kamera stünde, wird nicht gezeichnet
  const blockt = (x, z) => !!E && E.B.g.visible && E.steht && Math.abs(E.x - x) < 2 && Math.abs(E.z - z) < 2 && Math.hypot(E.x - x, E.z - z) < 1.25;
  return { bild, stelle, blockt, start, einsteigen, aussteigen, landen, anbinden: s => { S = s; }, darunter, WIESE, get g() { return zug && zug.g; }, get ort() { return zug && zug.g.visible ? zug.g.position : null; }, get jetzt() { const { tag, sek } = Fahrplan.jetzt(); return stelle(tag * 86400 + sek); }, get eigen() { return E; }, /** man sitzt im Korb */ get sitzt() { return !!E && Fahrgast.dabei === wagen && Fahrgast.sitzt; }, kode: () => 40 + E.art };
})();
