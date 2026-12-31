'use strict';
// Gerade Ruhrbrücken nach Fotos und Luftbild, beschrieben entlang ihrer Mittellinie: Träger, runde Pfeiler, Geländer und was oben steht. Fahrbahnen und Wege kommen aus der Karte (welt.js).
const Ruhrbruecken = (() => {
  // a, e: Anfang und Ende der Mittellinie [x, z, Höhe]; l, r: Ränder, gemessen nach rechts von der Mittellinie; endeL, endeR: bis dorthin reichen Kappe und Geländer (danach kommt eine Treppe herauf)
  // fahr: Fahrbahnen [Mitte am Anfang, am Ende, halbe Breite]; weg: Fußwege ebenso; kasten: Träger von … bis; dick: Höhe unter der Fahrbahn [Anfang, Feldmitte, Ende]
  // pfeiler: [Stelle, Abstand von der Mitte, Halbmesser, Trägerhöhe darüber]; Lage aus zwei Fotos und dem Luftbild bestimmt (werkzeuge/pruefen/bruecken/loes.py)
  const BAU = [{
    n: 'Schloßbrücke', a: [-3437.6, 657.04, 39.5], e: [-3290, 666.26, 39.2], l: -12.3, r: 12.3, endeL: 142, endeR: 144.9, gleis: true, stahl: '#3aa79e', gel: '#58b9b3',
    fahr: [[-3.77, -3.36, 3.1], [5.96, 6, 3.1]], weg: [[-10.3, -10.3, 1.25], [10, 10.2, 1.25]], kasten: [[-9.4, -3.1], [3.1, 9.4]], dick: [1.3, 1.75, 1.45],
    pfeiler: [[44.3, 6.1, 1.8, 2.65], [86.8, 6.1, 1.8, 2.65], [124.4, 6.1, .9, 1.75]], linien: [[-10.6], [-8.55]],
    // Rankbögen vom Geländer zum Pflanzkasten, Lampen mit zwei Glocken (Größe, Abstand, Stellen), Tafeln für Boote; Stellen aus dem Luftbild
    boegen: [9.5, 17.9, 26.3, 37.6, 48.9, 60, 71.2, 82.4, 93.6, 104.7, 116, 127.2, 135.6], bogen: [-12.38, -7.75], lampen: [[1, 9.35, [12.7, 33.6, 55.1, 75.2, 96.7, 117.4, 138.4]], [.67, -7.6, [13.9, 34.9, 56.2, 76.1, 97.7, 118.4, 139.4]]],
    tafeln: [['sperr', 23.4], ['sperr', 65.4], ['links', 98.8], ['rechts', 121.3]], tonHier: [-3506, -3430, 640, 772], fest: [[-3295, 653.6, 38.9]]
  }, {
    // Betonbrücke auf flachen Bögen. knoten: Widerlager und Pfeiler [Stelle, halbe Dicke längs, Trägerhöhe darüber]; die Stellen verraten die Fugenpaare in der Fahrbahn (Luftbild), Höhen aus zwei Fotos über die Stützweite von 45 m
    n: 'Mendener Brücke', betonbogen: true, eine: true, a: [-2526, 2899.5, 42], e: [-2187.7, 2685.9, 45.3], woelb: .14, l: -9.55, r: 9.6, wand: 6.8, gel: '#4a9ccf', stahl: '#4a9ccf', beton: '#ddd1b6',
    fahr: [[-3.1, -3.1, 3.1], [3.1, 3.1, 3.1]], weg: [[-7.5, -7.3, .9], [8.3, 8.4, .9]], kasten: [], dick: [1.5, 1.5, 1.5], pfeiler: [], linien: [[-8.25]], fest: [],
    knoten: [[2.8, 0, 1.8], [32.3, 1.3, 2.5], [58.1, 1.3, 2.5], [83.8, 1.3, 2.6], [113.3, 1.3, 2.8], [144.3, 1.4, 3], [176.8, 1.4, 3], [207.8, 1.4, 3.1], [240.2, 1.4, 3.4], [272.8, 1.9, 4.2], [307.8, 2.1, 5], [352.8, 2.1, 5], [385.3, 0, 2.8]],
    laternen: [[9.35, -1, [21.8, 54.3, 86.8, 119.3, 151.3, 183.3, 215.8, 248.3, 280.3, 313.3, 345.8, 378.3]], [-9.3, 1, [38.3, 70.3, 102.8, 134.8, 167.3, 199.3, 231.8, 263.8, 296.8, 328.8, 361.3]]],
    tafeln: [['sperr', 290.3], ['links', 317.3], ['rechts', 343.3]], tafelHoch: -.15
  }];
  for (const B of BAU) {
    const dx = B.e[0] - B.a[0], dz = B.e[1] - B.a[1]; B.lang = Math.hypot(dx, dz); B.t = [dx / B.lang, dz / B.lang]; B.q = [-B.t[1], B.t[0]]; B.w = -Math.atan2(B.t[1], B.t[0]);
    B.P = (s, q, y) => [B.a[0] + B.t[0] * s + B.q[0] * q, y, B.a[1] + B.t[1] * s + B.q[1] * q]; B.lage = (x, z) => [(x - B.a[0]) * B.t[0] + (z - B.a[1]) * B.t[1], (x - B.a[0]) * B.q[0] + (z - B.a[1]) * B.q[1]];
    B.h = s => B.a[2] + (B.e[2] - B.a[2]) * s / B.lang + (B.woelb || 0) * 4 * s / B.lang * (1 - s / B.lang); B.endeL ??= B.lang; B.endeR ??= B.lang; B.zw = (v, s) => v[0] + (v[1] - v[0]) * s / B.lang;
    /** Bögen: an den Pfeilern so hoch wie angegeben, in der Mitte nur eine dünne Platte */
    if (B.betonbogen) { const k = B.knoten, n = k.length - 1; B.tief = s => { let i = 1; while (i < n && s > k[i][0]) i++; const a = k[i - 1], b = k[i], l = a[0] + a[1], r = b[0] - b[1]; if (s <= l) return a[2]; if (s >= r) return b[2]; const m = (l + r) / 2, u = (s - m) / (r - m), c = .85 + (r - l) * .0165; return c + ((u < 0 ? a : b)[2] - c) * Math.abs(u) ** 2.1; }; continue; }
    /** Trägerhöhe: über den Pfeilern am größten, dazwischen geschwungen flacher */
    B.tief = s => { const p = B.pfeiler, n = p.findIndex(e => e[0] > s), [d0, dm, d1] = B.dick, k = (f, u, v) => u + (v - u) * Math.max(0, f) ** 1.8; if (!n) return k(s / p[0][0], d0, p[0][3]); if (n < 0) { const e = p[p.length - 1]; return k((B.lang - s) / (B.lang - e[0]), d1, e[3]); } const a = p[n - 1], b = p[n], m = (a[0] + b[0]) / 2, f = (s - m) / (m - a[0]); return k(Math.abs(f), dm, f < 0 ? a[3] : b[3]); };
  }
  const finden = (x, z) => BAU.find(B => { const [s, q] = B.lage(x, z); return s > -.5 && s < B.lang + .5 && q > B.l - .3 && q < B.r + .3; });
  /** Liegt diese Stelle eines Brückenwegs auf einer der Brücken? Dann zeichnet welt.js nur den Belag */
  const eigen = (x, z) => { const B = finden(x, z); if (!B) return false; const [s, q] = B.lage(x, z); return !(q < B.fahr[0][0] - B.fahr[0][2] && s > B.endeL) && !(q > B.fahr[1][0] + B.fahr[1][2] && s > B.endeR); };
  /** Gleise in der Fahrbahn: kein Schotter */
  const gepflastert = (x, z) => { const B = finden(x, z); return !!B && !!B.gleis; };
  /** Farbe der Geländer ringsum, sonst null */
  const ton = (x, z) => { for (const B of BAU) { const g = B.tonHier; if (g && x > g[0] && x < g[1] && z > g[2] && z < g[3]) return farbe(B.gel); } return null; };
  /** Steht hier ein Mast auf der Brücke? Dann Höhe seines Fußes und Farbe (sonst reichte er bis zum Boden darunter) */
  const oben = (x, z, spitze) => { const B = finden(x, z); if (!B) return null; const s = B.lage(x, z)[0], c = farbe(B.gel); return spitze > B.h(s) + 2 ? { y: B.h(s) + .13, f: [c.r, c.g, c.b] } : null; };
  /** Wege oben liegen genau in der Fahrbahnebene, die Karte hat an den Treppen kleine Stufen */
  const ebnen = wege => { for (const w of wege) if (w.h) w.p.forEach(([x, z], i) => { for (const B of BAU) { const f = B.fest.find(f => Math.abs(f[0] - x) + Math.abs(f[1] - z) < .5); if (f) w.h[i] = f[2]; else if (w.k !== TREPPE) { const b = finden(x, z); if (b === B) { const h = B.h(B.lage(x, z)[0]); if (Math.abs(w.h[i] - h) < .8) w.h[i] = h; } } } }); };

  const hier = (X, Z) => BAU.filter(B => { const [u, v] = [B.a, B.e]; return Math.min(u[0], v[0]) - 15 < X + K && Math.max(u[0], v[0]) + 15 > X && Math.min(u[1], v[1]) - 15 < Z + K && Math.max(u[1], v[1]) + 15 > Z; });
  const drin = (p, X, Z) => p[0] >= X && p[0] < X + K && p[2] >= Z && p[2] < Z + K;
  function stuecke(B, X, Z) { const l = new Set([0, B.lang, B.endeL, B.endeR, ...B.pfeiler.map(p => p[0]), ...(B.knoten || []).flatMap(k => [k[0] - k[1], k[0] + k[1]])]), f = [...l].sort((a, b) => a - b), o = [], lang = B.betonbogen ? FERN ? 5.5 : 3.6 : FERN ? 9 : 5; for (let i = 1; i < f.length; i++) { const n = Math.ceil((f[i] - f[i - 1]) / lang); for (let k = 0; k < n; k++) { const a = f[i - 1] + (f[i] - f[i - 1]) * k / n, b = f[i - 1] + (f[i] - f[i - 1]) * (k + 1) / n; if (drin(B.P((a + b) / 2, 0, 0), X, Z)) o.push([a, b]); } } return o; }

  function bauen(T, N, G, X, Z, { gitter, ding, sperren }) {
    for (const B of hier(X, Z)) {
      const { P, h, tief } = B, S = stuecke(B, X, Z), BET = hell('#fff', 1.15), WAND = hell('#fff', .88), PLATTE = hell('#fff', .66), ST = farbe(B.stahl), TIEF = farbe(B.stahl).multiplyScalar(.62), GEL = farbe(B.gel), AUF = [0, 1, 0], AB = [0, -1, 0], re = [B.q[0], 0, B.q[1]], li = [-B.q[0], 0, -B.q[1]];
      const beton = () => { N.art = [E.beton, 5, 0, .4]; N.quer = [B.t[0], B.t[1], 0]; }, stahl = () => { N.art = [E.beton, 7, -1, 0]; N.quer = [0, 1, 0]; };
      const strasse = T.wege.find(w => w.k <= HAUPT && w.bruecke && w.h && finden(...w.p[w.p.length >> 1]) === B), [art, tonS] = strasse ? belag(strasse.k, strasse.b / 2, strasse.z, strasse.belag) : [[E.asphalt, 5, 0, .3], WEISS];
      const rand = (i, seite) => s => B.zw(B.fahr[i], s) + seite * B.fahr[i][2];
      for (const [a, b] of S) {
        const feld = (q0, y0, q1, y1, hin, f) => { const v = (q, s) => typeof q === 'function' ? q(s) : q; N.platte([P(a, v(q0, a), h(a) + v(y0, a)), P(b, v(q0, b), h(b) + v(y0, b)), P(b, v(q1, b), h(b) + v(y1, b)), P(a, v(q1, a), h(a) + v(y1, a))], hin, f); };
        const L = a < B.endeL - .01, R = a < B.endeR - .01;
        // Kappen, Gehwege, Asphalt zwischen den Fahrbahnen, Striche
        beton(); for (const [da, q, k, aus, ein] of [[L, B.l, 1, li, re], [R, B.r, -1, re, li]]) if (da) { feld(q, .2, q + k * .36, .2, AUF, BET); feld(q, .2, q, -.38, aus, BET); feld(q + k * .36, .2, q + k * .36, .1, ein, BET); }
        N.art = [E.gehweg, 5, 0, .3]; if (L) feld(B.l + .3, .135, rand(0, -1), .135, AUF, WEISS); if (R) feld(rand(1, 1), .135, B.r - .3, .135, AUF, WEISS);
        beton(); if (L) feld(s => rand(0, -1)(s) - .16, .15, rand(0, -1), .15, AUF, WAND); if (R) feld(rand(1, 1), .15, s => rand(1, 1)(s) + .16, .15, AUF, WAND);
        if (!B.eine) { N.art = [...art]; N.quer = [B.t[0], B.t[1], 0]; feld(s => rand(0, 1)(s) - .62, .118, s => rand(1, -1)(s) + .62, .118, AUF, tonS); }
        N.art = [E.asphalt, 2, 3, .5]; for (const [q] of L ? B.linien : []) feld(q - .06, .145, q + .06, .145, AUF, WEISS); if (!B.eine) { feld(s => rand(1, -1)(s) - .06, .135, s => rand(1, -1)(s) + .06, .135, AUF, WEISS); feld(s => rand(0, 1)(s) + .33, .135, s => rand(0, 1)(s) + .45, .135, AUF, WEISS); }
        if (B.betonbogen) bogenStueck(B, N, a, b, feld, { beton, stahl, PLATTE, ST, AB, re, li }); else {
        // Unterseite der Fahrbahnplatte, Hohlkästen
        beton(); const [[l0, l1], [r0, r1]] = B.kasten; feld(B.l, -.38, l0, -.62, AB, PLATTE); feld(r1, -.62, B.r, -.38, AB, PLATTE); feld(l1, -.62, r0, -.62, AB, PLATTE);
        stahl(); const u = s => -tief(s); for (const [q0, q1] of B.kasten) { feld(q0, -.6, q0, u, li, ST); feld(q1, -.6, q1, u, re, ST); feld(q0 - .1, u, q1 + .1, u, AB, TIEF); for (const [q, hin] of [[q0 - .1, li], [q1 + .1, re]]) feld(q, u, q, s => u(s) + .07, hin, ST); }
        if (!FERN) for (const [q0, q1, k] of [[B.l + .2, l0, 1], [B.r - .2, r1, -1]]) N.platte([P(a, q0, h(a) - .4), P(a, q1, h(a) - .62), P(a, q1, h(a) - 1.15), P(a, q0, h(a) - .5)], [-B.t[0], 0, -B.t[1]], TIEF); // Konsolen unter der Auskragung
        }
        for (const [da, q] of [[L, B.l + .14], [R, B.r - .14]]) if (da) { const A = P(a, q, h(a) + .2), C = P(b, q, h(b) + .2), e = (p, k, y) => [p[0] + B.q[0] * k * .05, p[1] + y, p[2] + B.q[1] * k * .05]; gitter(A, C, 0, .98, a, b, 1, GEL); G.art = [E.beton, 7, -1, 0]; for (const k of [1, -1]) G.platte([e(A, k, .97), e(C, k, .97), e(C, k, 1.06), e(A, k, 1.06)], k > 0 ? re : li, GEL); G.platte([e(A, -1, 1.06), e(C, -1, 1.06), e(C, 1, 1.06), e(A, 1, 1.06)], AUF, GEL); }
      }
      // Pfeiler: rund, mit Naturstein verkleidet; jede Lage aus einzelnen Quadern
      for (const [s, ab, r, d] of B.pfeiler) for (const q of [-ab, ab]) {
        const [x, , z] = P(s, q, 0); if (!drin([x, 0, z], X, Z)) continue; const g = H(x, z), y0 = g - 2.2, y1 = h(s) - d + .05, n = FERN ? 15 : 24, m = Math.max(2, Math.round((y1 - y0) / (FERN ? 1.1 : .55))), kopf = y1 - .16; N.art = [E.beton, 5, 0, .4]; N.quer = [0, 1, 0];
        const ring = (r, u, v, i, f) => { const E2 = [i, i + 1].map(k => { const w = k / n * 6.2832, c = Math.cos(w), t = Math.sin(w); return [N.ecke(x + c * r, u, z + t * r, c, 0, t, f, w * r, u), N.ecke(x + c * r, v, z + t * r, c, 0, t, f, w * r, v)]; }); N.i.push(E2[0][0], E2[0][1], E2[1][0], E2[1][0], E2[0][1], E2[1][1]); };
        for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const k = Math.floor((i + (j % 2) * 1.5) / 3) % (n / 3), v = Math.sin(k * 12.9 + j * 78.2 + s) * 43758.5; ring(r, y0 + (kopf - y0) * j / m, y0 + (kopf - y0) * (j + 1) / m, i, farbe('#d2c5ab').multiplyScalar(.9 + (v - Math.floor(v)) * .22)); }
        stahl(); for (let i = 0; i < n; i++) ring(r * .62, kopf - .02, y1, i, TIEF); beton(); N.platte(Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 6.2832) * r, kopf, z + Math.sin(i / n * 6.2832) * r]), AUF, WAND);
        sperren(x, z, r + .1); (T.stuetzen ||= []).push([x, z, g, kopf, r]);
      }
      if (B.betonbogen) bogenPfeiler(B, T, N, X, Z, { beton, AUF, sperren });
      // Widerlager
      else for (const [s, k] of [[.9, 1], [B.lang - 1.3, -1]]) if (drin(P(s, 0, 0), X, Z)) { beton(); N.quer = [0, 1, 0]; const n = 10; for (let i = 0; i < n; i++) { const q0 = B.l + .25 + (B.r - B.l - .5) * i / n, q1 = B.l + .25 + (B.r - B.l - .5) * (i + 1) / n, g = q => { const [x, , z] = P(s, q, 0), [x1, , z1] = P(s + k * 2.5, q, 0); return Math.min(H(x, z), H(x1, z1)) - 1; }; N.platte([P(s, q0, g(q0)), P(s, q1, g(q1)), P(s, q1, h(s) - .5), P(s, q0, h(s) - .5)], [B.t[0] * k, 0, B.t[1] * k], WAND); } for (const [q, hin, da] of [[B.l + .25, li, s < B.endeL], [B.r - .25, re, s < B.endeR]]) { const s1 = k > 0 ? 0 : B.lang, g = Math.min(...[s, s1].map(s => { const [x, , z] = P(s, q, 0); return H(x, z); })) - 1; N.platte([P(s, q, g), P(s1, q, g), P(s1, q, h(s1) - .3), P(s, q, h(s) - .3)], hin, WAND); } }
      aufbau(B, N, G, X, Z, { ding, ST: GEL, WAND, AUF, re, li });
    }
  }
  /** Bogenbrücke, ein Abschnitt: Unterseite der Gehwege, Seitenwände, Untersicht des Bogens, blaue Leitung unter der Kante; hinter den Widerlagern Wände bis in den Hang */
  function bogenStueck(B, N, a, b, feld, { beton, stahl, PLATTE, ST, AB, re, li }) {
    const W = B.wand, f = farbe(B.beton), TIEF = farbe(B.beton).multiplyScalar(.6), im = b > B.knoten[0][0] + .01 && a < B.knoten[B.knoten.length - 1][0] - .01, grund = q => s => { const [x, , z] = B.P(s, q, 0); return Math.min(-.6, H(x, z) - 1 - B.h(s)); };
    beton(); feld(B.l, -.38, -W, -.62, AB, PLATTE); feld(W, -.62, B.r, -.38, AB, PLATTE); N.quer = [0, 1, 0]; const u = s => -B.tief(s);
    for (const [q, hin] of [[-W, li], [W, re]]) { if (im) feld(q, -.6, q, u, hin, f); else feld(q, -.6, q, grund(q), hin, f); }
    if (im) { N.quer = [B.t[0], B.t[1], 0]; feld(-W, u, W, u, AB, TIEF); } stahl(); for (const [q, hin] of [[-W - .14, li], [W + .14, re]]) feld(q, -.72, q, -.9, hin, ST);
  }
  /** Pfeiler der Bogenbrücke: Wände quer über die ganze Breite mit abgeschrägten Ecken, darunter ein hellerer Sockel; Stirnwände der Widerlager */
  function bogenPfeiler(B, T, N, X, Z, { beton, AUF, sperren }) {
    const W = B.wand, letzter = B.knoten.length - 1, f = farbe(B.beton), hellF = farbe(B.beton).multiplyScalar(1.14), [tx, tz] = B.t;
    B.knoten.forEach(([s, e, d], nr) => {
      const M = B.P(s, 0, 0); if (!drin(M, X, Z)) return; beton(); N.quer = [0, 1, 0];
      if (!nr || nr === letzter) { const k = nr ? -1 : 1; for (let i = 0; i < 8; i++) { const q0 = -W + W * i / 4, q1 = q0 + W / 4, g = q => { const [x, , z] = B.P(s, q, 0), [x1, , z1] = B.P(s + k * 2, q, 0); return Math.min(H(x, z), H(x1, z1)) - 1; }; N.platte([B.P(s, q0, g(q0)), B.P(s, q1, g(q1)), B.P(s, q1, B.h(s) - .6), B.P(s, q0, B.h(s) - .6)], [tx * k, 0, tz * k], f); } return; }
      const g = Math.min(...[-W, 0, W].map(q => { const [x, , z] = B.P(s, q, 0); return H(x, z); })), kopf = B.h(s) - d + .03;
      const klotz = (hq, he, ab, y0, y1, ton, deckel) => { const L = [[-1, -1, 0, 1], [-1, -1, 1, 0], [1, -1, 1, 0], [1, -1, 0, 1], [1, 1, 0, 1], [1, 1, 1, 0], [-1, 1, 1, 0], [-1, 1, 0, 1]].map(([i, j, u, v]) => [i * (he - ab * u), j * (hq - ab * v)]); for (let i = 0; i < 8; i++) { const [a, b] = [L[i], L[(i + 1) % 8]], ds = b[0] - a[0], dq = b[1] - a[1], l = Math.hypot(ds, dq), n = [dq / l, -ds / l]; N.platte([B.P(s + a[0], a[1], y0), B.P(s + b[0], b[1], y0), B.P(s + b[0], b[1], y1), B.P(s + a[0], a[1], y1)], [tx * n[0] + B.q[0] * n[1], 0, tz * n[0] + B.q[1] * n[1]], ton); } if (deckel) N.platte(L.map(([a, b]) => B.P(s + a, b, y1)), AUF, ton); };
      klotz(W, e, .02, g - 2, kopf, f); klotz(W + .35, e + .35, .5, g - 2, g + (e > 1.8 ? 1.15 : .45), hellF, true);
      for (let q = -W; q <= W + .01; q += W / 7) for (let v = -e; v <= e + .01; v += e) { const [x, , z] = B.P(s + v, q, 0); sperren(x, z, .7); } (T.stuetzen ||= []).push([M[0], M[2], g, kopf, W + .35, e + .35, tx, tz]);
    });
  }
  /** Was auf der Brücke steht: Pflanzkästen mit Rankbögen, Lampen, Tafeln für Boote */
  function aufbau(B, N, G, X, Z, { ding, ST, AUF, re, li }) {
    const { P, h } = B, t = [B.t[0], 0, B.t[1]], zu = t.map(v => -v);
    const stab = (a, b, d) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...u) || 1, e = u.map(v => v / l), s = Math.abs(e[0] * t[0] + e[2] * t[2]) > .9 ? AUF : t, v = [e[1] * s[2] - e[2] * s[1], e[2] * s[0] - e[0] * s[2], e[0] * s[1] - e[1] * s[0]]; for (const [m, o] of [[s, v], [v, s]]) for (const k of FERN ? [1] : [1, -1]) { const p = (q, f) => q.map((w, i) => w + m[i] * k * d * (FERN ? 0 : 1) + o[i] * f * d); G.platte([p(a, -1), p(b, -1), p(b, 1), p(a, 1)], m.map(w => w * k), ST); if (FERN) G.platte([p(a, -1), p(b, -1), p(b, 1), p(a, 1)], m.map(w => -w), ST); } };
    const klotz = (M, s0, s1, q0, q1, y0, y1, f, oben = f) => { const y = s => h(s); for (const [s, hin] of [[s0, zu], [s1, t]]) M.platte([P(s, q0, y(s) + y0), P(s, q1, y(s) + y0), P(s, q1, y(s) + y1), P(s, q0, y(s) + y1)], hin, f); for (const [q, hin] of [[q0, li], [q1, re]]) M.platte([P(s0, q, y(s0) + y0), P(s1, q, y(s1) + y0), P(s1, q, y(s1) + y1), P(s0, q, y(s0) + y1)], hin, f); M.platte([P(s0, q0, y(s0) + y1), P(s1, q0, y(s1) + y1), P(s1, q1, y(s1) + y1), P(s0, q1, y(s0) + y1)], AUF, oben); };
    /** Runder, etwas unregelmäßiger Laubballen */
    const busch = (s, q, y, r, hoch, zahl) => { const n = FERN ? 6 : 9, m = FERN ? 3 : 5, l = []; G.wand = [1, 1, 0, (zahl * .37) % 1]; for (let j = 0; j <= m; j++) { const e = -.7 + (j / m) * (Math.PI / 2 + .7), R = []; for (let i = 0; i <= n; i++) { const w = i / n * 6.2832, v = 1 + .2 * Math.sin(w * 3 + zahl * 2 + j) * Math.cos(e), a = Math.cos(w) * Math.cos(e), b = Math.sin(w) * Math.cos(e), c = Math.sin(e), p = P(s + a * r * v, q + b * r * v, y + c * hoch); R.push(G.ecke(...p, B.t[0] * a + B.q[0] * b, c, B.t[1] * a + B.q[1] * b, WEISS, w * r + zahl, c * hoch * 1.3)); } l.push(R); } for (let j = 1; j <= m; j++) for (let i = 1; i <= n; i++) G.i.push(l[j - 1][i - 1], l[j][i - 1], l[j - 1][i], l[j - 1][i], l[j][i - 1], l[j][i]); };
    (B.boegen || []).forEach((s, nr) => {
      if (!drin(P(s, 0, 0), X, Z)) return; const [qa, qi] = B.bogen, y = h(s), HOLZ = hell('#7d6350', .8);
      N.art = [E.beton, 7, -1, 0]; N.quer = [0, 1, 0]; klotz(N, s - 1.88, s + 1.88, qi - .6, qi + .6, .1, .66, HOLZ, hell('#5b4a3a', .7));
      G.art = [E.hecke, 6, -1, 0]; const zf = k => { const v = Math.sin(nr * 17.3 + k * 9.7) * 43758.5; return v - Math.floor(v); }; for (let k = 0; k < 5; k++) busch(s - 1.45 + k * .72 + zf(k) * .2, qi + (zf(k + 9) - .5) * .3, y + .7, .46 + zf(k + 3) * .14, .3 + zf(k + 5) * .3, k);
      if (nr % 3 !== 1) { const n = (FERN ? 5 : 9) + Math.floor(zf(20) * 6), d = FERN ? .34 : .2; for (let k = 0; k < n; k++) { const v = k * d + .1, w = Math.max(0, v - 1.45) / 1.8, r = (.3 - .012 * k) * (.65 + zf(k + 50) * .6); busch(s + (zf(k + 30) - .5) * .85, qi - Math.sin(w) ** 2 * 1.4 + (zf(k + 40) - .5) * .3, y + .8 + v, r, r * (1 + zf(k + 60) * .7), k + 7); } } // Kletterpflanze am Bogen
      G.wand = [0, 0, 0, 0]; G.art = [E.beton, 7, -1, 0]; const n = FERN ? 7 : 14, W = .46, R = (qi - qa) / 2, l = []; for (let i = 0; i <= n; i++) { const w = Math.PI * (1 - i / n); l.push([(qa + qi) / 2 + Math.cos(w) * R, y + 2.25 + Math.sin(w) * 1.8]); } for (let i = 1; i <= (FERN ? 2 : 4); i++) l.push([qi, y + 2.25 - 1.6 * i / (FERN ? 2 : 4)]);
      for (const o of FERN ? [-W, W] : [-W, -W / 3, W / 3, W]) for (let i = 1; i < l.length; i++) stab(P(s + o, ...l[i - 1]), P(s + o, ...l[i]), Math.abs(o) === W ? .024 : .013);
      for (const e of l) stab(P(s - W, ...e), P(s + W, ...e), .015); for (const o of [-W, W]) stab(P(s + o, qa, y - .3), P(s + o, qa, y + 2.3), .055);
    });
    for (const [g, q, l] of B.lampen || []) for (const s of l) { const p = P(s, q, h(s) + .13); if (drin(p, X, Z)) ding('kandelaber', ...p, B.w, g); }
    for (const [q, k, l] of B.laternen || []) for (const s of l) { const p = P(s, q, h(s) + .13); if (drin(p, X, Z)) ding('laterne', ...p, B.w - k * Math.PI / 2); }
    // Tafeln an beiden Geländern: gesperrte Durchfahrt, Rauten links und rechts der offenen (rot zeigt nach außen)
    const ROT = farbe('#c8201c'), WE = farbe('#f2f2ee'), GRAU = farbe('#8d9396'); N.art = [E.beton, 7, -1, 0]; N.quer = [0, 1, 0];
    for (const [q, hin, k] of [[B.r + .12, re, 1], [B.l - .12, li, -1]]) for (const [was, s] of B.tafeln || []) {
      if (!drin(P(s, 0, 0), X, Z)) continue; const y = h(s) + (B.tafelHoch ?? .5), F = (u, v, o = 0) => P(s + u, q - k * o, y + v), zwei = (l, f) => { N.platte(l.map(([u, v]) => F(u, v)), hin, f); N.platte(l.map(([u, v]) => F(u, v, .04)), hin.map(v => -v), GRAU); };
      if (was === 'sperr') for (const [v0, v1, f] of [[-.65, -.22, ROT], [-.22, .22, WE], [.22, .65, ROT]]) zwei([[-.7, v0], [.7, v0], [.7, v1], [-.7, v1]], f); else for (const e of [-1, 1]) zwei([[0, -.72], [e * .5, 0], [0, .72]], (was === 'links') === (e < 0) ? ROT : WE);
    }
  }
  /** Schmale Flächen zwischen den Wegen, damit man überall fahren kann; nach dem Einlesen der Wege */
  function decks(T, X, Z) { for (const B of hier(X, Z)) for (const [a, b] of stuecke(B, X, Z)) for (const [u, v, bis] of [[() => B.l + .36, s => B.zw(B.weg[0], s) - B.weg[0][2], B.endeL], [s => B.zw(B.weg[0], s) + B.weg[0][2], s => B.zw(B.fahr[0], s) - B.fahr[0][2], B.endeL], [s => B.zw(B.fahr[0], s) + B.fahr[0][2], s => B.zw(B.fahr[1], s) - B.fahr[1][2], B.lang], [s => B.zw(B.fahr[1], s) + B.fahr[1][2], s => B.zw(B.weg[1], s) - B.weg[1][2], B.endeR], [s => B.zw(B.weg[1], s) + B.weg[1][2], () => B.r - .36, B.endeR]]) { const w = (v(a) - u(a)) / 2; if (w < .04 || a > bis - .01) continue; const p = B.P(a, (u(a) + v(a)) / 2, B.h(a)), c = B.P(b, (u(b) + v(b)) / 2, B.h(b)); T.decks.push([p[0], p[2], p[1], c[0], c[2], c[1], w + .1, .6, w, false]); } }
  /** Pflanzkästen sind fest */
  const blockt = (x, z, y) => { const B = finden(x, z); if (!B || !B.boegen) return false; const [s, q] = B.lage(x, z); return Math.abs(y - B.h(s)) < 1.5 && Math.abs(q - B.bogen[1]) < .8 && B.boegen.some(b => Math.abs(b - s) < 2.05); };
  return { BAU, eigen, gepflastert, ton, oben, ebnen, bauen, decks, blockt, finden };
})();
