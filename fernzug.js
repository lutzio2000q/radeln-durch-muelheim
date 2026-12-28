'use strict';
// Züge, die durch Mülheim fahren, ohne zu halten: ICE, Eurostar, Flixtrain und Güterzüge. Fahrten aus fernzuege.json (siehe werkzeuge/1i_fernzuege.py); die Zeiten der Güterzüge sind erfunden.
const Fernzug = (() => {
  const formen = new Map(), fl = [.12, .1, 0], glas = [.08, 0, 5], ist = M => M.art === 2 && /^(ICE|IC|EST|FLX|Güterzug)$/.test(M.linie);
  const zufall = s => { let h = 7; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return () => (h = Math.imul(h ^ h >>> 15, 2246822519) + 40503 >>> 0) / 4294967296; };

  // ---------- Wagenkasten als Haut: Querschnitt mit runden Ecken, vorn auf Wunsch zur Nase verjüngt
  /** W: { L, B halbe Breite, u Unterkante, o Dach, nase Länge der Nase } → Punkt der Außenhaut; x längs, y Höhe an der geraden Wand (über o: Bogen übers Dach bis zur Mitte bei y = o + 1), s Seite */
  function haut(W) {
    const { L, B, u, o, nase = 0 } = W, k0 = L / 2 - .2 - nase, r = W.r || .75, ein = W.ein ?? .16;
    return (x, y, s, ab = 0) => {
      const f = nase ? Math.max(0, Math.min(1, (x - k0) / nase)) : 0, br = 1 - .80 * f ** 2.6, ho = 1 - .66 * f ** 1.75, un = u + .10 * f ** 3; let q, h;
      if (y <= o - r) { const g = Math.max(0, (y - 1.9) / (o - r - 1.9)); q = B - ein * g * g - (y < 1.2 ? (1.2 - y) * .14 : 0); h = y; } else { const a = Math.min(1, (y - o + r) / (r + 1)), w = a * Math.PI / 2, qr = B - ein; q = qr * Math.cos(w) ** .55; h = o - r + r * Math.sin(w) ** .9; }
      return [x, un + (h - u) * ho + ab * Math.min(1, Math.max(0, (y - o + r) / r)), s * (q * br + ab)];
    };
  }
  /** Fläche auf der Haut zwischen x0..x1 und y0..y1, beide Seiten; ab: so weit davor */
  function flaeche(P, x0, x1, y0, y1, nx, ny, ab = 0, seiten = [1, -1]) {
    const p = [], ix = []; for (const s of seiten) { const k = p.length / 3; for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) p.push(...P(x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny, s, ab)); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = k + i * (ny + 1) + j, b = a + ny + 1; s > 0 ? ix.push(a, b, b + 1, a, b + 1, a + 1) : ix.push(a, b + 1, b, a, a + 1, b + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }
  /** Stirnfläche bei x, zeigt nach vorn (1) oder hinten (-1) */
  function deckel(P, x, vorn, u, o, spitze = 0) {
    const h = []; for (const s of [1, -1]) for (let j = 0; j <= 10; j++) h.push(P(x, s > 0 ? u + (o - u) * j / 10 : o - (o - u) * j / 10, s)); const m = h.reduce((q, v) => [x + spitze, q[1] + v[1] / h.length, 0], [0, 0, 0]), p = [...m], ix = []; for (const v of h) p.push(...v); for (let i = 1; i <= h.length; i++) vorn > 0 ? ix.push(0, i % h.length + 1, i) : ix.push(0, i, i % h.length + 1);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }
  const O = [0, 0, 0], E = [1, 1, 1], rad = (t, x, u = .62) => { t.push([kiste, '#202326', [x, u * .7, 0], [2.7, u * .7, 1.7], PLA]); for (const e of [-1.2, 1.2]) for (const z of [-.74, .74]) t.push([rohr, '#3f4244', [x + e, .44, z], [.44, .12, .44], MET, [Math.PI / 2, 0, 0]]); };
  const buegel = (t, x, o, auf = true) => { t.push([kiste, '#8d9396', [x, o + .12, 0], [1.9, .12, 1.3], PLA], ...[-.55, .55].map(z => [rohr, '#7c2a22', [x, o + .26, z], [.07, .22, .07], PLA])); const h = 5.62 - o - .3; if (auf) t.push([rohr, '#55595b', [x - .42, o + .3 + h * .26, 0], [.03, h * .82, .03], MET, [0, 0, .95]], [rohr, '#55595b', [x - .36, o + .3 + h * .74, 0], [.022, h * .78, .022], MET, [0, 0, -.85]], [kiste, '#2b2d2e', [x, 5.62, 0], [.26, .05, 1.75], MET]); else t.push([kiste, '#55595b', [x, o + .36, 0], [1.7, .05, .5], MET]); };

  // ---------- Triebzüge und Reisezugwagen
  const KLEID = {
    ICE: { wand: '#e9ebec', band: '#14181c', streif: '#c8102e', sy: [1.52, 1.68], unten: '#c9cdd0', nase: 5.2, L: 24.8, o: 3.85 },
    EST: { wand: '#b9bec4', band: '#23262b', streif: '#5c0c1b', sy: [1.3, 1.9], unten: '#5c0c1b', nase: 4.6, L: 20.6, o: 3.9, vorn: '#5c0c1b' },
    FLX: { wand: '#7bd117', band: null, streif: '#7bd117', sy: [1.3, 1.31], unten: '#6fc010', nase: 0, L: 26.4, o: 4.02 },
    IC: { wand: '#e9ebec', band: null, streif: '#c8102e', sy: [1.3, 1.46], unten: '#c9cdd0', nase: 0, L: 26.4, o: 4.02 }
  };
  function wagen(art, kopf, strom) {
    const K = KLEID[art], W = { L: K.L, B: 1.44, u: .55, o: K.o, nase: kopf ? K.nase : 0 }, P = haut(W), t = [], a = -K.L / 2 + .2, e = K.L / 2 - .2, k = e - W.nase, r = .75, F = (x0, x1, y0, y1, nx, ny, farbe, mat, ab, s) => t.push([flaeche(P, x0, x1, y0, y1, nx, ny, ab, s), farbe, O, E, mat]);
    F(a, k, W.u, 1.2, 1, 1, K.unten, fl); F(a, k, 1.2, W.o - r, 1, 4, K.wand, fl); F(a, k, W.o - r, W.o + 1, 1, 6, K.wand, fl); F(a, k, W.o + .35, W.o + 1, 1, 3, '#aab0b3', PLA, .012);
    if (kopf) { const N = K.vorn || K.wand; F(k, e, W.u, 1.2, 9, 1, K.vorn || K.unten, fl); F(k, e, 1.2, W.o - r, 9, 4, N, fl); F(k, e, W.o - r, W.o + 1, 9, 6, N, fl);
      t.push([deckel(P, e, 1, W.u, W.o + 1, .22), N, O, E, fl]);
      const v0 = k + W.nase * .30, v1 = k + W.nase * .74; F(v0, v1, W.o - .52, W.o + 1, 6, 5, '#0c1013', [.05, .1, 0], .014); // Frontscheibe auf dem schrägen Bug
      for (const z of [-1, 1]) { const q = P(e - .55, 1.35, z, .01); t.push([kugelF, '#fff6dc', q, [.22, .06, .05], [.2, 0, 9], [0, z * .5, 0]], [kugelF, '#c01010', [q[0] - .1, q[1] - .14, q[2]], [.16, .035, .04], [.3, 0, .8], [0, z * .5, 0]]); }
      if (K.sy[1] - K.sy[0] < .5) F(k, e - .1, K.sy[0], K.sy[1], 9, 1, K.streif, fl, .012); }
    t.push([deckel(P, a, -1, W.u, W.o + 1), '#2b2f32', O, E, PLA]); if (!kopf) t.push([deckel(P, e, 1, W.u, W.o + 1), '#2b2f32', O, E, PLA]);
    F(a, k, K.sy[0], K.sy[1], 1, 1, K.streif, fl, .016); const y0 = 2.02, y1 = 2.94; if (K.band) { F(a + .1, k, y0, y1, 1, 4, K.band, [.1, .1, 0], .024); if (kopf) F(k, k + W.nase * .2, y0, y1, 3, 4, K.band, [.1, .1, 0], .024); }
    const tuer = kopf ? [a + 1.5] : [a + 1.3, e - 1.3], n = Math.floor((k - a - (kopf ? 3.4 : 4.6)) / 1.95), f0 = a + 2.6, dx = (k - (kopf ? .5 : 2.6) - f0) / n; for (let i = 0; i < n; i++) F(f0 + dx * i + .13, f0 + dx * (i + 1) - .13, y0 + .1, y1 - .1, 1, 3, K.band ? '#2c343b' : '#1d2429', glas, .038);
    for (const x of tuer) { F(x - .5, x + .5, .85, 3.0, 1, 4, K.band ? '#dfe2e3' : K.wand, LACK, .034); F(x - .3, x + .3, 1.95, 2.8, 1, 3, '#1d2429', glas, .046); for (const q of [-.52, .52]) F(x + q - .02, x + q + .02, .85, 3.0, 1, 4, '#3b4043', PLA, .040); }
    for (const x of kopf ? [a - .05] : [a - .05, e + .05]) t.push([kiste, '#1b1d1f', [x, (W.u + W.o) / 2, 0], [.36, W.o - W.u - .4, 2.3], PLA]); rad(t, a + 3.2); rad(t, kopf ? k - .3 : e - 3.2); t.push([kiste, '#2b2f32', [kopf ? -1.6 : 0, .52, 0], [K.L - 13, .5, 2.3], PLA]); if (strom) buegel(t, -K.L / 2 + 4.5, W.o); return { g: form(t), L: K.L };
  }

  // ---------- Elektrolok: Kasten mit schrägen Fronten an beiden Enden
  function lok(farbe, brust) {
    const L = 18.9, B = 1.45, u = .75, o = 3.78, t = [], G = new THREE.BoxGeometry(1, 1, 1, 6, 4, 1), p = G.attributes.position, xs = [-.5, -.5 + 1.1 / L, -.5 + 2.6 / L, 0, .5 - 2.6 / L, .5 - 1.1 / L, .5]; for (let i = 0; i < p.count; i++) { const k = Math.round((p.getX(i) + .5) * 6), y = p.getY(i) + .5, v = k === 0 || k === 6; let x = xs[k]; if (v) x -= Math.sign(x) * Math.max(0, y - .42) * 1.5 / L; p.setX(i, x); if (v) p.setZ(i, p.getZ(i) * .86); else if (k === 1 || k === 5) p.setZ(i, p.getZ(i) * .97); if (y > .99) p.setZ(i, p.getZ(i) * .86); } G.computeVertexNormals();
    t.push([G, farbe, [0, (u + o) / 2, 0], [L - .9, o - u, B * 2], fl], [kiste, '#8f9698', [0, o + .06, 0], [L - 5.4, .16, 2.1], PLA], [kiste, '#33383b', [0, u - .05, 0], [L - 1.6, .3, B * 1.86], PLA], [kiste, '#25292c', [0, .55, 0], [4.6, .6, 2.3], PLA]); const w = Math.atan2(1.5 * .58, (o - u));
    for (const s of [-1, 1]) { const x = y => s * (L / 2 - .45 - Math.max(0, (y - u) / (o - u) - .42) * 1.5); t.push([kiste, '#0c1013', [x(3.03) + s * .012, 3.03, 0], [.05, .78, 2.02], [.06, 0, 0], [0, 0, s * w * 1.55]], [kiste, brust, [x(1.7) + s * .012, 1.72, 0], [.04, .5, 1.9], fl], [kiste, '#b9bdbf', [s * (L / 2 - .3), 1.02, 0], [.5, .16, 2.2], MET]);
      for (const z of [-.86, .86]) t.push([rohr, '#30363a', [s * (L / 2 - .02), 1.04, z], [.23, .1, .23], MET, [0, 0, Math.PI / 2]], [kugelF, s > 0 ? '#fff6dc' : '#c01010', [x(1.36) + s * .03, 1.36, z * .92], [.05, .1, .13], s > 0 ? [.2, 0, 9] : [.3, 0, 1.4]]); t.push([kugelF, '#fff6dc', [x(3.62) + s * .02, 3.6, 0], [.05, .08, .1], [.2, 0, s > 0 ? 8 : 0]]);
      for (const z of [-1, 1]) t.push([kiste, '#141a1e', [s * (L / 2 - 2.35), 2.9, z * (B * .955)], [.8, .72, .06], glas], [kiste, '#c6cacb', [s * (L / 2 - 3.05), 2.1, z * (B - .01)], [.05, 1.9, .06], MET]); rad(t, s * 5.2, .7); }
    for (const z of [-1, 1]) for (let i = 0; i < 5; i++) t.push([kiste, '#5b6063', [-4.4 + i * 2.2, 3.3, z * (B - .035)], [1.7, .5, .07], PLA]); buegel(t, -5.4, o + .1); buegel(t, 5.4, o + .1, false); return { g: form(t), L };
  }

  // ---------- Güterwagen
  const FARBEN = ['#7d1f18', '#184672', '#25583b', '#b4600f', '#5b6268', '#aaa597', '#123a5b', '#6a2029', '#bcbdba'], puffer = (t, L) => { for (const s of [-1, 1]) for (const z of [-.86, .86]) t.push([rohr, '#30363a', [s * (L / 2 - .12), 1.04, z], [.2, .3, .2], MET, [0, 0, Math.PI / 2]]); };
  function container(t, x, l, f, h = 2.6) { const y = 1.17; t.push([kiste, f, [x, y + h / 2, 0], [l - .06, h, 2.42], LACK]); const n = Math.round(l / 1.02); for (let i = 0; i <= n; i++) for (const z of [-1, 1]) t.push([kiste, f, [x - l / 2 + .08 + (l - .16) * i / n, y + h / 2, z * 1.225], [.16, h - .34, .06], PLA]); for (const q of [-1, 1]) t.push([kiste, f, [x, y + h / 2 + q * (h / 2 - .08), 0], [l, .15, 2.5], PLA]); }
  const GUETER = {
    container(v) { const L = 19.7, t = [], F = i => FARBEN[(v * 4 + i * 5 + 1) % FARBEN.length]; t.push([kiste, '#4a3230', [0, .98, 0], [L - .7, .3, .9], PLA], ...[-1, 1].map(z => [kiste, '#5a3a36', [0, 1.02, z * 1.1], [L - .7, .24, .22], PLA])); if (v % 3 === 0) { container(t, -3.1, 12.19, F(0), 2.9); container(t, 6.25, 6.06, F(1)); } else if (v % 3 === 1) for (const i of [-1, 0, 1]) container(t, i * 6.3, 6.06, F(i + 1)); else { container(t, 3.1, 12.19, F(2)); container(t, -6.25, 6.06, F(0)); } rad(t, -7.1); rad(t, 7.1); puffer(t, L); return { g: form(t), L }; },
    kessel(v) { const L = 16.3, t = [], f = ['#a9aeb0', '#d5d6d2', '#84898c'][v % 3], R = 1.43, y = 2.62; t.push([new THREE.CylinderGeometry(R, R, L - 3.2, 20).rotateZ(Math.PI / 2), f, [0, y, 0], E, [.35, .35, 0]], ...[-1, 1].map(s => [new THREE.SphereGeometry(1, 16, 10), f, [s * (L / 2 - 1.6), y, 0], [.5, R, R], [.35, .35, 0]]), [kiste, '#3c4042', [0, 1.02, 0], [L - .7, .26, 2.1], PLA], [rohr, '#6d7274', [0, y + R + .06, 0], [.42, .3, .42], MET], [kiste, '#8b9092', [0, y + R + .03, 0], [5.4, .05, 1.1], MET], [kiste, '#e8731c', [-3, y, 0], [.5, .34, R * 2 + .02], PLA]); for (const x of [-4.4, 0, 4.4]) t.push([rohr, '#6d7274', [x, y, 0], [R + .03, .12, R + .03], MET, [0, 0, Math.PI / 2]]); for (const z of [-1, 1]) t.push([kiste, '#c5c9ca', [2.1, 2.5, z * (R + .16)], [.44, 3, .04], MET]); rad(t, -5.4); rad(t, 5.4); puffer(t, L); return { g: form(t), L }; },
    kohle(v) { const L = 12.5, t = [], f = ['#4f1f1a', '#45211a', '#57251d'][v % 3], K = (y0, y1, b0, b1, l0, l1) => { const g = new THREE.BoxGeometry(1, 1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const o = p.getY(i) > 0; p.setX(i, p.getX(i) * (o ? l1 : l0)); p.setZ(i, p.getZ(i) * (o ? b1 : b0)); p.setY(i, o ? y1 : y0); } g.computeVertexNormals(); return g; }; t.push([K(1.05, 2.05, 1.5, 2.86, L - 4.4, L - 1), f, O, E, PLA], [K(2.05, 3.85, 2.86, 2.9, L - 1, L - .9), f, O, E, PLA], [K(3.8, 4.12, 2.7, 1.1, L - 1.2, L - 4), '#17181a', O, E, [.9, 0, 0]], [kiste, '#3a2a28', [0, .95, 0], [L - .7, .3, 1.7], PLA]); for (let i = 0; i < 8; i++) for (const z of [-1, 1]) t.push([kiste, f, [-L / 2 + .8 + (L - 1.6) * i / 7, 2.95, z * 1.47], [.12, 1.75, .1], PLA]); rad(t, -4.1); rad(t, 4.1); puffer(t, L); return { g: form(t), L }; },
    schiebe(v) { const L = 23.2, t = [], P = haut({ L: L - .6, B: 1.42, u: 1.05, o: 4.1, r: .9, ein: .02 }), f = ['#b7bcbe', '#a8adb0', '#9c3a30'][v % 3], a = -L / 2 + .5, e = L / 2 - .5; t.push([flaeche(P, a, e, 1.05, 3.2, 1, 2), f, O, E, LACK], [flaeche(P, a, e, 3.2, 5.1, 1, 6), f, O, E, LACK]); for (const s of [-1, 1]) t.push([kiste, f, [s * (L / 2 - .5), 2.5, 0], [.12, 2.9, 2.6], LACK]); for (let i = 0; i <= 12; i++) t.push([flaeche(P, a + (e - a - .1) * i / 12, a + (e - a - .1) * i / 12 + .1, 1.15, 5, 1, 6, .03), i % 6 ? f : '#54595c', O, E, PLA]); t.push([kiste, '#3c4042', [0, .95, 0], [L - .7, .28, 2.3], PLA]); rad(t, -8.3); rad(t, 8.3); puffer(t, L); return { g: form(t), L }; },
    stahl(v) { const L = 12, t = [], P = haut({ L: L - .5, B: 1.38, u: 1.05, o: 3.5, r: .9, ein: .05 }), f = ['#2a5f97', '#8a9094', '#3d6f8f'][v % 3], a = -L / 2 + .8, e = L / 2 - .8; t.push([flaeche(P, a, e, 1.1, 2.6, 1, 2), f, O, E, PLA], [flaeche(P, a, e, 2.6, 4.5, 1, 6), f, O, E, PLA]); for (let i = 0; i <= 7; i++) t.push([flaeche(P, a + (e - a - .07) * i / 7, a + (e - a - .07) * i / 7 + .07, 1.15, 4.4, 1, 6, .035), f, O, E, PLA]); for (const s of [-1, 1]) t.push([kiste, '#73787b', [s * (L / 2 - .74), 2.25, 0], [.16, 2.5, 2.5], PLA]); t.push([kiste, '#5a3a36', [0, .95, 0], [L - .7, .28, 2.5], PLA]); rad(t, -3.6); rad(t, 3.6); puffer(t, L); return { g: form(t), L }; }
  };
  const hol = (n, f) => { if (!formen.has(n)) formen.set(n, f()); return formen.get(n); }, schwach = FERN || stufe === 'niedrig';

  /** Wagenreihe einer Fahrt, vorn beginnend: [{ g, L, um }]; um: verkehrt herum gekuppelt */
  function reihe(M, id) {
    const z = zufall(id), l = []; if (M.linie === 'Güterzug') {
      l.push({ ...hol('lok0', () => lok('#a01014', '#d3d5d4')) }); const n = schwach ? 8 : 13 + Math.floor(z() * 7), art = ['container', 'container', 'kessel', 'kohle', 'stahl', 'schiebe', ''][Math.floor(z() * 7)], alle = ['schiebe', 'stahl', 'container', 'kessel', 'schiebe']; let a = art; for (let i = 0; i < n; i++) { if (!art && (i === 0 || z() < .45)) a = alle[Math.floor(z() * 5)]; const v = Math.floor(z() * (a === 'container' && !schwach ? 6 : 3)); l.push({ ...hol(a + v, () => GUETER[a](v)) }); } return l; }
    if (M.linie === 'FLX' || M.linie === 'IC') { l.push({ ...hol('lok' + M.linie, () => M.linie === 'FLX' ? lok('#7bd117', '#f2f4f0') : lok('#a01014', '#d3d5d4')) }); for (let i = 0, n = schwach ? 4 : 8; i < n; i++) l.push({ ...hol(M.linie + 0, () => wagen(M.linie, false, false)) }); return l; }
    const n = schwach ? 5 : 8; for (let i = 0; i < n; i++) { const kopf = i === 0 || i === n - 1, strom = i === 1 || !schwach && i === n - 2 && M.linie === 'ICE'; l.push({ ...hol(M.linie + (kopf ? 1 : strom ? 2 : 0), () => wagen(M.linie, kopf, strom)), um: i === n - 1 }); } return l;
  }
  return { ist, reihe };
})();
