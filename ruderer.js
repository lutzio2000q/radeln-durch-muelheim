'use strict';
// Ruderer: Training der Rudervereine auf der Ruhr zwischen Kahlenberg und Hahnenfähre. Zweier, Vierer mit Steuermann, Einer und Achter legen an den Stegen unter der Mendener Straße ab,
// der Trainer folgt dem Achter im Motorboot. Die Uhr bestimmt den Ort, deshalb sehen alle in der Gruppe dieselben Boote. Im Winter kürzer, bei Nacht niemand.
const Ruderer = (() => {
  const PI = Math.PI, klemm = (v, a, b) => Math.min(b, Math.max(a, v)), weich = f => { f = klemm(f, 0, 1); return f * f * (3 - 2 * f); };
  // Strecke in den Maßen der Weißen Flotte (s flussaufwärts, q nach rechts): hinab am Ostufer, hinauf auf der anderen Seite, beides neben der Fahrrinne der Schiffe; unter der Mendener Brücke hinab durch die Öffnung am Ostufer, hinauf durch die große neben den Schiffen (die westliche ist gesperrt)
  const UNTEN = 1010, OBEN = 2740, AB = -13, AUF = 24, DURCH = -28.5, NEBEN = 13.5, BOGEN = (AUF - AB) / 2, MITTE = (AUF + AB) / 2, EIN = 2200, GANG = 3.7, LANGSAM = 1.3, ZUG = .12, SEITE = 4.2, SCHRAEG = 42, ABSTOSS = 13, RUNDEN = 3;
  const STEG = [{ a: [-2176, 2779.4], e: [-2167.1, 2801.1], b: 2.5, weg: [[-2161, 2795.6], [-2164, 2796.5], [-2167.3, 2797.7]] }, { a: [-2165.8, 2807.4], e: [-2156.4, 2830.4], b: 3.2, weg: [[-2154.4, 2818.6], [-2155, 2818.8], [-2159.5, 2820]] }], HAUS = [[-2140, 2800], [-2150, 2809]];
  // l Länge, b Breite, sitze: [Stelle im Boot, Haltung], stm Steuermann, st Steg, m Stelle am Steg ab dessen unterem Ende, ab: Reihenfolge beim Ablegen, takt Schläge je Sekunde
  const viele = (n, z0) => Array.from({ length: n }, (_, i) => [z0 + i * 1.36, i % 2 ? 'riemenL' : 'riemenR']);
  const BOOTE = [
    { n: 'Zweier', l: 10.2, b: .38, sitze: [[-1, 'skull'], [.4, 'skull']], st: 0, m: 2.6, ab: 0, takt: .37, rumpf: '#f2f1ea', farbe: '#c8302a' },
    { n: 'Vierer', l: 12.8, b: .5, sitze: viele(4, -2.75), stm: 3.35, st: 0, m: 15.2, ab: 1, takt: .35, rumpf: '#e9b91f', farbe: '#1f4fa8' },
    { n: 'Einer', l: 8.1, b: .3, sitze: [[-.2, 'skull']], st: 1, m: 22.2, ab: 2, takt: .36, rumpf: '#c8302a', farbe: '#eceae2' },
    { n: 'Achter', l: 17.4, b: .58, sitze: viele(8, -5.6), stm: 5.95, st: 1, m: 9, ab: 3, takt: .36, rumpf: '#f4f3ee', farbe: '#17774a' }];
  const ALLE = [0, 1, 2, 3], KLEIN = [0, 1, 2], WENIG = [0, 2];
  /** Beginn (Minuten seit Mitternacht) und Boote: Sommer und Winter (November bis Februar), jeweils werktags und Wochenende */
  const PLAN = [[[[570, WENIG], [975, ALLE], [1065, ALLE]], [[570, ALLE], [660, ALLE], [900, KLEIN]]], [[[600, WENIG], [885, KLEIN]], [[600, ALLE], [780, KLEIN]]]];
  const sommerzeit = tag => { const m = new Date(tag * 864e5).getUTCMonth(); return m > 1 && m < 10; };
  const heute = tag => PLAN[sommerzeit(tag) ? 0 : 1][(tag + 4) % 7 === 0 || (tag + 4) % 7 === 6 || Fahrplan.feiertag(tag) ? 1 : 0];

  // ---------- Wege und Zeiten
  let bahn = null; const LINIE = [EIN - UNTEN, PI * BOGEN, OBEN - UNTEN, PI * BOGEN, OBEN - EIN], KREIS = LINIE.reduce((a, b) => a + b);
  /** Punkt neben der Schiffsstrecke, Richtung flussaufwärts über 28 m gemittelt */
  function ort(s, q) { const [x, z] = Flotte.punkt(s), u = Flotte.punkt(s - 14), v = Flotte.punkt(s + 14), l = Math.hypot(v[0] - u[0], v[1] - u[1]), sx = (v[0] - u[0]) / l, sz = (v[1] - u[1]) / l; return [x - sz * q, z + sx * q, sx, sz]; }
  /** Spur flussabwärts: vor der Mendener Brücke weiter zum Ufer, zwischen den Stützen hindurch */
  const ab = s => AB + (DURCH - AB) * (s > 2273 ? weich((2352 - s) / 62) : weich((s - 2166) / 88));
  const auf = s => AUF + (NEBEN - AUF) * weich((s > 2275 ? 2352 - s : s - 2198) / 58);
  /** Stelle auf der Runde: [s, q] */
  function runde(u) { u = ((u % KREIS) + KREIS) % KREIS; let i = 0; while (u > LINIE[i]) u -= LINIE[i++]; if (i === 0) return [EIN - u, ab(EIN - u)]; if (i === 1) { const w = u / BOGEN; return [UNTEN - BOGEN * Math.sin(w), MITTE - BOGEN * Math.cos(w)]; } if (i === 2) return [UNTEN + u, auf(UNTEN + u)]; if (i === 3) { const w = u / BOGEN; return [OBEN + BOGEN * Math.sin(w), MITTE + BOGEN * Math.cos(w)]; } return [OBEN - u, ab(OBEN - u)]; }
  const k1 = LINIE[0], k2 = k1 + LINIE[1], k3 = k2 + LINIE[2], k4 = k3 + LINIE[3], rampe = d => Math.min(GANG, Math.sqrt(LANGSAM ** 2 + 2 * ZUG * Math.max(0, d)));
  const tempoRunde = u => { u = ((u % KREIS) + KREIS) % KREIS; return u < k1 ? Math.min(rampe(k1 - u), rampe(u + KREIS - k4)) : u < k2 ? LANGSAM : u < k3 ? Math.min(rampe(u - k2), rampe(k3 - u)) : u < k4 ? LANGSAM : rampe(u - k4); };
  /** Zeittabelle: nach wie vielen Sekunden welche Stelle erreicht ist */
  function tabelle(lang, tempo) { const n = Math.ceil(lang / 1.5), h = lang / n, t = new Float32Array(n + 1); for (let i = 0; i < n; i++) t[i + 1] = t[i] + h / Math.max(.18, tempo((i + .5) * h)); return { t, h, n, T: t[n], bei(z) { if (z <= 0) return 0; if (z >= t[n]) return lang; let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; if (t[m] > z) b = m; else a = m; } return (a + (z - t[a]) / (t[b] - t[a])) * h; } }; }
  function vorbereiten() {
    if (bahn) return bahn; const R = tabelle(KREIS, tempoRunde), B = BOOTE.map(b => {
      const S = STEG[b.st], dx = S.e[0] - S.a[0], dz = S.e[1] - S.a[1], l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, quer = S.b / 2 + b.b / 2 + .14, x = S.a[0] + ux * b.m - uz * quer, z = S.a[1] + uz * b.m + ux * quer; let s = 0, d = 1e9; for (let i = 2300; i < 2460; i += .5) { const [a, c] = Flotte.punkt(i), e = (a - x) ** 2 + (c - z) ** 2; if (e < d) { d = e; s = i; } } const P = ort(s, 0), q = (x - P[0]) * -P[3] + (z - P[1]) * P[2];
      const hin = tabelle(s - EIN, w => Math.min(GANG, .35 + Math.sqrt(2 * ZUG * w))), land = s + 75, ul = KREIS - (land - EIN), her = tabelle(75, w => Math.min(GANG, .3 + Math.sqrt(2 * .1 * (75 - w)))), tR = ABSTOSS + hin.T, tL = tR + (RUNDEN - 1) * R.T + zeitBei(R, ul); return { ...b, x, z, s, q, q1: q + SEITE, kurs: Math.atan2(-ux, uz), ux, uz, hin, her, ul, tR, tL, ende: tL + her.T + ABSTOSS }; });
    return bahn = { R, B, takt: R.T / 4 };
  }
  const zeitBei = (T, u) => { const i = Math.min(T.n - 1, u / T.h | 0); return T.t[i] + (T.t[i + 1] - T.t[i]) * (u / T.h - i); };
  /** Weg eines Boots als Strecke seit dem Ablegen: [s, q]; vor 0 und nach dem Ende verlängert für das Motorboot dahinter */
  function stelle(b, w) { const a = b.s - EIN, r = (RUNDEN - 1) * KREIS + b.ul; if (w < a) return [b.s - w, b.q1 + (ab(b.s - w) - b.q1) * weich(w / SCHRAEG)]; if (w < a + r) return runde(w - a); const d = Math.max(0, 75 - (w - a - r)); return [b.s + d, b.q1 + (ab(b.s + d) - b.q1) * weich(d / SCHRAEG)]; }
  /** Lage t Sekunden nach dem Ablegen; quer: 0 am Steg, 1 abgestoßen */
  function lage(b, t) {
    const { R } = bahn, a = b.s - EIN, ganz = a + (RUNDEN - 1) * KREIS + b.ul + 75; let w, quer = 1; if (t <= ABSTOSS) { w = 0; quer = weich(t / ABSTOSS); } else if (t < b.tR) w = b.hin.bei(t - ABSTOSS); else if (t < b.tL) { const z = t - b.tR, n = Math.floor(z / R.T); w = a + n * KREIS + R.bei(z - n * R.T); } else if (t < b.ende - ABSTOSS) w = ganz - 75 + b.her.bei(t - b.tL); else { w = ganz; quer = weich((b.ende - t) / ABSTOSS); }
    return { w, quer, ganz };
  }
  /** Platz in der Welt: [x, z, Kurs]; am Steg liegt das Boot genau an der Kante */
  function platz(b, w, quer, ganz) {
    const [s, q] = stelle(b, w), [x, z] = ort(s, q), v = stelle(b, w + 1.5), h = stelle(b, w - 1.5), A = ort(...v), C = ort(...h); let k = Math.atan2(A[0] - C[0], -(A[1] - C[1])); const nah = 1 - weich(Math.min(Math.abs(w), Math.abs(ganz - w)) / 30); if (!nah) return [x, z, k]; k = k + Math.atan2(Math.sin(b.kurs - k), Math.cos(b.kurs - k)) * nah;
    const m = b.s - s, X = b.x - b.ux * m - b.uz * SEITE * quer, Z = b.z - b.uz * m + b.ux * SEITE * quer; return [x + (X - x) * nah, z + (Z - z) * nah, k];
  }

  /** Motorboot: 23 m hinter dem Achter, sein Liegeplatz ist am oberen Ende des Stegs dicht am Ufer */
  function motorplatz(b, w, ganz) { const an = u => { const [s, q] = stelle(b, u); return ort(s, q - 5.6 * (1 - weich(Math.min(u + 23, ganz - 23 - u) / 21))); }, [x, z] = an(w), A = an(Math.min(ganz - 23, w + 1)), C = an(Math.max(-23, w - 1)); return [x, z, Math.atan2(A[0] - C[0], -(A[1] - C[1]))]; }

  // ---------- Aussehen: x nach rechts, Bug nach -z, y = 0 am Wasserspiegel
  const kiste = (b, h, t, x, y, z) => new THREE.BoxGeometry(b, h, t).translate(x, y, z), stab = (a, b, r, n = 5) => new THREE.CylinderGeometry(1, 1, 1, n).applyMatrix4(Mannschaft.stab(new THREE.Vector3(...a), new THREE.Vector3(...b), r));
  function haut(R) { const p = [], I = [], n = R[0].length; for (const r of R) for (const e of r) p.push(...e); for (let i = 1; i < R.length; i++) for (let j = 1; j < n; j++) { const a = (i - 1) * n + j, b = i * n + j; I.push(a - 1, a, b, a - 1, b, b - 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }
  function rennboot(b) {
    const T = [], N = 26, L = b.l / 2, F = Array.from({ length: N + 1 }, (_, i) => -1 + 2 * i / N), breit = f => b.b / 2 * Math.max(.05, 1 - Math.abs(f) ** 2.3) ** .8, bord = f => .2 + .02 * Math.abs(f), vorn = (b.sitze[0][0] - 1.0) / L, hinten = ((b.stm ?? b.sitze.at(-1)[0]) + 1.25) / L;
    T.push([haut(F.map(f => Array.from({ length: 9 }, (_, j) => { const a = (j - 4) / 4, h = Math.abs(a); return [breit(f) * Math.sign(a) * Math.min(1, h * 1.6) ** .7, -.1 + (bord(f) + .1) * Math.max(0, h * 1.3 - .3) ** 1.3, f * L]; }))), b.rumpf]);
    for (const [v, w] of [[-1, vorn], [hinten, 1]]) T.push([haut([0, 1, 2, 3, 4, 5].map(i => { const f = v + (w - v) * i / 5; return [[breit(f), bord(f), f * L], [0, bord(f) + .035, f * L], [-breit(f), bord(f), f * L]]; })), '#e4ddc8']); // Verdeck aus Folie vorn und hinten
    const mb = breit((vorn + hinten) / 2); const G = Array.from({ length: 9 }, (_, i) => vorn + (hinten - vorn) * i / 8); T.push([haut(G.map(f => [[-breit(f) * .84, .03, f * L], [breit(f) * .84, .03, f * L]])), '#4a3a28']); for (const s of [-1, 1]) for (let i = 1; i < 9; i++) T.push([stab([s * breit(G[i - 1]) * .97, .205, G[i - 1] * L], [s * breit(G[i]) * .97, .205, G[i] * L], .02), '#8a5a2b']);
    for (const [z, art] of b.sitze) { T.push([kiste(.3, .03, .24, 0, .2, z), '#1c1d20'], [kiste(.24, .16, .03, 0, .16, z + .72), '#2a2c30']); for (const s of art === 'skull' ? [-1, 1] : [art === 'riemenL' ? 1 : -1]) { const zD = z + (art === 'skull' ? .42 : .35), P = [s * (art === 'skull' ? .8 : .84), .33, zD]; T.push([stab([s * mb, .2, zD - .32], P, .012), '#3b4046'], [stab([s * mb, .2, zD + .3], P, .012), '#3b4046'], [stab([s * mb, .06, zD], P, .01), '#3b4046'], [kiste(.05, .07, .06, P[0], .35, zD), '#17181a']); } }
    T.push([new THREE.SphereGeometry(.035, 7, 5).translate(0, .22, -L + .02), '#fafafa'], [kiste(.012, .16, .2, 0, -.12, L - 1), '#2a2c30']); return T;
  }
  function motorboot() {
    const T = [], F = Array.from({ length: 11 }, (_, i) => -1 + i / 5); for (const s of [-1, 1]) T.push([haut(F.map(f => { const w = .26 * Math.max(.05, f < 0 ? 1 - (-f) ** 2.6 : 1), o = .34 + (f < 0 ? .1 * f * f : 0), u = -.14 + (f < 0 ? .3 * (-f) ** 3 : 0); return [[-w, o], [-w * .9, u + .1], [0, u], [w * .9, u + .1], [w, o]].map(([x, y]) => [s * .62 + x, y, f * 2.3]); })), '#e9ebec'], [kiste(.5, .02, 3.9, s * .62, .345, .3), '#cfd4d7']);
    T.push([kiste(1.5, .05, 3.3, 0, .35, .55), '#8f979c'], [kiste(.5, .5, .3, 0, .62, -.1), '#e9ebec'], [kiste(.5, .03, .36, 0, .88, -.1), '#33383d'], [new THREE.TorusGeometry(.13, .014, 5, 14).rotateX(-.9).translate(-.02, .97, .06), '#17181a'], [kiste(.44, .36, .36, 0, .55, .78), '#33506e'], [kiste(.34, .42, .3, 0, .66, 2.36), '#22262b'], [kiste(.14, .7, .16, 0, .15, 2.42), '#3a3f45']); for (const s of [-1, 1]) T.push([stab([s * .78, .36, -1], [s * .78, .72, -.9], .018), '#c4c9cc'], [stab([s * .78, .72, -.9], [s * .78, .72, 1.9], .018), '#c4c9cc'], [stab([s * .78, .72, 1.9], [s * .78, .36, 2], .018), '#c4c9cc']); T.push([new THREE.TorusGeometry(.24, .06, 6, 14).translate(0, .72, -.27), '#e8622a']); return T;
  }
  const TON = ['#d5e0e3', '#8d949c', '#2a3138', '#a3adb2']; let stoff = null;
  function bauen(T, l) { const g = new THREE.Group(), m = new THREE.Mesh(Wehre.netz(T), stoff ||= pbr({ vertexColors: true, roughness: .4, side: THREE.DoubleSide })), w = Kanu.spur(); m.castShadow = m.receiveShadow = true; w.scale.set(l > 6 ? 1.15 : 1, 1, l / 5.6); g.add(m); g.add(w); szene.add(g); return { g, w }; }

  // ---------- Ablauf
  const SICHT_BOOT = FERN ? 420 : 750, KLEID = ['#c8302a', '#1f4fa8', '#e9e6dc', '#17774a', '#22262c', '#e39a2a'].map(f => new THREE.Color(f)); let Z = null, leute = null, verzug = 0, fluss = 1, alt = null, sperre = false; const nah = [];
  /** Fußweg vom Bootshaus zum Platz am Steg: Punkte [x, y, z] mit Weglänge */
  function fussweg(b, i) { const S = STEG[b.st], y = H((S.a[0] + S.e[0]) / 2, (S.a[1] + S.e[1]) / 2) + .32, z = i < b.sitze.length ? b.sitze[i][0] : b.stm, px = b.x + b.ux * z + b.uz * (b.b / 2 + .75), pz = b.z + b.uz * z - b.ux * (b.b / 2 + .75), P = [...HAUS.map(([x, z]) => [x, H(x, z), z]), [S.weg[0][0], H(...S.weg[0]), S.weg[0][1]], [S.weg[1][0], Math.max(y, H(...S.weg[1])), S.weg[1][1]], [S.weg[2][0], y, S.weg[2][1]], [px, y, pz]]; let l = 0; for (let k = 0; k < P.length; k++) { if (k) l += Math.hypot(P[k][0] - P[k - 1][0], P[k][2] - P[k - 1][2]); P[k].push(l); } return P; }
  /** Ein Mitglied der Mannschaft vor dem Ablegen und nach dem Anlegen; t: Sekunden bis zum Ablegen, negativ */
  function anSteg(b, B, i, t, zurueck, P) {
    const f = B.farbe, saat = (B.nr * 9 + i) * .137 % 1, ein = -34 + i * 1.7; if (t > ein + 1.6) return true; const W = B.wege[i] ||= fussweg(b, i), E = W.at(-1), G = Math.max(0, E[3] - (ein - 6 - i * .4 - t) * 1.35); if (t < ein) {
      if (E[3] - (ein - 6 - i * .4 - t) * 1.35 < -1) return false; let k = 1; while (k < W.length - 1 && W[k][3] < G) k++; const a = W[k - 1], e = W[k], g = klemm((G - a[3]) / (e[3] - a[3]), 0, 1), x = a[0] + (e[0] - a[0]) * g, z = a[2] + (e[2] - a[2]) * g, y = k < 3 ? H(x, z) : a[1] + (e[1] - a[1]) * g; if (G >= E[3]) leute.dazu('steh', saat, x, y, z, Math.atan2(-b.uz, -b.ux), f, saat, .97 + saat * .07); else leute.dazu('geh', (G / 1.45 + saat) % 1, x, y, z, Math.atan2(e[0] - a[0], -(e[2] - a[2])) + (zurueck ? PI : 0), f, saat, .97 + saat * .07); return false; }
    const g = weich((t - ein) / 1.6), z = i < b.sitze.length ? b.sitze[i][0] : b.stm, X = P[0] - Math.sin(P[2]) * z, Y = P[1] + Math.cos(P[2]) * z; leute.dazu('steh', saat, E[0] + (X - E[0]) * g, E[1] + (B.y + .02 - E[1]) * g, E[2] + (Y - E[2]) * g, P[2] + (i < b.sitze.length ? PI : 0) * g, f, saat); return false;
  }
  function besatzung(b, B, P, dt, v) {
    if (v > .7) { const f0 = Math.floor(B.ph); B.ph += dt * b.takt * klemm(.55 + v / GANG * .5, .6, 1.05); if (Math.floor(B.ph) > f0 && B.weit < 45) Klang.platsch && Klang.platsch(.3 * (1 - B.weit / 45)); } else if (Math.abs(B.ph % 1 - .72) > .02) B.ph += dt * .3; const p = B.ph % 1, s = Math.sin(P[2]), c = Math.cos(P[2]);
    b.sitze.forEach(([z, art], i) => { if (B.da[i]) leute.dazu(art, (p + .004 * i) % 1, P[0] - s * z, B.y + .14, P[1] + c * z, P[2] + PI, B.farbe, (B.nr * 9 + i) * .137 % 1); }); if (b.stm != null && B.da[b.sitze.length]) leute.dazu('sitz', p, P[0] - s * b.stm, B.y + .1, P[1] + c * b.stm, P[2], KLEID[4], (B.nr * 9 + 8) * .137 % 1, .92);
  }
  /** Müssen die Boote warten? Vor der Wende auf ein Schiff, unterwegs auf ein Kanu voraus */
  function warten(E, t) {
    const R = spiel.R; for (const i of E[1]) { const b = bahn.B[i], T = t - b.ab * bahn.takt; if (T < 0 || T > b.ende) continue; const { w, ganz } = lage(b, T);
      const a = b.s - EIN, u = ((w - a) % KREIS + KREIS) % KREIS; if (w > a && w < ganz - 75) for (const [k, S] of [[k1, UNTEN], [k3, OBEN]]) if (k - u > 0 && k - u < 14) { const [x, z] = ort(S, MITTE); for (const F of [Flotte.A, Flotte.B]) if (F && F.x != null && F.v > .3 && Math.hypot(F.x - x, F.z - z) < 150) return true; }
      if (Kanu.an) { const [x, z] = ort(...stelle(b, w)); if (Math.hypot(x - R.x, z - R.z) < 60) for (let d = b.l / 2; d < b.l / 2 + 24; d += 3) { const [u, v] = ort(...stelle(b, Math.min(ganz, w + d))); if (Math.hypot(u - R.x, v - R.z) < 5) return true; } } } return false;
  }
  function bild(dt, R, zeit) {
    nah.length = 0; const m = STEG[1].a; let fern = Math.hypot(m[0] - R.x, m[1] - R.z); if (fern > 1900 || !Flotte.A) { if (Z) { for (const B of Z) if (B.teil) B.teil.g.visible = false; leute.leeren(0, 0); leute.fertig(); } return; }
    vorbereiten(); Z ||= [...bahn.B, null].map((b, nr) => ({ nr, ph: nr * .27, da: [], wege: [], farbe: new THREE.Color(b ? b.farbe : '#1d2836'), teil: null, y: 0, weit: 1e9 })); leute ||= new Mannschaft.Gruppe(32); leute.leeren(R.x, R.z);
    const { tag, sek } = Fahrplan.jetzt(), lang = E => 3 * bahn.takt + bahn.B[3].ende + 240, E = zeit === 2 ? null : heute(tag).find(E => sek > E[0] * 60 - 240 && sek < E[0] * 60 + lang(E) + 200); if (E !== alt) { alt = E; verzug = 0; } let t = 0;
    if (E) { sperre = warten(E, sek - E[0] * 60 - verzug); fluss = klemm(fluss + (sperre ? -dt / 3 : dt / 4), 0, 1); verzug += dt * (1 - fluss); if (fluss === 1 && verzug > 0) verzug = Math.max(0, verzug - dt * .06); if (verzug > 900) verzug = 0; t = sek - E[0] * 60 - verzug; }
    bahn.B.forEach((b, i) => { const B = Z[i], an = E && E[1].includes(i), T = an ? klemm(t - b.ab * bahn.takt, -300, b.ende + 300) : -300, faehrt = T > 0 && T < b.ende, { w, quer, ganz } = lage(b, klemm(T, 0, b.ende)), P = platz(b, w, quer, ganz), v = faehrt ? (lage(b, T + .5).w - w) * 2 * fluss : 0; zeigen(B, b, P, v, dt, R, zeit, () => rennboot(b)); if (B.weit > SICHT_BOOT) return;
      const zahl = b.sitze.length + (b.stm != null ? 1 : 0); for (let j = 0; j < zahl; j++) B.da[j] = an && (faehrt || B.weit < 160 && anSteg(b, B, j, T <= 0 ? T : b.ende - T, T > 0, P)); if (an && B.da.includes(true)) besatzung(b, B, P, dt, v); });
    const b = bahn.B[3], B = Z[4], an = E && E[1].includes(3), T = an ? klemm(t - 3 * bahn.takt, 0, b.ende) : 0, L = lage(b, T), w = klemm(L.w - 23, -23, L.ganz - 23), P = motorplatz(b, w, L.ganz), v = an && T > 0 && T < b.ende ? (lage(b, T + .5).w - L.w) * 2 * fluss : 0; zeigen(B, { l: 4.6, b: 1.8 }, P, v, dt, R, zeit, motorboot);
    if (B.weit < SICHT_BOOT && an && t - 3 * bahn.takt > -30 && t - 3 * bahn.takt < b.ende + 25) { B.ph += dt * .05; leute.dazu('trainer', B.ph % 1, P[0] - Math.sin(P[2]) * .78, B.y + .37, P[1] + Math.cos(P[2]) * .78, P[2], KLEID[5], .41); } leute.fertig();
  }
  function zeigen(B, b, P, v, dt, R, zeit, wie) {
    B.weit = Math.hypot(P[0] - R.x, P[1] - R.z); if (B.weit > SICHT_BOOT || !kachelBei(P[0], P[1])) { B.weit = 1e9; if (B.teil) B.teil.g.visible = false; return; } B.teil ||= bauen(wie(), b.l); const y = H(P[0], P[1]); B.y = B.y && Math.abs(B.y - y) < 1.5 ? B.y + (y - B.y) * Math.min(1, dt * 1.5) : y; const g = B.teil.g; g.visible = true; g.position.set(P[0], B.y, P[1]); g.rotation.set(b.l > 6 && v > 1 ? Math.sin(B.ph * 2 * PI) * .0035 : 0, -P[2], 0, 'YXZ');
    if (b.l > 6 && v > 1) { const d = Math.sin(B.ph * 2 * PI - 1) * .1; g.position.x += Math.sin(P[2]) * d; g.position.z -= Math.cos(P[2]) * d; } const w = B.teil.w; w.visible = v > .4; w.material.opacity = klemm((v - .4) * .2, 0, .6); w.material.color.set(TON[zeit]); if (B.weit < 90) nah.push({ x: P[0], z: P[1], s: Math.sin(P[2]), c: -Math.cos(P[2]), l: b.l / 2, b: b.b / 2, v });
  }
  // ---------- Für Kanu und Enten
  const lokal = (B, x, z) => { const dx = x - B.x, dz = z - B.z; return [dx * B.s + dz * B.c, dz * B.s - dx * B.c]; };
  const blockt = (x, z) => nah.some(B => { const [l, q] = lokal(B, x, z); return Math.abs(l) < B.l + .1 && Math.abs(q) < B.b + .12; });
  /** Ein fahrendes Boot schiebt ein Kanu daneben sanft zur Seite: [dx, dz] */
  function schieben(x, z, dt) { for (const B of nah) { const [l, q] = lokal(B, x, z); if (B.v > .3 && l > -B.l - 1 && l < B.l + 4 && Math.abs(q) < B.b + 1.3) { const r = (q < 0 ? -1.6 : 1.6) * dt; return [-B.c * r, B.s * r]; } } return null; }
  return { bild, blockt, schieben, nah, motor: t => { vorbereiten(); const b = bahn.B[3], L = lage(b, t); return motorplatz(b, klemm(L.w - 23, -23, L.ganz - 23), L.ganz); }, lage: (i, t) => { vorbereiten(); const b = bahn.B[i], L = lage(b, t); return [...platz(b, L.w, L.quer, L.ganz), L.w]; }, heute, PLAN, BOOTE, get bahn() { return vorbereiten(); }, get zustand() { return { alt, verzug, fluss, sperre, boote: Z && Z.map(B => ({ weit: B.weit, da: B.da.filter(Boolean).length })) }; } };
})();
