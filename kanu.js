'use strict';
// Kanu auf der Ruhr: am Steg einsteigen, selbst paddeln, an jedem flachen Ufer wieder aussteigen. Das Rad liegt zerlegt im Boot.
// Die Ruhr hat drei Wasserstände. Dazwischen liegen die Schleuse und zwei Wehre, dort wird das Boot umgetragen.
const Kanu = (() => {
  const LANG = 4.9, HALB = .44, SITZ = [0, .3, 1.05], MATT = '#6f6a5f', zz = (a, b) => a + Math.random() * (b - a), klemm = (v, a, b) => Math.min(b, Math.max(a, v)), weich = f => { f = klemm(f, 0, 1); return f * f * (3 - 2 * f); }, dreh = a => Math.atan2(Math.sin(a), Math.cos(a));
  // land: Stelle am Weg; zum Wasser zeigt der Steg in Richtung w (0 = Norden, im Uhrzeigersinn)
  const STEGE = [
    { n: 'Wasserbahnhof', x: -3361.7, z: 1258.8, w: 1.571 }, { n: 'Stadthafen', x: -3300.1, z: 549, w: -2.09 }, { n: 'Schloss Broich', x: -3383.5, z: 511.1, w: 2.356 }, { n: 'Mendener Brücke', x: -2525.3, z: 2365.8, w: -2.618 },
    { n: 'Bootshaus Mendener Straße', x: -2142.4, z: 2845.1, w: -2.094 }, { n: 'Hahnenfähre', x: -2040.3, z: 3401.9, w: -1.309 }, { n: 'Am Damm', x: -2345.6, z: 4232, w: 1.571 }, { n: 'Mintard', x: -1383.7, z: 6351.4, w: .785 }];
  // Umtragen: Oberwasser und Unterwasser, jeweils x, z, Kurs nach dem Einsetzen
  const TRAGEN = [{ n: 'Schleuse', o: [-3338.6, 1086, Math.PI], u: [-3338.6, 985, 0] }, { n: 'Kahlenbergwehr', o: [-3372, 2172, 2.2], u: [-3436, 2100, -.75] }, { n: 'Broicher Wehr', o: [-3511, 800, Math.PI], u: [-3466, 822, 1.2] }];
  const TORE = [[-3341.7, 1065.4, -3335.9, 1065.4], [-3341.7, 1005.6, -3335.2, 1005.6], [-6620.2, -1063.4, -6622.1, -1048.2]]; // geschlossene Schleusentore
  const ORTE = [['am Raffelberg', -5800, -1150], ['bei Speldorf', -4900, -850], ['unter der Konrad-Adenauer-Brücke', -3470, 90], ['bei Styrum', -4200, -620], ['am Stadthafen', -3310, 560], ['am Schloss Broich', -3376, 500], ['an der Schloßbrücke', -3400, 660], ['unter dem Radschnellweg', -3350, 332], ['an der Schleuseninsel', -3400, 900], ['am Wasserbahnhof', -3350, 1200], ['am Kahlenberg', -3340, 1900], ['am Kahlenbergwehr', -3390, 2170], ['an der Mendener Brücke', -2500, 2440], ['am Bootshaus', -2175, 2850], ['in den Saarner Auen', -2070, 3150], ['an der Hahnenfähre', -2048, 3350], ['in den Saarner Auen', -2250, 3850], ['Am Damm', -2336, 4200], ['in den Mintarder Auen', -2100, 4800], ['in den Mintarder Auen', -1750, 5480], ['unter der Ruhrtalbrücke', -1480, 6130], ['in Mintard', -1375, 6325], ['oberhalb von Mintard', -800, 6700]];
  let S = null, an = false, boot = null, pegel = 0, land = null, landTakt = 0, seite = 1, warnung = 0, schub = 0, wechsel = null, fahr = null, sichtbar = true; const ringe = [];
  /** Andere Boote, die das Kanu ersetzen: Tretboot, Jetski, Wasserski … fahr ist das Boot, in dem man gerade sitzt, null heißt Kanu. Felder:
      von, bis (Kode für die Mitfahrenden), bauen, RUMPF, knopf, brems (Beschriftung), dem, innen (Kameratexte), titel, kam { nah, fern, hoch, vorn, auge, tief }, rad (wartet an Land), maß (Fahrwerte), wahlweise schritt, kode, ab */
  const BOOTE = [], MASS = { soll: [3.1, 4.4], schub: [.8, 1.15], zurueck: [1.5, .7, -1.1, -1.2], roll: [.1, .05], max: 4.6, lenk: [.62, .72, .4, .1], schlag: .05, stoss: 1.3 }, KAM = { nah: 6.2, fern: 11, hoch: 2.15, vorn: -.85, auge: 1.2, tief: .7 };

  // ---------- Wo Wasser ist
  function nass(x, z) { const T = kachelBei(x, z); if (!T || !T.maske) return false; const m = T.maske[((z - T.kz * K + 40) * T.ms | 0) * T.MP + ((x - T.kx * K + 40) * T.ms | 0)]; return !!(m & 2) && !(m & 1); }
  const strecke = (x, z, [a, b, c, d]) => { const ux = c - a, uz = d - b, f = klemm(((x - a) * ux + (z - b) * uz) / (ux * ux + uz * uz), 0, 1); return Math.hypot(x - a - ux * f, z - b - uz * f); };
  /** Rumpf eines Schiffs der Weißen Flotte */
  function imSchiff(x, z, rand = .3) { for (const F of [Flotte.A, Flotte.B]) { if (F.x == null || Math.abs(F.x - x) + Math.abs(F.z - z) > 40) continue; const s = Math.sin(F.kurs), c = -Math.cos(F.kurs), dx = x - F.x, dz = z - F.z; if (Math.abs(dx * s + dz * c) < F.lang / 2 + rand && Math.abs(dx * -c + dz * s) < 2.6 + rand) return true; } return false; }
  function frei(x, z) {
    if (!nass(x, z) || Math.abs(H(x, z) - pegel) > .34 || imSchiff(x, z) || Drachen.blockt(x, z) || Drachen.sperrt(x, z) || Ruderer.blockt(x, z) || Tretboot.blockt(x, z) || Wassersport.blockt(x, z) || Bruecken.pfeiler(x, z, pegel)) return false; const y = pegel + .1; for (const t of TORE) if (strecke(x, z, t) < .6) return false;
    for (const s of STEGE) if (s.bis && Math.abs(x - s.x) + Math.abs(z - s.z) < 30 && strecke(x, z, [s.x, s.z, ...s.bis]) < .85) return false;
    for (const h of Flotte.HALT) if (h.kopf && Math.hypot(h.kopf[0] - x, h.kopf[1] - z) < 7) { const s = Math.sin(h.r), c = Math.cos(h.r), dx = x - h.kopf[0], dz = z - h.kopf[1]; if (Math.abs(dx * c + dz * s) < 1.4 && Math.abs(-dx * s + dz * c) < h.lang / 2 + .3) return false; }
    return !Ufer.blockt(x, z, y) && !Hafen.blockt(x, z, y) && !Promenade.blockt(x, z, y);
  }
  /** Punkte am Rumpf: vor (Bug positiv), quer (rechts positiv) */
  const RUMPF = [[2.4, 0], [-2.4, 0], [1.4, .42], [1.4, -.42], [-1.4, .42], [-1.4, -.42], [0, .5], [0, -.5]];
  const passt = (x, z, k) => { const s = Math.sin(k), c = -Math.cos(k); return frei(x, z) && RUMPF.every(([v, q]) => frei(x + s * v - c * q, z + c * v + s * q)); };
  /** Wasserspiegel ringsum: die mittlere Höhe, damit weder das ansteigende Ufer noch das Gefälle am Wehr zählt */
  function pegelHier(x, z, um = H(x, z)) { const l = [H(x, z)]; for (const r of [5, 11]) for (let i = 0; i < 8; i++) { const u = x + Math.cos(i * .785) * r, o = z + Math.sin(i * .785) * r; if (nass(u, o)) { const q = H(u, o); if (Math.abs(q - um) < .7) l.push(q); } } return l.sort((a, b) => a - b)[l.length >> 1]; }

  // ---------- Aussehen: x nach rechts, Bug nach -z, y = 0 am Wasserspiegel
  const gemischt = new THREE.Vector3(), hoch = new THREE.Vector3(0, 1, 0);
  /** Hülle aus Punktreihen */
  function haut(R) { const p = []; for (let i = 1; i < R.length; i++) for (let j = 1; j < R[i].length; j++) { const a = R[i - 1][j - 1], b = R[i - 1][j], c = R[i][j], d = R[i][j - 1]; p.push(...a, ...b, ...c, ...a, ...c, ...d); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; }
  function stab(a, b, r, r2 = r, n = 8) { const d = gemischt.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), g = new THREE.CylinderGeometry(r2, r, l, n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(hoch, d.divideScalar(l))); return g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); }
  const kugel = (x, y, z, a, b = a, c = a) => new THREE.SphereGeometry(1, 12, 8).scale(a, b, c).translate(x, y, z), kiste = (b, h, t, x, y, z) => new THREE.BoxGeometry(b, h, t).translate(x, y, z);
  const breite = f => HALB * Math.max(.02, 1 - Math.abs(f) ** 2.6) ** .75, bord = f => .27 + .2 * Math.abs(f) ** 3.2; // f von -1 (Bug) bis 1 (Heck)
  function rumpf(T, farbe) {
    const N = 22, F = Array.from({ length: N + 1 }, (_, i) => -1 + 2 * i / N), Z = f => f * LANG / 2, schnitt = (f, w, tief, dick) => { const b = breite(f) * w, o = bord(f) - dick, r = []; for (let k = -5; k <= 5; k++) { const a = k / 5; r.push([b * Math.sign(a) * Math.min(1, Math.abs(a) * 1.55) ** .7, tief + (o - tief) * Math.max(0, Math.abs(a) * 1.25 - .25) ** 1.5, Z(f) * (1 - .035 * (1 - Math.abs(a)) * Math.abs(f) ** 6)]); } return r; };
    T.push([haut(F.map(f => schnitt(f, 1, -.11, 0))), farbe], [haut(F.map(f => schnitt(f, .955, .045, .012)).reverse()), '#a27442']);
    for (const s of [-1, 1]) for (let i = 1; i <= N; i++) { const a = F[i - 1], b = F[i]; T.push([stab([s * breite(a), bord(a), Z(a)], [s * breite(b), bord(b), Z(b)], .017, .017, 5), '#6b4320']); }
    for (const [f, b] of [[SITZ[2], .24], [-1.15, .24]]) { const w = breite(f * 2 / LANG) * .97; T.push([kiste(w * 2, .025, b, 0, .235, f), '#8a5a2b']); } T.push([kiste(breite(0) * 1.96, .03, .06, 0, .25, 0), '#8a5a2b']);
    for (const s of [-1, 1]) { const w = breite(s * .86); T.push([haut([[[-w, bord(.86) + .005, Z(s * .86)], [0, bord(.98) + .01, Z(s * .985)]], [[w, bord(.86) + .005, Z(s * .86)], [0, bord(.98) + .01, Z(s * .985)]]]), '#6b4320']); }
  }
  /** Das zerlegte Rad: Rahmen und zwei Räder liegen vorn im Boot */
  function gepaeck(T, lack) {
    for (const [z, y, x] of [[-.62, .33, .03], [-1.02, .37, -.03]]) { T.push([new THREE.TorusGeometry(.32, .021, 6, 26).rotateX(Math.PI / 2 - .1).translate(x, y, z), '#17181a'], [new THREE.TorusGeometry(.3, .009, 4, 26).rotateX(Math.PI / 2 - .1).translate(x, y, z), '#b9bec3']); for (let i = 0; i < 7; i++) { const a = i * .449; T.push([stab([x + Math.cos(a) * .3, y, z + Math.sin(a) * .3], [x - Math.cos(a) * .3, y, z - Math.sin(a) * .3], .003, .003, 3), '#b9bec3']); } }
    const y = .3, a = [-.12, y, -.25], b = [.16, y, .15], c = [.14, y + .02, -.42], d = [-.2, y, .28]; for (const [p, q] of [[a, b], [b, c], [a, c], [a, d], [b, d]]) T.push([stab(p, q, .017), lack]);
    T.push([new THREE.CapsuleGeometry(.13, .22, 4, 10).rotateZ(Math.PI / 2).translate(0, .2, 1.62), '#2c5a7d']); // Packsack hinter dem Sitz
  }
  let stoff = null; const material = () => stoff ||= pbr({ vertexColors: true, roughness: .62, side: THREE.DoubleSide });
  const farbig = (T, ziel) => { const m = new THREE.Mesh(Wehre.netz(T), material()); m.castShadow = m.receiveShadow = true; ziel.add(m); return m; };
  const HAUT = '#c98f6b', OBER = .3, UNTER = .31, BLATT = 1.42;
  /** Paddler: Beine sitzen fest, Oberkörper dreht sich mit, beide Arme folgen dem Paddel */
  function paddler(g, jacke) {
    const [, sy, sz] = SITZ, U = []; for (const s of [-1, 1]) U.push([stab([s * .09, sy + .03, sz], [s * .2, sy + .16, sz - .42], .085, .062), '#1d2836'], [kugel(s * .2, sy + .16, sz - .42, .066), '#1d2836'], [stab([s * .2, sy + .16, sz - .42], [s * .16, .1, sz - .74], .06, .045), '#1d2836'], [kiste(.09, .07, .24, s * .16, .09, sz - .82), '#8a2d22']); U.push([kugel(0, sy + .04, sz, .17, .11, .14), '#1d2836']); farbig(U, g);
    const leib = new THREE.Group(); leib.position.set(0, sy + .04, sz); g.add(leib); const L = [[new THREE.CapsuleGeometry(.15, .3, 6, 14).scale(1.08, 1, .74).translate(0, .28, 0), jacke], [new THREE.CapsuleGeometry(.165, .2, 6, 14).scale(1.1, 1, .8).translate(0, .29, 0), '#e8622a'], [kiste(.03, .34, .02, 0, .3, -.135), '#30343a'], [kiste(.34, .035, .285, 0, .23, 0), '#30343a'], [stab([-.19, .5, 0], [.19, .5, 0], .075, .075), jacke], [stab([0, .5, 0], [0, .63, -.01], .05, .046), HAUT]];
    L.push([kugel(0, .73, -.02, .088, .118, .1), HAUT], [kugel(0, .755, .008, .096, .105, .104), '#3a281c'], [kugel(0, .715, -.122, .016, .02, .018), HAUT], [new THREE.SphereGeometry(.105, 14, 7, 0, 6.2832, 0, 1.45).scale(1, .95, 1.06).translate(0, .765, -.004), '#23405f'], [new THREE.CylinderGeometry(.075, .075, .012, 12).scale(1, 1, 1.15).translate(0, .785, -.11), '#23405f']); farbig(L, leib);
    const P = []; P.push([stab([0, 0, 0], [0, -.98, 0], .015), '#c79a5c'], [stab([-.055, 0, 0], [.055, 0, 0], .018), '#8a5a2b']); { const b = [[.94, .016], [1.02, .06], [1.12, .088], [1.3, .092], [1.4, .07], [BLATT, .03]]; for (const s of [-1, 1]) P.push([haut(b.map(([y, w]) => [[-w, -y, 0], [0, -y, s * .012], [w, -y, 0]])), '#d8b47a']); }
    const paddel = farbig(P, g), glied = (r, r2, f) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, 1, 8), pbr({ color: f, roughness: .65 })); m.castShadow = true; g.add(m); return m; };
    const arme = [-1, 1].map(s => ({ s, ober: glied(.058, .047, jacke), unter: glied(.046, .036, jacke), hand: (() => { const m = new THREE.Mesh(new THREE.SphereGeometry(.045, 8, 6), pbr({ color: HAUT, roughness: .6 })); g.add(m); return m; })() }));
    const v = new THREE.Vector3(), q = new THREE.Vector3(), e = new THREE.Vector3(), o = new THREE.Vector3(), t = new THREE.Vector3(), b = new THREE.Vector3(), spann = (m, a, c) => { q.copy(c).sub(a); const l = q.length(); m.position.copy(a).addScaledVector(q, .5); m.quaternion.setFromUnitVectors(hoch, q.divideScalar(l)); m.scale.set(1, l, 1); };
    /** ph: Stelle im Schlag (bis .5 im Wasser), s: Seite, wirkt: 0 Ruhe … 1 Schlag */
    return (ph, s, wirkt) => {
      const zug = ph < .5, f = zug ? weich(ph * 2) : 1 - weich(ph * 2 - 1), hub = zug ? 0 : Math.sin((ph - .5) * 6.2832), vorn = 1 - f; // f: 0 vorn … 1 hinten
      b.set(s * (.56 + hub * .22), -.3 + hub * .5 + (zug ? .16 * (2 * f - 1) ** 2 : .16), sz - 1 + f * 1.05); t.set(s * (.16 - hub * .05), sy + .82 + hub * .04 - f * .1, sz - .62 + f * .2);
      e.set(s * .62, .5, sz - .75); o.set(-s * .5, .56, sz - .36); b.lerp(e, 1 - wirkt); t.lerp(o, 1 - wirkt); v.copy(b).sub(t).normalize(); paddel.position.copy(t); paddel.quaternion.setFromUnitVectors(q.set(0, -1, 0), v); b.copy(t).addScaledVector(v, .78 - .1 * (1 - wirkt)); // untere Hand am Schaft
      leib.rotation.set(-(.1 + .26 * vorn) * wirkt - .04, -s * (.28 * vorn - .16) * wirkt, -s * .06 * wirkt); leib.updateMatrix();
      for (const A of arme) { const ziel = A.s === s ? b : t, S0 = e.set(A.s * .2, .49, 0).applyMatrix4(leib.matrix); q.copy(ziel).sub(S0); let d = q.length(); const M = OBER + UNTER - .01; A.hand.position.copy(ziel); const l = Math.min(d, M), h = Math.sqrt(Math.max(0, OBER * OBER - ((OBER * OBER - UNTER * UNTER + l * l) / (2 * l)) ** 2)), w = (OBER * OBER - UNTER * UNTER + l * l) / (2 * l); q.divideScalar(d); o.set(A.s * .55, -.8, .15); o.addScaledVector(q, -o.dot(q)).normalize(); const knick = v.copy(S0).addScaledVector(q, w).addScaledVector(o, h); spann(A.ober, S0, knick); o.copy(knick); spann(A.unter, o, ziel); }
    };
  }
  let wellenbild = null; function spur() {
    if (!wellenbild) { const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d'); for (let i = 0; i < 1500; i++) { const f = Math.random() ** 1.2, s = Math.random() < .5 ? -1 : 1, x = 64 + s * (5 + 50 * f + zz(-3, 3)), r = zz(.6, 1.8); g.fillStyle = `rgba(255,255,255,${(1 - f) ** 1.4 * zz(.05, .34)})`; g.beginPath(); g.ellipse(x, f * 250, r, r * zz(1.4, 4), s * -.25, 0, 7); g.fill(); } wellenbild = new THREE.CanvasTexture(c); wellenbild.colorSpace = THREE.SRGBColorSpace; }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 8).rotateX(-Math.PI / 2).translate(0, .035, 3.4), new THREE.MeshBasicMaterial({ map: wellenbild, transparent: true, depthWrite: false, opacity: 0 })); m.renderOrder = 3; return m;
  }
  const TON = ['#d5e0e3', '#8d949c', '#2a3138', '#a3adb2'];
  /** Ein Boot mit Paddler; o wie beim Rad: Farben für Lack und Jacke */
  function bauen(nr = 0, o = {}) {
    const g = new THREE.Group(), T = []; rumpf(T, o.lack && o.lack !== '#e3e4e0' ? o.lack : '#a8161c'); gepaeck(T, o.lack || '#0a3f94'); farbig(T, g); const rudern = paddler(g, o.jacke || JACKEN[nr % JACKEN.length]), welle = spur(); g.add(welle); szene.add(g); const B = { g, ph: 0, w: 0, s: 1, letzt: 0 };
    /** art: 0 Ruhe, 1 Schlag, -1 rückwärts, 2 bremsen; gibt true zurück, wenn das Blatt gerade eintaucht */
    B.malen = (dt, x, y, z, kurs, neig, v, art, s, kraft = 1) => {
      const t = performance.now() / 1000, alt = B.ph; let taucht = false; g.position.set(x, y + Math.sin(t * 1.3 + x) * .012, z); g.rotation.set(Math.sin(t * .9) * .006 - klemm(v * .004, 0, .02), -kurs, neig + Math.sin(t * 1.1 + z) * .012, 'YXZ'); B.w += ((art ? 1 : 0) - B.w) * Math.min(1, dt * 5); if (s !== B.s && (B.w < .15 || B.ph > .72 && B.ph < .9)) B.s = s;
      if (art === 2) B.ph += (.27 - B.ph) * Math.min(1, dt * 6); else if (art) { B.ph += dt * (.62 + .22 * kraft) * art; if (B.ph >= 1) { B.ph -= 1; taucht = true; } if (B.ph < 0) { B.ph += 1; taucht = true; } } else if (B.w < .02) B.ph = .95;
      rudern(B.ph, B.s, B.w); welle.material.opacity = klemm((Math.abs(v) - .3) * .28, 0, .75); welle.visible = v > .3; welle.material.color.set(TON[zeit]); if (taucht) tropfen(...B.blatt(), y); return taucht;
    };
    B.blatt = () => { const s = Math.sin(-g.rotation.y), c = -Math.cos(g.rotation.y), q = B.s * .56, l = -.05; return [g.position.x + s * l - c * q, g.position.z + c * l + s * q]; };
    B.abbauen = () => { szene.remove(g); g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.material !== stoff) o.material.dispose(); } }); };
    rudern(.95, 1, 0); return B;
  }
  /** Kleine Wasserringe, wo das Paddel eintaucht */
  function tropfen(x, z, y) { let r = ringe.find(r => r.t > 1.6); if (!r) { if (ringe.length > 13) return; const m = new THREE.Mesh(ringForm(), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, depthWrite: false })); m.renderOrder = 3; szene.add(m); r = { m }; ringe.push(r); } r.t = 0; r.m.position.set(x, y + .03, z); r.m.visible = true; }
  let ringG = null; const ringForm = () => ringG ||= new THREE.RingGeometry(.86, 1, 28).rotateX(-Math.PI / 2);
  function ringeMalen(dt) { for (const r of ringe) { if (r.t > 1.6) { r.m.visible = false; continue; } r.t += dt; const s = .12 + r.t * .62; r.m.scale.set(s, 1, s); r.m.material.opacity = .42 * (1 - r.t / 1.6) ** 1.5; r.m.material.color.set(TON[zeit]); } }

  // ---------- Stege: vom Weg bis ins tiefe Wasser, daneben liegt ein Kanu bereit
  function stegBauen(s) {
    const sx = Math.sin(s.w), sz = -Math.cos(s.w); let l = 1, tief = 1e9; for (let r = 3; r < 26; r += .5) if (nass(s.x + sx * r, s.z + sz * r)) tief = Math.min(tief, H(s.x + sx * r, s.z + sz * r)); for (let r = 1; r < 22; r += .25) if (nass(s.x + sx * r, s.z + sz * r) && H(s.x + sx * r, s.z + sz * r) < tief + .14) { l = r + 1.6; break; }
    s.pegel = tief; s.l = l; s.bis = [s.x + sx * l, s.z + sz * l]; const T = [], y0 = H(s.x, s.z) + .05, y1 = tief + .42, n = Math.ceil(l / .22), oben = r => y0 + (y1 - y0) * weich(r / Math.max(1, l - 1.8)), g = s.g = new THREE.Group(), m = (geo, f) => T.push([geo.rotateY(-s.w), f]); g.position.set(s.x, 0, s.z);
    for (let i = 0; i < n; i++) { const r = (i + .5) * l / n, st = Math.atan2(oben(r + .1) - oben(r - .1), .2); m(kiste(1.5, .05, l / n - .025, 0, 0, 0).rotateX(st).translate(0, oben(r) - .025, -r), i % 3 ? '#8f8069' : '#83745e'); }
    for (const q of [-.62, .62]) for (let i = 0; i < 4; i++) { const a = l * i / 4, b = l * (i + 1) / 4; m(stab([q, oben(a) - .11, -a], [q, oben(b) - .11, -b], .06, .06, 5), '#5d5140'); } for (const q of [-.8, .8]) for (const r of [l * .55, l - .12]) if (nass(s.x + sx * r, s.z + sz * r)) m(new THREE.CylinderGeometry(.09, .09, 2.6, 8).translate(q, oben(r) - .55, -r), MATT);
    m(kiste(.07, 1.9, .07, 1.15, y0 + .9, -.1), '#5d5140'); m(kiste(.9, .5, .04, 1.15, y0 + 1.65, -.05), '#0b4a9c'); farbig(T, g);
    const c = document.createElement('canvas'); c.width = 256; c.height = 142; const q = c.getContext('2d'); q.fillStyle = '#0b4a9c'; q.fillRect(0, 0, 256, 142); q.strokeStyle = q.fillStyle = '#fff'; q.lineWidth = 5; q.strokeRect(6, 6, 244, 130); q.font = '800 44px Overpass,sans-serif'; q.textAlign = 'center'; q.fillText('KANU', 128, 58); q.beginPath(); q.moveTo(44, 84); q.quadraticCurveTo(62, 116, 100, 116); q.lineTo(156, 116); q.quadraticCurveTo(194, 116, 212, 84); q.quadraticCurveTo(170, 98, 128, 98); q.quadraticCurveTo(86, 98, 44, 84); q.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; for (const k of [0, Math.PI]) { const e = new THREE.Mesh(new THREE.PlaneGeometry(.86, .47), pbr({ map: t, roughness: .5 })), r = new THREE.Vector3(1.15, y0 + 1.65, -.05 + (k ? -.025 : .025)).applyAxisAngle(hoch, -s.w); e.position.copy(r); e.rotation.y = -s.w + k; g.add(e); }
    const B = []; rumpf(B, '#2f6b45'); const k = farbig(B, g); s.kahn = k; s.liegt = platz(s); k.position.set(s.liegt[0] - s.x, tief, s.liegt[1] - s.z); k.rotation.y = -s.liegt[2]; szene.add(g);
  }
  /** Wie weit ist das Wasser in Richtung k frei? */
  const weite = (x, z, k, bis = 160) => { const u = Math.sin(k), o = -Math.cos(k); let r = 3; while (r < bis && nass(x + u * r, z + o * r) && Math.abs(H(x + u * r, z + o * r) - pegel) < .34) r += 3; return r; };
  /** Freie Stelle am Kopf des Stegs, Bug den Fluss entlang: [x, z, Kurs] */
  function platz(s) {
    const alt = pegel; pegel = s.pegel; let best = null; const sx = Math.sin(s.w), sz = -Math.cos(s.w); for (const r of [1.5, 2.2, 3, 4, 5.5]) { if (best) break; const x = s.bis[0] + sx * r, z = s.bis[1] + sz * r; for (const d of [1.571, -1.571, 1.2, -1.2, 1.9, -1.9]) if (passt(x, z, s.w + d)) { const l = weite(x, z, s.w + d); if (!best || l > best[3]) best = [x, z, dreh(s.w + d), l]; } }
    pegel = alt; return best ? best.slice(0, 3) : [s.bis[0] + sx * 5, s.bis[1] + sz * 5, s.w];
  }

  // ---------- Ein- und Aussteigen, Umtragen: kurz abblenden, dann steht alles am neuen Platz
  let vorhang = null; function blende(dann) { if (wechsel) return; if (!vorhang) { vorhang = document.createElement('div'); vorhang.style.cssText = 'position:absolute;inset:0;background:#0c1418;opacity:0;transition:opacity .28s;pointer-events:none;z-index:-1'; document.getElementById('hud').prepend(vorhang); } vorhang.style.opacity = 1; wechsel = { t: 0, dann }; }
  const neuesBoot = () => { const b = (fahr ? fahr.bauen : bauen)(Mit.ich ? Mit.ich.nr : 0, MeinRad.bau(MeinRad.wahl)); b.wahl = MeinRad.wahl.join(); return b; };
  const tretknopf = (t, b = 'Bremse') => { document.getElementById('gas').textContent = t; document.getElementById('bremse').textContent = b; };
  function insBoot(R, x, z, kurs, t = null) { S.stellen(x, z, kurs); an = true; fahr = t; pegel = pegelHier(x, z); R.y = pegel; R.deck = R.unten = false; land = null; landTakt = 0; tretknopf(fahr ? fahr.knopf : 'Paddeln', fahr ? fahr.brems : undefined); if (!boot) boot = neuesBoot(); if (fahr && fahr.ab) fahr.ab(R); }
  /** In ein anderes Boot, zum Beispiel am Verleih */
  function ausleihen(R, [x, z, kurs], satz, art) { if (an || wechsel) return; blende(() => { insBoot(R, x, z, kurs, art); S.melde(satz); }); }
  function einsteigen(s, R) { if (an || wechsel) return; if (!s.g) stegBauen(s); blende(() => { insBoot(R, ...s.liegt); s.von = true; S.melde('Treten heißt jetzt paddeln, lenken geht auch im Stand'); }); }
  function aussteigen(R) { const l = land; if (!l || wechsel) return; blende(() => { S.stellen(l.x, l.z, l.kurs, l.y); S.melde('Wieder an Land, das Rad ist zusammengebaut'); }); }
  function tragen(T, hinab, R) { blende(() => { const [x, z, k] = hinab ? T.u : T.o; insBoot(R, x, z, k); S.melde(`${T.n}: Boot ${hinab ? 'hinunter' : 'hinauf'} getragen`); }); }
  /** Springen, Zurücksetzen oder Aussteigen: Boot weg, Rad wieder da */
  function abbrechen() { if (!an) return; if (fahr && fahr.aus) fahr.aus(); an = false; fahr = null; if (boot) { boot.abbauen(); boot = null; } tretknopf('Treten'); }
  /** Nächste Stelle am Ufer, von der aus man weiterfahren kann */
  function ufer(R) {
    for (const s of STEGE) if (s.g && s.bis && Math.min(Math.hypot(s.bis[0] - R.x, s.bis[1] - R.z), Math.hypot(s.liegt[0] - R.x, s.liegt[1] - R.z)) < 5) return { x: s.x, z: s.z, kurs: s.w + Math.PI, y: H(s.x, s.z) }; // am Steg immer
    let best = null; for (let r = 1.5; r < 11 && !best; r += 1) for (let i = 0; i < 20; i++) { const a = i * .31416, x = R.x + Math.cos(a) * r, z = R.z + Math.sin(a) * r; if (nass(x, z)) continue; const y = H(x, z); if (y - pegel > 2.4 || y < pegel - .3) continue; const u = untergrund(x, z); if (u === 'haus' || u === 'wasser') continue; const w = naechsterWeg(x, z, w => w.k > AUTOBAHN && w.k < BAHN && w.k !== TREPPE && !w.h, 13); if (!w || Math.abs(H(w.x, w.z) - y) > 2.2) continue; const d = r + w.d; if (!best || d < best.d) best = { x: w.x, z: w.z, d, kurs: Math.cos(w.kurs - R.kurs) < 0 ? w.kurs + Math.PI : w.kurs, y: H(w.x, w.z) }; }
    if (!best) return null; const alt = [R.y, R.deck]; R.y = best.y; R.deck = false; const ok = S.frei(best.x, best.z); [R.y, R.deck] = alt; return ok ? best : null;
  }

  // ---------- Paddeln
  /** Die Bugwelle eines fahrenden Schiffs schiebt das Boot aus der Fahrrinne und dreht es längs; [dx, dz] für dieses Bild */
  function welle(R, dt) {
    for (const F of [Flotte.A, Flotte.B]) { if (F.x == null || !(F.v > .3)) continue; const s = Math.sin(F.kurs), c = -Math.cos(F.kurs), dx = R.x - F.x, dz = R.z - F.z; if (Math.abs(dx) + Math.abs(dz) > 60) continue; const l = (dx * s + dz * c) * (F.rueck ? -1 : 1), q = -dx * c + dz * s, D = Math.sin(R.kurs - F.kurs), soll = 3.4 + Math.abs(D) * 2.5; if (l < -F.lang / 2 - 3 || l > F.lang / 2 + 5 + F.v * 4 || Math.abs(q) > soll) continue;
      if (!schub) schub = Math.abs(q) > .8 ? Math.sign(q) : nass(R.x - c * 9, R.z + s * 9) ? 1 : -1; if (!nass(R.x - c * schub * 3.4, R.z + s * schub * 3.4) && l > F.lang / 2 + 3 && nass(R.x + c * schub * 9, R.z - s * schub * 9)) schub = -schub;
      R.kurs = dreh(R.kurs + klemm(-Math.atan(Math.tan(R.kurs - F.kurs)), -.9 * dt, .9 * dt)); R.v *= 1 - Math.min(1, dt * .8); const k = Math.min(2.6, .5 + (soll - q * schub) * .9) * dt * schub; return [-c * k, s * k]; }
    schub = 0; return null;
  }
  /** Statt des Fahrens mit dem Rad; true, solange man im Boot sitzt */
  function schritt(dt, R, lenk, gas, kraft, brems, rueck) {
    if (!an) return false; if (wechsel) { R.v *= 1 - Math.min(1, dt * 3); return true; }
    if (fahr && fahr.schritt) { fahr.schritt(dt, R, lenk, gas, kraft, brems, rueck); wasserstand(dt, R); return true; }
    if (fahr && fahr.vor) [lenk, gas, kraft, brems] = fahr.vor(dt, R, lenk, gas, kraft, brems);
    const M = fahr ? fahr.mass : MASS; R.lenk += (lenk - R.lenk) * Math.min(1, dt * (M.flink || 4)); const v = R.v, w = Math.abs(v), soll = M.soll[+!!kraft]; let a = 0;
    if (gas) a += v < 0 ? 1.6 : M.schub[+!!kraft] * (1.02 - (v / soll) ** 2); if (brems) { if (v > .12) a -= M.zurueck[0]; else if (rueck) a -= v > M.zurueck[2] ? M.zurueck[1] : 0; } if (!gas) a -= Math.sign(v) * (M.roll[0] + M.roll[1] * v * v); // Boot gleitet weiter, das breite Tretboot kürzer
    R.v = klemm(v + a * dt, M.zurueck[3], M.max); if (!gas && !brems && w < .06) R.v = 0; if (brems && v > 0 && R.v < 0) R.v = 0;
    const rate = R.lenk * (gas || w > M.lenk[2] ? M.lenk[0] : M.lenk[1]) * (R.v < -.1 ? -1 : 1) / (1 + w * M.lenk[3]); R.kurs = dreh(R.kurs + rate * dt); const s = Math.sin(R.kurs), c = -Math.cos(R.kurs); let x = R.x + s * R.v * dt, z = R.z + c * R.v * dt; const W = welle(R, dt) || Drachen.schieben(x, z, dt) || Ruderer.schieben(x, z, dt) || Tretboot.schieben(x, z, dt); if (W && nass(x + W[0], z + W[1])) { x += W[0]; z += W[1]; }
    // Berührt der Rumpf Ufer, Steg oder Schiff, schiebt ihn das sanft davon weg
    let px = 0, pz = 0, n = 0; for (const [l, q] of fahr ? fahr.RUMPF : RUMPF) { const u = x + s * l - c * q, o = z + c * l + s * q; if (!frei(u, o)) { const dx = x - u, dz = z - o, d = Math.hypot(dx, dz); px += dx / d; pz += dz / d; n++; if (q) { px += c * q * 1.6; pz -= s * q * 1.6; } } }
    if (n) { const d = Math.hypot(px, pz) || 1, k = Math.max(1.1, Math.abs(R.v) * 1.15) * dt, ux = x + px / d * k, uz = z + pz / d * k; R.v *= 1 - Math.min(1, dt * 2.6); if (frei(ux, uz)) { x = ux; z = uz; } if (w > M.stoss && !R.streift) { R.stoesse++; Klang.platsch && Klang.platsch(.7); } R.streift = true; } else R.streift = false;
    if (!frei(x, z)) { if (frei(R.x, R.z) || !nass(x, z)) { x = R.x; z = R.z; R.v *= -.15; } } if (S.vonGrenze(x, z) > 0 && S.vonGrenze(x, z) > S.vonGrenze(R.x, R.z)) { x = R.x; z = R.z; R.v = 0; if (performance.now() > warnung) { warnung = performance.now() + 4000; S.melde('Hier hört Mülheim auf'); } }
    R.weg += Math.hypot(x - R.x, z - R.z); R.x = x; R.z = z; wasserstand(dt, R); R.hub = 0; R.nick = 0; R.neig += (klemm(-rate * w * M.schlag, -(M.schraeg || .09), M.schraeg || .09) - R.neig) * Math.min(1, dt * 4); R.steht = w < .2; R.brems = false; R.gleitet = 0;
    if (Math.abs(R.lenk) > .25) seite = R.lenk > 0 ? -1 : 1; // gepaddelt wird auf der Seite gegenüber der Kurve
    R.art = gas || Math.abs(R.lenk) > .3 && !brems ? 1 : brems ? v > .3 ? 2 : rueck && v <= .12 ? -1 : 0 : 0; R.kraft = kraft; R.tritt = 0; return true;
  }
  /** Der Wasserspiegel ändert sich entlang des Flusses; das Boot folgt ihm langsam */
  function wasserstand(dt, R) { const { x, z } = R, h = pegelHier(x, z, pegel); if (Math.abs(h - pegel) < .9) pegel += klemm(h - pegel, -dt * .2, dt * .2); R.y += (Math.max(pegel, Math.min(H(x, z), pegel + .3)) - R.y) * Math.min(1, dt * 5); R.deck = R.unten = false; }
  const kode = R => fahr && fahr.kode ? fahr.kode(R) : (fahr ? fahr.von : 10) + (R.art === 1 ? 1 : R.art === -1 ? 2 : R.art === 2 ? 3 : 0) + (seite > 0 ? .5 : 0); // für die Mitfahrenden, anstelle des Tretens

  function bild(dt, R, zt, faehrt) {
    ringeMalen(dt); if (wechsel) { wechsel.t += dt; if (wechsel.dann && wechsel.t > .32) { const f = wechsel.dann; wechsel.dann = null; f(); } if (wechsel && !wechsel.dann && wechsel.t > .5 && fertigUm(R.x, R.z, 20)) { vorhang.style.opacity = 0; wechsel = null; } }
    for (const s of STEGE) { const w = Math.hypot(s.x - R.x, s.z - R.z); if (w > 620) { if (s.g) s.g.visible = false; continue; } if (!s.g) { if (!fertigUm(s.x, s.z, 30) || !Flotte.A) continue; stegBauen(s); } s.g.visible = true; if (s.von && !an && w > 60) s.von = false; s.kahn.visible = !s.von && !(an && Math.hypot(s.liegt[0] - R.x, s.liegt[1] - R.z) < 5); }
    if (an) {
      if (boot && boot.wahl !== MeinRad.wahl.join()) { boot.abbauen(); boot = neuesBoot(); }
      const taucht = boot.malen(dt, R.x, R.y, R.z, R.kurs, R.neig, R.v, faehrt && !wechsel ? R.art || 0 : 0, seite, R.kraft ? 1.8 : 1, fahr && { lenk: R.lenk, nick: R.nick, kode: kode(R) }); if (taucht && Klang.platsch) Klang.platsch(R.kraft ? .9 : .6); if (!faehrt || wechsel) return;
      if (!fahr) for (const T of TRAGEN) for (const [p, hinab] of [[T.o, true], [T.u, false]]) if (Math.hypot(p[0] - R.x, p[1] - R.z) < 26 && Math.abs(H(p[0], p[1]) - pegel) < .4) { Tun.biete(`${T.n}: Boot umtragen`, () => tragen(T, hinab, R), -2); return; }
      if (fahr) land = null; else if ((landTakt -= dt) < 0) { landTakt = .5; land = Math.abs(R.v) < 2.2 ? ufer(R) : null; } if (land) Tun.biete('Aussteigen', () => aussteigen(R), -1);
      for (const F of [Flotte.A, Flotte.B]) { if (F.x == null || !(F.v > .5)) continue; const dx = R.x - F.x, dz = R.z - F.z, s = Math.sin(F.kurs), c = -Math.cos(F.kurs), vor = (dx * s + dz * c) * (F.rueck ? -1 : 1), quer = Math.abs(dx * -c + dz * s); if (vor > 0 && vor < 95 && quer < 7 && performance.now() > warnung) { warnung = performance.now() + 14000; S.melde('Ein Schiff kommt, fahr zur Seite'); Klang.horn && Klang.horn(vor); } }
      return;
    }
    if (!faehrt || wechsel || Fahrgast.dabei || Aufzug.fahrt || Math.abs(R.v) > 6) return;
    for (const s of STEGE) if (s.g && s.g.visible) { const w = Math.min(Math.hypot(s.x - R.x, s.z - R.z), strecke(R.x, R.z, [s.x, s.z, ...s.bis]) + 2); if (w < 8) Tun.biete('Kanu fahren', () => einsteigen(s, R), 1 + w * .2); }
  }
  /** Vom Menü aus: an den Steg am Wasserbahnhof */
  const start = () => { const s = STEGE[0]; return [s.x, s.z, s.w]; }, losfahren = R => einsteigen(STEGE[0], R);
  function titel(R) { let b = null, bd = 1e9; for (const [n, x, z] of ORTE) { const d = Math.hypot(x - R.x, z - R.z); if (d < bd) { bd = d; b = n; } } return [fahr ? typeof fahr.titel === 'function' ? fahr.titel(R) : fahr.titel : 'Kanu auf der Ruhr', b]; }

  // ---------- Mitfahrende im Kanu
  /** Statt des Rades eines Mitfahrenden; k: übertragener Kode */
  function freund(a, dt, x, y, z, kurs, neig, v, k, nah, mehr) { const t = BOOTE.find(b => k >= b.von && k < b.bis) || null, wahl = a.radwahl + a.nr + (t ? t.von : ''); if (!a.kanu) { if (!nah) return; a.kanu = (t ? t.bauen : bauen)(a.nr, a.bau, true); a.kanu.wahl = wahl; } if (a.kanu.wahl !== wahl) { a.kanu.abbauen(); a.kanu = null; return; } a.kanu.g.visible = nah; const n = Math.floor(k) - (t ? t.von : 10); a.kanu.malen(dt, x, y, z, kurs, neig, v, n === 1 ? 1 : n === 2 ? -1 : n === 3 ? 2 : 0, k % 1 > .25 ? 1 : -1, 1, mehr); }
  const freundWeg = a => { if (a.kanu) { a.kanu.abbauen(); a.kanu = null; } };
  return { schritt, bild, abbrechen, blende, start, losfahren, einsteigen, titel, kode, freund, freundWeg, frei, passt, nass, bauen, spur, tropfen, rohr: stab, haut, STEGE, TRAGEN, anbinden: s => { S = s; }, ausleihen, zeigen: j => { sichtbar = j; if (boot) boot.g.visible = j; }, get sichtbar() { return sichtbar; }, /** Ein weiteres Boot anmelden */ art: f => { BOOTE.push(f); return f; }, get fahr() { return an ? fahr : null; }, get kam() { return fahr && fahr.kam || KAM; }, pegelHier, wasserstand, get an() { return an; }, get land() { return land; }, get wechselt() { return !!wechsel; }, get boot() { return boot; }, get pegel() { return pegel; } };
})();
