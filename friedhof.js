'use strict';
// Friedhöfe: Gräber aus 2x_friedhof.py, ohne Namen. Gezeichnet werden nur die Gräber in der Nähe, je Form ein gemeinsames Netz; Hecken stehen bei den Zäunen der Kachel.
const Friedhof = (() => {
  const MAX = FERN ? 420 : 1100, WEIT = FERN ? 62 : 115, ZELLE = 25; let netze = null, ort = [1e9, 1e9], stand = -1;
  /** Kachel lesen: Gräber nach Feldern von 25 m sortieren */
  function lesen(T, l, X, Z, tore) {
    T.tore = (tore || []).map(([x, z, w, b]) => [X + x / 10, Z + z / 10, w / 100, b / 10]); T.graeber = null; if (!l || !l.length) return; const F = T.graeber = new Map();
    for (let i = 0; i < l.length; i += 5) { const x = X + l[i] / 10, z = Z + l[i + 1] / 10, k = Math.floor(x / ZELLE) + '_' + Math.floor(z / ZELLE), g = [x, z, l[i + 2] / 100, l[i + 3], l[i + 4]]; F.has(k) ? F.get(k).push(g) : F.set(k, [g]); }
  }
  /** Über Gräber fährt und läuft niemand; auch Büsche und Bänke bleiben weg. Wege bleiben frei */
  function reservieren(T, M, stelle) { for (const [x, z, w, b] of T.tore || []) for (const t of [-1, 1]) for (const e of [0, 1.2, 2]) { const v = t * (b / 2 + .5), i = stelle(x - Math.sin(w) * v + Math.cos(w) * (e ? e + .4 : 0), z + Math.cos(w) * v + Math.sin(w) * (e ? e + .4 : 0)); if (i >= 0 && i < M.length && !(M[i] & 8)) M[i] = 1; } if (T.graeber) for (const F of T.graeber.values()) for (const [x, z, w, art] of F) { const c = Math.cos(w), s = Math.sin(w), b = art === 1 ? 1.1 : .5; for (let u = -.9; u <= .91; u += .45) for (let v = -b; v <= b + .01; v += .5) { const i = stelle(x + c * u - s * v, z + s * u + c * v); if (i >= 0 && i < M.length && !(M[i] & 8)) M[i] = 1; } } }

  // ---------- Formen: Stein bei -x, Fußende bei +x
  function formen() {
    const platte = (b, h, d, bogen) => { const s = new THREE.Shape(); s.moveTo(-b / 2, 0); s.lineTo(b / 2, 0); if (bogen) { const k = h - bogen; s.lineTo(b / 2, k); for (let i = 1; i < 6; i++) s.lineTo(Math.cos(i / 6 * Math.PI) * b / 2, k + Math.sin(i / 6 * Math.PI) * bogen); s.lineTo(-b / 2, k); } else { s.lineTo(b / 2, h); s.lineTo(-b / 2, h); } return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2).rotateY(Math.PI / 2); };
    const knolle = new THREE.SphereGeometry(1, 7, 5), EIN = [1, 1, 1], SCHLIFF = [.28, 0, 0], RAU = [.85, 0, 0], ERDE = [.95, 0, 0], KERZE = [.35, 0, 1.1];
    const bett = (b, t, rand, gruen, art = RAU) => [[kiste, rand, [.1, .02, 0], [t, .2, b], art], [kiste, gruen, [.1, .045, 0], [t - .18, .2, b - .18], ERDE]], busch = (x, z, r, f, h = .8) => [knolle, f, [x, .14 + r * .35, z], [r, r * h, r], ERDE, [.4, x * 7 + z, .2]];
    const licht = (x, z) => [[rohr, '#a3121a', [x, .24, z], [.045, .16, .045], KERZE], [rohr, '#a1833b', [x, .335, z], [.05, .03, .05], [.35, .6, 0]]];
    const vase = (x, z, f) => [[rohr, '#3c3f42', [x, .24, z], [.05, .2, .05], SCHLIFF], [knolle, f, [x, .42, z], [.14, .12, .14], ERDE]], s = -.78;
    const kreuz = (x, h, f, art) => [[kiste, f, [x, .1 + h / 2, 0], [.13, h, .15], art], [kiste, f, [x, .1 + h * .7, 0], [.12, .15, h * .56], art]];
    const EINZEL = [
      [...bett(1.05, 1.9, '#636668', '#272f1b'), [platte(.82, .95, .16, .2), '#222427', [s, .08, 0], EIN, SCHLIFF], busch(-.1, .24, .2, '#303820'), busch(.45, -.18, .17, '#6e263e'), ...licht(-.45, -.3)],
      [...bett(1.05, 1.9, '#5f5160', '#31261c'), [platte(.7, 1.1, .18, 0), '#727576', [s, .08, 0], EIN, RAU], busch(.05, 0, .24, '#212a1b'), busch(.62, .2, .14, '#b39c2e'), busch(.6, -.22, .14, '#c1bfba')],
      [...bett(1.05, 1.9, '#484340', '#2d3821'), [platte(.9, .78, .2, .12), '#482a23', [s, .08, 0], EIN, SCHLIFF], busch(-.2, -.2, .19, '#252f1d'), ...vase(-.42, .28, '#802727')],
      [...bett(1.05, 1.9, '#918a80', '#34371d'), [platte(.62, 1.02, .2, .3), '#927f63', [s, .08, 0], EIN, RAU], busch(.2, .12, .21, '#383f25'), busch(.62, -.12, .15, '#533166'), ...licht(-.4, .26)],
      [...bett(1.05, 1.9, '#696b6e', '#3d2d22'), ...kreuz(s, .95, '#473120', HOLZ), busch(-.1, 0, .2, '#303820'), busch(.4, .2, .16, '#8f5b6e'), ...vase(.62, -.15, '#bab5a8')],
      [[kiste, '#5d5f62', [.1, .03, 0], [1.9, .22, 1.05], RAU], [kiste, '#2e3033', [.12, .06, 0], [1.6, .22, .82], SCHLIFF], [platte(.8, .9, .16, 0), '#2e3033', [s, .08, 0], EIN, SCHLIFF], ...vase(-.35, .22, '#aea893'), ...licht(-.35, -.22)]];
    const DOPPEL = [
      [...bett(2.3, 1.95, '#636668', '#282e1c'), [platte(1.5, .98, .18, .16), '#25262a', [s, .08, 0], EIN, SCHLIFF], busch(-.05, .65, .26, '#2b351e'), busch(.1, -.7, .24, '#242d19'), busch(.55, .1, .18, '#792a3f'), busch(.6, -.35, .15, '#bbaea6'), ...licht(-.4, 0)],
      [...bett(2.3, 1.95, '#827d73', '#3a2e21'), [platte(.75, 1.15, .2, .1), '#766d62', [s, .08, 0], EIN, RAU], [platte(.6, .8, .18, .1), '#766d62', [s, .08, -.7], EIN, RAU], [platte(.6, .8, .18, .1), '#766d62', [s, .08, .7], EIN, RAU], busch(0, 0, .28, '#212a1b'), busch(.35, .7, .18, '#89661f'), busch(.4, -.7, .18, '#303820')],
      [...bett(2.3, 1.95, '#494b4e', '#2f3923'), [platte(1.2, .8, .22, 0), '#51312a', [s, .08, 0], EIN, SCHLIFF], busch(-.35, 1, .3, '#1d2618', 1.6), busch(-.35, -1, .3, '#1d2618', 1.6), busch(.4, .3, .2, '#42482b'), ...vase(-.35, .3, '#c0bdb3')]];
    const URNE = [[[kiste, '#6e7173', [-.2, .02, 0], [.95, .2, .8], RAU], [kiste, '#2e3320', [-.2, .045, 0], [.8, .2, .65], ERDE], [platte(.55, .62, .14, .12), '#2a2c2f', [-.6, .08, 0], EIN, SCHLIFF], busch(.02, .12, .13, '#833b51'), ...licht(-.2, -.18)], [[kiste, '#56595c', [-.2, .05, 0], [.6, .16, .5], SCHLIFF], ...vase(.05, .15, '#b59e3b')]];
    const RASEN = [[[kiste, '#6f7273', [-.55, .015, 0], [.42, .1, .55], SCHLIFF], ...licht(-.25, .2)]], EHRE = [[...kreuz(-.5, .72, '#7c786e', RAU), [kiste, '#272f1e', [.05, .02, 0], [1.1, .16, .6], ERDE]]];
    return [EINZEL, DOPPEL, URNE, RASEN, EHRE];
  }
  function vorbereiten() {
    netze = formen().map((l, art) => l.map(f => { const m = new THREE.InstancedMesh(form(f), dingMat, Math.ceil(MAX / (art ? 3 : 4))); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = !FERN; m.receiveShadow = true; m.count = 0; m.visible = false; szene.add(m); return m; }));
  }
  /** Tor am Eingang: zwei gemauerte Pfeiler, die Flügel aus Eisenstäben stehen nach innen offen */
  function tor(gr, T) {
    if (!T.tore || !T.tore.length) return; const teile = []; for (const [x, z, w, b] of T.tore) for (const t of [-1, 1]) { const v = t * (b / 2 + .5), px = x - Math.sin(w) * v, pz = z + Math.cos(w) * v, y = Math.min(H(px + .3, pz), H(px - .3, pz), H(px, pz)) - .1, S = [0, -w, 0], an = (e, q, h) => [px + Math.cos(w) * e - Math.sin(w) * q, y + h, pz + Math.sin(w) * e + Math.cos(w) * q], fl = Math.min(2.2, b / 2);
      teile.push([kiste, '#6f4a3c', an(0, 0, .95), [.5, 1.9, .5], [.9, 0, 0], S], [kiste, '#a39d92', an(0, 0, 1.95), [.62, .12, .62], [.85, 0, 0], S]); for (const h of [.35, 1.45]) teile.push([kiste, '#1e2326', an(.28 + fl / 2, 0, h), [fl, .045, .03], MET, S]); for (let i = 0; i <= Math.round(fl / .16); i++) teile.push([kiste, '#1e2326', an(.3 + i * .16, 0, .92), [.022, 1.35 + (i % 2 ? 0 : .12), .022], MET, S]); }
    const m = new THREE.Mesh(form(teile.map(q => (q[2] = [q[2][0] - T.tore[0][0], q[2][1], q[2][2] - T.tore[0][1]], q))), dingMat); m.position.set(T.tore[0][0], 0, T.tore[0][1]); m.castShadow = m.receiveShadow = true; gr.add(m);
  }
  const Mx = new THREE.Matrix4(), Qx = new THREE.Quaternion(), Ex = new THREE.Euler(0, 0, 0, 'YXZ'), Vx = new THREE.Vector3(), Gx = new THREE.Vector3();
  function bild(R) {
    let zahl = 0; for (const T of kacheln.values()) if (T.graeber && T.fertig) zahl++; if (Math.hypot(R.x - ort[0], R.z - ort[1]) < 6 && zahl === stand) return; ort = [R.x, R.z]; stand = zahl;
    const L = []; if (zahl) { const n = Math.ceil(WEIT / ZELLE), a = Math.floor(R.x / ZELLE), b = Math.floor(R.z / ZELLE); for (const T of kacheln.values()) if (T.graeber && T.fertig && abstand(T, R.x, R.z) < WEIT) for (let i = a - n; i <= a + n; i++) for (let j = b - n; j <= b + n; j++) { const F = T.graeber.get(i + '_' + j); if (F) for (const g of F) { const d = Math.hypot(g[0] - R.x, g[1] - R.z); if (d < WEIT) L.push([d, g]); } } }
    if (!L.length) { if (netze) for (const m of netze.flat()) { m.count = 0; m.visible = false; } return; } if (!netze) vorbereiten(); if (L.length > MAX) { L.sort((p, q) => p[0] - q[0]); L.length = MAX; }
    const ax = Math.round(R.x / 200) * 200, az = Math.round(R.z / 200) * 200; for (const m of netze.flat()) { m.count = 0; m.position.set(ax, 0, az); }
    for (const [, g] of L) { const [x, z, w, art, q] = g, l = netze[art] || netze[0], m = l[q % l.length], n = m.count; if (n >= m.instanceMatrix.count) continue; g[5] ??= Math.min(H(x, z), H(x - Math.cos(w) * .8, z - Math.sin(w) * .8), H(x + Math.cos(w) * .8, z + Math.sin(w) * .8)); const s = .94 + q % 13 * .01; Mx.compose(Vx.set(x - ax, g[5], z - az), Qx.setFromEuler(Ex.set(0, -w, (q % 7 - 3) * .004)), Gx.set(s, .9 + q % 17 * .014, s)); Mx.toArray(m.instanceMatrix.array, n * 16); m.count++; }
    for (const m of netze.flat()) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; }
  }
  return { lesen, reservieren, bauen: (T, gr) => tor(gr, T), bild, get zahl() { return netze ? netze.flat().reduce((a, m) => a + m.count, 0) : 0; } };
})();
