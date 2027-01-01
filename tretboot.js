'use strict';
// Tretboote: der Verleih am Holzsteg hinten im Stadthafen (Lage aus OpenStreetMap), selbst treten und lenken, dazu andere Boote im Hafen und auf der Ruhr.
// Fahren, Anstoßen und Ufer rechnet das Kanu (kanu.js), hier stehen Aussehen, Verleih und die anderen Boote. Das Rad wartet solange am Steg.
const Tretboot = (() => {
  const PI = Math.PI, klemm = (v, a, b) => Math.min(b, Math.max(a, v)), STEG = 32.95, LANG = 3.5, BREIT = 1.62, TON = ['#d5e0e3', '#8d949c', '#2a3138', '#a3adb2'];
  const AB = [-3254.5, 564.5, -1.05] /* hier geht es los, Bug zur Hafenausfahrt */, LAND = [-3254.3, 577.9, 1.571] /* hier steht man wieder auf dem Steg */, RAD = [-3251.2, 578.75, 1.45], FARBEN = ['#d99a12', '#a92a24', '#1d5f9a', '#2b7a45', '#c9601f', '#b9bdb8'];
  const LIEGT = [[-3256.6, 574.9, PI, 0], [-3254.5, 575, PI, 1], [-3252.4, 574.9, PI, 2], [-3260.1, 574.6, PI, 3]]; // x, z, Kurs, Farbe der Boote am Steg, Heck zum Becken
  const RUMPF = [[1.75, 0], [-1.75, 0], [1.65, .62], [1.65, -.62], [-1.65, .7], [-1.65, -.7], [0, .84], [0, -.84]];
  let S = null, steht = null, leute = null, flotte = null, uhr = 0;

  // ---------- Aussehen: x nach rechts, Bug nach -z, y = 0 am Wasserspiegel
  const kiste = (b, h, t, x, y, z) => new THREE.BoxGeometry(b, h, t).translate(x, y, z), rohr = (a, b, r, n = 6) => new THREE.CylinderGeometry(1, 1, 1, n).applyMatrix4(Mannschaft.stab(new THREE.Vector3(...a), new THREE.Vector3(...b), r));
  function haut(R) { const p = [], I = [], n = R[0].length; for (const r of R) for (const e of r) p.push(...e); for (let i = 1; i < R.length; i++) for (let j = 1; j < n; j++) { const a = (i - 1) * n + j, b = i * n + j; I.push(a - 1, a, b, a - 1, b, b - 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }
  /** Zwei Schwimmer, Deck, vorn zwei Sitze mit Tretkurbel, hinten eine Bank gegen die Fahrtrichtung, darunter das Schaufelrad */
  function boot(farbe) {
    const T = [], N = 18, hell = '#cfcdc4', grau = '#9aa1a6', dunkel = '#2b3036';
    for (const s of [-1, 1]) { const R = []; for (let i = 0; i <= N; i++) { const f = -1 + 2 * i / N, vorn = Math.max(0, -f), w = .25 * Math.max(.04, 1 - Math.abs(f) ** (f < 0 ? 3.2 : 7)) ** .55, unten = -.17 + .3 * Math.max(0, (vorn - .45) / .55) ** 2, oben = .25 + .13 * vorn ** 3, m = (oben + unten) / 2, h = (oben - unten) / 2, r = []; for (let k = 0; k <= 12; k++) { const a = k / 12 * 2 * PI, c = Math.cos(a), q = Math.sin(a); r.push([s * .56 + w * Math.sign(c) * Math.abs(c) ** .6, m + h * Math.sign(q) * Math.abs(q) ** .6, f * LANG / 2]); } R.push(r); } for (const e of [R[0], R[N]]) { const m = e.slice(0, 12).reduce((a, q) => [a[0] + q[0] / 12, a[1] + q[1] / 12, a[2] + q[2] / 12], [0, 0, 0]), zu = e.map(() => m); if (e === R[0]) R.unshift(zu); else R.push(zu); } T.push([haut(R), farbe]); /* Bug und Heck geschlossen */ T.push([kiste(.5, .035, 2.9, s * .56, .262, .12), hell]); }
    T.push([kiste(1.24, .06, 2.5, 0, .24, .3), hell], [kiste(1.3, .09, .12, 0, .285, -.9), farbe]);
    for (const s of [-1, 1]) { const x = s * .37; T.push([kiste(.5, .07, .46, x, .47, .16), farbe], [kiste(.44, .2, .4, x, .36, .18), hell], [kiste(.5, .52, .06, 0, 0, 0).rotateX(.2).translate(x, .74, .44), farbe]); }
    T.push([kiste(1.3, .07, .42, 0, .47, .86), farbe], [kiste(1.24, .2, .36, 0, .36, .84), hell], [kiste(1.3, .46, .06, 0, 0, 0).rotateX(-.16).translate(0, .71, .6), farbe]);
    T.push([kiste(.2, .2, .2, 0, .36, -.56), grau], [rohr([-.62, .42, -.56], [.62, .42, -.56], .02), grau], [rohr([0, .28, -.2], [0, .74, -.06], .018), dunkel], [new THREE.SphereGeometry(.04, 8, 6).translate(0, .76, -.055), dunkel]);
    T.push([new THREE.CylinderGeometry(.33, .33, .5, 16).rotateZ(PI / 2).translate(0, .2, 1.3), hell]); // Kasten über dem Schaufelrad
    for (const s of [-1, 1]) { T.push([rohr([s * .74, .27, -.95], [s * .74, .6, -.8], .016), grau], [rohr([s * .74, .6, -.8], [s * .74, .62, .5], .016), grau], [rohr([s * .74, .62, .5], [s * .74, .27, .62], .016), grau], [new THREE.SphereGeometry(.09, 8, 6).scale(1, 1.3, 1).translate(s * .84, .16, .9), '#f4f3ee']); }
    return T;
  }
  let stoff = null; const mat = () => stoff ||= pbr({ vertexColors: true, roughness: .42, side: THREE.DoubleSide }), netz = T => { const m = new THREE.Mesh(Wehre.netz(T), mat()); m.castShadow = m.receiveShadow = true; return m; };
  /** Ein Boot mit Kielwasser; B.sitz(…) setzt die Leute hinein */
  function rumpf(farbe) { const g = new THREE.Group(), w = Kanu.spur(); g.add(netz(boot(farbe)), w); w.scale.set(.9, 1, .75); w.position.z = .6; szene.add(g); return { g, w }; }
  const HAUTFARBE = JACKEN.map(f => new THREE.Color(f)), gruppe = () => leute ||= new Mannschaft.Gruppe(24), mine = [];
  /** Wer sitzt wo: [Haltung, x, z, rückwärts] */
  const SITZ = [['tretL', -.37, .2, 0], ['tretR', .37, .2, 0], ['gast', -.34, .8, PI], ['gast', .34, .8, PI]];
  const besetzen = (l, x, y, z, k, ph, neig = 0) => { const s = Math.sin(k), c = Math.cos(k); for (const [platz, f, saat] of l) { const [art, q, v, um] = SITZ[platz]; leute.dazu(art, art === 'gast' ? (uhr * .2 + saat) % 1 : (ph + (platz ? .5 : 0)) % 1, x + c * q - s * v, y + (um ? .1 : 0) - q * neig, z + s * q + c * v, k + um, f, saat, um ? .9 : .97 + saat * .05); } };

  /** Das eigene Boot und die Boote der Mitfahrenden, mit denselben Aufrufen wie beim Kanu */
  function bauen(nr = 0, o = {}) {
    const B = rumpf(FARBEN[(nr + 2) % FARBEN.length]), f = new THREE.Color(o.jacke || JACKEN[nr % JACKEN.length]); let ph = .2, halb = 0; B.letzt = 0;
    B.malen = (dt, x, y, z, kurs, neig, v, art, s, kraft = 1) => {
      const t = performance.now() / 1000, n = neig * .5 + Math.sin(t * 1.1 + z) * .008; B.g.position.set(x, y + Math.sin(t * 1.2 + x) * .012, z); B.g.rotation.set(Math.sin(t * .8) * .005, -kurs, n, 'YXZ'); ph += dt * (art === 1 ? .62 + .25 * kraft : art === -1 ? -.55 : 0); ph = (ph % 1 + 1) % 1;
      B.w.visible = v > .25; B.w.material.opacity = klemm((v - .2) * .45, 0, .8); B.w.material.color.set(TON[zeit]); B.da = B.g.visible ? [x, B.g.position.y, z, kurs, ph, n] : null; const h = ph * 2 | 0, neu = h !== halb && !!art; halb = h; return neu; };
    B.abbauen = () => { szene.remove(B.g); B.g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.material !== stoff) o.material.dispose(); } }); const i = mine.indexOf(B); if (i >= 0) mine.splice(i, 1); };
    B.wer = [[0, f, (nr * .31 + .59) % 1]]; mine.push(B); return B;
  }

  // ---------- Verleih am Steg: Boote, Schild, Schwimmwesten
  function schild() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const q = c.getContext('2d'); q.fillStyle = '#0b4a9c'; q.fillRect(0, 0, 512, 256); q.strokeStyle = q.fillStyle = '#fff'; q.lineWidth = 8; q.strokeRect(10, 10, 492, 236); q.textAlign = 'center'; q.font = '800 66px Overpass,sans-serif'; q.fillText('TRETBOOTE', 256, 88, 460); q.font = '600 34px Overpass,sans-serif'; q.fillText('Verleih', 256, 130);
    q.lineWidth = 9; q.lineJoin = 'round'; q.beginPath(); q.moveTo(150, 196); q.lineTo(362, 196); q.quadraticCurveTo(350, 222, 320, 222); q.lineTo(186, 222); q.quadraticCurveTo(156, 222, 150, 196); q.fill(); for (const x of [215, 275]) { q.beginPath(); q.arc(x, 156, 11, 0, 7); q.fill(); q.beginPath(); q.moveTo(x, 170); q.lineTo(x - 4, 194); q.lineTo(x + 32, 186); q.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  function verleih() {
    steht = new THREE.Group(); steht.position.set(-3255, 0, 576); const T = [], y = H(AB[0], AB[1]); steht.boote = netz(LIEGT.flatMap(([x, z, k, f]) => boot(FARBEN[f]).map(([g, c]) => [g.rotateY(-k).translate(x + 3255, 0, z - 576), c]))); steht.boote.position.y = y; steht.add(steht.boote);
    const zW = x => 577.5 + (x + 3300.6) * .0447 - 576, an = (x, h, d) => [x + 3255, STEG + h, zW(x) - d]; // zW: Mauer hinter dem Steg
    for (const x of [-3260.6, -3258.9]) T.push([rohr(an(x, 0, .25), an(x, 1.15, .25), .03), '#5d5140']); T.push([rohr(an(-3260.6, 1.12, .25), an(-3258.9, 1.12, .25), .022), '#8b9196']); // Stange mit Schwimmwesten
    for (let i = 0; i < 6; i++) { const [a, b, c] = an(-3260.4 + i * .27, .82, .25), f = i % 3 ? '#e8622a' : '#e9c21d'; T.push([kiste(.2, .46, .13, a, b, c), f], [kiste(.205, .035, .135, a, b - .06, c), '#22262c']); }
    { const [a, b, c] = an(-3257.6, 0, .42); T.push([kiste(1, .05, .5, a, b + .82, c), '#a27442'], [kiste(.9, .8, .42, a, b + .4, c), '#2f5d8a'], [kiste(.24, .05, .18, a + .2, b + .87, c), '#eceae2']); } // Tresen
    steht.add(netz(T)); const t = schild(), m = pbr({ map: t, roughness: .5 }), [a, b, c] = an(-3255.4, 0, .1), tafel = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .75), m); tafel.position.set(a, b + 1.05, c - .03); tafel.rotation.y = PI; steht.add(tafel);
    szene.add(steht); return steht;
  }

  // ---------- Die anderen Boote: zwei Rundwege, hin rechts, zurück rechts, die Uhr bestimmt den Ort
  const TEMPO = 1.25, WEGE = [
    { p: [[-3281, 552.5], [-3297.5, 541.4], [-3311, 535], [-3319, 520], [-3320.5, 495], [-3318.5, 465], [-3313.6, 430], [-3311.5, 385], [-3312, 367], [-3318, 343], [-3320, 320], [-3324, 285], [-3336, 240], [-3349, 200]], ab: [0, .27, .55, .8] },
    { p: [[-3327, 596], [-3326, 640], [-3330, 690], [-3336, 740]], ab: [.1, .6] }];
  const SEITE = 2.3; let bahnen = null;
  /** Punkte im Abstand von 1 m auf dem Hin- und Rückweg: [x, z, Kurs] */
  function bahn(W) {
    const L = [], k = new THREE.CatmullRomCurve3(W.p.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), n = Math.round(k.getLength()), P = [], Q = []; for (let i = 0; i <= n; i++) { const p = k.getPointAt(i / n), t = k.getTangentAt(i / n); P.push([p.x - t.z * SEITE, p.z + t.x * SEITE]); Q.push([p.x + t.z * SEITE, p.z - t.x * SEITE]); }
    const bogen = (i, r) => { const p = k.getPointAt(i), t = k.getTangentAt(i), o = [], m = Math.round(PI * SEITE); for (let j = 1; j < m; j++) { const a = j / m * PI, q = Math.cos(a) * SEITE * r, v = Math.sin(a) * SEITE * r; o.push([p.x - t.z * q + t.x * v, p.z + t.x * q + t.z * v]); } return o; };
    L.push(...P, ...bogen(1, 1), ...Q.reverse(), ...bogen(0, -1)); return L.map(([x, z], i) => { const a = L[(i + 1) % L.length], b = L[(i + L.length - 1) % L.length]; return [x, z, Math.atan2(a[0] - b[0], b[1] - a[1])]; });
  }
  const stelle = (L, u) => { u = ((u % L.length) + L.length) % L.length; const i = u | 0, f = u - i, a = L[i], b = L[(i + 1) % L.length], d = Math.atan2(Math.sin(b[2] - a[2]), Math.cos(b[2] - a[2])); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + d * f]; };
  /** April bis Oktober bei Tag oder Abend, nicht bei Regen und Nacht */
  const wetter = zeit => { const t = Jahr.tag; return zeit < 2 && t > 95 && t < 300; };
  function andere(dt, R, zeit) {
    const nah = Math.hypot(R.x + 3320, R.z - 450) < (FERN ? 620 : 900) && wetter(zeit) && !!Flotte.A; if (!nah) { if (flotte) for (const B of flotte) { B.ort = null; B.g.visible = false; } return; }
    bahnen ||= WEGE.map(bahn); if (!flotte) { let nr = 0; flotte = WEGE.flatMap((W, w) => W.ab.map(f => { const i = nr++, B = rumpf(FARBEN[(i + 1) % FARBEN.length]); Object.assign(B, { L: bahnen[w], f, verzug: 0, v: TEMPO, ph: i * .37, y: null }); B.wer = [[0], [1], ...(i % 3 === 0 ? [[2], [3]] : i % 3 === 1 ? [[2]] : [])].map(([p], j) => [p, HAUTFARBE[(i * 3 + j * 5) % 8], (i * .23 + j * .377 + .05) % 1]); return B; })); }
    const { sek } = Fahrplan.jetzt(); for (const B of flotte) {
      const u = sek * TEMPO + B.f * B.L.length - B.verzug, P = stelle(B.L, u); let halt = false; if (Kanu.an && Math.hypot(P[0] - R.x, P[1] - R.z) < 16) for (let d = 1; d < 8 && !halt; d += 1.5) { const Q = stelle(B.L, u + d); halt = Math.hypot(Q[0] - R.x, Q[1] - R.z) < 2.9; }
      for (const C of flotte) if (C !== B && C.ort && C.L === B.L) { const d = (((C.u - u) % B.L.length) + B.L.length) % B.L.length; if (d > 0 && d < 7) halt = true; } B.u = u; // nicht auffahren
      B.v += ((halt ? 0 : B.verzug > 1 ? TEMPO * 1.12 : TEMPO) - B.v) * Math.min(1, dt * 1.2); B.verzug = Math.max(0, B.verzug + (TEMPO - B.v) * dt); if (B.verzug > 400) B.verzug = 0;
      B.weit = Math.hypot(P[0] - R.x, P[1] - R.z); B.ort = P; if (B.weit > (FERN ? 300 : 550) || !kachelBei(P[0], P[1])) { B.g.visible = false; continue; } const y = H(P[0], P[1]); B.y = B.y == null || Math.abs(B.y - y) > 1 ? y : B.y + (y - B.y) * Math.min(1, dt * 1.5); const n = Math.sin(uhr * 1.1 + B.f * 20) * .012; B.g.visible = true; B.g.position.set(P[0], B.y + Math.sin(uhr * 1.3 + B.f * 30) * .012, P[1]); B.g.rotation.set(0, -P[2], n, 'YXZ');
      const vor = B.ph * 2 | 0; B.ph += dt * .62 * B.v / TEMPO; if ((B.ph * 2 | 0) !== vor && B.weit < 30) Klang.platsch(.22 * (1 - B.weit / 30)); B.w.visible = B.v > .3; B.w.material.opacity = klemm(B.v * .32, 0, .5); B.w.material.color.set(TON[zeit]); if (B.weit < (FERN ? 110 : 220)) besetzen(B.wer, P[0], B.g.position.y, P[1], P[2], B.ph, n); }
  }

  // ---------- Ablauf
  const amVerleih = R => Math.hypot(R.x + 3254.5, R.z - 569) < 11;
  function bild(dt, R, zeit, faehrt) {
    uhr += dt; const w = Math.hypot(R.x + 3255, R.z - 576), da = w < (FERN ? 450 : 800); if (da && !steht && fertigUm(-3255, 572, 20)) verleih(); if (steht) { steht.visible = da; if (da) { const y = H(AB[0], AB[1]); steht.boote.position.y = y + Math.sin(uhr * 1.1) * .008; } } // die Boote folgen dem Wasserstand
    if (da || mine.length || flotte) { gruppe().leeren(R.x, R.z); andere(dt, R, zeit); for (const B of mine) if (B.da && B.g.visible && !(B.g === (Kanu.boot || {}).g && !Kanu.sichtbar)) besetzen(B.wer, B.da[0], B.da[1], B.da[2], B.da[3], B.da[4], B.da[5]); leute.fertig(); }
    if (!faehrt || Kanu.wechselt) return;
    if (Kanu.fahr === FAHR) { if (Math.abs(R.v) < 1.6 && amVerleih(R)) Tun.biete('Tretboot zurückgeben', () => zurueck(R), -2); else if (Math.abs(R.v) < .6) Tun.biete('Zurück zum Verleih', () => zurueck(R), -1); return; }
    if (Kanu.an || Fahrgast.dabei || Trecker.an || Aufzug.fahrt || Math.abs(R.v) > 5) return; const d = Math.hypot(R.x - LAND[0], R.z - LAND[1]); if (d < 7.5 && Math.abs(R.y - STEG) < .9) Tun.biete('Tretboot ausleihen', () => losfahren(R), 1 + d * .1);
  }
  const losfahren = R => Kanu.ausleihen(R, AB, 'Treten und lenken wie beim Rad. Dein Rad wartet hier am Steg', FAHR);
  const zurueck = R => Kanu.blende(() => { S.stellen(LAND[0], LAND[1], LAND[2], STEG); S.melde('Tretboot zurückgegeben, weiter mit dem Rad'); });
  const start = () => [...LAND, STEG];
  /** Für Kanu und Tretboot: Boote am Steg und unterwegs */
  function blockt(x, z) {
    const in_ = (bx, bz, k, r = .08) => { const dx = x - bx, dz = z - bz; if (Math.abs(dx) + Math.abs(dz) > 4) return false; const s = Math.sin(k), c = -Math.cos(k); return Math.abs(dx * s + dz * c) < LANG / 2 + r && Math.abs(dz * s - dx * c) < BREIT / 2 + r; };
    if (x > -3264 && x < -3248 && z > 566 && z < 579 && LIEGT.some(([a, b, k]) => in_(a, b, k))) return true; return !!flotte && flotte.some(B => B.ort && B.g.visible && in_(...B.ort));
  }
  /** Ein fahrendes Boot schiebt das eigene sanft zur Seite */
  function schieben(x, z, dt) { if (flotte) for (const B of flotte) if (B.ort && B.g.visible) { const s = Math.sin(B.ort[2]), c = -Math.cos(B.ort[2]), dx = x - B.ort[0], dz = z - B.ort[1], l = dx * s + dz * c, q = dz * s - dx * c; if (Math.abs(l) < 6.2 && Math.abs(q) < 2.05) { let v = q < 0 ? -1 : 1; if (!Kanu.nass(x - c * v * 2.6, z + s * v * 2.6)) v = -v; const r = v * 1.5 * dt; return [-c * r, s * r]; } } return null; }
  const FAHR = Kanu.art({ von: 14, bis: 18, bauen, RUMPF, knopf: 'Treten', brems: 'Bremse', dem: 'dem Tretboot', innen: 'Blick aus dem Tretboot', titel: 'Tretboot auf der Ruhr', rad: [RAD[0], STEG, RAD[1], RAD[2]], kam: { nah: 6.2, fern: 11, hoch: 2.15, vorn: .02, auge: 1.42, tief: .7 },
    mass: { soll: [1.9, 2.7], schub: [.8, 1.15], zurueck: [1.5, .7, -1.1, -.9], roll: [.2, .16], max: 2.8, lenk: [.6, .3, .3, .1], schlag: .05, stoss: 1.3 } });
  return { bild, bauen, blockt, schieben, start, losfahren, zurueck, RUMPF, AB, LAND, WEGE, bahn, anbinden: s => { S = s; }, get boote() { return flotte; }, get verleih() { return steht; } };
})();
