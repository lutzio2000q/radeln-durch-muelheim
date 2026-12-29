'use strict';
// Forum City Mülheim: lange Halle mit zwei Ladenebenen unter dem Glasdach, unten direkt aus dem Hauptbahnhof zu erreichen, daneben das Parkhaus mit befahrbarem Dach. Gänge nach OpenStreetMap, Umriss und Höhen nach den amtlichen 3D-Häusern, Aussehen nach Fotos. Die Läden sind eingerichtet, tragen aber keine Namen, weil es keinen Lageplan gibt.
(() => {
  const { flur, ecken } = Zentrum, P = Unten.rahmen(-2621, 374, -85, 80), s = Unten.streifen(P), welt = Unten.streifen((x, z) => [x, z]); // t: durch die Halle vom Bahnhof zum Kurt-Schumacher-Platz, q: nach Nordwesten
  const U = 44.14, M = 49, D = 60.76, N = 39.75, DU = 47.95, DM = 52.55; // Fußböden, Parkdeck, Ausgang unten und Decken
  const unten = [[-14, -8.5, 94.5, 8.5], [94.5, -8.5, 107, 1.1], [94.5, 5.1, 107, 8.5], [107, -8.5, 134, 8.5], [-14, 8.5, -5, 24], [-1.5, -30, 5.5, -8.5], [127, 8.5, 135.5, 30], [15.2, 8.5, 20.4, 42.6]];
  const seite = [[0, -8.5, 134, -4.6], [0, 4.6, 134, 8.5]], bruecken = [[0, -4.6, 6, 4.6], [32, -4.6, 36, 4.6], [71, -4.6, 76, 4.6], [92, -4.6, 108, 4.6], [122, -4.6, 134, 4.6]], luft = [[6, 32], [36, 71], [76, 92], [108, 122]];
  const F = [
    ...unten.map(r => flur(P, ...r, U, { d: DU })), flur(P, -14, -8.5, 0, 8.5, M, { d: DM }), ...seite.map(r => flur(P, ...r, M, { d: DM, dach: true })), ...bruecken.map(r => flur(P, ...r, M, { d: DM, dach: true })),
    ...luft.map(([a, b]) => flur(P, a, -4.6, b, 4.6, U, { d: DM, dach: true, luft: true })), flur(P, 94.5, 1.1, 107, 5.1, N, { d: DU, luft: true }),
    s('treppe', 57.5, 0, 71.1, 0, U, M, 1.1), s('rolle', 58.6, -2, 71.1, -2, U, M, .62), s('rolle', 71.1, 2, 58.6, 2, M, U, .62), // Treppe zwischen den beiden Rolltreppen
    s('treppe', 94.44, 2.1, 106.9, 2.1, U, N, .9), s('rolle', 94.44, 4.2, 106.9, 4.2, U, N, .62), flur(P, 106.8, .6, 158, 5.8, N, { d: 42.9 }), s('boden', 157.9, 3.2, 164, 3.2, N, null, 2.6, { d: 42.8, offen: 'b', nackt: true }), // hinunter zur Eppinghofer Straße
    welt('boden', -2632.6, 331.3, -2630.4, 352, U, U, 4.6, { d: DU, offen: 'a', nackt: true }), // aus der Halle des Hauptbahnhofs
    s('boden', 2, -29.9, 2, -32.2, U, null, 3.4, { d: 47.6, offen: 'b', nackt: true }), s('boden', 131, 29.9, 131, 39.8, U, null, 2.35, { d: 47.6, offen: 'b', nackt: true }), // Ausgänge zum Hans-Böckler-Platz und zum Kurt-Schumacher-Platz
    flur(P, 20.3, 36.2, 27.7, 42.6, U, { h: 3, dach: true }) // vor dem Aufzug
  ];

  // ---------- Läden ohne Namen: [von, bis, '', Ware, Farbe der Blende]
  const W = ['mode', 'schuh', 'buch', 'duft', 'handy', 'deko', 'brot', 'brille', 'mode', 'tee', 'schmuck', 'technik', 'waesche', 'eis', 'papier', 'mode', 'haushalt', 'apotheke', 'friseur', 'imbiss', 'mode', 'reise', 'markt', 'foto'], B = ['#f2efe8', '#23272b', '#8a1f2a', '#1f4a3c', '#e9e2d2', '#2b3f5c', '#c98a1b', '#3a3236', '#5a7a4a', '#b5482f', '#efe9df', '#4a2f4a'];
  let nr = 0; const reihe = (y, an, richtung, tief, ...grenzen) => ({ y, an, seite: richtung, tief, l: grenzen.map(([a, b, ware]) => { const i = nr++; return [a, b, '', ware || W[i * 7 % W.length], B[i * 5 % B.length]]; }) });
  const LAEDEN = Zentrum.laeden(P, [
    reihe(U, 8.5, 'q+', 8.4, [-4, 6, 'brot'], [6, 14.6], [21, 32], [32, 45], [45, 58], [58, 70, 'technik'], [70, 82], [82, 94], [94, 106], [106, 117, 'markt'], [117, 126.4]),
    reihe(U, -8.5, 'q-', 8.4, [-14, -2.4, 'tabak'], [6.2, 17], [17, 29], [29, 40], [40, 52, 'mode'], [52, 63], [63, 75], [75, 86, 'buch'], [86, 98], [98, 109], [109, 121, 'imbiss'], [121, 134]),
    reihe(U, -14, 't-', 6, [-8, 0, 'bau'], [0, 8, 'bau'], [9, 17], [17, 24]), reihe(U, -5, 't+', 7, [17.4, 24, 'eis']), reihe(U, 5.5, 't+', 8, [-29, -17.4]), reihe(U, -1.5, 't-', 6.5, [-29, -17.4]),
    reihe(U, 127, 't-', 8, [17.4, 29.5]), reihe(U, 135.5, 't+', 8, [8.5, 19, 'brot'], [19, 29.5]), reihe(U, 134, 't+', 8, [-8, 0], [0, 8]), reihe(U, 20.4, 't+', 6, [17.4, 26], [26, 35.8]), reihe(U, 15.2, 't-', 6, [17.4, 29]),
    reihe(M, 8.5, 'q+', 8.4, [-13, -2, 'bau'], [1, 12], [12, 24], [24, 36, 'mode'], [36, 47], [47, 58], [58, 70], [70, 82, 'technik'], [82, 94], [94, 106, 'bar'], [106, 118], [118, 133]),
    reihe(M, -8.5, 'q-', 8.4, [-13, -2, 'bau'], [1, 13], [13, 24], [24, 35], [35, 47], [47, 59], [59, 71, 'haushalt'], [71, 82], [82, 94], [94, 106, 'imbiss'], [106, 118], [118, 133]),
    reihe(M, -14, 't-', 6, [-8, 0, 'bau'], [0, 8, 'bau']), reihe(M, 134, 't+', 8, [-8, 0, 'bar'], [0, 8])
  ]);
  const TURM = { n: 'FORUM', grund: '#8b9196', schrift: '#d3222a', font: '700 74px Georgia, serif' }, BOGEN = Zentrum.stoffe([...LAEDEN, TURM], {
    turm: [1024, 512, 1, (g, b, h) => { const r = zufall(5); g.fillStyle = '#8b9196'; g.fillRect(0, 0, b, h); for (let x = 0; x < b; x += 32) { g.fillStyle = r() < .5 ? '#ffffff0c' : '#0000000e'; g.fillRect(x, 0, 32, h); g.fillStyle = '#5f666b'; g.fillRect(x, 0, 1.5, h); } for (let y = 0; y < h; y += 85) { g.fillStyle = '#6a7176'; g.fillRect(0, y, b, 1.5); } for (let i = 0; i < 46; i++) { g.fillStyle = r() < .6 ? '#eef3f5' : '#c3cbd0'; g.fillRect((r() * 32 | 0) * 32 + 14, r() * (h - 130), 4, 40 + r() * 80); } g.font = TURM.font; g.fillStyle = TURM.schrift; g.textAlign = 'center'; for (const x of [.25, .75]) g.fillText('FORUM', b * x, 96); }, 'aussen'],
    terrazzoF: [512, 512, 3, Zentrum.terrazzo('#cfc3ae', ['#b8ab95', '#ddd3c1', '#a3957f', '#e8e0d0', '#8f8474', '#c9a988'])],
    asphalt: [512, 512, 1, (g, b) => { const r = zufall(3); g.fillStyle = '#77746e'; g.fillRect(0, 0, b, b); for (let i = 0; i < 9000; i++) { g.fillStyle = r() < .5 ? '#6a6761' : '#85827b'; g.fillRect(r() * b, r() * b, 1 + r() * 2, 1 + r() * 2); } }, 'aussen'],
    glattA: [8, 8, 1, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 8, 8); }, 'aussen']
  });
  F.push(...LAEDEN.map(S => S.F));

  // ---------- Parkhausdach
  const deck = [21.6, 38.4, 74.6, 74.6], BAU = [[36, 56, 9, 5, 3.2], [60, 56, 9, 5, 3.2], [30, 47, 3.4, 3, 2.8]]; F.push(flur(P, ...deck, D, { deck: true, gel: true, aussen: true }));
  const plaetze = () => { const l = []; for (const [q, um] of [[41.2, 0], [71.8, 1], [52.4, 1], [59.6, 0]]) for (let t = 23.2; t < 73.6; t += 2.5) { if (q < 45 && t < 36 || q > 50 && q < 62 && (Math.abs(t - 48) < 3.4 || t < 26.6 || t > 69.6)) continue; if (BAU.some(([a, b, m, n]) => Math.abs(t - a) < m / 2 + 1.4 && Math.abs(q - b) < n / 2 + 2.5)) continue; l.push([t, q, um]); } return l; };
  const rand = (t, q, dt, dq) => { const [x, z] = P(t, q), [a, b] = P(t + dt, q + dq); return [x, z, a - x, b - z]; }, umgekehrt = r => { const [a, b, c] = r; return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) < 0 ? [...r].reverse() : r; };
  const loch = [ecken(P, -21, -17.2, 143, 8.5), ecken(P, -21, 8.5, 143.6, 17.2), ecken(P, -20.5, 17.2, 27.7, 24.2), ecken(P, 9, 24.2, 27.7, 42.8), ecken(P, -8.5, -30, 13.8, -17.2), ecken(P, 118.8, 17.2, 143.6, 30), ecken(P, 143, .5, 164, 5.9), ecken(P, -1.5, -32.2, 5.5, -30), ecken(P, 128.65, 30, 133.35, 39.8), umgekehrt([[-2637.2, 331.2], [-2628, 331.2], [-2625.6, 353], [-2635.2, 353]])];
  const Z = { n: 'Forum', m: P(66, 14), r: 122, F, loch, leer: [ecken(P, -21, -17.5, 163, 8.5), ecken(P, -14, 8.5, 135, 38), ecken(P, 21, 38, 75, 75), ecken(P, -8, -31, 15, -17)], fest: [], klotz: [], oben: 55.3, massiv: [],
    kaesten: Zentrum.raster(loch),
    farben: { wand: '#f1eee7', boden: '#cfc3ae', decke: '#f4f2ec', stufe: '#5b5a5c', stahl: '#a9aeb1', kante: '#d9b21c' }, stoffe: BOGEN.s,
    tore: [[-2632.6, 330.9, 0, -1, 4.6, 47.8], [...rand(-9.5, 8, 0, 1), 4.55, 47.9], [...rand(-2.2, 0, 1, 0), 8.45, 52.5], [...rand(-2, -23.2, 1, 0), 5.9, 47.9],  [...rand(2, -31.5, 0, -1), 3.4, 47.6], [...rand(131, 39, 0, 1), 2.4, 47.6], [...rand(163, 3.2, 1, 0), 2.6, 42.8]], dachloch: [ecken(P, .2, -8.3, 133.6, 8.3)],
    gross: R => Math.max(Math.abs(R.x - Z.m[0]), Math.abs(R.z - Z.m[1])) - 122, teilen: (R, dt) => PARK.teilen(R, dt), dazu };
  Unten.ORTE.push(Z);
  const PARK = Zentrum.parkdeck(Z, P, D, [-22, -36, 165, 44], [[-2632.6, 331], P(2, -31), P(131.2, 39), P(163, 3.2), P(24, 39.5)]);
  { const k = Math.atan2(P(1, 0)[0] - P(0, 0)[0], -(P(1, 0)[1] - P(0, 0)[1])); Aufzug.ALLE.push({ n: 'Forum, Parkdeck', x: P(26, 39.4)[0], z: P(26, 39.4)[1], r: k, u: U, o: D, raus: { u: [...P(21.4, 39.4), k + Math.PI], o: [...P(31, 39.8), k] }, blick: [Math.sin(k), -Math.cos(k)] }); }

  function dazu(w) {
    const { G, O, platte, balken, quader, teile, mx, mz } = w, punkt = (t, q, y) => { const [x, z] = P(t, q); return [x, y, z]; }, Q4 = [[0, 0], [1, 0], [1, 1], [0, 1]]; O.klotz.length = 0; const leute = [], T = Zentrum.werkzeug(w, O.klotz, null, BOGEN.hoehe);
    T.busch = (Q, u, v, y, r) => { const [x, z] = Q(u, v); Zentrum.laub(w, T, x, y, z, r * 1.05, FERN ? 16 : 30, ['#5f9a48', '#4a8238', '#7ab05a']); };
    for (const S of LAEDEN) Zentrum.einrichten(T, S, leute);

    // ---------- Böden: heller Terrazzo mit dunklen Streifen
    const eben = (r, y, k = 'terrazzoF') => T.flaeche(P, ...r, y, k, '#ffffff'), dunkel = (t0, q0, t1, q1, y) => T.flaeche(P, t0, q0, t1, q1, y + .012, 'glatt', '#5a5a5c');
    unten.forEach(r => eben(r, U)); eben([-14, -8.5, 0, 8.5], M); seite.forEach(r => eben(r, M)); bruecken.forEach(r => eben(r, M)); eben([106.8, .6, 158, 5.8], N); eben([20.3, 36.2, 27.7, 42.6], U);
    platte(false, 'terrazzoF', [[-2637.2, U - .001, 331.3], [-2628, U - .001, 331.3], [-2625.6, U - .001, 352.5], [-2635.2, U - .001, 352.5]], [0, 1, 0], '#ffffff', [[0, 0], [9.2, 0], [9.2, 21], [0, 21]]);
    const schraeg = (a, b, c, d, ya, yb, quer) => platte(false, 'terrazzoF', quer ? [punkt(a, c, ya), punkt(b, c, ya), punkt(b, d, yb), punkt(a, d, yb)] : [punkt(a, c, ya), punkt(b, c, yb), punkt(b, d, yb), punkt(a, d, ya)], [0, 1, 0], '#ffffff', [[a, c], [b, c], [b, d], [a, d]]), hoch = (t, q) => H(...P(t, q)) + .06;
    schraeg(-1.4, 5.4, -29.9, -32.2, U, hoch(2, -32.2), 1); schraeg(128.65, 133.35, 29.9, 39.8, U, hoch(131, 39.8), 1); schraeg(157.9, 164, .6, 5.8, N, hoch(164, 3.2));
    // Rahmen und Vordach an den drei Eingängen
    for (const [a, c, h, y] of [[punkt(-1.5, -32.2, 0), punkt(5.5, -32.2, 0), 47.6, U], [punkt(128.6, 39.8, 0), punkt(133.4, 39.8, 0), 47.6, U], [punkt(164, .5, 0), punkt(164, 5.9, 0), 42.8, N]]) { for (const p of [a, c]) balken([p[0], y - .3, p[2]], [p[0], h + .3, p[2]], .3, .3, '#4a4f54', MET); balken([a[0], h + .15, a[2]], [c[0], h + .15, c[2]], .9, .34, '#4a4f54', MET); }
    for (let t = -10; t < 134; t += 6) { const f = t > 92 && t < 110; if (!f) dunkel(t, -7.6, t + 1.2, 7.6, U); for (const [a, b] of [[-7.6, -5.4], [5.4, 7.6]]) { if (f) dunkel(t, a, t + 1.2, b, U); dunkel(t, a, t + 1.2, b, M); } } for (const [a, b] of [[-8.3, -7.6], [7.6, 8.3]]) for (const y of [U, M]) dunkel(-13.8, a, 133.8, b, y); for (let q = -28; q < -9; q += 5) dunkel(-1.2, q, 5.2, q + 1, U); for (let q = 11; q < 30; q += 5) { dunkel(127.2, q, 135.3, q + 1, U); if (q < 23) dunkel(-13.8, q, -5.2, q + 1, U); } for (let t = 110; t < 156; t += 6) dunkel(t, .8, t + 1, 5.6, N);

    // ---------- Dach: außen Blech, innen eine helle Schräge mit Lichtleisten, in der Mitte das Glas mit weißen Sprossen
    const G0 = -.4, G1 = 134.2, WEISS = '#f6f5f1', LA = [.35, .2, .1], hh = q => DM + (54.9 - DM) * (8.5 - Math.abs(q)) / 5.5;
    for (const v of [-1, 1]) {
      platte(false, 'glatt', [punkt(0, v * 8.5, DM), punkt(134, v * 8.5, DM), punkt(134, v * 3, 54.9), punkt(0, v * 3, 54.9)], [0, -1, 0], v < 0 ? '#ebe8e0' : '#f3f0e9', Q4);
      for (const q of [4.6, 6.6]) for (let t = 2; t < 131; t += 4.2) platte(false, 'glatt', [punkt(t, v * q, hh(q) - .03), punkt(t + 3.2, v * q, hh(q) - .03), punkt(t + 3.2, v * (q + .22), hh(q + .22) - .03), punkt(t, v * (q + .22), hh(q + .22) - .03)], [0, -1, 0], '#fff2c4', Q4, 1.35);
      platte(true, 'stein', [punkt(G0, v * 12, 52.8), punkt(G1, v * 12, 52.8), punkt(G1, v * 7.6, 54.6), punkt(G0, v * 7.6, 54.6)], [0, 1, 0], '#c9ccce', [[0, 0], [134, 0], [134, 5], [0, 5]]); platte(true, 'stein', [punkt(G0, v * 7.6, 54.6), punkt(G1, v * 7.6, 54.6), punkt(G1, v * 3, 55.5), punkt(G0, v * 3, 55.5)], [0, 1, 0], '#d3d6d8', [[0, 0], [134, 0], [134, 5], [0, 5]]);
      platte(true, 'glas', [punkt(0, v * 3, 55.5), punkt(134, v * 3, 55.5), punkt(134, 0, 56.4), punkt(0, 0, 56.4)], [0, 1, 0], '#eef6fa', Q4); T.wand(P, 0, v * 3, 134, v * 3, 54.9, 55.5, [0, -v], WEISS); balken(punkt(0, v * 3, 55.45), punkt(134, v * 3, 55.45), .16, .22, WEISS, LA);
      for (const [t, n] of [[0, 1], [134, -1]]) { platte(false, 'glatt', [punkt(t, v * 8.5, DM), punkt(t, v * 3, DM), punkt(t, v * 3, 54.9), punkt(t, v * 8.5, DM)], T.naht(P, n, 0), '#e6e3db', Q4); platte(false, 'glatt', [punkt(t, 0, DM), punkt(t, v * 3, DM), punkt(t, v * 3, 55.5), punkt(t, 0, 56.4)], T.naht(P, n, 0), '#e6e3db', Q4); }
      for (const [t, n] of [[G0, -1], [G1, 1]]) platte(true, 'stein', [punkt(t, v * 12, 52.6), punkt(t, 0, 52.6), punkt(t, 0, 56.4), punkt(t, v * 7.6, 54.6)], T.naht(P, n, 0), '#b9bcbe', Q4);
      for (let t = 0; t <= 134; t += 2.03) balken(punkt(t, v * 3, 55.45), punkt(t, 0, 56.36), .07, .12, WEISS, LA); balken(punkt(0, v * 1.5, 55.92), punkt(134, v * 1.5, 55.92), .05, .08, WEISS, LA);
    } balken(punkt(0, 0, 56.4), punkt(134, 0, 56.4), .12, .16, WEISS, LA);

    // ---------- Der runde Forumturm über dem Eingang am Kurt-Schumacher-Platz
    { const m = [131, 35.4], R0 = 4.5, n = 40, y0 = 47.75, y1 = 57.2, o = i => [m[0] + Math.cos(i / n * 6.2832) * R0, m[1] + Math.sin(i / n * 6.2832) * R0]; for (let i = 0; i < n; i++) { const a = o(i), c = o(i + 1), f = i / n * 6.2832 + .08; platte(true, 'turm', [punkt(...c, y0), punkt(...a, y0), punkt(...a, y1), punkt(...c, y1)], T.naht(P, Math.cos(f), Math.sin(f)), '#ffffff', [[1 - (i + 1) / n, 0], [1 - i / n, 0], [1 - i / n, 1], [1 - (i + 1) / n, 1]]); platte(true, 'glattA', [punkt(...a, y1), punkt(...c, y1), punkt(...m, y1 + .1), punkt(...m, y1 + .1)], [0, 1, 0], '#6d7175', Q4); platte(true, 'glattA', [punkt(...a, y0), punkt(...c, y0), punkt(...m, y0), punkt(...m, y0)], [0, -1, 0], '#4a4e52', Q4); } }

    // ---------- Galerien: weiße Brüstung, Glas und Handlauf aus Holz
    for (const [a, b] of luft) { for (const v of [-1, 1]) { T.wand(P, a, v * 4.56, b, v * 4.56, M - 1.05, M + .02, [0, -v], WEISS); T.wand(P, a, v * 4.6, b, v * 4.6, M - .02, M + .28, [0, v], WEISS); platte(true, 'glas', [punkt(a, v * 4.58, M + .28), punkt(b, v * 4.58, M + .28), punkt(b, v * 4.58, M + 1), punkt(a, v * 4.58, M + 1)], T.naht(P, 0, v), '#dff0ee', Q4); balken(punkt(a, v * 4.6, M + 1.08), punkt(b, v * 4.6, M + 1.08), .09, .08, '#b98a52', [.45, .1, .1]); }
      for (const [t, n] of [[a, 1], [b, -1]]) { if (t === 71) continue; T.wand(P, t, -4.6, t, 4.6, M - 1.05, M + .02, [n, 0], WEISS); balken(punkt(t, -4.6, M + 1.08), punkt(t, 4.6, M + 1.08), .09, .08, '#b98a52', [.45, .1, .1]); } }
    for (const [t, q] of [[72.2, -3.4], [72.2, 3.4], [92.8, -4], [92.8, 4], [107.2, -4], [107.2, 4], [33, -4.2], [33, 4.2]]) { const [x, z] = P(t, q); teile.push([rohr, '#e4e0d6', [x - mx, (U + 54) / 2, z - mz], [.26, 54 - U, .26], [.6, 0, .12]]); for (const y of [U, M]) O.fest.push([x, z, .3, y]); }

    // ---------- Decken unten: Lichtbänder und runde Lampen
    const licht = (t0, q0, t1, q1, y) => T.flaeche(P, t0, q0, t1, q1, y - .02, 'glatt', '#fff4d0', -1, 1, 1.3), lampe = (t, q, y) => { const [x, z] = P(t, q); teile.push([rohr, '#fff6e2', [x - mx, y - .05, z - mz], [.24, .08, .24], [.4, 0, 1.6]], [rohr, '#b9bfc2', [x - mx, y - .03, z - mz], [.3, .05, .3], MET]); };
    for (let t = -12; t < 133; t += 3.4) for (const q of [-6.5, 6.5]) lampe(t, q, DU); for (const [a, b] of [[-13, 5], [32.6, 35.4], [71.6, 75.4], [108, 107.5], [122.6, 133]]) for (let t = a; t < b; t += 2.4) licht(t, -3, t + .25, 3, DU); for (let q = 10; q < 23; q += 3) licht(-12, q, -7, q + .25, DU); for (let q = -28; q < -10; q += 3) licht(0, q, 4, q + .25, DU); for (let q = 10; q < 29; q += 3) licht(129, q, 133.5, q + .25, DU); for (let q = 10; q < 40; q += 4) licht(16.6, q, 19, q + .25, DU); for (let t = -12; t < -1; t += 3) licht(t, -4, t + .25, 4, DM); for (let t = 109; t < 157; t += 4) licht(t, 2.2, t + .25, 4.2, 42.9); for (let t = 93; t < 107; t += 3.4) licht(t, -3, t + .25, -.4, DU);
    for (let z = 333; z < 351; z += 3.4) platte(false, 'glatt', [[-2635, DU - .02, z], [-2629.6, DU - .02, z], [-2629.6, DU - .02, z + .25], [-2635, DU - .02, z + .25]], [0, -1, 0], '#fff4d0', Q4, 1.3);
    for (const [t, y] of [[19, 52.2], [84, 52.2], [115, 52.2]]) { const [x, z] = P(t, 0); teile.push([rohr, '#fff0c8', [x - mx, y, z - mz], [1.7, .12, 1.7], [.4, 0, 1.5]], [rohr, '#cfd3d5', [x - mx, y + .1, z - mz], [1.78, .12, 1.78], MET]); for (const [a, b] of [[1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]]) balken([x + a, y + .1, z + b], [x + a * .2, 55.6, z + b * .2], .02, .02, '#cfd3d5', MET); }

    // ---------- Lounge mit Stehlampen, weiße Kübel mit Blumen, Café auf der breiten Brücke
    const lounge = (t, y) => { for (const [a, b, c, d] of [[-3, -1.6, 3, -.9], [-3, .9, 3, 1.6]]) { T.kasten(P, t + a, b, t + c, d, y, y + .42, '#3a2f2c', { zu: 1 }); T.kasten(P, t + a, b < 0 ? b : d - .18, t + c, b < 0 ? b + .18 : d, y + .42, y + .85, '#463935'); } T.kasten(P, t - .9, -.35, t + .9, .35, y + .36, y + .42, '#8a5a34', { zu: 1 }); for (const a of [-3.5, 3.5]) { const [x, z] = P(t + a, 0); teile.push([rohr, '#8d9296', [x - mx, y + .9, z - mz], [.03, 1.8, .03], MET], [mastR, '#fff3d6', [x - mx, y + 1.95, z - mz], [.36, .5, .36], [.5, 0, 1.2]]); O.fest.push([x, z, .2, y]); } for (const [u, v, b] of [[-1.6, -1.15, 1], [.8, 1.15, -1], [1.9, -1.15, 1]]) if (T.zufall() < .8) leute.push({ O: P, u: t + u, v, y, blick: [0, b], sitz: 1 }); };
    lounge(19, U); lounge(49, U); lounge(84, U); const kuebel = (t, q, y, g = 1) => { const [x, z] = P(t, q); teile.push([mastR, '#f4f3ef', [x - mx, y + .32 * g, z - mz], [.42 * g, .64 * g, .42 * g], [.4, .1, .1], [Math.PI, 0, 0]]); Zentrum.laub(w, T, x, y + .55 * g, z, .5 * g, FERN ? 10 : 18, ['#4a8238', '#c8324a', '#5f9a48', '#e8b83a', '#6fa050']); if (g > 1.1) { teile.push([rohr, '#6a5238', [x - mx, y + 1.3, z - mz], [.04, 1.4, .04], [.9, 0, .1]]); Zentrum.laub(w, T, x, y + 1.7, z, .9, FERN ? 20 : 40, ['#6f9f52', '#5a8a44', '#82b062']); } O.fest.push([x, z, .45 * g, y]); };
    for (const [t, q, g] of [[10, -2, 1.3], [11.2, -2.7, .9], [10.6, -.9, .8], [28, 2, 1.3], [40, -1.6, 1], [41.2, -2.2, 1.2], [78.6, 2, 1.2], [112, -2.4, 1.3], [113.2, -1.6, .9], [118, 2.4, 1.2], [126, 0, 1.3], [-11, -4, 1.2]]) kuebel(t, q, U, g); for (const [t, q] of [[34, 0], [2.6, -2.6], [2.6, 2.6], [128, -2], [128, 2]]) kuebel(t, q, M, 1.1); for (const q of [-24, -14]) kuebel(4.6, q, U, .9);
    for (const [t, q] of [[95.4, -2.6], [98.6, -2.6], [101.8, -2.6], [105, -2.6], [95.4, 2.6], [98.6, 2.6], [101.8, 2.6], [105, 2.6]]) Zentrum.tischgruppe(w, T, P, t, q, M, leute, '#b98a52', '#5a4036'); for (const [t, q] of [[110.5, 1.6], [113.4, 2.6], [116, -2.4]]) Zentrum.tischgruppe(w, T, P, t, q, U, leute);
    for (const [a, c] of [[127.9, 128.72], [133.28, 134.1]]) T.wand(P, a, 29.96, c, 29.96, U, DU, [0, -1], '#f1eee7');
    // Aufzug vom Gang zum Parkdeck: Wandverkleidung; Umrandung des Treppenlochs
    for (const [y, t] of [[U, 27.7]]) T.flaeche(P, 20.3, 36.2, t, 42.6, y + 2.98, 'glatt', '#f1eee6', -1); T.wand(P, 94.5, 1.14, 107, 1.14, U - .5, U + .02, [0, 1], WEISS); T.wand(P, 94.5, 5.06, 107, 5.06, U - .5, U + .02, [0, -1], WEISS);

    // ---------- Parkdeck: Asphalt, Treppenhaus und Rampenhäuser
    platte(true, 'asphalt', [[deck[0], deck[1]], [deck[2], deck[1]], [deck[2], deck[3]], [deck[0], deck[3]]].map(([t, q]) => punkt(t, q, D)), [0, 1, 0], '#d4d2cc', [[0, 0], [9, 0], [9, 6], [0, 6]]);
    for (const [t, q, a, b, h] of BAU) { quader(P, t, q, D, D + h, a, b, '#a9a296'); quader(P, t, q, D + h, D + h + .3, a + .5, b + .5, '#6b6760'); T.sperren(P, t - a / 2, q - b / 2, t + a / 2, q + b / 2, D); } quader(P, 31.75, 47, D, D + 2.2, .08, 1.6, '#33414a', [.3, .4, 0]);
    PARK.bau(T, w, plaetze(), 77);
    Zentrum.beleben(T, P, leute, [[U, [5.2, 7], [-8, 0], [133, 0]], [M, [5.4, 7], [1, 0], [133, 0]], [U, [.6, 3], [-9.5, 9], [-9.5, 23]], [U, [.4, 2.4], [2, -10], [2, -28]], [U, [.8, 3], [131.2, 9], [131.2, 28]], [N, [.4, 1.8], [110, 3.2], [155, 3.2]]]);
  }
})();
