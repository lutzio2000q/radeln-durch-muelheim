'use strict';
// Fachwerkbrücken nach Fotos und Luftbild: Raffelbergbrücke, Styrumer Brücke mit ihrem gemauerten Zulauf, Kassenbergbrücke. Fahrbahnen und Wege kommen aus der Karte (welt.js).
const Fachwerk = (() => {
  // achse: Mittellinie [x, z, Höhe]; s = Meter ab dem ersten Punkt, q = Meter rechts davon; breit: Rand der begehbaren Fläche; aussen: bis dorthin gehört alles zur Brücke
  // fach: Fachwerke [a, e] mit n Feldern in den Ebenen ±q; unten, oben(j): Höhe der Gurte über der Fahrbahn; art W oder N; gurt, stab: Dicken; verband: Querriegel und Kreuze oben
  // traeger: Vollwandträger von … bis; pfeiler: [Stelle, halbe Dicke, halbe Länge, Oberkante unter der Fahrbahn, spitz]; bogen: gemauerte Bögen zwischen den Pfeilermitten
  const BAU = [{
    n: 'Raffelbergbrücke', achse: [[-6443.8, -1512.1, 35.5], [-6735.5, -1206.4, 35.5]], breit: 5.4, weg: 7.4, aussen: 5.95, stahl: '#454d55', gel: '#9aa4a6', platte: '#c9c4b8', gelQ: 5.27,
    fach: [{ a: 284.6, e: 352, n: 14, q: 5.75, unten: -1.35, oben: j => [0, 2.95][Math.min(j, 14 - j)] ?? 5.9, art: 'W', gurt: [.36, .42], stab: [.26, .3], verband: true },
      { a: 253.5, e: 284.3, n: 8, q: 5.75, unten: -1.35, oben: () => 2.3, art: 'W', gurt: [.28, .3], stab: [.2, .22] }, { a: 352.3, e: 383.9, n: 8, q: 5.75, unten: -1.35, oben: () => 2.3, art: 'W', gurt: [.28, .3], stab: [.2, .22] }],
    traeger: [[0, 253.4], [384, 421]], widerlager: [.6, 420.8], quader: '#a59c8a',
    pfeiler: [[19.5, 1.05, 6.9, 1.5, 1], [39, 1.05, 6.9, 1.5, 1], [58.4, 1.05, 6.9, 1.5, 1], [77.8, 1.05, 6.9, 1.5, 1], [97.4, 1.05, 6.9, 1.5, 1], [116.3, 1.05, 6.9, 1.5, 1], [135.8, 1.05, 6.9, 1.5, 1], [155.2, 1.05, 6.9, 1.5, 1], [174.7, 1.1, 6.9, 1.5, 1], [194.4, 1.05, 6.9, 1.5, 1], [213.2, 2.3, 7.2, 1.5, 1], [233.4, 1.05, 6.9, 1.5, 1], [253.4, 1.75, 7.6, 1.5, 1], [284.5, 1.6, 7, 1.62, 1], [352.1, 1.5, 7, 1.62, 1], [383.9, 1.75, 7.6, 1.5, 1], [402.7, 1.05, 6.6, 1.5, 1]],
    striche: [-2.35, 2.35], masten: [[-5.5, 1, [37.1, 115.3, 193.7, 271.9, 364.4, 402]]]
  }, {
    n: 'Styrumer Brücke', achse: [[-4152.6, -802, 38], [-4172.3, -699.3, 39.3], [-4181.9, -646.2, 39.9], [-4189.9, -602.9, 40.4], [-4192.3, -589.6, 40.55], [-4205.1, -511.6, 41.5], [-4206.3, -500, 41.6]], breit: 1.85, weg: 3, aussen: 5.4, stahl: '#4383bd', gel: '#1f8d7c', platte: '#c3beb2', gelQ: 1.77, handlauf: '#a9afb1',
    fach: [{ a: 108.6, e: 201.6, n: 19, q: 2.3, unten: -.6, oben: j => 5.2 + 3.4 * (1 - (2 * j / 19 - 1) ** 2), art: 'W', immer: true, gurt: [.32, .34], stab: [.2, .22], verband: true, portal: true }],
    traeger: [], pfeiler: [], quader: '#958a78', ring: '#bcb5a6',
    bogen: [{ p: [-1.5, 19.5, 40.5, 61.5, 82.5, 107], halb: 1.15, zu: [3, 1.9] }, { p: [203.4, 224.7, 245.2, 265.3, 285.2, 305], halb: 1.15, zu: [2.1, 3] }], q: [-5, 5.2],
    rahmen: [29, 34.6, 76.5, 82, 212.6, 218.5, 224.2, 254.4, 259.4, 264.6], baenke: [[43, -1], [38, 1], [85, -1], [80.5, 1], [226.5, -1], [221.5, 1], [267.5, -1], [262, 1]], masten: [[-2.25, 0, [5, 20.5, 41, 62, 83, 102, 209, 231, 252, 273, 294]]]
  }, {
    n: 'Kassenbergbrücke, Ostteil', achse: [[-3451.4, 1224.9, 36.5], [-3500.6, 1229.7, 37.2]], breit: 1.35, aussen: 1.7, stahl: '#454b47', gel: '#454b47', platte: '#8a8272', gelQ: 1.24, handlauf: '#8d5f41', bohlen: 1.3,
    fach: [{ a: .15, e: 49.3, n: 26, q: 1.44, unten: -.42, oben: () => 1.1, art: 'N', gurt: [.11, .13], stab: [.07, .07] }], traeger: [], beton: '#b3ad9f', pfeiler: [[.5, .4, 1.6, .5, 0], [12.7, .28, .85, .5, 2], [24.9, .28, .85, .5, 2], [37, .28, .85, .5, 2]], masten: [[-1.5, 2, [18.5, 43]]]
  }, {
    n: 'Kassenbergbrücke, Westteil', achse: [[-3505, 1226.5, 37.24], [-3516.6, 1224.5, 37.4], [-3584.6, 1212.5, 38.4]], breit: 1.35, aussen: 1.7, stahl: '#454b47', gel: '#454b47', platte: '#8a8272', gelQ: 1.24, handlauf: '#8d5f41', bohlen: 1.3,
    fach: [{ a: 0, e: 80.7, n: 42, q: 1.44, unten: -.42, oben: () => 1.1, art: 'N', gurt: [.11, .13], stab: [.07, .07] }], traeger: [], beton: '#b3ad9f', pfeiler: [[17.4, .5, 1.55, .5, 0], [47.8, .5, 1.55, .5, 0], [80, .5, 1.6, .5, 0]], masten: [[1.5, 2, [8, 47.8, 74]]]
  }];
  // Podest, an dem die beiden Teile der Kassenbergbrücke versetzt aneinanderstoßen: Rechteck, Höhe, offene Seiten für die Wege
  const PODEST = { x0: -3505.1, x1: -3500.5, z0: 1224.9, z1: 1231.3, h: 37.22, gel: [[[-3505.1, 1231.3], [-3500.5, 1231.3]], [[-3505.1, 1227.95], [-3505.1, 1231.3]], [[-3500.5, 1224.9], [-3500.5, 1228.3]], [[-3505.1, 1224.9], [-3500.5, 1224.9]]] };
  for (const B of BAU) {
    const A = B.achse; B.S = [0]; for (let i = 1; i < A.length; i++) B.S.push(B.S[i - 1] + Math.hypot(A[i][0] - A[i - 1][0], A[i][1] - A[i - 1][1])); B.lang = B.S[A.length - 1];
    B.T = A.map((_, i) => { const a = A[Math.max(0, i - 1)], b = A[Math.min(A.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
    B.ort = s => { let i = 1; while (i < B.S.length - 1 && s > B.S[i]) i++; const f = (s - B.S[i - 1]) / (B.S[i] - B.S[i - 1]), g = Math.min(1, Math.max(0, f)), a = A[i - 1], b = A[i], u = B.T[i - 1][0] + (B.T[i][0] - B.T[i - 1][0]) * g, v = B.T[i - 1][1] + (B.T[i][1] - B.T[i - 1][1]) * g, n = Math.hypot(u, v); return { x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, h: a[2] + (b[2] - a[2]) * g, t: [u / n, v / n], q: [-v / n, u / n] }; };
    B.h = s => B.ort(s).h; B.P = (s, q, y) => { const o = B.ort(s); return [o.x + o.q[0] * q, y, o.z + o.q[1] * q]; }; B.um = [0, 1].flatMap(k => [Math.min(...A.map(p => p[k])) - 9, Math.max(...A.map(p => p[k])) + 9]);
    B.lage = (x, z) => { if (x < B.um[0] || x > B.um[1] || z < B.um[2] || z > B.um[3]) return null; let n = null; for (let i = 1; i < A.length; i++) { const [ax, az] = A[i - 1], l = B.S[i] - B.S[i - 1], u = (A[i][0] - ax) / l, v = (A[i][1] - az) / l, r = (x - ax) * u + (z - az) * v, f = Math.min(l, Math.max(0, r)), d = Math.hypot(x - ax - u * f, z - az - v * f); if (!n || d < n[2]) n = [B.S[i - 1] + (i > 1 && r < 0 || i < A.length - 1 && r > l ? f : r), (z - az) * u - (x - ax) * v, d]; } return n; };
    B.lager = B.q ? [B.bogen[0].p[0] - 1, B.bogen[1].p[5] + .3] : [-.3, B.lang + .3];
  }
  const podest = (x, z, r = 0) => x > PODEST.x0 - r && x < PODEST.x1 + r && z > PODEST.z0 - r && z < PODEST.z1 + r;
  const finden = (x, z) => BAU.find(B => { const p = B.lage(x, z); return !!p && p[0] > B.lager[0] && p[0] < B.lager[1] && Math.abs(p[1]) < B.aussen; }) || null;
  /** Liegt diese Stelle eines Brückenwegs auf einer der Brücken? Dann zeichnet welt.js nur den Belag */
  const eigen = (x, z) => { if (podest(x, z)) return true; const B = finden(x, z); return !!B && Math.abs(B.lage(x, z)[1]) < 2; };
  /** Wege oben genau in die Fahrbahnebene legen, auf die Breite aus dem Luftbild bringen */
  const ebnen = wege => { for (const w of wege) if (w.h && w.bruecke) { let auf = 0; w.p.forEach(([x, z], i) => { if (podest(x, z)) { w.h[i] = PODEST.h; return; } const B = finden(x, z); if (!B) return; const [s, q] = B.lage(x, z); if (Math.abs(q) < 1.6 && Math.abs(w.h[i] - B.h(s)) < 1) { w.h[i] = B.h(s); if (s > 1 && s < B.lang - 1) { auf = B.weg || 0; if (B.q && (w.belag & 15) === 1) w.belag += 2; } } }); if (auf) w.b = auf; } };
  /** Hier gelten die Linien aus der Karte nicht: Fachwerkstäbe und Geländer sehen im Luftbild wie Striche aus */
  const striche = (x, z) => podest(x, z) || !!finden(x, z);
  const obenauf = (x, z) => { const B = finden(x, z); return !!B && im(B, B.lage(x, z)[0]); };
  /** Zäune und Pflaster, die in Wirklichkeit oben auf dem gemauerten Zulauf liegen, nicht unten auf den Boden zeichnen */
  const putzen = (d, X, Z) => { if (!hier(X, Z).some(B => B.q)) return; d.z = d.z.filter(([a, , x, z, u, v]) => a !== 2 || !obenauf(X + (x + u) / 20, Z + (z + v) / 20)); d.f = d.f.filter(([a, r]) => { if (a !== F_PFLASTER && a < 12) return true; let n = 0; for (let i = 0; i < r.length; i += 2) if (obenauf(X + r[i] / 10, Z + r[i + 1] / 10)) n++; return n < r.length / 4; }); };
  const im = (B, s) => !!B.q && B.bogen.some(b => s > b.p[0] - 1 && s < b.p[5] + 1);

  const STEIN = B => hell(B.quader, 1.35);
  const drin = (p, X, Z) => p[0] >= X && p[0] < X + K && p[2] >= Z && p[2] < Z + K, AUF = [0, 1, 0], AB = [0, -1, 0], zufall = v => { v = Math.sin(v) * 43758.5; return v - Math.floor(v); };
  const hier = (X, Z) => BAU.filter(B => B.um[0] < X + K && B.um[1] > X && B.um[2] < Z + K && B.um[3] > Z);
  /** Stücke längs, an allen Knicken und Wechseln getrennt */
  function stuecke(B, X, Z, lang, ab = 0, bis = B.lang) { const l = [...new Set([ab, bis, ...B.S, ...B.fach.flatMap(f => [f.a, f.e]), ...B.traeger.flat(), ...(B.bogen || []).flatMap(b => [b.p[0], b.p[5]])])].filter(s => s >= ab && s <= bis).sort((a, b) => a - b), o = []; for (let i = 1; i < l.length; i++) { if (l[i] - l[i - 1] < .02) continue; const n = Math.ceil((l[i] - l[i - 1]) / lang); for (let k = 0; k < n; k++) { const a = l[i - 1] + (l[i] - l[i - 1]) * k / n, b = l[i - 1] + (l[i] - l[i - 1]) * (k + 1) / n; if (drin(B.P((a + b) / 2, 0, 0), X, Z)) o.push([a, b]); } } return o; }

  function bauen(T, N, G, X, Z, { gitter, ding, sperren }) {
    const eisen = () => { N.art = [E.beton, 7, -1, 0]; N.quer = [0, 1, 0]; }, beton = () => { N.art = [E.beton, 5, 0, .4]; N.quer = [0, 1, 0]; }, mauer = () => { G.art = [E.kopfstein, 0, -1, 0]; };
    const stein = (p, hin, f, uv) => G.platte(p, hin, f, uv.map(([u, v]) => [u * .42, v * .42])); // Bruchstein: Maßstab der Textur
    const saeule = (x, z, r, y0, y1, f) => { beton(); const n = FERN ? 8 : 14, l = []; for (let i = 0; i <= n; i++) { const w = i / n * 6.2832, c = Math.cos(w), e = Math.sin(w); l.push([N.ecke(x + c * r, y0, z + e * r, c, 0, e, f, w * r, y0), N.ecke(x + c * r, y1, z + e * r, c, 0, e, f, w * r, y1)]); } for (let i = 1; i <= n; i++) N.i.push(l[i - 1][0], l[i - 1][1], l[i][0], l[i][0], l[i - 1][1], l[i][1]); };
    /** Stab mit rechteckigem Querschnitt: b quer zur Fachwerkebene (Richtung n), d in der Ebene */
    const stab = (a, c, n, b, d, f, seiten = 4, M = N) => { const e = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], l = Math.hypot(...e) || 1, m = [(e[1] * n[2] - e[2] * n[1]) / l, (e[2] * n[0] - e[0] * n[2]) / l, (e[0] * n[1] - e[1] * n[0]) / l]; for (const [u, v, bu, bv] of seiten > 2 ? [[n, m, b, d], [m, n, d, b]] : [[n, m, b, d]]) for (const k of [1, -1]) { const p = (q, g) => [0, 1, 2].map(i => q[i] + u[i] * k * bu / 2 + v[i] * g * bv / 2); M.platte([p(a, -1), p(c, -1), p(c, 1), p(a, 1)], u.map(w => w * k), f); } };
    const gelaender = (A, C, s0, s1, f, hand, hoch = 1) => { gitter(A, C, .1, hoch, s0, s1, 1, f); const n = [C[2] - A[2], 0, A[0] - C[0]], l = Math.hypot(...n) || 1, h = p => [p[0], p[1] + hoch + .05, p[2]]; eisen(); stab(h(A), h(C), n.map(v => v / l), hand ? .15 : .07, hand ? .09 : .07, hand || f); };
    for (const B of hier(X, Z)) {
      const { P, h } = B, ST = farbe(B.stahl), TIEF = farbe(B.stahl).multiplyScalar(.6), GEL = farbe(B.gel), HAND = B.handlauf && farbe(B.handlauf), KAPPE = farbe(B.platte).multiplyScalar(1.12), UNTEN = farbe(B.platte).multiplyScalar(1.15), quer = (s, k = 1) => { const o = B.ort(s); return [o.q[0] * k, 0, o.q[1] * k]; }, laengs = (s, k = 1) => { const o = B.ort(s); return [o.t[0] * k, 0, o.t[1] * k]; };
      const feld = (a, b, q0, y0, q1, y1, hin, f, uv) => N.platte([P(a, q0, h(a) + y0), P(b, q0, h(b) + y0), P(b, q1, h(b) + y1), P(a, q1, h(a) + y1)], hin, f, uv);
      const boden = (s, q) => { const [x, , z] = P(s, q, 0); return H(x, z); };
      // Platte, Kappen, Unterseite, Geländer
      const schmal = B.breit < 3, dick = schmal ? .3 : .5;
      for (const [a, b] of stuecke(B, X, Z, FERN ? 12 : 6)) {
        const m = (a + b) / 2, mauerwerk = im(B, m); if (!mauerwerk) {
          beton(); for (const k of [-1, 1]) { feld(a, b, k * (B.breit - .08), .14, k * (B.breit + .06), .14, AUF, KAPPE); feld(a, b, k * (B.breit + .06), .14, k * (B.breit + .06), -dick, quer(m, k), KAPPE); } feld(a, b, -B.breit - .06, -dick, B.breit + .06, -dick, AB, UNTEN);
          for (const k of [-1, 1]) gelaender(P(a, k * B.gelQ, h(a)), P(b, k * B.gelQ, h(b)), a, b, GEL, HAND, schmal ? 1.05 : 1);
        }
        if (B.traeger.some(t => m > t[0] && m < t[1])) { eisen(); for (const q of [-4.95, 4.95]) { for (const k of [-1, 1]) feld(a, b, q + k * .09, -.5, q + k * .09, -1.4, quer(m, k), ST); feld(a, b, q - .24, -1.4, q + .24, -1.4, AB, TIEF); if (q * 1) feld(a, b, q + Math.sign(q) * .24, -1.32, q + Math.sign(q) * .24, -1.4, quer(m, Math.sign(q)), ST); } }
        if (B.bohlen) { const n = Math.max(1, Math.round((b - a) / (FERN ? .75 : .3))); eisen(); for (let i = 0; i < n; i++) { const u = a + (b - a) * i / n, v = a + (b - a) * (i + 1) / n; feld(u, v, -B.bohlen, .135, B.bohlen, .135, AUF, farbe('#a99e8c').multiplyScalar(.8 + zufall(u * 12.9 + B.lang) * .38)); } }
        if (B.striche) { N.art = [E.asphalt, 2, 3, .5]; N.quer = [B.ort(m).t[0], B.ort(m).t[1], 0]; for (let s = Math.ceil(a / 2.1) * 2.1; s < b; s += 2.1) for (const q of B.striche) feld(s, s + 1, q - .06, .135, q + .06, .135, AUF, WEISS); }
      }
      // Fachwerke
      for (const F of B.fach) {
        const d = (F.e - F.a) / F.n, s = j => F.a + d * j, U = (j, k) => P(s(j), k * F.q, h(s(j)) + F.unten), O = (j, k) => P(s(j), k * F.q, h(s(j)) + F.oben(j)), flach = FERN && schmal && !F.verband ? 2 : 4; eisen();
        for (let j = 0; j <= F.n; j++) {
          const da = drin(P(s(j), 0, 0), X, Z), feldDa = j < F.n && drin(P(s(j) + d / 2, 0, 0), X, Z), hoch = F.oben(j) > .4;
          for (const k of [-1, 1]) {
            const n = quer(s(Math.min(j, F.n - 1) + .5), k);
            if (feldDa && (F.art !== 'N' || !FERN || !(j % 2))) { const w = F.art === 'N' && FERN ? Math.min(2, F.n - j) : 1; for (const [A, C] of [[U(j, k), U(j + w, k)], [O(j, k), O(j + w, k)]]) stab(A, C, n, ...F.gurt, ST, flach); } // Gurte
            if (da && hoch && (F.art === 'N' ? !FERN || !(j % 2) : F.immer || F.oben(j) < 3 || !(j % 2)) && !(F.verband && !F.immer && F.oben(j) < 3)) stab(U(j, k), O(j, k), n, F.stab[0] * (j % F.n || F.verband && !F.immer ? .8 : 1.5), F.stab[1] * (j % F.n || F.verband && !F.immer ? .8 : 1.5), ST, flach); // Pfosten
            if (feldDa) { const A = F.art === 'N' ? [U(j, k), O(j + 1, k)] : j % 2 ? [U(j, k), O(j + 1, k)] : [O(j, k), U(j + 1, k)]; if (Math.min(F.oben(j), F.oben(j + 1)) > .4 && !(F.art === 'W' && !F.immer && F.verband && (j < 1 || j > F.n - 2)) && !(FERN && F.art === 'N' && j % 2)) stab(...(FERN && F.art === 'N' ? [U(j, k), O(Math.min(F.n, j + 2), k)] : A), n, ...F.stab, ST, flach); } // Streben
          }
          if (F.verband) { // oben Riegel und Kreuze, unten Querträger
            const oben = j => F.oben(j) > 4, y = .1; if (da && oben(j) && (F.immer || !(j % 2))) { const rand = F.portal ? !(j % F.n) : j === 2 || j === F.n - 2; stab(O(j, -1), O(j, 1), AUF, rand ? .5 : .16, rand ? .3 : .16, ST); if (rand) { const t = q => { const p = P(s(j), q, h(s(j)) + F.oben(j) - .95); return p; }; stab(t(-F.q), t(F.q), AUF, .16, .16, ST); if (!FERN) for (let i = 0; i < 4; i++) { const q0 = -F.q + F.q * i / 2, q1 = q0 + F.q / 2, o = q => P(s(j), q, h(s(j)) + F.oben(j)); stab(i % 2 ? t(q0) : o(q0), i % 2 ? o(q1) : t(q1), laengs(s(j)), .1, .1, ST); } } }
            const w = F.immer ? 1 : 2; if (feldDa && j + w <= F.n && oben(j) && oben(j + w) && !(j % w)) for (const k of [-1, 1]) stab(O(j, k), O(j + w, -k), AUF, .1, .12, ST);
          }
          if (da && !B.bohlen) { const y = h(s(j)) - dick - .3; stab(P(s(j), -F.q, y), P(s(j), F.q, y), AUF, schmal ? .35 : .6, .25, TIEF); } // Querträger
        }
      }
      // Pfeiler: Quader mit spitzen Enden gegen den Strom, am Steg schlichte Betonscheiben
      const pfeiler = (s, e, w, unter, spitz, ton, k0 = 0) => {
        const M = P(s, k0, 0); if (!drin(M, X, Z)) return; const g = Math.min(...[-w, 0, w].map(q => boden(s, q + k0))), y0 = g - 2, y1 = h(s) - unter, D = farbe(ton), t = spitz ? e + .35 : 0, R = [[-e, -w], [e, -w], ...(t ? [] : []), [e, w], [-e, w]], ring = t ? [[-e, -w], [0, -w - t], [e, -w], [e, w], [0, w + t], [-e, w]] : R, m = spitz ? Math.max(2, Math.round((y1 - y0) / (FERN ? 2 : .7))) : 1;
        const wand = (a, b, u, v, f) => { const ds = b[0] - a[0], dq = b[1] - a[1], l = Math.hypot(ds, dq), o = B.ort(s), n = [dq / l, -ds / l]; N.platte([P(s + a[0], a[1] + k0, u), P(s + b[0], b[1] + k0, u), P(s + b[0], b[1] + k0, v), P(s + a[0], a[1] + k0, v)], [o.t[0] * n[0] + o.q[0] * n[1], 0, o.t[1] * n[0] + o.q[1] * n[1]], f); };
        beton(); for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = spitz ? Math.max(1, Math.round(l / (FERN ? 5 : 1.5))) : 1; for (let r = 0; r < m; r++) for (let c = 0; c < n; c++) { const z = f => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; wand(z(c / n), z((c + 1) / n), y0 + (y1 - .3 - y0) * r / m, y0 + (y1 - .3 - y0) * (r + 1) / m, spitz ? D.clone().multiplyScalar(.82 + zufall(c * 12.9 + r * 78.2 + i * 37 + s) * .3) : D); } }
        const gross = ring.map(([a, b]) => [a + Math.sign(a) * .14, b + Math.sign(b) * .14]), HE = D.clone().multiplyScalar(1.2); for (let i = 0; i < gross.length; i++) wand(gross[i], gross[(i + 1) % gross.length], y1 - .32, y1, HE); N.platte(gross.map(([a, b]) => P(s + a, b + k0, y1)), AUF, HE);
        if (h(s) - g > 1.6) for (let v = -e + .3; v < e + .1; v += .8) for (let q = -w - t * .6; q < w + t * .6 + .1; q += .8) { const [x, , z] = P(s + v, q + k0, 0); sperren(x, z, .45); } const o = B.ort(s); (T.stuetzen ||= []).push([M[0], M[2], g, y1, w + t * .6, e, o.t[0], o.t[1]]);
      };
      for (const [s, e, w, unter, spitz] of B.pfeiler) if (spitz > 1) { if (!drin(P(s, 0, 0), X, Z)) continue; const f = farbe(B.beton), y = h(s) - unter; for (const k of [-1, 1]) { const [x, , z] = P(s, k * w, 0), g = H(x, z); saeule(x, z, e, g - 1.5, y - .3, f); sperren(x, z, .4); (T.stuetzen ||= []).push([x, z, g, y, e]); } stab(P(s, -w - .6, y - .17), P(s, w + .6, y - .17), AUF, .55, .35, f); } else pfeiler(s, e, w, unter, spitz, spitz ? B.quader : B.beton);
      if (B.fach[0].verband && !schmal) for (const f of B.fach) for (const s of [f.a + .1, f.e - .1]) if (drin(P(s, 0, 0), X, Z)) { eisen(); for (const k of [-1, 1]) stab(P(s, k * f.q, h(s) - 1.72), P(s, k * f.q, h(s) - 1.4), quer(s), .5, .6, TIEF); } // Lager
      for (const [i, s] of (B.widerlager || []).entries()) if (drin(P(s, 0, 0), X, Z)) { mauer(); const k = i ? -1 : 1, w = 5.6, D = STEIN(B).multiplyScalar(.95); for (let j = 0; j < 6; j++) { const a = -w + w * j / 3, b = a + w / 3, g = q => Math.min(boden(s, q), boden(s + k * 2.5, q)) - 1; stein([P(s, a, g(a)), P(s, b, g(b)), P(s, b, h(s) - .4), P(s, a, h(s) - .4)], laengs(s, k), D, [[a, g(a)], [b, g(b)], [b, h(s)], [a, h(s)]]); } }
      if (B.bogen) gemauert(B, { X, Z, T, N, G, P, h, boden, quer, laengs, feld, beton, mauer, stein, eisen, stab, gelaender, sperren, ding, GEL, HAND, KAPPE });
      for (const [q, art, l] of B.masten || []) for (const s of l) { const p = P(s, q, h(s) + .13); if (drin(p, X, Z)) { const o = B.ort(s), w = -Math.atan2(o.t[1], o.t[0]); if (art === 2) ding('kandelaber', ...p, w, .8); else ding('laterne', ...p, w + (q < 0 ? -1 : 1) * Math.PI / 2 * (art ? 1 : 1)); } }
    }
    if (PODEST.x0 >= X && PODEST.x0 < X + K && PODEST.z0 >= Z && PODEST.z0 < Z + K) { // Podest auf zwei Pfeilern
      const { x0, x1, z0, z1, h } = PODEST, ST = farbe('#454b47'), WOOD = '#8d5f41', n = FERN ? 8 : 21; eisen(); for (let i = 0; i < n; i++) { const a = z0 + (z1 - z0) * i / n, b = z0 + (z1 - z0) * (i + 1) / n; N.platte([[x0, h + .132, a], [x1, h + .132, a], [x1, h + .132, b], [x0, h + .132, b]], AUF, farbe('#a99e8c').multiplyScalar(.8 + zufall(i * 12.9) * .38)); }
      for (const [p, q, hin] of [[[x0, z0], [x1, z0], [0, 0, -1]], [[x0, z1], [x1, z1], [0, 0, 1]], [[x0, z0], [x0, z1], [-1, 0, 0]], [[x1, z0], [x1, z1], [1, 0, 0]]]) N.platte([[p[0], h - .5, p[1]], [q[0], h - .5, q[1]], [q[0], h + .132, q[1]], [p[0], h + .132, p[1]]], hin, ST); N.platte([[x0, h - .5, z0], [x1, h - .5, z0], [x1, h - .5, z1], [x0, h - .5, z1]], AB, ST);
      for (const [a, b] of PODEST.gel) gelaender([a[0], h, a[1]], [b[0], h, b[1]], 0, Math.hypot(a[0] - b[0], a[1] - b[1]), ST, farbe(WOOD), 1.05);
const B = farbe('#b3ad9f'); for (const z of [z0 + 1, z1 - 1]) { for (const x of [x0 + 1, x1 - 1]) { const g = H(x, z); saeule(x, z, .3, g - 1.5, h - .8, B); sperren(x, z, .4); (T.stuetzen ||= []).push([x, z, g, h - .5, .3]); } stab([x0 + .3, h - .66, z], [x1 - .3, h - .66, z], AUF, .55, .32, B); }
    }
  }

  /** Zulauf der Styrumer Brücke: Bögen aus Naturstein mit Betonring, oben Brüstung, Hecken, Bänke und Stahlrahmen über dem Weg */
  function gemauert(B, { X, Z, T, N, G, P, h, boden, quer, laengs, feld, beton, mauer, stein, eisen, stab, gelaender, sperren, ding, GEL, HAND, KAPPE }) {
    const [ql, qr] = B.q, F = STEIN(B), RING = farbe(B.ring), INNEN = farbe(B.quader).multiplyScalar(1.5), DECKEL = 1.3, n = FERN ? 8 : 16;
    for (const L of B.bogen) {
      const kopf = s => h(s) + .95, halb = i => i === 0 ? L.zu[0] : i === L.p.length - 1 ? L.zu[1] : L.halb;
      L.p.forEach((s, i) => { // Pfeiler
        if (!drin(P(s, 0, 0), X, Z)) return; const a = s - halb(i), b = s + halb(i), g = Math.min(boden(s, ql), boden(s, 0), boden(s, qr)); mauer();
        for (const [q, k] of [[ql, -1], [qr, 1]]) stein([P(a, q, g - 1.5), P(b, q, g - 1.5), P(b, q, kopf(b)), P(a, q, kopf(a))], quer(s, k), F, [[a, g - 1.5], [b, g - 1.5], [b, kopf(b)], [a, kopf(a)]]);
        for (const [v, k] of [[a, -1], [b, 1]]) for (let j = 0; j < 4; j++) { const u = ql + (qr - ql) * j / 4, w = ql + (qr - ql) * (j + 1) / 4, y = h(v) - .2; stein([P(v, u, g - 1.5), P(v, w, g - 1.5), P(v, w, y), P(v, u, y)], laengs(v, k), F.clone().multiplyScalar(.8), [[u, g - 1.5], [w, g - 1.5], [w, y], [u, y]]); }
        if (i && i < L.p.length - 1 || L.zu[i ? 1 : 0] < 2.5) for (const [q, k] of [[ql, -1], [qr, 1]]) { beton(); const y1 = Math.max(g + 1.2, h(s) - 2.9), r = 1, m = FERN ? 5 : 8, p = (j, y, f = 1) => { const w = Math.PI * j / m; return P(s - Math.cos(w) * r * f, q + k * Math.sin(w) * r * 1.15 * f, y); }; for (let j = 0; j < m; j++) { const w = Math.PI * (j + .5) / m, t = laengs(s), u = quer(s, k), hin = [-Math.cos(w) * t[0] + Math.sin(w) * u[0], 0, -Math.cos(w) * t[2] + Math.sin(w) * u[2]]; const c = F.clone().multiplyScalar(.95 + zufall(j * 7.7 + s) * .2); N.platte([p(j, g - 1.5), p(j + 1, g - 1.5), p(j + 1, y1), p(j, y1)], hin, c); N.platte([p(j, y1), p(j + 1, y1), p(j + 1, y1 + .6, .1), p(j, y1 + .6, .1)], [hin[0], .9, hin[2]], RING); } } // halbrunde Vorlagen
        for (let v = a + .4; v < b; v += .9) for (let q = ql + .3; q < qr; q += .9) { const [x, , z] = P(v, q, 0); sperren(x, z, .5); } const o = B.ort(s); (T.stuetzen ||= []).push([...P(s, .1, 0).filter((_, k) => k !== 1), g, h(s) - 1, (qr - ql) / 2 + 1, halb(i), o.t[0], o.t[1]]);
      });
      for (let i = 1; i < L.p.length; i++) { // Bögen
        const a0 = L.p[i - 1] + halb(i - 1), b0 = L.p[i] - halb(i), c = (a0 + b0) / 2, w = (b0 - a0) / 2; if (!drin(P(c, 0, 0), X, Z)) continue; const sch = s => h(s) - DECKEL, r = Math.min(3.6, Math.max(1.8, h(c) - DECKEL - boden(c, 0) - .9)), R = (w * w + r * r) / (2 * r), y = u => sch(c + u * w) - R + Math.sqrt(Math.max(0, R * R - u * u * w * w)); let weg = 0;
        for (let j = 0; j < n; j++) {
          const pt = k => Math.sin((-1 + 2 * k / n) * Math.PI / 2), u0 = pt(j), u1 = pt(j + 1), a = c + u0 * w, b = c + u1 * w, ya = y(u0), yb = y(u1), l = Math.hypot(b - a, yb - ya), aussen = (u, yy) => { const e = Math.hypot(u * w, yy - sch(c) + R) || 1; return [c + u * w * (1 + .6 / e), yy + .6 * (yy - sch(c) + R) / e]; };
          for (const [q, k] of [[ql, -1], [qr, 1]]) { mauer(); stein([P(a, q, ya), P(b, q, yb), P(b, q, kopf(b)), P(a, q, kopf(a))], quer(c, k), F, [[a, ya], [b, yb], [b, kopf(b)], [a, kopf(a)]]); const [s0, o0] = aussen(u0, ya), [s1, o1] = aussen(u1, yb); beton(); N.platte([P(a, q + k * .06, ya), P(b, q + k * .06, yb), P(s1, q + k * .06, o1), P(s0, q + k * .06, o0)], quer(c, k), RING); }
          beton(); const m = (u0 + u1) / 2, t = B.ort(c).t; N.platte([P(a, ql - .06, ya), P(b, ql - .06, yb), P(b, qr + .06, yb), P(a, qr + .06, ya)], [-t[0] * m, -1, -t[1] * m], INNEN); weg += l;
        }
      }
      // Oben: Grasstreifen, Brüstung mit Deckstein, Hecken
      const von = L.p[0] - halb(0) + .02, bis = L.p[5] + halb(5) - .02, WIESE = hell('#97a35c', 1.7);
      for (const [a, b] of stuecke(B, X, Z, FERN ? 6 : 3, Math.max(0, von), Math.min(B.lang, bis))) {
        const m = (a + b) / 2; N.art = [E.schotter, 5, 0, .3]; N.quer = [0, 1, 0]; feld(a, b, ql, .06, qr, .06, AUF, WIESE);
        for (const [q, k] of [[ql, -1], [qr, 1]]) { mauer(); stein([P(a, q - k * .4, h(a) + .05), P(b, q - k * .4, h(b) + .05), P(b, q - k * .4, h(b) + .95), P(a, q - k * .4, h(a) + .95)], quer(m, -k), F, [[a, 0], [b, 0], [b, .9], [a, .9]]); beton(); feld(a, b, q + k * .06, .96, q - k * .46, .96, AUF, RING); feld(a, b, q + k * .06, .82, q + k * .06, .96, quer(m, k), RING); feld(a, b, q - k * .46, .82, q - k * .46, .96, quer(m, -k), RING); }
        G.art = [E.hecke, 6, -1, 0]; for (const k of [-1, 1]) { const platz = B.baenke.some(([s, e]) => e === k && Math.abs(s - m) < 2.6); if (platz || m < von + 4 && L.zu[0] > 2.5 || m > bis - 3 && L.zu[1] > 2.5) continue; const i0 = zufall(a * 3.1 + k * 7), i1 = zufall(b * 3.1 + k * 7), hh = [1.2 + i0 * .9, 1.2 + i1 * .9], q0 = [3.35 - i0 * .3, 3.35 - i1 * .3], q1 = 4.55; G.wand = [1, 1, 0, i0]; const e = (s, q, y) => P(s, k * q, h(s) + y), LAUB = hell('#9b9468', .95);
          G.platte([e(a, q0[0], .05), e(b, q0[1], .05), e(b, q0[1] + .12, hh[1]), e(a, q0[0] + .12, hh[0])], quer(m, -k), LAUB); G.platte([e(a, q0[0] + .12, hh[0]), e(b, q0[1] + .12, hh[1]), e(b, q1, hh[1] - .1), e(a, q1, hh[0] - .1)], AUF, LAUB); G.platte([e(a, q1, .5), e(b, q1, .5), e(b, q1, hh[1] - .1), e(a, q1, hh[0] - .1)], quer(m, k), LAUB); for (const [s, v, j] of [[a, -1, 0], [b, 1, 1]]) if (B.baenke.some(([o, r]) => r === k && Math.abs(o - m - v * (b - a)) < 2.6)) G.platte([e(s, q0[j], .05), e(s, q1, .05), e(s, q1, hh[j] - .1), e(s, q0[j] + .12, hh[j])], laengs(s, v), LAUB); }
        G.wand = [0, 0, 0, 0];
      }
    }
    eisen(); const ROST = farbe('#4b423b'); for (const s of B.rahmen) if (drin(P(s, 0, 0), X, Z)) { for (const k of [-1, 1]) stab(P(s, k * 2.85, h(s)), P(s, k * 2.85, h(s) + 4.2), quer(s), .14, .14, ROST); for (const y of [4.2, 3.85]) stab(P(s, -2.85, h(s) + y), P(s, 2.85, h(s) + y), AUF, .09, .09, ROST); }
    for (const [s, k] of B.baenke) { const p = P(s, k * 2.9, h(s) + .1); if (drin(p, X, Z)) { const o = B.ort(s); ding('bank', ...p, -Math.atan2(o.t[1], o.t[0]) + (k > 0 ? Math.PI / 2 : -Math.PI / 2)); } }
  }
  /** Begehbare Flächen neben den Wegen: Podest und Grasstreifen; nach dem Einlesen der Wege */
  function decks(T, X, Z) {
    for (const B of hier(X, Z)) if (B.q) for (const L of B.bogen) for (const [a, b] of stuecke(B, X, Z, 8, Math.max(0, L.p[0] - 2), Math.min(B.lang, L.p[5] + 2))) { const p = B.P(a, 0, B.h(a)), c = B.P(b, 0, B.h(b)); T.decks.push([p[0], p[2], p[1], c[0], c[2], c[1], 4.6, 1, 4.5, false]); }
    const { x0, x1, z0, z1, h } = PODEST; if (x0 >= X && x0 < X + K && z0 >= Z && z0 < Z + K) T.decks.push([(x0 + x1) / 2, z0, h, (x0 + x1) / 2, z1, h, (x1 - x0) / 2, .6, (x1 - x0) / 2 - .1, false]);
  }
  /** Hecken und Stahlrahmen sind fest, ebenso die Fachwerke */
  const blockt = (x, z, y) => { const B = finden(x, z); if (!B) return false; const [s, q] = B.lage(x, z); if (Math.abs(y - B.h(s)) > 1.6) return false; if (!im(B, s)) return Math.abs(q) > B.gelQ - .12 && s > 0 && s < B.lang; return Math.abs(q) > 2.95 && s > 1.5 && s < B.lang - 4 || B.rahmen.some(r => Math.abs(r - s) < .25 && Math.abs(Math.abs(q) - 2.85) < .3); };
  return { BAU, eigen, ebnen, striche, putzen, finden, bauen, decks, blockt };
})();
