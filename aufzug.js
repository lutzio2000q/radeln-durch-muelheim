'use strict';
// Aufzüge: heranfahren, Taste E oder Knopf drücken, dann rollt das Rad von selbst in die Kabine, fährt mit und rollt oben oder unten wieder hinaus. In den Schacht kommt man nur auf diesem Weg.
/** Knopf für alles, was man an einer Stelle tun kann. Wer etwas anzubieten hat, ruft biete() in jedem Bild auf. */
const Tun = (() => {
  let jetzt = null, neu = null, text = '';
  const biete = (t, tun, nah = 0) => { if ((Kanu.an || Trecker.an) && nah >= 0) return; /* vom Kanu aus gibt es weder Bus noch Büdchen */ if (!neu || nah < neu.nah) neu = { t, tun, nah }; }, los = () => { const j = jetzt; if (j) j.tun(); };
  function bild(zeigen) { jetzt = zeigen ? neu : null; neu = null; const t = jetzt ? jetzt.t : ''; if (t !== text) { text = t; const k = document.getElementById('tun'); k.hidden = !t; if (t) k.firstElementChild.textContent = t; } }
  return { biete, los, bild };
})();
const Aufzug = (() => {
  // x, z: Mitte des Schachts; r: Richtung vom unteren zum oberen Ausgang; u, o: Höhe der Böden; raus: Ziel und Blickrichtung nach dem Aussteigen; steg: zusätzlicher Weg bis an die obere Tür; blick: Seite, von der die Kamera zusieht
  const ALLE = [{ n: 'Radschnellweg', x: -3249.6, z: 333.95, r: 0, u: 35.4, o: 42, raus: { u: [-3249.2, 339.2, Math.PI], o: [-3252.6, 329, -Math.PI / 2] }, steg: [-3250, 330.3, -3249.6, 332.7], blick: [.75, .66] }];
  const TIEF = 1.25, HALB = 1.05, TEMPO = 1.25, INNEN = 2.35, TUER = .9; let fahrt = null;
  const weich = f => { f = Math.min(1, Math.max(0, f)); return f * f * (3 - 2 * f); };
  /** Oberer Steg als gewöhnlicher Weg, dann entstehen Boden und Geländer von selbst */
  function wege(kx, kz, d) { for (const a of ALLE) if (a.steg && Math.floor(a.x / 500) === kx && Math.floor(a.z / 500) === kz && !d.steg) { d.steg = true; const [x, z, u, v] = a.steg, q = (w, k) => Math.round((w - k * 500) * 10); d.w.push([FUSS, 21, -1, 1, [q(x, kx), q(z, kz), q(u, kx), q(v, kz)], [a.o * 10, a.o * 10]]); } }
  const lokal = (a, x, z) => { const s = Math.sin(a.r), c = -Math.cos(a.r), dx = x - a.x, dz = z - a.z; return [dx * -c + dz * s, dx * s + dz * c]; }; // quer, längs (nach oben hin positiv)
  const blockt = (x, z) => { for (const a of ALLE) if (Math.abs(x - a.x) < 3 && Math.abs(z - a.z) < 3) { const [q, l] = lokal(a, x, z); if (Math.abs(q) < HALB + .28 && Math.abs(l) < TIEF + .1) return true; } return false; };

  /** Teile einer Gruppe, die denselben Stoff haben und sich nie gegeneinander bewegen, zu einem Netz zusammenfassen: spart dem Handy zwei Drittel der Zeichenaufrufe */
  function buendeln(gruppe) {
    const nach = new Map(); for (const m of gruppe.children) if (m.isMesh && !m.rotation.y) { const k = m.material.uuid + m.castShadow; nach.set(k, [...nach.get(k) || [], m]); }
    for (const l of nach.values()) if (l.length > 1) {
      const P = [], N = [], U = [], I = []; for (const m of l) { const g = m.geometry, p = g.attributes.position, i0 = P.length / 3; for (let i = 0; i < p.count; i++) P.push(p.getX(i) + m.position.x, p.getY(i) + m.position.y, p.getZ(i) + m.position.z); N.push(...g.attributes.normal.array); U.push(...g.attributes.uv.array); for (const i of g.index.array) I.push(i0 + i); gruppe.remove(m); g.dispose(); }
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); G.setIndex(I); const o = new THREE.Mesh(G, l[0].material); o.castShadow = l[0].castShadow; o.receiveShadow = true; gruppe.add(o);
    }
  }
  function bauen(a) {
    const g = a.g = new THREE.Group(), hub = a.o - a.u, hoch = hub + INNEN + .75, tief = Math.min(-.35, H(a.x, a.z) - a.u - .3); g.position.set(a.x, a.u, a.z); g.rotation.y = -a.r;
    const stahl = pbr({ color: '#4a5258', roughness: .5, metalness: .6 }), hell = pbr({ color: '#b9bfc4', roughness: .45, metalness: .5 }), boden = pbr({ color: '#6d7276', roughness: .85 }), glas = pbr({ color: '#9fb6bd', roughness: .06, transparent: true, opacity: .2, side: THREE.DoubleSide, depthWrite: false });
    const kiste = (m, b, h, t, x, y, z, wo = g) => { const o = new THREE.Mesh(new THREE.BoxGeometry(b, h, t), m); o.position.set(x, y, z); o.castShadow = m !== glas; o.receiveShadow = true; wo.add(o); return o; };
    for (const x of [-HALB, HALB]) { for (const z of [-TIEF, TIEF]) kiste(stahl, .12, hoch - tief, .12, x, (hoch + tief) / 2, z); kiste(glas, .03, hoch, TIEF * 2 - .1, x, hoch / 2, 0); }
    for (let y = INNEN; y < hoch - .3; y += hub / Math.max(1, Math.round(hub / 2.2))) for (const x of [-HALB, HALB]) kiste(stahl, .07, .08, TIEF * 2, x, y, 0);
    for (const y of [INNEN + .06, hub - .12]) for (const z of [-TIEF, TIEF]) kiste(stahl, HALB * 2, .12, .1, 0, y, z);
    kiste(glas, HALB * 2 - .1, hub - INNEN - .2, .03, 0, (hub + INNEN) / 2, TIEF); kiste(glas, HALB * 2 - .1, a.gleich ? hoch : hub - .3, .03, 0, a.gleich ? hoch / 2 : (hub - .3) / 2, -TIEF); if (!a.gleich) kiste(glas, HALB * 2 - .1, hoch - hub, .03, 0, (hoch + hub) / 2, TIEF); // unten offen nach hinten (+z), oben nach vorn (-z)
    kiste(stahl, HALB * 2 + (a.gleich ? .36 : .5), .16, TIEF * 2 + (a.gleich ? .8 : .9), 0, hoch + .08, 0); kiste(hell, HALB * 2 + .3, .5, TIEF * 2 + .2, 0, tief + .1 - .14, 0); kiste(boden, HALB * 2, .1, .9, 0, .03, TIEF + .42);
    const k = a.k = new THREE.Group(); g.add(k); kiste(boden, HALB * 2 - .2, .12, TIEF * 2 - .16, 0, .03, 0, k); kiste(hell, HALB * 2 - .2, .1, TIEF * 2 - .16, 0, INNEN, 0, k); const licht = kiste(new THREE.MeshBasicMaterial({ color: '#fff3d6' }), .9, .03, 1.5, 0, INNEN - .06, 0, k); licht.castShadow = false;
    for (const x of [-HALB + .13, HALB - .13]) { kiste(hell, .05, .06, TIEF * 2 - .3, x, 1, 0, k); for (const z of [-TIEF + .12, TIEF - .12]) kiste(hell, .05, INNEN, .05, x, INNEN / 2, z, k); }
    const oben = a.gleich ? 1 : -1; a.tueren = [[0, 1], [hub, oben]].map(([y0, s]) => [-1, 1].map(x => { const o = new THREE.Group(); g.add(o); kiste(glas, TUER - .06, 2.1, .03, 0, 1.12, 0, o); for (const h of [.1, 2.14]) kiste(hell, TUER, .08, .05, 0, h, 0, o); for (const e of [-1, 1]) kiste(hell, .06, 2.1, .05, e * (TUER / 2 - .03), 1.12, 0, o); o.position.set(x * TUER / 2, y0, s * (TIEF - .02)); o.userData.x = x; return o; }));
    const gruen = new THREE.MeshBasicMaterial({ color: '#38c172' }); for (const [y, s] of [[0, 1], [hub, oben]]) { kiste(stahl, .16, 1.15, .12, HALB + .22, y + .58, s * (TIEF + .16)); const l = kiste(gruen, .07, .07, .02, HALB + .22, y + 1.02, s * (TIEF + .23)); l.castShadow = false; }
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const s = c.getContext('2d'); s.fillStyle = '#0a4a8c'; s.fillRect(0, 0, 256, 64); s.fillStyle = '#fff'; s.font = '700 38px Overpass,sans-serif'; s.textAlign = 'center'; s.textBaseline = 'middle'; s.fillText('Aufzug', 128, 35); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    for (const [y, z] of [[INNEN + .32, TIEF + .08], [hub + INNEN + .32, oben * (TIEF + .08)]]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(1.4, .35), pbr({ map: t, roughness: .5 })); o.position.set(0, y, z); if (z < 0) o.rotation.y = Math.PI; g.add(o); }
    buendeln(g); buendeln(k); a.tueren.flat().forEach(buendeln); a.y = 0; a.auf = [0, 0]; szene.add(g);
  }
  const tuer = (a, i, soll, dt) => { a.auf[i] += Math.max(-dt * 1.3, Math.min(dt * 1.3, soll - a.auf[i])); return Math.abs(a.auf[i] - soll) < .01; };
  function malen(a) { a.k.position.y = a.y; a.tueren.forEach((p, i) => p.forEach(o => { o.position.x = o.userData.x * (TUER / 2 + weich(a.auf[i]) * (TUER - .28)); o.scale.x = 1 - weich(a.auf[i]) * .45; })); }

  function start(a, i, R) { if (fahrt) return; R.v = 0; R.lenk = 0; fahrt = { a, i, s: 'holen', t: 0, von: [R.x, R.z, R.kurs, R.y] }; const p = i ? a.o : a.u; if (Math.abs(a.u + a.y - p) > .1) melden('Der Aufzug kommt'); Klang.gong && Klang.gong(0); }
  let melden = () => {};
  /** Ein Schritt; true, solange der Aufzug das Rad führt */
  function schritt(dt, R) {
    if (!fahrt) return false; const f = fahrt, a = f.a, hub = a.o - a.u, von = f.i ? hub : 0, nach = hub - von, s = Math.sin(a.r), c = -Math.cos(a.r), richt = f.i && !a.gleich ? a.r + Math.PI : a.r, raus = a.gleich ? richt + Math.PI : richt; // gleich: beide Türen auf derselben Seite, unterwegs dreht man das Rad um
    f.t += dt;
    const heben = ziel => { const d = ziel - a.y, v = Math.min(TEMPO, .25 + Math.abs(d) * 1.4, .25 + f.t * 1.1); a.y += Math.sign(d) * Math.min(Math.abs(d), v * dt); return Math.abs(ziel - a.y) < .004; }, weiter = n => { f.s = n; f.t = 0; };
    const rollen = (A, B, k0, k1, dauer) => { const g = weich(f.t / dauer), h = 1 - g, vx = Math.sin(k0), vz = -Math.cos(k0), l = Math.hypot(B[0] - A[0], B[1] - A[1]) * .5, wx = Math.sin(k1), wz = -Math.cos(k1), b = t => { const e = 1 - t; return [e * e * e * A[0] + 3 * e * e * t * (A[0] + vx * l) + 3 * e * t * t * (B[0] - wx * l) + t * t * t * B[0], e * e * e * A[1] + 3 * e * e * t * (A[1] + vz * l) + 3 * e * t * t * (B[1] - wz * l) + t * t * t * B[1]]; }, [x, z] = b(g), [x2, z2] = b(Math.min(1, g + .02)); const w = Math.hypot(x - R.x, z - R.z); R.x = x; R.z = z; R.weg += w; rad.treten(0, w / .345, 0); if (g < .98 && Math.hypot(x2 - x, z2 - z) > .002) { const k = Math.atan2(x2 - x, -(z2 - z)); R.kurs += Math.atan2(Math.sin(k - R.kurs), Math.cos(k - R.kurs)) * Math.min(1, dt * 7); } if (f.t < dauer) return false; R.kurs += Math.atan2(Math.sin(k1 - R.kurs), Math.cos(k1 - R.kurs)); return true; };
    R.v = R.lenk = R.tritt = 0; R.brems = false; R.neig *= 1 - Math.min(1, dt * 6); R.nick *= 1 - Math.min(1, dt * 6); R.steht = f.s === 'holen' || f.s === 'fahren'; R.hub *= 1 - Math.min(1, dt * 9); R.deck = true;
    if (f.s === 'holen') { tuer(a, 1 - f.i, 0, dt); if (a.auf[1 - f.i] < .02 && (Math.abs(a.y - von) < .01 || a.auf[f.i] < .02) && heben(von) && tuer(a, f.i, 1, dt)) weiter('hinein'); }
    else if (f.s === 'hinein') { R.y += (a.u + von + .1 - R.y) * Math.min(1, dt * 6); if (rollen(f.von, [a.x, a.z], f.von[2], richt, 2.4)) weiter('zu'); }
    else if (f.s === 'zu') { if (tuer(a, f.i, 0, dt)) { weiter('fahren'); Klang.summen && Klang.summen(Math.abs(nach - von) / TEMPO + 1); } }
    else if (f.s === 'fahren') { const da = heben(nach); R.y = a.u + a.y + .1; if (a.gleich) R.kurs += Math.atan2(Math.sin(raus - R.kurs), Math.cos(raus - R.kurs)) * Math.min(1, dt * 2.5); if (da) { weiter('auf'); Klang.gong && Klang.gong(1); } }
    else if (f.s === 'auf') { if (tuer(a, 1 - f.i, 1, dt)) weiter('hinaus'); }
    else { const z = f.i ? a.raus.u : a.raus.o; R.y += (fahrflaeche(R.x, R.z, a.u + nach).y + .11 - R.y) * Math.min(1, dt * 6); if (rollen([a.x, a.z], z, raus, z[2], 2.6)) { fahrt = null; a.sperre = 1.5; } }
    return !!fahrt;
  }
  function bild(dt, R, faehrt, freunde) {
    for (const a of ALLE) {
      const w = Math.hypot(R.x - a.x, R.z - a.z); if (w > (FERN ? 220 : 380)) { if (a.g) a.g.visible = false; continue; } if (!a.g) bauen(a); a.g.visible = true; a.sperre = Math.max(0, (a.sperre || 0) - dt);
      if (!fahrt || fahrt.a !== a) { tuer(a, 0, 0, dt); tuer(a, 1, 0, dt); const m = freunde.find(p => Math.abs(p.x - a.x) < 1 && Math.abs(p.z - a.z) < 1); if (m) a.y = Math.max(0, Math.min(a.o - a.u, m.y - a.u - .1)); } // fährt ein Freund mit, steht die Kabine bei ihm
      malen(a);
      if (faehrt && !fahrt && !a.sperre && w < 7) for (const i of [0, 1]) { const y = i ? a.o : a.u, [q, l] = lokal(a, R.x, R.z), vor = i && !a.gleich ? l - TIEF : -l - TIEF; if (Math.abs(R.y - y) < 1 && vor > -.2 && vor < 4.2 && Math.abs(q) < 3.2) Tun.biete(i ? 'Aufzug nach unten' : 'Aufzug nach oben', () => start(a, i, R), w); }
    }
  }
  /** Beim Mitfahren sieht die Kamera von der Seite zu, auf der nichts im Weg steht */
  const kamera = () => { if (!fahrt) return null; const a = fahrt.a, l = Math.hypot(...a.blick); if (a.weit) { const y = (fahrt.a.y < (a.o - a.u) / 2 ? a.u : a.o) + 1.9; return { x: a.x + a.blick[0] / l * a.weit, z: a.z + a.blick[1] / l * a.weit, hoch: y, innen: true }; } return { x: a.x + a.blick[0] / l * 6.4, z: a.z + a.blick[1] / l * 6.4, y: 2.4 }; };
  return { wege, blockt, bild, schritt, kamera, ALLE, melder: f => melden = f, abbrechen: () => fahrt = null, get fahrt() { return fahrt; } };
})();
/** Pflanzkästen, Bänke und Fahrradbügel aus dem Luftbild auf der Hochpromenade des RS1 */
const Promenade = (() => {
  const KAESTEN = [[-3247.7, 330, -3244, 329.5], [-3233.6, 328.3, -3226.7, 327.4], [-3218, 326.3, -3197.6, 322.4], [-3184.1, 319, -3179.2, 318.2], [-3141.8, 310.3, -3131.6, 308.4], [-3124.9, 306.6, -3115.1, 304.7], [-3107.8, 303.2, -3102.7, 302.2], [-3091, 299.2, -3069.5, 295], [-3036.6, 287.6, -3022.2, 284.7], [-3018.5, 283.8, -3013.8, 282.8], [-3001.1, 279.9, -2994.3, 278.7], [-2976, 274, -2969.2, 272.8], [-2951.4, 268, -2941.8, 266.3]];
  const BAENKE = [[-3259.1, 331.1], [-3255.6, 330.6], [-3171.1, 316.5], [-3168.4, 315.9], [-3066, 294.4]], BUEGEL = [[-3178, 317.4], [-3176.8, 317.2], [-3175.5, 316.9], [-3174.2, 316.6]], BREIT = 1.7;
  const M = [-3100, 300]; let g = null;
  const fest = [...KAESTEN.map(([a, b, c, d]) => [(a + c) / 2, (b + d) / 2, Math.atan2(d - b, c - a), Math.hypot(c - a, d - b) / 2, BREIT / 2]), ...BAENKE.map(([x, z]) => [x, z, -.19, .45, .95])];
  const blockt = (x, z, y) => { if (!g || Math.abs(x - M[0]) > 180 || Math.abs(z - M[1]) > 60) return false; for (const [a, b, w, l, q, h] of fest) { const dx = x - a, dz = z - b, c = Math.cos(w), s = Math.sin(w); if (Math.abs(dx * c + dz * s) < l + .3 && Math.abs(dz * c - dx * s) < q + .3 && Math.abs(y - h) < 1.5) return true; } return false; };
  function bauen() {
    const P = [], N = [], C = [], I = [], r = zufall(151), rost = new THREE.Color('#7a3b22'), erde = new THREE.Color('#3a2c20'), holz = new THREE.Color('#a87a4c'), stahl = new THREE.Color('#5b6166'), GRUEN = ['#56682f', '#6f7a3c', '#7d5a45', '#4a5b33', '#8a8a56'].map(c => new THREE.Color(c));
    const teil = (geo, farbe, f, x, y, z, w) => { const p = geo.attributes.position, n = geo.attributes.normal, i0 = P.length / 3, c = Math.cos(w), s = Math.sin(w); for (let i = 0; i < p.count; i++) { P.push(x + p.getX(i) * c - p.getZ(i) * s, y + p.getY(i), z + p.getX(i) * s + p.getZ(i) * c); N.push(n.getX(i) * c - n.getZ(i) * s, n.getY(i), n.getX(i) * s + n.getZ(i) * c); C.push(farbe.r * f, farbe.g * f, farbe.b * f); } if (geo.index) for (const i of geo.index.array) I.push(i0 + i); else for (let i = 0; i < p.count; i++) I.push(i0 + i); geo.dispose(); };
    const hoehen = fest.map(([x, z]) => fahrflaeche(x, z, 46)); if (hoehen.some(f => !f.deck && f.y < 40)) return false;
    fest.forEach((f, i) => { f[5] = hoehen[i].y; });
    fest.forEach(([x, z, w, l, b, y], i) => {
      if (i >= KAESTEN.length) { teil(new THREE.BoxGeometry(.9, .42, 1.9), rost, 1, x, y + .21, z, w); teil(new THREE.BoxGeometry(.7, .06, 1.1), holz, 1, x, y + .45, z, w); teil(new THREE.BoxGeometry(.06, .34, 1.1), holz, .9, x + .34 * Math.cos(w), y + .66, z + .34 * Math.sin(w), w); return; }
      const n = Math.max(1, Math.round(l / 2.5)); // lange Kästen folgen der Neigung in Stücken
      for (let k = 0; k < n; k++) { const m = (k + .5) / n * 2 * l - l, X = x + Math.cos(w) * m, Z = z + Math.sin(w) * m, Y = fahrflaeche(X, Z, 46).y; teil(new THREE.BoxGeometry(2 * l / n + .01, .9, b * 2), rost, .92 + r() * .16, X, Y - .03, Z, w); teil(new THREE.BoxGeometry(2 * l / n + .02, .04, b * 2 - .1), erde, 1, X, Y + .42, Z, w); }
      for (let u = -l + .25; u < l - .15; u += .34) for (let v = -b + .28; v < b - .15; v += .38) { // Stauden dicht an dicht, mit kleinen Lücken
        if (r() < .16) continue; const m = u + (r() - .5) * .22, q = v + (r() - .5) * .2, X = x + Math.cos(w) * m - Math.sin(w) * q, Z = z + Math.sin(w) * m + Math.cos(w) * q, s = .15 + r() * .15, k = r() * 40, G = new THREE.IcosahedronGeometry(s, 1), p = G.attributes.position, n = G.attributes.normal;
        for (let i = 0; i < p.count; i++) { const e = 1 + Math.sin(p.getX(i) * 43 + k) * Math.sin(p.getY(i) * 47 + k * 2) * Math.sin(p.getZ(i) * 39) * .35, d = Math.hypot(p.getX(i), p.getY(i), p.getZ(i)); n.setXYZ(i, p.getX(i) / d, p.getY(i) / d * 1.3, p.getZ(i) / d); p.setXYZ(i, p.getX(i) * e, p.getY(i) * e * .85, p.getZ(i) * e); }
        teil(G, GRUEN[Math.floor((r() * .55 + (Math.sin(m * 1.1 + x) + 1) * .22) * GRUEN.length)], .65 + r() * .55, X, fahrflaeche(X, Z, 46).y + .44 + s * .4, Z, r() * 6);
      }
    });
    for (const [x, z] of BUEGEL) { const y = fahrflaeche(x, z, 46).y; for (const q of [-.4, .4]) teil(new THREE.BoxGeometry(.05, .85, .05), stahl, 1, x + .19 * q, y + .42, z + q, 0); teil(new THREE.BoxGeometry(.05, .05, .85), stahl, 1, x, y + .85, z, -.19); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P.map((v, i) => i % 3 === 0 ? v - M[0] : i % 3 === 2 ? v - M[1] : v), 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G.setIndex(I);
    g = new THREE.Mesh(G, pbr({ vertexColors: true, roughness: .9 })); g.position.set(M[0], 0, M[1]); g.castShadow = g.receiveShadow = true; szene.add(g); return true;
  }
  let warten = 0;
  function bild(R) { const w = Math.hypot(R.x - M[0], R.z - M[1]); if (g) { g.visible = w < 450; return; } if (w < 330 && --warten < 0) { warten = 40; if (kachelBei(-3250, 330) && kachelBei(-2950, 268)) bauen(); } }
  return { blockt, bild };
})();
