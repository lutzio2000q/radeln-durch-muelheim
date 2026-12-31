'use strict';
// Ruhrbrücken nach Fotos und Luftbild. Fahrbahnen und Wege kommen aus der Karte (welt.js); hier entstehen Träger, Pfeiler, Kappen, Geländer und die Flächen zwischen den Fahrbahnen.
const Bruecken = (() => {
  // achse: Mittellinie; nord, sued: Abstand der Brückenränder davon, längs z gemessen; kante: Rand, wo die Brücke breiter wird; steg: äußere Kante des Trägers dort
  // pfeiler: [x am Südrand, Schräge (x je m nach Süden), Tiefe des Trägers darüber, Länge der Voute]; säulen: einzelne Säulen unter der Verbreiterung
  const BAU = [{
    n: 'Konrad-Adenauer-Brücke', ton: '#3f86cc', von: -3749.6, bis: -3316.8, nord: 18.1, sued: 15.6, dick: 1.35,
    achse: [[-3754.1, 56.9], [-3742, 56.2], [-3729.8, 55.5], [-3715, 55.8], [-3700.2, 56.1], [-3670.9, 59.1], [-3640.8, 63.5], [-3450.9, 97.4], [-3317.5, 121.9], [-3300, 125.1]],
    kante: [[-3420, 84.9], [-3400, 84.8], [-3376.4, 82.2], [-3369.1, 95.9], [-3342.7, 99.9], [-3316.8, 101.9]], steg: [[-3420, 87.9], [-3369.1, 98.6], [-3316.8, 104.6]],
    pfeiler: [[-3719, 0, 1.75, 9], [-3688, 0, 1.75, 9], [-3657, 0, 1.75, 9], [-3626, 0, 1.75, 9], [-3595, 0, 1.75, 9], [-3564, 0, 1.75, 9], [-3533, 0, 1.75, 9], [-3502, .15, 1.75, 9], [-3471, .35, 1.9, 11], [-3423, .57, 2.75, 26], [-3359, .57, 2.3, 24], [-3338, .3, 1.6, 7]],
    saeulen: [[-3396, 87.2], [-3380.5, 86.4], [-3374.6, 94.6]], lampen: [-3433.3, 29.48], blau: [-3316.8, -3284, 100, 116]
  }];
  const KAPPE = .22, RADIUS = .75, auf = (L, x) => { let i = 1; while (i < L.length - 1 && x > L[i][0]) i++; const [a, b] = L[i - 1], [c, d] = L[i]; return b + (d - b) * Math.min(1, Math.max(0, (x - a) / (c - a))); };
  const mitte = (B, x) => auf(B.achse, x), nord = (B, x) => x > B.kante[0][0] ? auf(B.kante, x) : mitte(B, x) - B.nord, sued = (B, x) => mitte(B, x) + B.sued, traeger = (B, x) => x > B.steg[0][0] ? auf(B.steg, x) : mitte(B, x) - B.nord + 3;
  /** Liegt diese Stelle eines Brückenwegs auf einer nachgebauten Brücke? */
  const eigen = (x, z) => lange(x, z) || BAU.some(B => x > B.von - .5 && x < B.bis && z > nord(B, x) - 1 && z < sued(B, x) + 1);
  /** Betonwand der Mittellinie: steht in der Karte am Boden, gehört aber auf die Brücke */
  const oben = (x, z) => BAU.some(B => x > B.von - 4 && x < B.bis + 2 && Math.abs(z - mitte(B, x)) < 2);
  const ton = (x, z) => { for (const B of BAU) if (x > B.blau[0] && x < B.blau[1] && z > B.blau[2] && z < B.blau[3]) return farbe(B.ton); return STAHL; };
  /** Träger über den Pfeilern dicker (Voute) */
  const tief = (B, x, z) => { let t = B.dick; for (const [px, s, d, l] of B.pfeiler) { const f = 1 - Math.abs(x - px - s * (z - sued(B, px))) / l; if (f > 0) t = Math.max(t, B.dick + (d - B.dick) * f * f * (3 - 2 * f)); } return t; };

  /** Querschnitt bei x: Ränder und Höhen der vier Wege (Weg Nord, Fahrbahn Nord, Fahrbahn Süd, Weg Süd) */
  function wege(T, B, x) {
    const m = mitte(B, x), n = nord(B, x), s = sued(B, x), W = [null, null, null, null]; for (const w of T.wege) if (w.h && w.bruecke) for (let i = 1; i < w.p.length; i++) {
      const [ax, az] = w.p[i - 1], [bx, bz] = w.p[i]; if (Math.abs(bx - ax) < .01 || (x - ax) * (x - bx) > .001) continue; const f = (x - ax) / (bx - ax), z = az + (bz - az) * f, h = w.h[i - 1] + (w.h[i] - w.h[i - 1]) * f, b = (w.b / 2 + (w.gl || w.gr ? 1.7 : .35)) * Math.hypot(bx - ax, bz - az) / Math.abs(bx - ax);
      if (z < n - .5 || z > s + .5) continue; const nr = w.k <= ZUFAHRT ? z < m ? 1 : 2 : z < m ? 0 : 3; if (!W[nr] || W[nr][1] - W[nr][0] < 2 * b) W[nr] = [z - b, z + b, h]; break; }
    return W.every(Boolean) ? { x, m, n, s, W } : null;
  }
  /** Wege enden rechtwinklig, der Schnitt liegt schräg dazu: die schmalste Stelle ringsum nehmen, damit an einer Verengung kein Loch bleibt */
  function quer(T, B, x) { const q = wege(T, B, x); if (q) for (const v of [-1.5, 1.5]) { const o = wege(T, B, x + v); if (o) o.W.forEach((w, i) => { const d = q.m - o.m, a = q.W[i]; if (w[1] - w[0] < a[1] - a[0] - .4) q.W[i] = [Math.max(a[0], w[0] + d), Math.min(a[1], w[1] + d), a[2]]; }); } return q; }
  const schnitte = (T, B, X) => { const a = Math.max(B.von, X), e = Math.min(B.bis, X + K); if (e - a < 1) return []; const l = new Set([a + .02, e - .02]); for (const L of [B.kante, B.steg, B.achse]) for (const [x] of L) if (x > a + 1.5 && x < e - 1.5) l.add(x); for (const w of T.wege) if (w.h && w.bruecke) w.p.forEach(([x, z], i) => { if (x < a + .5 || x > e - .5 || z < nord(B, x) || z > sued(B, x)) return; if (i && i < w.p.length - 1) l.add(x); else { l.add(x - .06); l.add(x + .06); } }); /* auch an jedem Knick und jeder Breitenänderung */ const fest = [...l].sort((p, q) => p - q), o = []; for (let i = 1; i < fest.length; i++) { const n = Math.ceil((fest[i] - fest[i - 1]) / 7); for (let k = i > 1 ? 1 : 0; k <= n; k++) o.push(fest[i - 1] + (fest[i] - fest[i - 1]) * k / n); } let vor = null; return o.map(x => { const q = quer(T, B, x) || vor && { ...vor, x, m: mitte(B, x), n: nord(B, x), s: sued(B, x) }; if (q) vor = q; return q; }).filter(Boolean); };
  const hier = (X, Z) => BAU.filter(B => { const x = Math.min(Math.max((B.von + B.bis) / 2, X), X + K), z = mitte(B, x); return B.von < X + K && B.bis > X && z >= Z && z < Z + K; });
  /** Flächen zwischen den Wegen und am Rand: [z0, h0, z1, h1] */
  const luecken = q => { const [a, b, c, d] = q.W; return [[q.n, a[2], a[0], a[2]], [a[1], a[2], b[0], b[2]], [b[1], b[2], c[0], c[2]], [c[1], c[2], d[0], d[2]], [d[1], d[2], q.s, d[2]]]; };

  // Lange Brücken quer durchs Gelände, beschrieben entlang ihrer Mittellinie, von West nach Ost.
  // punkte: [x, z, Abstand der beiden Fahrbahnmitten, Höhe links, Höhe rechts, Breite rechts] aus der Karte (werkzeuge/pruefen/bruecken/tab.py); links: Breite der linken Fahrbahn; rand: Kappe außen
  // feld: Stützweiten nach der Bauwerksbeschreibung, ab: Stelle des ersten Widerlagers; kasten: halbe Breite und Höhe des Hohlkastens; kopf, zu: Pfeiler oben quer und längs, Zunahme je Meter nach unten
  // rueck: Pfeiler, die in der Karte auf einem Weg stünden, um so viele Meter versetzt; umweg: Wegpunkt [x, z], der stattdessen außen herumführt
  const LANG = [{
    n: 'Ruhrtalbrücke', links: 10.4, rand: 1.6, ab: 3, feld: [66.6, 86.4, 90, 90, 90, 90, 108, 108, 108, 108, 126, 108, 108, 90, 90, 90, 90, 86.4], kasten: [3.75, 4.5], kopf: [6.6, 3.3], zu: [.031, .026], rueck: { 0: -3, 1: -7, 2: 6.5 }, umweg: [[-2230.5, 6365.4, [-2229.1, 6363.4], [-2230, 6368.6], [-2234.8, 6373.4]]], stahl: '#5b6762', gel: '#b4c0c2',
    punkte: [[-2411.2, 6549.5, 14.16, 90.6, 90.3, 13.5], [-2403.66, 6541.3, 13.79, 90.7, 90.3, 13.5], [-2370.61, 6505.08, 14.97, 91, 90.66, 13.5], [-2347.13, 6480.42, 16.25, 91.3, 90.86, 11.9], [-2314.62, 6445.78, 15.92, 91.6, 91.2, 11.9], [-2281.67, 6411.75, 15.53, 92, 91.54, 11.9], [-2273.3, 6403.35, 15.35, 92, 91.6, 11.9], [-2239.61, 6369.96, 15.05, 92.4, 91.9, 11.9], [-2214.01, 6345.3, 14.97, 92.6, 92.2, 11.9], [-2179.32, 6312.92, 14.58, 93, 92.46, 11.9], [-2144.22, 6281.18, 14.26, 93.3, 92.8, 11.9], [-2116.43, 6256.9, 14.12, 93.6, 93.1, 11.9], [-2107.24, 6248.85, 14.06, 93.7, 93.1, 11.9], [-2069.7, 6217.15, 13.85, 94, 93.5, 11.9], [-2031.55, 6186.1, 13.59, 94.4, 93.8, 11.9], [-2002.66, 6163.38, 13.46, 94.7, 94.09, 11.9], [-1992.9, 6155.65, 13.32, 94.7, 94.1, 11.9], [-1953.8, 6125.95, 13.2, 95.1, 94.5, 11.9], [-1914.12, 6096.86, 13.08, 95.5, 94.8, 11.9], [-1894.13, 6082.71, 13.02, 95.6, 95, 11.9], [-1873.95, 6068.48, 12.96, 95.8, 95.1, 11.9], [-1833.38, 6040.8, 12.84, 96.2, 95.5, 11.9], [-1792.32, 6013.86, 12.78, 96.5, 95.8, 11.9], [-1750.7, 5987.51, 12.62, 96.9, 96.1, 11.9], [-1722.04, 5970.04, 12.51, 97.1, 96.4, 11.9], [-1712.44, 5964.19, 12.59, 97.2, 96.4, 11.9], [-1683.4, 5947.08, 12.52, 97.4, 96.7, 11.9], [-1673.73, 5941.4, 12.52, 97.5, 96.7, 11.9], [-1644.41, 5924.75, 12.54, 97.8, 97, 11.9], [-1634.71, 5919.25, 12.54, 97.8, 97, 11.9], [-1615, 5908.4, 12.53, 98, 97.2, 11.9], [-1595.35, 5897.65, 12.57, 98.2, 97.3, 11.9], [-1565.49, 5881.94, 12.52, 98.4, 97.6, 11.9], [-1555.64, 5876.72, 12.61, 98.5, 97.6, 11.9], [-1525.54, 5861.42, 12.61, 98.7, 97.9, 11.9], [-1515.53, 5856.34, 12.57, 98.8, 97.9, 11.9], [-1485.21, 5841.58, 12.66, 99.1, 98.2, 11.9], [-1475.21, 5836.71, 12.62, 99.1, 98.3, 11.9], [-1465.04, 5831.92, 12.63, 99.2, 98.3, 11.9], [-1434.58, 5817.6, 12.73, 99.5, 98.6, 11.9], [-1424.34, 5813.01, 12.69, 99.5, 98.6, 11.9], [-1393.56, 5799.18, 12.8, 99.8, 98.9, 11.9], [-1352.39, 5781.37, 12.89, 100.1, 99.2, 11.9], [-1321.12, 5768.5, 12.99, 100.4, 99.41, 11.9], [-1310.81, 5764.25, 13, 100.4, 99.5, 11.9], [-1265.23, 5746.22, 13.24, 100.8, 99.8, 11.9], [-1230.67, 5733.29, 13.43, 101.1, 100, 11.9], [-1219.16, 5729.03, 13.43, 101.1, 100.1, 11.9], [-1172.92, 5712.57, 13.66, 101.5, 100.5, 11.9], [-1161.34, 5708.68, 13.66, 101.6, 100.5, 11.9], [-1126.35, 5696.95, 13.79, 101.9, 100.8, 11.9], [-1114.71, 5693.22, 13.88, 101.9, 100.9, 11.9], [-1079.49, 5682.06, 13.98, 102.2, 101.1, 11.9], [-1032.47, 5668.05, 14.29, 102.6, 101.5, 11.9], [-1020.76, 5664.72, 14.38, 102.7, 101.5, 11.9], [-985.23, 5654.83, 14.6, 102.9, 101.8, 11.9], [-937.74, 5641.8, 13.9, 103.3, 102.09, 11.9], [-901.89, 5632.75, 13.46, 103.5, 102.4, 11.9], [-890.22, 5629.4, 13.29, 103.6, 102.5, 11.9]]
  }];
  for (const L of LANG) {
    L.s = [0]; const p = L.punkte; for (let i = 1; i < p.length; i++) L.s.push(L.s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); L.lang = L.s[p.length - 1];
    L.t = p.map((_, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
    L.pf = []; let s = L.ab; for (const f of L.feld) L.pf.push(s += f); L.pf = L.pf.map((s, i) => s + (L.rueck[i] || 0)); L.um = [0, 1].flatMap(k => [Math.min(...p.map(q => q[k])) - 25, Math.max(...p.map(q => q[k])) + 25]);
  }
  /** Querschnitt an der Stelle s: Ort der Mitte, Richtung, Höhen, Ränder; P(q, y) ist der Punkt q Meter rechts der Mitte */
  function schnitt(L, s) {
    let i = 1; while (i < L.s.length - 1 && s > L.s[i]) i++; const f = (s - L.s[i - 1]) / (L.s[i] - L.s[i - 1]), g = Math.min(1, Math.max(0, f)), a = L.punkte[i - 1], b = L.punkte[i], von = k => a[k] + (b[k] - a[k]) * g, tx = L.t[i - 1][0] + (L.t[i][0] - L.t[i - 1][0]) * g, tz = L.t[i - 1][1] + (L.t[i][1] - L.t[i - 1][1]) * g, l = Math.hypot(tx, tz), t = [tx / l, tz / l], x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f, d = von(2) / 2;
    const o = { s, x, z, t, q: [-t[1], t[0]], hl: von(3), hr: von(4), wl: -d - L.links / 2, il: L.links / 2 - d, ir: d - von(5) / 2, wr: d + von(5) / 2 }; o.l = o.wl - L.rand; o.r = o.wr + L.rand; o.P = (q, y) => [x + o.q[0] * q, y, z + o.q[1] * q]; return o;
  }
  /** Stelle und Abstand rechts der Mittellinie, null weitab */
  function laengs(L, x, z) {
    if (x < L.um[0] || x > L.um[1] || z < L.um[2] || z > L.um[3]) return null; let n = null;
    for (let i = 1; i < L.s.length; i++) { const [ax, az] = L.punkte[i - 1], l = L.s[i] - L.s[i - 1], ux = (L.punkte[i][0] - ax) / l, uz = (L.punkte[i][1] - az) / l, f = Math.min(l, Math.max(0, (x - ax) * ux + (z - az) * uz)), d = Math.hypot(x - ax - ux * f, z - az - uz * f); if (!n || d < n[2]) n = [L.s[i - 1] + f, (z - az) * ux - (x - ax) * uz, d]; }
    return n[2] < Math.abs(n[1]) + .5 ? n : null;
  }
  const lange = (x, z) => LANG.some(L => { const p = laengs(L, x, z); if (!p) return false; const o = schnitt(L, p[0]); return p[1] > o.l - 1 && p[1] < o.r + 1; });
  /** Abschnitte von rund 9 m, die in dieser Kachel liegen */
  function stuecke(L, X, Z) { const n = Math.round(L.lang / (FERN ? 18 : 9)), o = []; if (L.um[1] < X || L.um[0] > X + K || L.um[3] < Z || L.um[2] > Z + K) return o; for (let i = 0; i < n; i++) { const m = schnitt(L, L.lang * (i + .5) / n); if (m.x >= X && m.x < X + K && m.z >= Z && m.z < Z + K) o.push([schnitt(L, L.lang * i / n), schnitt(L, L.lang * (i + 1) / n)]); } return o; }

  function langBauen(T, N, G, X, Z, { gitter, sperren }) {
    for (const L of LANG) {
      const BET = hell('#fff', 1.1), WAND = hell('#fff', .9), ST = farbe(L.stahl), TIEF = farbe(L.stahl).multiplyScalar(.72), GEL = farbe(L.gel), [kb, kh] = L.kasten, beton = () => { N.art = [E.beton, 5, 0, .4]; }, stahl = () => { N.art = [E.beton, 7, -1, 0]; N.quer = [0, 1, 0]; }, unten = o => (o.hl + o.hr) / 2 - kh;
      for (const [a, b] of stuecke(L, X, Z)) {
        const t = [b.t[0], 0, b.t[1]], re = [b.q[0], 0, b.q[1]], li = [-b.q[0], 0, -b.q[1]], AUF = [0, 1, 0], AB = [0, -1, 0], feld = (f, hin, ton) => { const [q0, y0, q1, y1] = f(a), [p0, g0, p1, g1] = f(b); N.platte([a.P(q0, y0), b.P(p0, g0), b.P(p1, g1), a.P(q1, y1)], hin, ton); };
        beton(); N.quer = [t[0], t[2], 0]; feld(o => [o.l, o.hl + .2, o.wl - .06, o.hl + .2], AUF, BET); feld(o => [o.wr + .06, o.hr + .2, o.r, o.hr + .2], AUF, BET); feld(o => [o.wl - .06, o.hl + .2, o.wl - .06, o.hl + .05], re, BET); feld(o => [o.wr + .06, o.hr + .2, o.wr + .06, o.hr + .05], li, BET); feld(o => [o.il - .3, o.hl + .06, o.ir + .3, o.hr + .06], AUF, WAND);
        stahl(); feld(o => [o.l, o.hl + .2, o.l, o.hl - .5], li, ST); feld(o => [o.r, o.hr + .2, o.r, o.hr - .5], re, ST);
        feld(o => [o.l, o.hl - .5, -kb, o.hl - .6], AB, TIEF); feld(o => [kb, o.hr - .6, o.r, o.hr - .5], AB, TIEF); feld(o => [-kb, o.hl - .6, -kb, unten(o)], li, ST); feld(o => [kb, o.hr - .6, kb, unten(o)], re, ST); feld(o => [-kb, unten(o), kb, unten(o)], AB, TIEF);
        if (!FERN) for (const f of [.25, .75]) { const o = schnitt(L, a.s + (b.s - a.s) * f); for (const [r, k, h] of [[o.l + .1, -kb, o.hl], [o.r - .1, kb, o.hr]]) for (const w of [1, -1]) N.platte([o.P(r, h - .48), o.P(k, h - .55), o.P(k, h - 2), o.P(r, h - .85)], [t[0] * w, 0, t[2] * w], TIEF); } // Querträger unter den Auskragungen
        for (const [q, h] of [['l', 'hl'], ['r', 'hr']]) { const v = q === 'l' ? .12 : -.12, P = a.P(a[q] + v, a[h] + .2), R = b.P(b[q] + v, b[h] + .2), e = (o, i, y) => o.P(o[q] + v + i * .06, o[h] + .2 + y); gitter(P, R, 0, 1.05, a.s, b.s, 1, GEL); G.art = [E.beton, 7, -1, 0]; for (const w of [1, -1]) G.platte([e(a, w, 1.03), e(b, w, 1.03), e(b, w, 1.12), e(a, w, 1.12)], w > 0 ? re : li, GEL); G.platte([e(a, -1, 1.12), e(b, -1, 1.12), e(b, 1, 1.12), e(a, 1, 1.12)], AUF, GEL); }
        // Widerlager: Stirnwand unter dem Ende, dahinter Flügelmauern im Hang
        for (const [o, w] of [[a, 1], [b, -1]]) if (o.s === (w > 0 ? 0 : L.lang)) {
          beton(); N.quer = [0, 1, 0]; const n = 8, m = schnitt(L, o.s - w * 9), grund = (o, q) => { const [x, , z] = o.P(q, 0); return Math.min(H(x, z), H(x + o.t[0] * w * 2, z + o.t[1] * w * 2)) - 1; }; for (let i = 0; i < n; i++) { const q0 = o.l + (o.r - o.l) * i / n, q1 = o.l + (o.r - o.l) * (i + 1) / n, y = q => (q < 0 ? o.hl : o.hr) - .45; N.platte([o.P(q0, grund(o, q0)), o.P(q1, grund(o, q1)), o.P(q1, y((q0 + q1) / 2)), o.P(q0, y((q0 + q1) / 2))], [o.t[0] * w, 0, o.t[1] * w], WAND); }
          for (const [q, h, hin] of [['l', 'hl', li], ['r', 'hr', re]]) { N.platte([o.P(o[q], grund(o, o[q])), m.P(m[q], grund(m, m[q])), m.P(m[q], m[h] + .1), o.P(o[q], o[h] + .2)], hin, WAND); }
        }
      }
      // Pfeiler: ein rechteckiger Schaft quer unter dem Kasten, nach unten breiter, oben Lager und Auflagerplatte
      for (const s of L.pf) {
        const o = schnitt(L, s); if (o.x < X || o.x >= X + K || o.z < Z || o.z >= Z + K) continue; const oben = unten(o), kopf = oben - .5, g = Math.min(...[-4, 0, 4].flatMap(q => [-2, 2].map(e => H(o.x + o.q[0] * q + o.t[0] * e, o.z + o.q[1] * q + o.t[1] * e)))), fuss = g - 1.5, E4 = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
        const klotz = (q0, q, e, y0, y1, zu, f) => { const p = (i, y, k) => { const [u, v] = E4[i % 4], w = o.P(q0 + u * (q + zu[0] * k), y); return [w[0] + o.t[0] * v * (e + zu[1] * k), y, w[2] + o.t[1] * v * (e + zu[1] * k)]; }, k = y1 - y0; for (let i = 0; i < 4; i++) { const hin = i % 2 ? [o.q[0] * (i === 1 ? 1 : -1), 0, o.q[1] * (i === 1 ? 1 : -1)] : [o.t[0] * (i ? 1 : -1), 0, o.t[1] * (i ? 1 : -1)]; const b = i % 2 ? e : q; N.platte([p(i, y0, k), p(i + 1, y0, k), p(i + 1, y1, 0), p(i, y1, 0)], hin, f, [[-b, y0], [b, y0], [b, y1], [-b, y1]].map(v => [v[0] * .22, v[1] * .16])); /* Schalung grob, sonst sieht der Beton gemauert aus */ } N.platte([0, 1, 2, 3].map(i => p(i, y1, 0)), [0, 1, 0], f); };
        beton(); N.quer = [0, 1, 0]; klotz(0, L.kopf[0] / 2, L.kopf[1] / 2, fuss, kopf, [L.zu[0] / 2, L.zu[1] / 2], BET); stahl(); for (const q of [-2.3, 2.3]) klotz(q, .55, .55, kopf, oben - .12, [0, 0], TIEF); klotz(0, kb + .15, 1.9, oben - .14, oben + .02, [0, 0], ST);
        const tief = (kopf - g) / 2, q1 = L.kopf[0] / 2 + L.zu[0] * tief, e1 = L.kopf[1] / 2 + L.zu[1] * tief; for (let q = -q1; q <= q1 + .01; q += q1 / 5) for (let e = -e1; e <= e1 + .01; e += e1 / 3) sperren(o.x + o.q[0] * q + o.t[0] * e, o.z + o.q[1] * q + o.t[1] * e, .5); (T.stuetzen ||= []).push([o.x, o.z, g, kopf, q1, e1, o.t[0], o.t[1]]);
      }
    }
  }

  /** N: Netz der Brücken, G: Netz der kleinen Teile; hilf: gitter, ding, sperren, belegt aus welt.js */
  function bauen(T, N, G, X, Z, { gitter, ding, sperren, belegt }) {
    langBauen(T, N, G, X, Z, { gitter, sperren });
    for (const B of hier(X, Z)) {
      const Q = schnitte(T, B, X), blau = farbe(B.ton), BET = hell('#fff', 1.12), DUNKEL = hell('#fff', .62), WAND = hell('#fff', .86); if (Q.length < 2) continue; N.quer = [0, 1, 0]; const beton = () => { N.art = [E.beton, 5, 0, .4]; };
      const hoehe = q => { const [, b, c] = q.W, f = Math.min(1, Math.max(0, (q.m - b[1]) / (c[0] - b[1] || 1))); return b[2] + (c[2] - b[2]) * f; };
      // Umriss von unten, von Nord nach Süd: Kappe, Kragplatte, Steg, Boden des Kastens, Spalt, zweiter Kasten
      const umriss = q => { const hn = q.W[0][2], hs = q.W[3][2], hm = hoehe(q), kn = traeger(B, q.x), ks = q.s - 3, hk = (z, h) => h - tief(B, q.x, z); return [[q.n + .3, hn + .05], [q.n + .3, hn + KAPPE], [q.n, hn + KAPPE], [q.n, hn - .4], [kn, hn - .85], [kn + .45, hk(kn, hn)], [q.m - 2.45, hk(q.m - 2, hm)], [q.m - 2, hm - .85], [q.m + 2, hm - .85], [q.m + 2.45, hk(q.m + 2, hm)], [ks - .45, hk(ks, hs)], [ks, hs - .85], [q.s, hs - .4], [q.s, hs + KAPPE], [q.s - .3, hs + KAPPE], [q.s - .3, hs + .05]]; };
      const HIN = [[0, 0, 1], [0, 1, 0], [0, 0, -1], [0, -1, 0], [0, 0, -1], [0, -1, 0], [0, 0, 1], [0, -1, 0], [0, 0, -1], [0, -1, 0], [0, 0, 1], [0, -1, 0], [0, 0, 1], [0, 1, 0], [0, 0, -1]], TONE = [BET, BET, BET, DUNKEL, WAND, DUNKEL, DUNKEL, DUNKEL, DUNKEL, DUNKEL, WAND, DUNKEL, BET, BET, BET];
      let vor = null, vu = null, lang = 0; for (const q of Q) {
        const u = umriss(q); if (vor) {
          const a = vor, dx = q.x - a.x, La = luecken(a), Lq = luecken(q), s0 = lang, s1 = lang += dx; beton(); N.art[3] = .4; for (let i = 0; i < HIN.length; i++) N.platte([[a.x, vu[i][1], vu[i][0]], [q.x, u[i][1], u[i][0]], [q.x, u[i + 1][1], u[i + 1][0]], [a.x, vu[i + 1][1], vu[i + 1][0]]], HIN[i], TONE[i]);
          for (let i = 0; i < 5; i++) { const [z0, h0, z1, h1] = La[i], [y0, g0, y1, g1] = Lq[i]; if (z1 - z0 < .02 && y1 - y0 < .02) continue; N.art = i % 4 ? [E.asphalt, 5, 0, .3] : [E.gehweg, 5, 0, .3]; N.platte([[a.x, h0 + .065, z0 - .12], [q.x, g0 + .065, y0 - .12], [q.x, g1 + .065, y1 + .12], [a.x, h1 + .065, z1 + .12]], [0, 1, 0], WEISS); }
          // Betonwand in der Mitte: unten breit, oben schmal
          { const ha = hoehe(a), hq = hoehe(q); beton(); for (const [r, y0, y1] of [[.36, 0, .46], [.17, .46, 1.02]]) { for (const t of [1, -1]) N.platte([[a.x, ha + y0, a.m + r * t], [q.x, hq + y0, q.m + r * t], [q.x, hq + y1, q.m + r * .92 * t], [a.x, ha + y1, a.m + r * .92 * t]], [0, 0, t], BET); N.platte([[a.x, ha + y1, a.m - r * .92], [q.x, hq + y1, q.m - r * .92], [q.x, hq + y1, q.m + r * .92], [a.x, ha + y1, a.m + r * .92]], [0, 1, 0], BET); } }
          for (const [za, zq, h, g] of [[a.n + .15, q.n + .15, a.W[0][2], q.W[0][2]], [a.s - .15, q.s - .15, a.W[3][2], q.W[3][2]]]) gelaender([a.x, h + KAPPE, za], [q.x, g + KAPPE, zq], s0, s1);
        } vor = q; vu = u;
      }
      function gelaender(P, R, s0, s1) { gitter(P, R, 0, .98, s0, s1, 1, blau); const dx = R[0] - P[0], dz = R[2] - P[2], l = Math.hypot(dx, dz) || 1, nx = -dz / l * .06, nz = dx / l * .06, e = (p, t, y) => [p[0] + nx * t, p[1] + y, p[2] + nz * t]; G.art = [E.beton, 7, -1, 0]; for (const t of [1, -1]) G.platte([e(P, t, .97), e(R, t, .97), e(R, t, 1.05), e(P, t, 1.05)], [nx * t, 0, nz * t], blau); G.platte([e(P, -1, 1.05), e(R, -1, 1.05), e(R, 1, 1.05), e(P, 1, 1.05)], [0, 1, 0], blau); }
      // Säulen: rund, im Wasser mit Kragen
      const rohr = (x, z, r, y0, y1, f) => { beton(); N.quer = [0, 1, 0]; const n = 14, l = []; for (let i = 0; i <= n; i++) { const w = i / n * 6.2832, c = Math.cos(w), s = Math.sin(w); l.push([N.ecke(x + c * r, y0, z + s * r, c, 0, s, f, w * r, y0), N.ecke(x + c * r, y1, z + s * r, c, 0, s, f, w * r, y1)]); } for (let i = 1; i <= n; i++) N.i.push(l[i - 1][0], l[i - 1][1], l[i][0], l[i][0], l[i - 1][1], l[i][1]); };
      const saeule = (x, z, y) => { for (const v of [0, 1.6, -1.6, 3.2, -3.2]) { if (belegt(x + v, z)) continue; const b = H(x + v, z); rohr(x + v, z, RADIUS, b - 2, y(x + v) + .1, BET); if (belegt(x + v, z, 2)) { const p = [], r = RADIUS + .32; rohr(x + v, z, r, b - 2, b + .42, WAND); for (let i = 0; i < 14; i++) p.push([x + v + Math.cos(i * .4488) * r, b + .42, z + Math.sin(i * .4488) * r]); N.platte(p, [0, 1, 0], WAND); } sperren(x + v, z, RADIUS + .1); (T.stuetzen ||= []).push([x + v, z, b, y(x + v), RADIUS]); return; } };
      const bei = x => { let i = 1; while (i < Q.length - 1 && x > Q[i].x) i++; const a = Q[i - 1], b = Q[i], f = Math.min(1, Math.max(0, (x - a.x) / (b.x - a.x))); return nr => a.W[nr][2] + (b.W[nr][2] - a.W[nr][2]) * f; }, da = x => x > Q[0].x && x < Q[Q.length - 1].x;
      for (const [px, s] of B.pfeiler) for (const [nr, lage] of [[0, x => traeger(B, x) + 1.7], [1, x => mitte(B, x) - 3.9], [2, x => mitte(B, x) + 3.9], [3, x => sued(B, x) - 4.7]]) { let x = px, z = lage(px); for (let i = 0; i < 3; i++) { x = px + s * (z - sued(B, px)); z = lage(x); } if (da(x)) saeule(x, z, v => bei(v)(nr) - tief(B, v, z)); }
      for (const [x, z] of B.saeulen) if (da(x)) saeule(x, z, v => bei(v)(0) - .4 - .45 * Math.min(1, Math.max(0, (z - nord(B, v)) / (traeger(B, v) - nord(B, v)))));
      // Widerlager an den Enden
      for (const [q, t] of [[Q[0], 1], [Q[Q.length - 1], -1]]) if (Math.abs(q.x - (t > 0 ? B.von : B.bis)) < .5) { const u = umriss(q), n = 9; beton(); for (let i = 0; i < n; i++) { const z0 = q.n + (q.s - q.n) * i / n, z1 = q.n + (q.s - q.n) * (i + 1) / n, y = z => hoehe(q) - .3; N.platte([[q.x, Math.min(H(q.x, z0), H(q.x + t * 2, z0)) - .6, z0], [q.x, Math.min(H(q.x, z1), H(q.x + t * 2, z1)) - .6, z1], [q.x, y(z1), z1], [q.x, y(z0), z0]], [t, 0, 0], WAND); } if (t < 0) { const [a, b] = q.W; let s = 0; for (const [z0, z1, h] of [[q.n + .15, a[0] - .1, a[2]], [a[1] + .1, b[0] - .1, (a[2] + b[2]) / 2]]) if (z1 - z0 > .5) { gelaender([q.x, h + .1, z0], [q.x, h + .1, z1], s, s + z1 - z0); s += z1 - z0; } } }
      // Lampen in der Mitte mit zwei Armen
      for (let x = B.lampen[0] - Math.floor((B.lampen[0] - Q[0].x) / B.lampen[1]) * B.lampen[1]; x < Q[Q.length - 1].x - 2; x += B.lampen[1]) if (x > Q[0].x + 2) { const h = (bei(x)(1) + bei(x)(2)) / 2 + 1, w = Math.atan2(auf(B.achse, x + 1) - auf(B.achse, x - 1), 2); for (const t of [0, Math.PI]) ding('laterne', x, h, mitte(B, x), -w + Math.PI / 2 + t); }
    }
  }
  /** Flächen zwischen den Fahrbahnen zum Befahren; nach dem Einlesen der Wege */
  function decks(T, X, Z) { for (const L of LANG) for (const [a, b] of stuecke(L, X, Z)) for (const [u, v, h, g] of [['l', 'wl', 'hl', 'hl'], ['il', 'ir', 'hl', 'hr'], ['wr', 'r', 'hr', 'hr']]) { const m = o => o.P((o[u] + o[v]) / 2, (o[h] + o[g]) / 2), A = m(a), C = m(b), w = Math.abs(a[v] - a[u]) / 2; T.decks.push([A[0], A[2], A[1], C[0], C[2], C[1], w + .1, L.kasten[1], w, false]); } for (const B of hier(X, Z)) { const Q = schnitte(T, B, X); for (let i = 1; i < Q.length; i++) { const a = Q[i - 1], q = Q[i], La = luecken(a), Lq = luecken(q); for (let k = 0; k < 5; k++) { const A = La[k], C = Lq[k], b = Math.max(A[2] - A[0], C[2] - C[0]) / 2; if (b > .05) T.decks.push([a.x, (A[0] + A[2]) / 2, (A[1] + A[3]) / 2, q.x, (C[0] + C[2]) / 2, (C[1] + C[3]) / 2, b + .1, B.dick, b, false]); } } } }
  /** Wege, die in der Karte mitten durch einen Pfeiler liefen, führen daran vorbei */
  const umleiten = wege => { for (const L of LANG) for (const [x, z, ...neu] of L.umweg) for (const w of wege) if (!w.h) for (let i = 1; i < w.p.length - 1; i++) if (Math.abs(w.p[i][0] - x) + Math.abs(w.p[i][1] - z) < .5) { const a = w.p[i - 1], um = Math.hypot(a[0] - neu[0][0], a[1] - neu[0][1]) > Math.hypot(a[0] - neu[neu.length - 1][0], a[1] - neu[neu.length - 1][1]); w.p.splice(i, 1, ...(um ? [...neu].reverse() : neu).map(q => [...q])); i += neu.length - 1; } };
  /** Pfeiler ringsum, gilt auch für das Kanu */
  const pfeiler = (x, z, y) => { const T = kachelBei(x, z); if (T && T.stuetzen) for (const [a, b, , oben, r = .5, e, tx, tz] of T.stuetzen) { const u = x - a, v = z - b; if (Math.abs(u) + Math.abs(v) > 15 || y > oben - 1.5) continue; if (e ? Math.abs(u * tx + v * tz) < e + .3 && Math.abs(v * tx - u * tz) < r + .3 : Math.hypot(u, v) < r + .3) return true; } return false; };
  /** Betonwand in der Mitte */
  const blockt = (x, z, y) => { if (pfeiler(x, z, y)) return true; for (const B of BAU) if (x > B.von && x < B.bis && Math.abs(z - mitte(B, x)) < .62 && y > H(x, z) + 2.5) return true; return false; };
  return { BAU, LANG, laengs, schnitt, eigen, oben, ton, bauen, decks, umleiten, pfeiler, blockt, mitte, nord, sued };
})();
