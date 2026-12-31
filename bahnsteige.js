'use strict';
// Bahnsteige des Hauptbahnhofs und der S-Bahnhöfe Styrum und Mülheim West: Körper mit Kante, weißer Linie und Leitstreifen in echter Höhe (Querschnitte in steigdaten.js),
// Dächer nach Lage, Größe und Farbe im Luftbild, Stützen, Bänke, Wetterschutz und Namensschilder
const Bahnsteige = (() => {
  // dach: Mittellinie x, z, x, z, Breite; treppen: Aufgänge aus der Unterführung, dort stehen die Stützen paarweise daneben
  const HALTE = [
    { n: 'Mülheim (Ruhr) Hbf', m: [-2627, 173.5], farbe: '#8f928f', licht: null, daecher: [
      { dach: [-2648.3, 157, -2597.9, 170.4, 11], treppen: [[-2637, 160.4, -2628.7, 162.7], [-2608.7, 167.5, -2618.6, 164.8], [-2621.6, 167.6, -2618, 167]] },
      { dach: [-2654, 176.2, -2603.4, 190.6, 10.8], treppen: [[-2642.9, 180.1, -2635.4, 182.4], [-2614.7, 187.6, -2623.7, 185.1], [-2632.9, 179.7, -2636, 179]] }] },
    { n: 'Mülheim (Ruhr)-Styrum', m: [-4903, -1874], farbe: '#e6e6df', licht: null, daecher: [
      { dach: [-4929.5, -1895, -4886.5, -1872.2, 7], treppen: [[-4916, -1887, -4908, -1883]] },
      { dach: [-4937.4, -1879.9, -4869, -1843.9, 7.7], treppen: [[-4924, -1871, -4916, -1867]] }] },
    { n: 'Mülheim (Ruhr) West', m: [-3642, -780], farbe: '#55524f', licht: '#a9aeb0', daecher: [
      { dach: [-3663.9, -793.9, -3641.3, -755.3, 10.8], treppen: [[-3655, -778, -3659, -784], [-3652, -772, -3648, -765]] },
      { dach: [-3642.9, -806.2, -3620.9, -767.7, 10.6], treppen: [[-3634, -790, -3638, -796], [-3631, -784, -3627, -777]] }] }];
  const HOCH = 3.75, BODEN = (x, z) => Steige.hoch(x, z, 1.5) ?? H(x, z), STAHL = [.5, .5, 0], GRAU = '#5b6165'; let warten = 0, steigMat = null;
  const strecke = (x, z, [ax, az, bx, bz]) => { const l = Math.hypot(bx - ax, bz - az), t = Math.min(l, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l)) / l; return Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t); };
  /** Stützen, Bänke und Schilder eines Dachs festlegen: t entlang, q quer */
  function planen(D) {
    const [ax, az, bx, bz, b] = D.dach, l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l, n = Math.round(l / 8), P = (t, q) => [ax + ux * t - uz * q, az + uz * t + ux * q]; Object.assign(D, { l, ux, uz, P, b, stuetzen: [], baenke: [], namen: [], schutz: [], n });
    const nah = (t, r) => D.treppen.some(s => strecke(...P(t, 0), s) < r);
    for (let i = 0; i < n; i++) { const t = l * (i + .5) / n; if (nah(t, 3)) D.stuetzen.push([t, b / 2 - 1], [t, 1 - b / 2]); else { D.stuetzen.push([t, 0]); if (t + 4 < l && !nah(t + 3, 4.2)) (i % 3 === 1 ? D.schutz : i % 3 === 2 ? D.baenke : D.namen).push(t + 4); } }
    D.fest = [...D.stuetzen.map(([t, q]) => [t, q, .16, .16]), ...D.baenke.map(t => [t, 0, 1.3, .3]), ...D.schutz.map(t => [t, 0, 1.6, .1])];
  }
  for (const h of HALTE) h.daecher.forEach(planen);
  function blockt(x, z, y) {
    const s = Steige.bei(x, z, .25); if (s && y < s.y - .5 && y > s.S.s[s.i].u - .5 && !Unten.boden(x, z, y)) return true; // von den Gleisen aus steht man vor der Kante
    for (const h of HALTE) if (Math.abs(x - h.m[0]) < 60 && Math.abs(z - h.m[1]) < 60) for (const D of h.daecher) { const [ax, az] = D.dach, t = (x - ax) * D.ux + (z - az) * D.uz, q = -(x - ax) * D.uz + (z - az) * D.ux; if (t < 0 || t > D.l || Math.abs(q) > D.b / 2 || Math.abs(y - BODEN(x, z)) > 1.6) continue; for (const [a, c, l, w] of D.fest) if (Math.abs(t - a) < l + .25 && Math.abs(q - c) < w + .25) return true; } return false;
  }
  function tafel(text) { const c = leinwand(1024, 128, g => { g.fillStyle = '#16337a'; g.fillRect(0, 0, 1024, 128); g.fillStyle = '#fff'; g.font = '600 76px Overpass, "Helvetica Neue", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 512, 68, 984); }), t = einmal(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return pbr({ map: t, roughness: .5 }); }
  function bauen(h) {
    const [mx, mz] = h.m, G = new THREE.Group(), teile = [], schilder = [];
    for (const D of h.daecher) {
      const w = -Math.atan2(D.uz, D.ux), y0 = t => BODEN(...D.P(t, 0)), Y = t => y0(0) + (y0(D.l) - y0(0)) * t / D.l + HOCH, ort = (t, q, y) => { const [x, z] = D.P(t, q); return [x - mx, y, z - mz]; }, r = [0, w, 0], k = (t, q, y, lang, hoch, breit, farbe, art = STAHL) => teile.push([kiste, farbe, ort(t, q, y), [lang, hoch, breit], art, r]);
      for (let i = 0, n = Math.ceil(D.l / 12); i < n; i++) { const a = D.l * (i + .5) / n, s = D.l / n + .02; k(a, 0, Y(a) + .1, s, .2, D.b, '#b9bab4', [.7, 0, 0]); k(a, 0, Y(a) + .22, s, .05, D.b - .3, h.farbe, [.8, 0, 0]); if (h.licht && i && i < n - 1) k(a, 0, Y(a) + .26, s * .8, .06, D.b * .42, h.licht, [.5, .1, 0]); for (const q of [-1, 1]) { k(a, q * D.b / 2, Y(a) + .06, s, .42, .1, '#d9d9d3', [.6, 0, 0]); k(a, q * D.b * .28, Y(a) - .03, s - 1.6, .05, .14, '#fff6dc', [.4, 0, .8]); } k(a, 0, Y(a) - .12, s, .24, .22, GRAU); }
      for (const [t, q] of D.stuetzen) { const g = BODEN(...D.P(t, q)); k(t, q, (g + Y(t)) / 2, .22, Y(t) - g, .22, GRAU); if (!q) for (const v of [-1, 1]) { const o = ort(t, v * D.b * .2, Y(t) - .22); teile.push([kiste, GRAU, o, [.14, .16, D.b * .42], STAHL, r]); } }
      for (const t of D.baenke) { const g = y0(t); for (const v of [-1.05, -.35, .35, 1.05]) k(t + v, 0, g + .46, .56, .05, .46, '#3c5a86', [.45, 0, 0]); k(t, 0, g + .4, 2.6, .06, .1, GRAU); for (const v of [-.9, .9]) k(t + v, 0, g + .2, .08, .4, .3, GRAU); }
      for (const t of D.schutz) { const g = y0(t); k(t, 0, g + 1.15, 3, 1.7, .04, '#a9c0c4', [.1, .2, 0]); for (const v of [-1.5, 0, 1.5]) k(t + v, 0, g + 1.05, .07, 2.1, .09, GRAU); k(t, 0, g + 2.1, 3.1, .08, .1, GRAU); }
      for (const t of D.namen) { k(t, 0, Y(t) - .75, 3.7, .52, .06, '#c9cbc6'); for (const v of [-1.5, 1.5]) k(t + v, 0, Y(t) - .3, .05, .5, .05, GRAU); for (const s of [0, 1]) schilder.push([ort(t, s ? -.04 : .04, Y(t) - .75), w + s * Math.PI]); }
    }
    const g = Steige.ALLE.filter(S => S.n === h.n).map(S => koerper(S, mx, mz, teile)); steigMat ??= pbr({ vertexColors: true, roughness: .92, map: pflaster() }); for (const v of g) { const k = new THREE.Mesh(v, steigMat); k.castShadow = k.receiveShadow = true; G.add(k); }
    const K = new THREE.Mesh(form(teile), dingMat); K.castShadow = K.receiveShadow = true; G.add(K); const mat = tafel(h.n), F = new THREE.PlaneGeometry(3.6, .45); for (const [p, w] of schilder) { const f = new THREE.Mesh(F, mat); f.position.set(...p); f.rotation.y = w; G.add(f); }
    G.position.set(mx, 0, mz); szene.add(G); h.g = G;
  }
  /** Betonpflaster, 2 x 2 m, Steine 20 x 10 cm im Halbversatz; unten links ein glatter heller Stein für Kanten und Linien */
  function pflaster() {
    const c = leinwand(512, 512, g => { g.fillStyle = '#8f8f8f'; g.fillRect(0, 0, 512, 512); let z = 7; const r = () => (z = z * 16807 % 2147483647) / 2147483647; for (let j = 0; j < 20; j++) for (let i = -1; i < 10; i++) { const h = 178 + r() * 52 | 0; g.fillStyle = `rgb(${h},${h},${h - 3})`; g.fillRect((i + (j % 2) / 2) * 51.2 + 1, j * 25.6 + 1, 49.2, 23.6); } g.fillStyle = '#fff'; g.fillRect(0, 498, 14, 14); }), t = einmal(new THREE.CanvasTexture(c)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  /** Körper eines Bahnsteigs: Deckfläche mit Öffnungen für Treppen und Aufzüge, Wände, helle Kante, weiße Linie, Leitstreifen */
  function koerper(S, mx, mz, teile) {
    const P = [], N = [], C = [], U = [], flaeche = (p, n, f, glatt = 1) => { const [a, b, c] = p, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], k = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2]; for (const [i, j, l] of p.length > 3 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 2]]) for (const q of k < 0 ? [i, l, j] : [i, j, l]) { P.push(p[q][0] - mx, p[q][1], p[q][2] - mz); N.push(...n); C.push(...f); if (glatt) U.push(.01, .01); else { const b = Steige.bei(p[q][0], p[q][2], .6); U.push(b ? (b.i + b.f) * 1.5 : 0, b ? b.q * b.w / 2 : 0); } } };
    const rand = [...S.s.map(v => v.a), ...[...S.s].reverse().map(v => v.b)], imRing = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
    const V = p => new THREE.Vector2(...p), loch = Unten.ORTE.flatMap(O => O.loch || []).filter(r => { const x = r.reduce((s, p) => s + p[0], 0) / r.length, z = r.reduce((s, p) => s + p[1], 0) / r.length; return x > S.x0 && x < S.x1 && z > S.z0 && z < S.z1 && r.every(p => imRing(...p, rand)); });
    const OBEN = [.21, .205, .195], eck = p => [p.x, Steige.hoch(p.x, p.y, .6) ?? S.s[0].y0, p.y], feld = loch.map(r => { const n = r.map(p => Steige.bei(...p, .6)).filter(b => b && b.S === S).map(b => b.i); return [Math.min(...n) - 1, Math.max(...n), [r]]; }).sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < feld.length; i++) if (feld[i][0] <= feld[i - 1][1]) { feld[i - 1][1] = Math.max(feld[i][1], feld[i - 1][1]); feld[i - 1][2].push(...feld[i][2]); feld.splice(i--, 1); }
    for (let i = 1; i < S.s.length; i++) { // Stück für Stück, an Öffnungen mehrere zusammen
      const F = feld.find(f => i > f[0] && i <= f[1]), i0 = F ? F[0] : i - 1, i1 = F ? F[1] : i, t = S.s.slice(i0, i1 + 1); i = i1; if (!F) { const [p, r] = t; flaeche([[p.a[0], p.y0, p.a[1]], [r.a[0], r.y0, r.a[1]], [r.b[0], r.y1, r.b[1]], [p.b[0], p.y1, p.b[1]]], [0, 1, 0], OBEN, 0); continue; }
      const K = [...t.map(v => v.a), ...[...t].reverse().map(v => v.b)].map(V), L = F[2].map(r => r.map(V)); if (THREE.ShapeUtils.isClockWise(K)) K.reverse(); for (const r of L) if (!THREE.ShapeUtils.isClockWise(r)) r.reverse(); const alle = [K, ...L].flat(); for (const d of THREE.ShapeUtils.triangulateShape(K, L)) flaeche(d.map(i => eck(alle[i])), [0, 1, 0], OBEN, 0);
    }
    const quer = (v, q, dy = 0) => { const w = Math.hypot(v.b[0] - v.a[0], v.b[1] - v.a[1]) || 1, k = q / w; return [v.a[0] + (v.b[0] - v.a[0]) * k, v.y0 + (v.y1 - v.y0) * k + dy, v.a[1] + (v.b[1] - v.a[1]) * k]; }, breit = v => Math.hypot(v.b[0] - v.a[0], v.b[1] - v.a[1]);
    const innen = (x, z) => loch.some(r => imRing(x, z, r));
    for (let i = 1; i < S.s.length; i++) {
      const p = S.s[i - 1], r = S.s[i], u = Math.min(p.u, r.u), wp = breit(p), wr = breit(r), nx = (r.a[1] - p.a[1]), nz = -(r.a[0] - p.a[0]), l = Math.hypot(nx, nz) || 1, sx = p.a[0] - p.b[0], sz = p.a[1] - p.b[1], s = nx * sx + nz * sz > 0 ? 1 : -1, n = [nx / l * s, 0, nz / l * s];
      for (const [c, d, ya, yb, m] of [[p.a, r.a, p.y0, r.y0, n], [p.b, r.b, p.y1, r.y1, n.map(v => -v)]]) { flaeche([[c[0], u, c[1]], [d[0], u, d[1]], [d[0], yb - .16, d[1]], [c[0], ya - .16, c[1]]], m, [.13, .13, .125]); flaeche([[c[0], ya - .16, c[1]], [d[0], yb - .16, d[1]], [d[0], yb, d[1]], [c[0], ya, c[1]]], m, [.27, .27, .255]); }
      for (const [bit, q] of [[1, (w, d) => d], [2, (w, d) => w - d]]) { if (!(p.g & bit) || !(r.g & bit) || Math.min(wp, wr) < 3.4) continue; for (const [a, b, h, f] of [[0, .3, .008, [.27, .27, .255]], [.82, .97, .012, [.72, .72, .7]], [1.12, 1.42, .012, [.4, .4, .37]]]) { const m = quer(p, q(wp, (a + b) / 2)), o = quer(r, q(wr, (a + b) / 2)); if (innen(m[0], m[2]) || innen(o[0], o[2])) continue; flaeche([quer(p, q(wp, a), h), quer(r, q(wr, a), h), quer(r, q(wr, b), h), quer(p, q(wp, b), h)], [0, 1, 0], f); } }
      if (i % 2 && Math.min(wp, wr) > 5) { const a = quer(p, 1.6, .004), b = quer(p, wp - 1.6, .004), tx = (r.a[0] - p.a[0]) / l * .03, tz = (r.a[1] - p.a[1]) / l * .03; if (![.1, .3, .5, .7, .9].some(f => innen(a[0] + (b[0] - a[0]) * f, a[2] + (b[2] - a[2]) * f))) flaeche([a, b, [b[0] + tx, b[1], b[2] + tz], [a[0] + tx, a[1], a[2] + tz]], [0, 1, 0], [.11, .11, .105]); } // Fuge im Pflaster
      if (Math.min(p.y0, p.y1) - p.u < 1.1 && Math.min(r.y0, r.y1) - r.u < 1.1) flaeche([[p.a[0], u, p.a[1]], [r.a[0], u, r.a[1]], [r.b[0], u, r.b[1]], [p.b[0], u, p.b[1]]], [0, -1, 0], [.2, .2, .19]); // Unterseite über der Straße
    }
    // Enden: Stirnwand und Geländer
    for (const [v, w] of [[S.s[0], S.s[1]], [S.s[S.s.length - 1], S.s[S.s.length - 2]]]) {
      const dx = (v.a[0] + v.b[0] - w.a[0] - w.b[0]) / 2, dz = (v.a[1] + v.b[1] - w.a[1] - w.b[1]) / 2, l = Math.hypot(dx, dz) || 1, b = breit(v), k = -Math.atan2(v.b[1] - v.a[1], v.b[0] - v.a[0]); flaeche([[v.a[0], v.u, v.a[1]], [v.b[0], v.u, v.b[1]], [v.b[0], v.y1, v.b[1]], [v.a[0], v.y0, v.a[1]]], [dx / l, 0, dz / l], [.2, .2, .19]);
      const ort = (q, y) => { const p = quer(v, q, y); return [p[0] - dx / l * .12 - mx, p[1], p[2] - dz / l * .12 - mz]; }, stab = (q0, q1, y) => teile.push([kiste, GRAU, ort((q0 + q1) / 2, y), [q1 - q0, .05, .05], STAHL, [0, k, 0]]); if (b < 2) continue; stab(.35, b - .35, 1.05); stab(.35, b - .35, .55); for (let i = 0, n = Math.max(1, Math.round((b - .7) / 1.8)); i <= n; i++) teile.push([kiste, GRAU, ort(.35 + (b - .7) * i / n, .52), [.06, 1.05, .06], STAHL, [0, k, 0]]);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return g;
  }
  /** Fahrfläche; Stücke zwischen den Querschnitten, bei schrägem Bahnsteig in drei Bahnen */
  function decks(T, X, Z) {
    for (const S of Steige.ALLE) { if (S.x1 < X - 5 || S.x0 > X + 505 || S.z1 < Z - 5 || S.z0 > Z + 505) continue;
      for (let i = 1; i < S.s.length; i++) { const p = S.s[i - 1], r = S.s[i], n = Math.max(Math.abs(p.y1 - p.y0), Math.abs(r.y1 - r.y0)) > .15 ? 3 : 1, m = (v, f) => [v.a[0] + (v.b[0] - v.a[0]) * f, v.a[1] + (v.b[1] - v.a[1]) * f, v.y0 + (v.y1 - v.y0) * f], w = Math.min(Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]), Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1])) / 2 / n; for (let j = 0; j < n; j++) T.decks.push([...m(p, (j + .5) / n), ...m(r, (j + .5) / n), w, .3, w, false]); }
      T.wege = T.wege.filter(w => w.k < FUSS || w.k >= BAHN || w.h || !w.p.every(([x, z]) => Steige.bei(x, z, .8))); } // kurze Wege der Karte lägen unter dem Bahnsteig
  }
  function bild(R) { if (warten-- > 0) return; warten = 20; for (const h of HALTE) { const w = Math.hypot(R.x - h.m[0], R.z - h.m[1]); if (h.g) h.g.visible = w < (FERN ? 330 : 700); else if (w < (FERN ? 300 : 600)) return bauen(h); } }
  /** Die einfachen grauen Dächer der Karte an diesen Stellen entfallen, sie lägen über den gebauten */
  function lesen(d, X, Z) { const D = HALTE.flatMap(h => h.daecher); d.b = d.b.filter(b => { if (b[3] !== 3 || !Array.isArray(b[8])) return true; const p = b[8], n = p.length / 2; let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { x += p[i] / 10 / n; z += p[i + 1] / 10 / n; } return !D.some(q => strecke(X + x, Z + z, q.dach) < 4); }); }
  return { bild, blockt, lesen, decks, HALTE };
})();
