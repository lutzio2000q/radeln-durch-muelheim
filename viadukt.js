'use strict';
// Viadukt der Rheinischen Bahn mit dem Radschnellweg nach Fotos und Luftbild: Ziegelbögen im Park, drei Stahlbögen über der Ruhr, kleinere Bögen in der Stadt, flache Brücken über den Straßen. Die Wege oben kommen aus der Karte (welt.js).
const Viadukt = (() => {
  // achse: [x, z] der Mittellinie von West nach Ost; s = Meter ab dem ersten Punkt, q = Meter rechts davon (Süden)
  const ACHSE = [[-3519.6, 349], [-3390, 338.8], [-3265, 329.4], [-3250, 328.9], [-3237.3, 327.1], [-3224.5, 325.2], [-3205.4, 322.1], [-3195.1, 320.3], [-3000, 278.6], [-2948.3, 267.5]];
  const HOCH = [[0, 41.1], [20, 41.15], [125, 41.35], [255, 41.9], [270, 42], [296, 42.2], [326, 42.42], [351, 42.68], [390, 43], [428, 43.36], [468, 43.8], [509, 44.23], [551, 44.7], [578.3, 45]];
  // Ränder: Norden, Süden (beim Aufzug schmaler, damit der Schacht frei steht)
  const NORD = [[0, -4.3], [129, -4.3], [130, -4.35], [251, -4.35], [256, -3.5]], SUED = [[0, 5.05], [129, 5.05], [130, 5.2], [252, 5.2], [254, 5], [266.6, 5], [266.7, 3.62], [273.6, 3.62], [273.7, 5]];
  // Abschnitte: bogen (n Bögen zwischen den Pfeilermitten a und e; halb: halbe Pfeilerdicke; stich: Bogenhöhe; deckel: Mauerwerk über dem Scheitel), platte (flache Brücke mit Stützen bei s), stahl (Pfeiler bei s), sonst volle Mauer
  const PARK = { art: 'ziegel', farbe: '#c9a08c', ring: '#efc4ab', mehr: 1.35, sockel: '#8d8980', rund: true }, STADT = { art: 'beton', farbe: '#b0a593', ring: '#d6cbb7', mehr: 1, sockel: '#948b7d' }, TEIL = [
    { t: 'mauer', a: 0, e: 11.05, ...PARK }, { t: 'bogen', a: 12.2, e: 129.8, n: 8, halb: 1.15, stich: 2.6, deckel: 1.45, ...PARK }, { t: 'mauer', a: 130.95, e: 132.4, ...PARK, turm: true },
    { t: 'stahl', a: 132.4, e: 251.6, pfeiler: [131.4, 172, 212, 252.6] }, { t: 'mauer', a: 251.6, e: 256.7, ...STADT, turm: true }, { t: 'bogen', a: 257.6, e: 265.7, n: 1, halb: .9, stich: 3.2, deckel: 1, ...STADT },
    { t: 'mauer', a: 266.6, e: 271.3, ...STADT }, { t: 'platte', a: 271.3, e: 286.7, s: [] }, { t: 'bogen', a: 287.6, e: 320.8, n: 4, halb: .9, stich: 3, deckel: 1, ...STADT }, { t: 'platte', a: 321.7, e: 362.6, s: [338.4, 351.6] },
    { t: 'bogen', a: 363.5, e: 466.4, n: 12, halb: .9, stich: 3.3, deckel: 1, ...STADT }, { t: 'platte', a: 467.3, e: 479.9, s: [] }, { t: 'bogen', a: 480.8, e: 549, n: 8, halb: .9, stich: 3.2, deckel: .95, ...STADT }, { t: 'platte', a: 549.9, e: 578.3, s: [] }];
  const BALKON = { a: 171.3, e: 211.8, q: 8.9 }, LUECKE = [[128.4, 130.8], [245.6, 248.4], [268.9, 271.4]], EINGANG = [[171.9, 174.4], [206.6, 209.2]], FACH = [-3.35, 4.6]; // Lücken im Südgeländer: Treppen und Aufzug, Zugänge zum Balkon; Ebenen der Stahlbögen
  const auf = (L, s) => { let i = 1; while (i < L.length - 1 && s > L[i][0]) i++; const [a, b] = L[i - 1], [c, d] = L[i]; return b + (d - b) * Math.min(1, Math.max(0, (s - a) / (c - a))); };
  const S = [0]; for (let i = 1; i < ACHSE.length; i++) S.push(S[i - 1] + Math.hypot(ACHSE[i][0] - ACHSE[i - 1][0], ACHSE[i][1] - ACHSE[i - 1][1])); const LANG = S[S.length - 1];
  const TAN = ACHSE.map((_, i) => { const a = ACHSE[Math.max(0, i - 1)], b = ACHSE[Math.min(ACHSE.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  const h = s => auf(HOCH, s), nord = s => auf(NORD, s), sued = s => auf(SUED, s);
  /** Ort und Richtungen an der Stelle s: t längs, q quer */
  function schnitt(s) { let i = 1; while (i < S.length - 1 && s > S[i]) i++; const l = S[i] - S[i - 1], f = (s - S[i - 1]) / l, g = Math.min(1, Math.max(0, f)), a = ACHSE[i - 1], b = ACHSE[i], u = TAN[i - 1][0] + (TAN[i][0] - TAN[i - 1][0]) * g, v = TAN[i - 1][1] + (TAN[i][1] - TAN[i - 1][1]) * g, n = Math.hypot(u, v); return { x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, t: [u / n, v / n], q: [-v / n, u / n] }; }
  const P = (s, q, y) => { const o = schnitt(s); return [o.x + o.q[0] * q, y, o.z + o.q[1] * q]; };
  /** Umkehrung: [s, q] oder null weitab */
  function lage(x, z) { if (x < -3540 || x > -2930 || z < 250 || z > 372) return null; let n = null; for (let i = 1; i < S.length; i++) { const [ax, az] = ACHSE[i - 1], l = S[i] - S[i - 1], u = (ACHSE[i][0] - ax) / l, v = (ACHSE[i][1] - az) / l, f = Math.min(l, Math.max(0, (x - ax) * u + (z - az) * v)), d = Math.hypot(x - ax - u * f, z - az - v * f); if (!n || d < n[2]) n = [S[i - 1] + f, (z - az) * u - (x - ax) * v, d]; } return n[2] < Math.abs(n[1]) + .5 ? n : null; }
  const aufBalkon = (s, q) => s > BALKON.a - .5 && s < BALKON.e + .5 && q > 4 && q < BALKON.q + .6;
  const eigen = (x, z) => { const p = lage(x, z); return !!p && (p[1] > nord(p[0]) - .6 && p[1] < sued(p[0]) + .4 || aufBalkon(p[0], p[1])); };
  /** Wege oben genau in die Fahrbahnebene legen; auf der Stahlbrücke liegt heller Beton (Luftbild) */
  const ebnen = wege => { for (const w of wege) if (w.h && w.k !== TREPPE) w.p.forEach(([x, z], i) => { const p = lage(x, z); if (p && (p[1] > nord(p[0]) - .6 && p[1] < sued(p[0]) + .2 || aufBalkon(p[0], p[1])) && Math.abs(w.h[i] - h(p[0])) < .6) { w.h[i] = h(p[0]); if (!i && p[0] > 130 && p[0] < 257 && (w.belag & 7) === 1) w.belag += 2; } }); };

  const drin = (p, X, Z) => p[0] >= X && p[0] < X + K && p[2] >= Z && p[2] < Z + K, hier = (X, Z) => X < -2930 && X + K > -3540 && Z < 372 && Z + K > 250;
  const KNOTEN = [...new Set([0, LANG, ...TEIL.flatMap(t => [t.a, t.e]), ...S, ...NORD.map(v => v[0]), ...SUED.map(v => v[0]), ...LUECKE.flat(), ...EINGANG.flat(), BALKON.a, BALKON.e])].filter(s => s >= 0 && s <= LANG).sort((a, b) => a - b);
  function stuecke(X, Z, lang) { const o = []; for (let i = 1; i < KNOTEN.length; i++) { const u = KNOTEN[i - 1], v = KNOTEN[i], n = Math.max(1, Math.ceil((v - u) / lang)); if (v - u < .01) continue; for (let k = 0; k < n; k++) { const a = u + (v - u) * k / n, b = u + (v - u) * (k + 1) / n; if (drin(P((a + b) / 2, 0, 0), X, Z)) o.push([a, b]); } } return o; }
  const innen = (L, a, b) => L.some(([u, v]) => a > u - .02 && b < v + .02), AUF = [0, 1, 0], AB = [0, -1, 0];

  function bauen(T, N, G, X, Z, { gitter, sperren, ding }) {
    if (!hier(X, Z)) return; const STEIN = farbe('#c9c3b6'), PLATTE = hell('#fff', 1.02), DUNKEL = hell('#fff', .5), GEL = farbe('#4d565b'), STAHL = farbe('#4b5357'), BLECH = farbe('#66747b'), TIEF = farbe('#4b5357').multiplyScalar(.6);
    const beton = () => { N.art = [E.beton, 5, 0, .4]; N.quer = [0, 1, 0]; }, stahl = () => { N.art = [E.beton, 7, -1, 0]; N.quer = [0, 1, 0]; }, mauer = B => { N.art = [E[B.art], 5, 0, .3]; N.quer = [0, 1, 0]; };
    const quer = (s, k = 1) => { const o = schnitt(s); return [o.q[0] * k, 0, o.q[1] * k]; }, laengs = (s, k = 1) => { const o = schnitt(s); return [o.t[0] * k, 0, o.t[1] * k]; };
    const boden = (s, q0 = nord(s), q1 = sued(s)) => { let g = 1e9; for (const f of [0, .25, .5, .75, 1]) { const [x, , z] = P(s, q0 + (q1 - q0) * f, 0); g = Math.min(g, H(x, z)); } return g; };
    /** Fläche längs zwischen a und b; Höhen gelten ab der Fahrbahn */
    const feld = (a, b, q0, y0, q1, y1, hin, f, M = N) => { const v = (w, s) => typeof w === 'function' ? w(s) : w; M.platte([P(a, v(q0, a), h(a) + v(y0, a)), P(b, v(q0, b), h(b) + v(y0, b)), P(b, v(q1, b), h(b) + v(y1, b)), P(a, v(q1, a), h(a) + v(y1, a))], hin, f); };
    const stab = (a, b, d, f, M = G) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...u) || 1, e = u.map(v => v / l), s = Math.abs(e[1]) > .9 ? [1, 0, 0] : AUF, v0 = [e[1] * s[2] - e[2] * s[1], e[2] * s[0] - e[0] * s[2], e[0] * s[1] - e[1] * s[0]], n = Math.hypot(...v0), v = v0.map(w => w / n), o = [v[1] * e[2] - v[2] * e[1], v[2] * e[0] - v[0] * e[2], v[0] * e[1] - v[1] * e[0]]; for (const [m, r] of [[v, o], [o, v]]) for (const k of [1, -1]) { const p = (q, g) => q.map((w, i) => w + m[i] * k * d + r[i] * g * d); M.platte([p(a, -1), p(b, -1), p(b, 1), p(a, 1)], m.map(w => w * k), f); } };
    const gelaender = (a, b, qa, qb, ya = .1) => { const A = P(a, qa, h(a) + ya), C = P(b, qb, h(b) + ya), o = quer((a + b) / 2), e = (p, k, y) => [p[0] + o[0] * k * .04, p[1] + y, p[2] + o[2] * k * .04]; gitter(A, C, 0, 1.12, a, b, 1, GEL); G.art = [E.beton, 7, -1, 0]; for (const k of [1, -1]) G.platte([e(A, k, 1.11), e(C, k, 1.11), e(C, k, 1.19), e(A, k, 1.19)], o.map(v => v * k), GEL); G.platte([e(A, -1, 1.19), e(C, -1, 1.19), e(C, 1, 1.19), e(A, 1, 1.19)], AUF, GEL); };
    const qn = s => nord(s) + .2, qs = s => sued(s) - .2; // Außenseiten des Mauerwerks, das Gesims steht vor
    /** Wand quer zur Brücke, vom Boden bis unter die Fahrbahn */
    const stirn = (s, k, y1, B, u = qn(s), v = qs(s), y0 = null) => { mauer(B); const n = 4, f = farbe(B.farbe).multiplyScalar(.72); for (let i = 0; i < n; i++) { const a = u + (v - u) * i / n, b = u + (v - u) * (i + 1) / n, g = q => { if (y0 != null) return y0; const [x, , z] = P(s, q, 0), [x1, , z1] = P(s + k, q, 0); return Math.min(H(x, z), H(x1, z1)) - 1; }; N.platte([P(s, a, g(a)), P(s, b, g(b)), P(s, b, y1), P(s, a, y1)], laengs(s, k), f, [[a, g(a)], [b, g(b)], [b, y1], [a, y1]]); } };
    const fest = (a, b) => { for (let s = a + .3; s <= b - .29; s += Math.max(.3, (b - a - .6) / Math.max(1, Math.round((b - a - .6) / .9)))) for (let q = qn(s) + .3; q < qs(s); q += .9) { const [x, , z] = P(s, q, 0); if (x > X - 8 && x < X + K + 8 && z > Z - 8 && z < Z + K + 8) sperren(x, z, .5); } };

    // Oben: Belag, Gesims, Geländer
    for (const [a, b] of stuecke(X, Z, FERN ? 12 : 6)) {
      const re = quer((a + b) / 2), li = re.map(v => -v), m = (a + b) / 2, park = m < 131, imStahl = m > 132.4 && m < 251.6; const f = park ? hell('#fff', .8) : PLATTE;
      N.art = park ? [E.asphalt, 5, 0, .3] : [E.beton, 5, 0, .4]; N.quer = [0, 1, 0]; feld(a, b, park ? -2 : nord, .06, sued, .06, AUF, f); if (park) { N.art = [E.schotter, 5, 0, .3]; feld(a, b, nord, .07, -2, .07, AUF, hell('#fff', .75)); }
      if (imStahl) { stahl(); for (const [q, hin] of [[nord, li], [sued, re]]) { feld(a, b, q, .14, q, -1.12, hin, BLECH); feld(a, b, q, -1.12, s => q(s) - Math.sign(q(s)) * .3, -1.12, AB, TIEF); feld(a, b, q, .14, s => q(s) - Math.sign(q(s)) * .22, .14, AUF, BLECH); } feld(a, b, nord, -.4, sued, -.4, AB, TIEF); }
      else { beton(); for (const [q, k, hin, ein] of [[nord, 1, li, re], [sued, -1, re, li]]) { const i = s => q(s) + k * .5; feld(a, b, q, .16, i, .16, AUF, STEIN); feld(a, b, q, .16, q, -.24, hin, STEIN); feld(a, b, q, -.24, s => q(s) + k * .24, -.42, AB, STEIN); feld(a, b, i, .16, i, .05, ein, STEIN); } }
      if (park) { mauer(PARK); const w = s => nord(s) + .08, i = s => nord(s) + .44; feld(a, b, w, .1, w, .95, li, farbe(PARK.farbe)); feld(a, b, i, .05, i, .95, re, farbe(PARK.farbe)); beton(); feld(a, b, s => w(s) - .06, .95, s => i(s) + .06, .95, AUF, STEIN); feld(a, b, s => w(s) - .06, .86, s => w(s) - .06, .95, li, STEIN); feld(a, b, s => i(s) + .06, .86, s => i(s) + .06, .95, re, STEIN); } else gelaender(a, b, nord(a) + .14, nord(b) + .14);
      if (!innen(LUECKE, a, b)) { if (m > BALKON.a && m < BALKON.e) { if (!innen(EINGANG, a, b)) gelaender(a, b, 4.98, 4.98); } else gelaender(a, b, sued(a) - .14, sued(b) - .14); }
      if (m > BALKON.a && m < BALKON.e) { const q = BALKON.q; N.art = [E.beton, 5, 0, .4]; feld(a, b, sued, .06, q, .06, AUF, PLATTE); stahl(); feld(a, b, q, .14, q, -.34, re, BLECH); feld(a, b, sued, -.34, q, -.34, AB, TIEF); gelaender(a, b, q - .12, q - .12); if (!FERN) for (const v of [a, b]) for (const k of [1, -1]) N.platte([P(v, sued(v), h(v) - .3), P(v, q - .1, h(v) - .3), P(v, sued(v), h(v) - 1.1)], laengs(v, k), TIEF); }
    }
    for (const [s, k] of [[BALKON.a, -1], [BALKON.e, 1]]) if (drin(P(s, 7, 0), X, Z)) { stahl(); const y = h(s); N.platte([P(s, sued(s), y - .34), P(s, BALKON.q, y - .34), P(s, BALKON.q, y + .14), P(s, sued(s), y + .14)], laengs(s, k), BLECH); gitter(P(s, 5.2, y + .1), P(s, BALKON.q - .12, y + .1), 0, 1.12, 0, 3.6, 1, GEL); G.art = [E.beton, 7, -1, 0]; stab(P(s, 5.1, y + 1.25), P(s, BALKON.q - .12, y + 1.25), .04, GEL); }

    // Unten
    for (const B of TEIL) {
      const mitte = P((B.a + B.e) / 2, 0, 0); if (B.t === 'mauer') {
        for (let n = Math.max(1, Math.round((B.e - B.a) / 5)), i = 0; i < n; i++) { const a = B.a + (B.e - B.a) * i / n, b = B.a + (B.e - B.a) * (i + 1) / n; if (!drin(P((a + b) / 2, 0, 0), X, Z)) continue; fest(a, b); for (const [q, k] of [[qn, -1], [qs, 1]]) { mauer(B); const g = s => { const [x, , z] = P(s, q(s) + k, 0); return Math.min(H(x, z), h(s)) - 1; }; N.platte([P(a, q(a), g(a)), P(b, q(b), g(b)), P(b, q(b), h(b) - .2), P(a, q(a), h(a) - .2)], quer((a + b) / 2, k), farbe(B.farbe), [[a, g(a)], [b, g(b)], [b, h(b)], [a, h(a)]]); } }
        if (B.turm && drin(mitte, X, Z)) { const west = B.a < 200, s = west ? B.e : B.a; stirn(s, west ? 1 : -1, h(s) - .38, B); beton(); for (const [u, v] of west ? [[-1.9, -.5], [.9, 1.7]] : [[.3, 1.6]]) quader(s + (west ? -1.6 : 0) + u, s + (west ? -1.6 : 0) + v, nord(s) - .75, nord(s) + .55, h(s) - 1.6, h(s) + 1.5, STEIN); }
        if (B.a === 266.6 && drin(mitte, X, Z)) stirn(B.e, 1, h(B.e) - .4, B);
      } else if (B.t === 'bogen') bogen(B); else if (B.t === 'platte') platte(B); else stahlbau(B);
    }

    function quader(s0, s1, q0, q1, y0, y1, f, M = N) { for (const [s, k] of [[s0, -1], [s1, 1]]) M.platte([P(s, q0, y0), P(s, q1, y0), P(s, q1, y1), P(s, q0, y1)], laengs(s, k), f); for (const [q, k] of [[q0, -1], [q1, 1]]) M.platte([P(s0, q, y0), P(s1, q, y0), P(s1, q, y1), P(s0, q, y1)], quer((s0 + s1) / 2, k), f); M.platte([P(s0, q0, y1), P(s1, q0, y1), P(s1, q1, y1), P(s0, q1, y1)], AUF, f); }
    /** Halbrunde Vorlage am Pfeiler: Lagen aus Naturstein, oben ein Kegel */
    function vorlage(s, seite, r, y0, y1, kegel, B) {
      const n = FERN ? 6 : 10, m = Math.max(2, Math.round((y1 - y0) / (FERN ? 1.2 : .6))), q = seite < 0 ? qn(s) : qs(s), T = farbe(B.sockel), p = (i, r, y) => { const w = Math.PI * i / n; return P(s - Math.cos(w) * r, q + seite * Math.sin(w) * r, y); }, hin = i => { const w = Math.PI * (i + .5) / n, t = laengs(s), u = quer(s, seite); return [-Math.cos(w) * t[0] + Math.sin(w) * u[0], 0, -Math.cos(w) * t[2] + Math.sin(w) * u[2]]; };
      N.art = [E.beton, 5, 0, .4]; N.quer = [0, 1, 0]; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const v = Math.sin(((i + j % 2) >> 1) * 12.9 + j * 78.2 + s) * 43758.5, a = y0 + (y1 - y0) * j / m, b = y0 + (y1 - y0) * (j + 1) / m; N.platte([p(i, r, a), p(i + 1, r, a), p(i + 1, r, b), p(i, r, b)], hin(i), T.clone().multiplyScalar(.86 + (v - Math.floor(v)) * .26)); }
      const K2 = T.clone().multiplyScalar(1.18); for (let i = 0; i < n; i++) { const o = hin(i); N.platte([p(i, r + .12, y1 - .02), p(i + 1, r + .12, y1 - .02), p(i + 1, r + .12, y1 + .2), p(i, r + .12, y1 + .2)], o, K2); N.platte([p(i, r + .12, y1 + .2), p(i + 1, r + .12, y1 + .2), p(i + 1, .12, y1 + .2 + kegel), p(i, .12, y1 + .2 + kegel)], [o[0], .8, o[2]], K2); }
    }
    function bogen(B) {
      const d = (B.e - B.a) / B.n, w = d / 2 - B.halb, F = farbe(B.farbe), RING = hell(B.ring, B.mehr), INNEN = farbe(B.farbe).multiplyScalar(.58), r = B.stich, R = (w * w + r * r) / (2 * r), n = FERN ? 8 : 16, sch = s => h(s) - B.deckel;
      const y = (c, u) => sch(c) - R + Math.sqrt(Math.max(0, R * R - u * u * w * w));
      for (let i = 0; i <= B.n; i++) { // Pfeiler
        const s = B.a + d * i; if (!drin(P(s, 0, 0), X, Z)) continue; const a = s - B.halb, b = s + B.halb, g = Math.min(boden(a), boden(b)), k = sch(s) - r; fest(a, b); mauer(B);
        for (const [q, v] of [[qn, -1], [qs, 1]]) N.platte([P(a, q(a), g - 1), P(b, q(b), g - 1), P(b, q(b), h(b) - .2), P(a, q(a), h(a) - .2)], quer(s, v), F, [[a, g - 1], [b, g - 1], [b, h(b)], [a, h(a)]]);
        stirn(a, -1, i ? k + .02 : h(a) - .4, B); stirn(b, 1, i < B.n ? k + .02 : h(b) - .4, B); if (B.rund) for (const v of [-1, 1]) vorlage(s, v, 1.25, g - 1, k + .1, .75, B);
        else { beton(); const f = farbe(B.sockel); for (const [q, v] of [[qn, -1], [qs, 1]]) { const e = s => q(s) + v * .07, o = Math.max(g + .5, k - .1); N.platte([P(a - .06, e(a), g - 1), P(b + .06, e(b), g - 1), P(b + .06, e(b), o), P(a - .06, e(a), o)], quer(s, v), f); N.platte([P(a - .06, e(a), o), P(b + .06, e(b), o), P(b + .06, q(b), o), P(a - .06, q(a), o)], AUF, f); } }
      }
      for (let i = 0; i < B.n; i++) { // Bögen
        const c = B.a + d * (i + .5); if (!drin(P(c, 0, 0), X, Z)) continue; let weg = 0; const ring = .62;
        for (let j = 0; j < n; j++) {
          const pt = k => { const e = -1 + 2 * k / n, v = Math.sin(e * Math.PI / 2); return v; }, u0 = pt(j), u1 = pt(j + 1), a = c + u0 * w, b = c + u1 * w, ya = y(c, u0), yb = y(c, u1), l = Math.hypot(b - a, yb - ya), aussen = (u, yy) => { const e = Math.hypot(u * w, yy - sch(c) + R) || 1; return [c + u * w * (1 + ring / e), yy + ring * (yy - sch(c) + R) / e]; };
          for (const [q, v] of [[qn, -1], [qs, 1]]) { const hin = quer(c, v); mauer(B); N.platte([P(a, q(a), ya), P(b, q(b), yb), P(b, q(b), h(b) - .2), P(a, q(a), h(a) - .2)], hin, F, [[a, ya], [b, yb], [b, h(b)], [a, h(a)]]); const e = s => q(s) + v * .06, [s0, o0] = aussen(u0, ya), [s1, o1] = aussen(u1, yb); mauer(B); N.platte([P(a, e(a), ya), P(b, e(b), yb), P(s1, e(s1), o1), P(s0, e(s0), o0)], hin, RING, [[0, weg], [0, weg + l], [ring, weg + l], [ring, weg]]); }
          mauer(B); const m = (u0 + u1) / 2; N.platte([P(a, qn(a) - .06, ya), P(b, qn(b) - .06, yb), P(b, qs(b) + .06, yb), P(a, qs(a) + .06, ya)], [schnitt(c).t[0] * -m, -1, schnitt(c).t[1] * -m], INNEN, [[weg, 0], [weg + l, 0], [weg + l, 9], [weg, 9]]); weg += l;
        }
      }
    }
    /** Flache Brücke aus Beton über einer Straße, an den Auflagern höher */
    function platte(B) {
      const L = [B.a, ...B.s, B.e], n = FERN ? 4 : 8, WAND = hell('#e6e0d2', 1), U = hell('#fff', .55); for (let i = 1; i < L.length; i++) for (let j = 0; j < n; j++) {
        const u = L[i - 1], v = L[i], a = u + (v - u) * j / n, b = u + (v - u) * (j + 1) / n; if (!drin(P((a + b) / 2, 0, 0), X, Z)) continue; const t = s => { const f = Math.abs(2 * (s - u) / (v - u) - 1), m = .62 + (v - u) * .014; return -(m + (L.length > 2 || v - u > 14 ? .55 : .3) * f ** 2.2); };
        beton(); for (const [q, k] of [[qn, -1], [qs, 1]]) feld(a, b, q, -.2, q, t, quer((a + b) / 2, k), WAND); feld(a, b, qn, t, qs, t, AB, U); }
      for (const s of B.s) { if (!drin(P(s, 0, 0), X, Z)) continue; for (const q of [-2, .8, 3.5]) { const [x, , z] = P(s, q, 0), g = H(x, z), n = FERN ? 8 : 14, y1 = h(s) - 1.05; beton(); const l = []; for (let i = 0; i <= n; i++) { const w = i / n * 6.2832, c = Math.cos(w), e = Math.sin(w); l.push([N.ecke(x + c * .42, g - 1, z + e * .42, c, 0, e, WAND, w * .42, g - 1), N.ecke(x + c * .42, y1, z + e * .42, c, 0, e, WAND, w * .42, y1)]); } for (let i = 1; i <= n; i++) N.i.push(l[i - 1][0], l[i - 1][1], l[i][0], l[i][0], l[i - 1][1], l[i][1]); sperren(x, z, .5); } }
      if (B.e > LANG - 1 && drin(P(B.e, 0, 0), X, Z)) stirn(B.e, -1, h(B.e) - .4, STADT);
    }
    /** Drei Felder mit Stahlbögen, die unter der Fahrbahn an den Pfeilern ansetzen und in Feldmitte darüber stehen */
    function stahlbau(B) {
      const ST = B.pfeiler, OBEN = 2.6, FUSS = -4.5, HALB = [1, 1.75, 1.75, 1], ROT = farbe('#c8201c'), WE = farbe('#f2f2ee');
      for (let i = 1; i < 4; i++) {
        const a = ST[i - 1] + HALB[i - 1], b = ST[i] - HALB[i], c = (a + b) / 2, w = (b - a) / 2; if (!drin(P(c, 0, 0), X, Z)) continue; const y = s => OBEN + (FUSS - OBEN) * ((s - c) / w) ** 2, n = FERN ? 12 : 24, d = .3, br = .24, m = 16, teil = 2 * w / m;
        for (const q of FACH) {
          stahl(); for (let j = 0; j < n; j++) { const s0 = a + 2 * w * j / n, s1 = a + 2 * w * (j + 1) / n, p = (s, k, v) => P(s, q + k * br, h(s) + y(s) + v * d); for (const k of [1, -1]) N.platte([p(s0, k, -1), p(s1, k, -1), p(s1, k, 1), p(s0, k, 1)], quer(c, k), STAHL); for (const v of [1, -1]) N.platte([p(s0, -1, v), p(s1, -1, v), p(s1, 1, v), p(s0, 1, v)], [0, v, 0], v > 0 ? STAHL : TIEF); }
          for (const v of [.2, -.98]) stab(P(a, q, h(a) + v), P(b, q, h(b) + v), .11, STAHL, N); // Gurt in Höhe der Fahrbahn
          for (let j = 1; j < m; j++) { const s = a + teil * j, gurt = y(s) > 0 ? .2 : -.98, A = P(s, q, h(s) + gurt), O = P(s, q, h(s) + y(s)); if (Math.abs(y(s) - gurt) > .35) stab(A, O, .075, STAHL, N); const k = j < m / 2 ? 1 : -1, z = s + teil * k; if (j !== m / 2 && Math.abs(y(z)) > .3 && y(z) > 0 === y(s) > 0) stab(y(s) > 0 ? A : P(z, q, h(z) + gurt), y(s) > 0 ? P(z, q, h(z) + y(z)) : O, .06, STAHL, N); }
        }
        stahl(); for (let j = 1; j < m; j += FERN ? 2 : 1) { const s = a + teil * j; for (const k of [1, -1]) N.platte([P(s, FACH[0], h(s) - .4), P(s, FACH[1], h(s) - .4), P(s, FACH[1], h(s) - .95), P(s, FACH[0], h(s) - .95)], laengs(s, k), TIEF); if (y(s) < -1.4) { stab(P(s, FACH[0], h(s) + y(s)), P(s, FACH[1], h(s) + y(s)), .09, TIEF, N); if (!FERN) { stab(P(s, FACH[0], h(s) + y(s)), P(s, FACH[1], h(s) - .9), .05, TIEF, N); stab(P(s, FACH[1], h(s) + y(s)), P(s, FACH[0], h(s) - .9), .05, TIEF, N); } } } // Querträger und Verbände
        if (i === 2) for (const [q, k] of [[nord(c) - .1, -1], [BALKON.q + .1, 1]]) for (const [s, links] of [[c - 9, true], [c + 9, false]]) { stahl(); for (const e of [-1, 1]) for (const v of [1, -1]) N.platte([[0, -.72], [e * .5, 0], [0, .72]].map(([u, t]) => P(s + u, q - (v < 0 ? k * .04 : 0), h(s) + .35 + t)), quer(s, k * v), v < 0 ? BLECH : links === e < 0 ? ROT : WE); } // Tafeln für Boote: Durchfahrt zwischen den Rauten
      }
      ST.forEach((s, i) => { // Pfeiler: Sockel aus dunklem Naturstein mit runden Vorlagen, Kern aus Ziegeln; an den Ufern die Türme
        if (!drin(P(s, 0, 0), X, Z)) return; const rand = !(i % 3), l = nord(s) + .1, r = sued(s) - .1, g = Math.min(boden(s - 1), boden(s + 1)), kopf = h(s) + FUSS - .25, D = farbe('#7d776c'), n = 6, e = HALB[i];
        if (!rand) { N.art = [E.beton, 5, 0, .4]; N.quer = [0, 1, 0]; const m = Math.max(2, Math.round((kopf - g + 1.5) / .75)); for (let j = 0; j < m; j++) { const y0 = g - 1.5 + (kopf - g + 1.5) * j / m, y1 = g - 1.5 + (kopf - g + 1.5) * (j + 1) / m; for (let k = 0; k < n; k++) for (const v of [-1, 1]) { const q0 = l + (r - l) * k / n, q1 = l + (r - l) * (k + 1) / n, z = Math.sin(k * 12.9 + j * 78.2 + i * 7 + v) * 43758.5; N.platte([P(s + v * e, q0, y0), P(s + v * e, q1, y0), P(s + v * e, q1, y1), P(s + v * e, q0, y1)], laengs(s, v), D.clone().multiplyScalar(.85 + (z - Math.floor(z)) * .28)); } } N.platte([P(s - e, l, kopf), P(s + e, l, kopf), P(s + e, r, kopf), P(s - e, r, kopf)], AUF, D);
          mauer(PARK); quader(s - 1.05, s + 1.05, l + 1.1, r - 1.1, kopf, h(s) - .42, farbe('#a87c69')); (T.stuetzen ||= []).push([...P(s, (l + r) / 2, 0).filter((_, k) => k !== 1), g, kopf, (r - l) / 2 + 1.5, e, ...schnitt(s).t]); for (let v = -e + .4; v < e; v += .9) for (let q = l - 1; q < r + 1.1; q += .9) { const [x, , z] = P(s + v, q, 0); sperren(x, z, .5); } }
        for (const v of [-1, 1]) { vorlage(s, v, rand ? 1.1 : e, g - 1.5, kopf, .5, { sockel: '#7d776c' }); vorlage(s, v, 1.05, kopf - .1, h(s) - 1.5, .3, { sockel: '#8b8478' }); }
        if (!rand) for (const v of [-1, 1]) for (const q of FACH) quader(s + v * e - .45, s + v * e + .45, q - .35, q + .35, kopf, kopf + .5, STAHL);
      });
      for (const s of [152, 192, 232]) { const p = P(s, nord(s) + .45, h(s) + .1); if (drin(p, X, Z)) ding('laterne', ...p, -Math.atan2(schnitt(s).t[1], schnitt(s).t[0]) - Math.PI / 2); }
    }
  }
  function decks(T, X, Z) { if (hier(X, Z)) for (const [a, b] of stuecke(X, Z, 9)) for (const [u, v] of [[nord, sued], ...(a > BALKON.a - .01 && b < BALKON.e + .01 ? [[() => 4.9, () => BALKON.q - .1]] : [])]) { const A = P(a, (u(a) + v(a)) / 2, h(a)), C = P(b, (u(b) + v(b)) / 2, h(b)), w = Math.min(v(a) - u(a), v(b) - u(b)) / 2; T.decks.push([A[0], A[2], A[1], C[0], C[2], C[1], w + .05, .6, w, false]); } }
  /** Die Stahlbögen stehen neben dem Weg und sind fest */
  const blockt = (x, z, y) => { const p = lage(x, z); if (!p || p[0] < 132 || p[0] > 252 || Math.abs(y - h(p[0])) > 1.5) return false; const [s, q] = p; return FACH.some(f => Math.abs(q - f) < .42) && [151.9, 192, 232].some(c => Math.abs(s - c) < 12.2) && !innen(EINGANG, s, s); };
  return { ACHSE, TEIL, LANG, P, lage, h, nord, sued, eigen, ebnen, bauen, decks, blockt };
})();
