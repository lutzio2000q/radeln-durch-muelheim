'use strict';
// Grundrisse der U18-Haltestellen für unten.js. Lage der Gänge, Treppen, Rolltreppen und Aufzüge nach OpenStreetMap und Ortskenntnis, Höhen nach Stufenzahl, Schienen und Gelände.
(() => {
  const ring = (P, t0, q0, t1, q1) => [P(t0, q0), P(t1, q0), P(t1, q1), P(t0, q1)];
  /** Außenhaut eines geschlossenen Aufgangs: Betonwände vom Boden bis über die Decke, darauf die Deckplatte. S: [t0, q0, t1, q1, halbe Breite, Decke vorn, Decke hinten] */
  function huelle({ platte, quader }, P, S, farbe = '#b4b2a9') {
    for (let i = 1; i < S.length; i++) { const [t, q, , , b, o] = S[i], v = S[i - 1][6]; if (o > v + .3) quader(P, t - .08, q, v + .2, o + .25, .12, 2 * b + .4, '#8d8b83'); } // Stirnwand, wo die Decke höher springt
    for (const [t0, q0, t1, q1, b, o0, o1] of S) { const B = b + .2, E = (t, q, y) => { const [x, z] = P(t, q); return [x, y, z]; }, u = (t, q) => { const [x, z] = P(t, q); return H(x, z) - .6; }, l = Math.hypot(t1 - t0, q1 - q0), [ax, az] = P(0, 0), [bx, bz] = P(0, 1), nx = bx - ax, nz = bz - az, tx = nz, tz = -nx, n = Math.max(1, Math.round(l / 2));
      for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const f = i / n, g = (i + 1) / n, ta = t0 + (t1 - t0) * f, tb = t0 + (t1 - t0) * g, qa = q0 + (q1 - q0) * f + s * B, qb = q0 + (q1 - q0) * g + s * B, oa = o0 + (o1 - o0) * f + .25, ob = o0 + (o1 - o0) * g + .25; platte(true, 'stein', [E(ta, qa, Math.min(oa, u(ta, qa))), E(tb, qb, Math.min(ob, u(tb, qb))), E(tb, qb, ob), E(ta, qa, oa)], [nx * s, 0, nz * s], farbe, [[ta, 0], [tb, 0], [tb, 3], [ta, 3]]); }
      platte(true, 'stein', [E(t0, q0 - B, o0 + .25), E(t1, q1 - B, o1 + .25), E(t1, q1 + B, o1 + .25), E(t0, q0 + B, o0 + .25)], [0, 1, 0], '#a3a199', [[t0, 0], [t1, 0], [t1, 2 * B], [t0, 2 * B]]);
      for (const [t, q, o, r] of [[t0, q0, o0, -1], [t1, q1, o1, 1]]) platte(true, 'stein', [E(t, q - B, o), E(t, q + B, o), E(t, q + B, o + .25), E(t, q - B, o + .25)], [tx * r, 0, tz * r], farbe, [[0, 0], [2 * B, 0], [2 * B, .25], [0, .25]]); }
  }

  // ---------- Rosendeller Straße: zwei geschlossene Treppenhäuser von der Unterführung hinauf, je eines zu jedem Bahnsteig (ubahn.js)
  { const farben = { wand: '#dcd8c6', boden: '#a3a29c', decke: '#d9d6c8', stufe: '#a8a7a1', stahl: '#9aa1a5' }, bau = (n, P, F, H_, loch, leer, zu) => Unten.ORTE.push({ n, m: P(20, 0), r: 20, leer: [leer], farben, F, loch: [loch], massiv: [[loch, 78, 90]], fest: [], dazu(w) { huelle(w, P, H_); for (const [t, q, l, y] of zu) w.quader(P, t, q, y - 1.6, y + 1.2, .16, l, '#8d8b83'); const [t, q, , , b, o] = H_[0]; for (const s of [-1, 1]) w.quader(P, t + .1, q + s * (b + .1), 79, o + .25, .24, .24, '#8d8b83'); } });
    { const P = Unten.rahmen(1701, -460, -26, 15), s = Unten.streifen(P), q = -.6, b = 1.12, u = 79.72, m = 83.16, o = 86.62, d = 89.68;
      bau('Rosendeller Straße', P, [s('boden', 6.5, q, 8, q, u, u, b, { h: 2.7, offen: 'a' }), s('treppe', 8, q, 18, q, u, m, b, { h: 2.7 }), s('boden', 18, q, 19.5, q, m, m, b, { d, licht: 9 }), s('treppe', 19.5, q, 30, q, m, o, b, { d, licht: 3 }), s('boden', 30, q, 33.7, q, o, o + .01, b, { d, offen: 'b', licht: 2.5 })],
        [[6.5, q, 8, q, b, u + 2.7, u + 2.7], [8, q, 18, q, b, u + 2.7, m + 2.7], [18, q, 33.4, q, b, d, d]], ring(P, 6.5, q - b - .15, 33.3, q + b + .15), ring(P, 7.5, -2.4, 36, 1.4), [[33.5, -2.1, .8, o]]); }
    { const P = Unten.rahmen(1697, -466, 23, -13), s = Unten.streifen(P), b = 1.12, u = 79.62, m = 82.6, o = 85.6, d = 88.68;
      bau('Rosendeller Straße', P, [s('boden', 6.2, 0, 7.6, 0, u, u, b, { h: 2.7, offen: 'a' }), s('treppe', 7.6, 0, 16.5, 0, u, m, b, { h: 2.7 }), s('boden', 16.5, 0, 18, 0, m, m, b, { d }), s('treppe', 18, 0, 26.2, 0, m, o, b, { d, licht: 3 }), s('boden', 26.2, .1, 32.2, .75, o, o + .01, b, { d, offen: 'b', licht: 2.5 })],
        [[6.2, 0, 7.6, 0, b, u + 2.7, u + 2.7], [7.6, 0, 16.5, 0, b, u + 2.7, m + 2.7], [16.5, 0, 26.2, 0, b, d, d], [26.2, .1, 31.4, .7, b, d, d]], ring(P, 6.2, -b - .15, 31, b + .15), ring(P, 7.5, -2, 32.6, 2), [[31.6, 2.2, .7, o]]); }
  }

  // ---------- Rhein-Ruhr-Zentrum: Halle über dem Fußgängertunnel unter der A 40, oben der Bahnsteig zwischen den Gleisen (ubahn.js)
  { const P = Unten.rahmen(2195, -713.5, 35, -5), s = Unten.streifen(P), U = 75.62, O = 81.12, d = 84.3, D = { d, dach: true }, [ax, az] = P(-1.17, -.27), kurs = Math.atan2(-35, -5);
    Unten.ORTE.push({ n: 'Rhein-Ruhr-Zentrum', m: P(22, 0), r: 40, leer: [ring(P, -3, -4.6, 50, 4.6)], farben: { wand: '#e4e5e2', boden: '#a3a29c', decke: '#e8e8e4', stufe: '#a8a7a1', stahl: '#9aa1a5' }, F: [
      s('boden', 2.8, 3.9, 2.8, -3.9, U, U, 1.9, { h: 4.6, offen: 'ab', licht: 3 }), s('boden', .06, -.27, 1.4, -.27, U, U, 1.1, { h: 3, offen: 'a' }), s('boden', 4.5, -1.8, 5.35, -1.8, U, U, 1.4, { h: 4.6 }), s('boden', 4.5, 1.85, 20.1, 1.85, U, U, 1.55, { h: 3.2, licht: 3 }),
      s('treppe', 5.35, -1.8, 16.4, -1.8, U, O, 1.4, D), s('rolle', 20.1, 2.36, 32.4, 2.36, U, O, .55, { ...D, fest: 1 }), s('rolle', 20.1, 1.24, 32.4, 1.24, U, O, .55, { ...D, fest: -1 }),
      s('boden', .02, -.27, .4, -.27, O, O, 1.1, { ...D, offen: 'a' }), s('boden', .1, .02, 4.5, .02, O, O, 3.38, D), s('boden', 4.4, 1.85, 17, 1.85, O, O, 1.55, D), s('boden', 18, -3.36, 18, 3.4, O, O, 1.6, D), s('boden', 19.5, -1.75, 33, -1.75, O, O, 1.6, D), s('boden', 33.9, -3.36, 33.9, 3.4, O, O, 1.5, { ...D, offen: 'x' }),
      s('boden', 35.3, 0, 48.4, 1.45, O, O + .03, 3.2, { offen: 'b', gel: true })],
    loch: [ring(P, 4.72, -3.4, 33.2, 3.42)], massiv: [[ring(P, 0, -3.7, 35.4, 3.7), 74, 88]], fest: [],
    dazu({ quader, platte, balken }) {
      const W = '#e9eae7', GL = [.12, .15, 0]; for (const q of [-3.62, 3.62]) { quader(P, .45, q, 74.8, 84.4, .9, .2, W); quader(P, 2.8, q, 80.2, 84.4, 3.8, .2, W); quader(P, 20.05, q, 74.8, 84.4, 30.7, .2, W); for (let t = 1.8; t < 34; t += 2.7) quader(P, t, q * .985, 82.05, 83.75, 2.4, .36, '#6f9298', GL); for (let t = 0; t < 36; t += 2.7) quader(P, t + .4, q, 80, 84.4, .1, .32, '#b9bdbb', MET); }
      quader(P, -.02, -2.5, 74.8, 84.4, .16, 2.4, W); quader(P, -.02, 2.25, 74.8, 84.4, .16, 2.9, W); quader(P, -.02, -.27, 78.3, 81, .16, 2.2, W); quader(P, -.02, -.27, 83.7, 84.4, .16, 2.2, W); quader(P, 35.45, 0, 83.75, 84.4, .16, 7.4, W);
      const E = (t, q, y) => { const [x, z] = P(t, q); return [x, y, z]; }, feld = (q0, y0, q1, y1, farbe) => { for (const n of [1, -1]) platte(true, 'decke', [E(-.4, q0, y0), E(36, q0, y0), E(36, q1, y1), E(-.4, q1, y1)], [0, n, 0], farbe, [[0, 0], [36.4, 0], [36.4, 3], [0, 3]], n > 0 ? 1 : .9); };
      feld(-4, 84.4, -1.1, 85.05, '#eceeec'); feld(4, 84.4, 1.1, 85.05, '#eceeec'); for (const q of [-4, 4]) balken(E(-.4, q, 84.33), E(36, q, 84.33), .12, .26, '#c9ccca', LACK); for (const q of [-1.1, 1.1]) balken(E(-.4, q, 85.12), E(36, q, 85.12), .1, .22, '#d9dcda', LACK); balken(E(-.4, 0, 85.72), E(36, 0, 85.72), .08, .1, '#d9dcda', LACK);
      for (const s of [-1, 1]) for (let t = -.4; t < 35.5; t += 1.3) { const t1 = t + 1.3; platte(true, 'stein', [E(t, s * 1.1, 85.2), E(t1, s * 1.1, 85.2), E(t1, 0, 85.7), E(t, 0, 85.7)], [0, 1, 0], '#5f8f95', [[0, 0], [1, 0], [1, 1], [0, 1]], 1); platte(true, 'stein', [E(t, s * 1.1, 85.2), E(t1, s * 1.1, 85.2), E(t1, 0, 85.7), E(t, 0, 85.7)], [0, -1, 0], '#cfe4e8', [[0, 0], [1, 0], [1, 1], [0, 1]], 1.3); balken(E(t, s * 1.1, 85.22), E(t, 0, 85.72), .05, .05, '#e4e7e5', LACK); }
      for (const q of [-1.1, 1.1]) for (const s of [1]) platte(true, 'stein', [E(-.4, q, 85.05), E(36, q, 85.05), E(36, q, 85.2), E(-.4, q, 85.2)], [0, 0, s], '#c9ccca', [[0, 0], [1, 0], [1, 1], [0, 1]]);
      for (let t = 3; t < 35; t += 3) for (const q of [-2.4, 2.4]) quader(P, t, q, 84.18, 84.24, 1.4, .16, '#fff6e0', [.4, 0, 1.4]); } });
    Aufzug.ALLE.push({ n: 'Rhein-Ruhr-Zentrum', x: ax, z: az, r: kurs, u: U, o: O, gleich: true, raus: { u: [...P(2.6, -.4), kurs + Math.PI], o: [...P(2.8, .4), kurs + Math.PI] }, blick: [35, -5], weit: 4.6 });
  }
})();
