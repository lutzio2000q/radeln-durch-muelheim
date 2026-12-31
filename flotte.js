'use strict';
// Weiße Flotte: die Heinrich Thöne fährt nach dem Fahrplan 2027 vom Wasserbahnhof über Hahnenfähre, Am Damm und Mintard nach Kettwig und zurück. Die Uhr bestimmt den Ort, deshalb sehen alle in der Gruppe dasselbe Schiff.
// Die Mülheim an der Ruhr liegt am Wasserbahnhof und kommt auf Ruf an jeden Anleger. Wer an Bord schneller fahren möchte, löst sein Schiff vom Fahrplan.
const Flotte = (() => {
  const WEG = [-3347.5,1138,-3347.6,1160,-3345,1185,-3340.7,1237.1,-3355.8,1309,-3404.3,1472.1,-3410.7,1516.1,-3400.4,1714,-3379.2,1865.3,-3351.2,1993.3,-3339.1,2028.6,-3326.7,2074.5,-3300.2,2125.5,-3275.8,2153.1,-3232.2,2189,-3170.9,2222.2,-3106.8,2237.1,-3000.4,2265,-2881.2,2286.7,-2754.8,2305.2,-2688.6,2322.8,-2625,2349.7,-2522.7,2431.4,-2378.2,2567.5,-2315.4,2627.6,-2245.5,2721.8,-2158.8,2881.4,-2099.9,3083.1,-2069.3,3221.9,-2053.4,3284.7,-2050.1,3302.7,-2047.9,3318.7,-2047.4,3334.7,-2047.7,3350.7,-2048,3366.7,-2049.2,3382.7,-2052,3398.7,-2056,3416.7,-2082.8,3475.8,-2160.4,3658.2,-2208.6,3747.1,-2241.1,3836.5,-2296.7,4034.7,-2333.5,4135.5,-2336.2,4153.8,-2337.7,4170,-2337.5,4186,-2336.1,4201.9,-2334.5,4217.8,-2331.9,4233.6,-2327.8,4249.3,-2322.3,4266.8,-2288.1,4435.7,-2263.6,4524.6,-2221.2,4623.9,-2174.4,4706.9,-2110.7,4786.7,-2041.1,4859.8,-1971.1,4938.3,-1867.6,5098,-1809.8,5206.5,-1786.4,5281.5,-1753.2,5472.7,-1736.2,5602.2,-1719.6,5661.9,-1640.2,5858.6,-1534.2,6020,-1489.3,6119.8,-1433.4,6189.4,-1403.4,6263.7,-1397.2,6281,-1391,6296,-1383.5,6310.1,-1375.2,6323.8,-1366.9,6337.5,-1357.9,6350.7,-1347.5,6363.1,-1335,6376.6,-1264.4,6435.5,-1103.1,6562.2,-915.6,6646.7,-737.4,6737.9,-567.5,6834.7,-378.7,6979.9,-173.2,7149.6,21.2,7351.9,242,7588.3,344,7711,385.2,7760.5,522.7,7928.2,557.7,7939.8];
  const PEGEL = [[0, 36.8], [700, 36.8], [1050, 37], [4200, 37.02], [5100, 37.15], [6000, 37.25], [6500, 37.4], [7200, 37.6], [8700, 38.2]]; // Wasserstand entlang der Strecke
  // s: Stelle auf der Strecke; land: Punkt am Ufer, kopf: Mitte des Anlegers, kurs: Blickrichtung nach dem Aussteigen
  const HALT = [
    { n: 'Wasserbahnhof', s: 0, land: [-3353.6, 1138], kopf: null, ab: 0, kurs: -Math.PI / 2 }, { n: 'Hahnenfähre', s: 2938, land: [-2036, 3351], kopf: [-2043.6, 3350.9], lang: 9.8, r: -.02, ab: 18, kurs: Math.PI / 2 },
    { n: 'Am Damm', s: 3845, land: [-2347.4, 4203.1], kopf: [-2340.2, 4202.3], lang: 8.8, r: .103, ab: 23, kurs: -Math.PI / 2 }, { n: 'Mintard', s: 6218, land: [-1394.4, 6335.2], kopf: [-1378.9, 6325.8], lang: 7.8, r: .545, ab: 37, kurs: -2.1 }];
  const WENDE = 505, ENDE = 8690, MIN = 60, HALB = 2.6, DECK = 1.55, weich = f => { f = Math.min(1, Math.max(0, f)); return f * f * (3 - 2 * f); }, klemme = (v, a, b) => Math.min(b, Math.max(a, v)), dreh = a => Math.atan2(Math.sin(a), Math.cos(a)), zz = (a, b) => a + Math.random() * (b - a);
  const ABFAHRT = [[11, 13, 15, 17], [10, 12, 14, 16, 18]]; // Stunden am Wasserbahnhof: Montag bis Freitag, Wochenende und Feiertage
  let melden = () => {}, bahn = null;

  // ---------- Strecke
  function strecke() { if (bahn) return bahn; const p = []; for (let i = 0; i < WEG.length; i += 2) p.push(new THREE.Vector3(WEG[i], 0, WEG[i + 1])); const c = new THREE.CatmullRomCurve3(p, false, 'centripetal'); c.arcLengthDivisions = 3200; const L = c.getLength(), n = Math.round(L / 3), q = new THREE.Vector3(); bahn = { L, n, p: [] }; for (let i = 0; i <= n; i++) { c.getPointAt(i / n, q); bahn.p.push([q.x, q.z]); } for (const h of HALT.slice(1)) { let b = 1e9; const [x, z] = WEGBEI[h.n]; bahn.p.forEach((e, i) => { const d = Math.hypot(e[0] - x, e[1] - z); if (d < b) { b = d; h.s = i * L / n; } }); } return bahn; }
  const WEGBEI = { Hahnenfähre: [-2047.7, 3350.7], 'Am Damm': [-2336.1, 4201.9], Mintard: [-1375.2, 6323.8] };
  /** Punkt bei s; davor und dahinter geht es geradeaus weiter */
  function punkt(s) { const B = strecke(), f = s / B.L * B.n, i = klemme(Math.floor(f), 0, B.n - 1), a = B.p[i], b = B.p[i + 1], k = f - i; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
  const pegel = s => { let i = 1; while (i < PEGEL.length - 1 && PEGEL[i][0] < s) i++; const [a, h] = PEGEL[i - 1], [b, k] = PEGEL[i]; return h + (k - h) * klemme((s - a) / (b - a), 0, 1); };
  /** Auf freier Strecke hält sich jedes Schiff rechts, an den Anlegern und im Kanal fährt es in der Mitte */
  const rechts = s => { let d = (s - 700) / 200; for (const h of HALT) if (h.s) d = Math.min(d, (Math.abs(s - h.s) - 90) / 160); return 4.2 * weich(d); };
  /** Unter zwei Brücken stehen Stützen im Fluss, dort geht es daneben durch: Stelle, Platz flussaufwärts und flussabwärts, halbe Länge */
  const ENGE = [[877, -5.5, -11, 22], [2273, .4, -6, 26]];
  /** Seitlicher Platz neben der Strecke; d: 1 flussaufwärts, -1 flussabwärts, dazwischen beim Wenden */
  const seitlich = (s, d) => { let q = rechts(s) * d; for (const [m, auf, ab, l] of ENGE) q += ((auf + ab) / 2 + (auf - ab) / 2 * d - q) * weich(1 - (Math.abs(s - m) - l) / 80); return q; };

  // ---------- Fahrplan: Abschnitte einer Runde. d = 1: Bug zeigt nach Kettwig. Das Deck liegt hinter der Schiffsmitte, deshalb steht die Mitte je nach Richtung ein Stück neben dem Anleger.
  function runde(D, ganz) {
    strecke(); const e = []; let t = 0, s = HALT[0].s + D; const fahrt = (bis, ziel, d) => { e.push({ a: 'fahrt', t0: t, t1: bis, s0: s, s1: ziel, d }); t = bis; s = ziel; }, halt = (bis, i, d) => { e.push({ a: 'halt', t0: t, t1: bis, s0: s, s1: s, d, h: i }); t = bis; }, wende = (dauer, d) => { e.push({ a: 'wende', t0: t, t1: t + dauer, s0: s, s1: s, d }); t += dauer; };
    const REST = 45; for (const i of [1, 2, 3]) { fahrt(HALT[i].ab * MIN - REST, HALT[i].s + D, 1); halt(HALT[i].ab * MIN, i, 1); }
    if (ganz) { fahrt(49 * MIN, ENDE, 1); wende(70, 1); halt(60 * MIN, -1, -1); fahrt(74 * MIN - REST, HALT[3].s - D, -1); } else { fahrt(t + 55, HALT[3].s + D + 90, 1); wende(70, 1); fahrt(t + 65, HALT[3].s - D, -1); }
    halt(t + REST, 3, -1); const b = t; for (const [i, m] of [[2, 14], [1, 19]]) { fahrt(b + m * MIN - REST, HALT[i].s - D, -1); halt(b + m * MIN, i, -1); }
    fahrt(t + 12 * MIN, WENDE, -1); wende(70, -1); fahrt(t + 4 * MIN, HALT[0].s + D, 1); halt(ganz ? 120 * MIN : t + 120, 0, 1); return { e, dauer: t, ganz };
  }
  const stueck = (P, t) => P.e.find(q => t < q.t1) || P.e.at(-1);
  /** Lage zur Zeit t: Stelle, Drehung gegen die Strecke, Tempo */
  function lage(P, t) {
    const q = stueck(P, t), T = q.t1 - q.t0, f = t - q.t0; let s = q.s0, v = 0, w = q.d > 0 ? 0 : Math.PI;
    if (q.a === 'fahrt') { const D = q.s1 - q.s0, r = Math.min(35, T * .35), V = D / (T - r); const x = f < r ? f * f / (2 * r) : f > T - r ? T - r - (T - f) ** 2 / (2 * r) : f - r / 2; s += V * x; v = V * (f < r ? f / r : f > T - r ? (T - f) / r : 1); }
    if (q.a === 'wende') w += Math.PI * weich(f / T); return { q, s, w, v: Math.abs(v), rueck: (q.s1 - q.s0) * q.d < 0 };
  }
  function pose(S) {
    const { q, s, w, v, rueck } = S.lage, l = 8, a = punkt(s - l), b = punkt(s + l), m = punkt(s), k = Math.atan2(b[0] - a[0], -(b[1] - a[1])), seit = seitlich(s, q.a === 'wende' ? Math.cos(w) : q.d); S.x = m[0] + Math.cos(k) * seit; S.z = m[1] + Math.sin(k) * seit; S.kurs = dreh(k + w); S.y = pegel(s); S.v = v; S.s = s; S.rueck = rueck;
  }

  // ---------- Aussehen, nach Fotos gebaut. Längs zählt k vom Heck an; x nach rechts, Bug nach -z
  const flach = g => g.index ? g.toNonIndexed() : g;
  function netz(l) { let n = 0; l = l.map(([g, f]) => { g = flach(g); n += g.attributes.position.count; return [g, new THREE.Color(f)]; }); const p = new Float32Array(n * 3), no = new Float32Array(n * 3), c = new Float32Array(n * 3); let k = 0; for (const [g, f] of l) { p.set(g.attributes.position.array, k * 3); no.set(g.attributes.normal.array, k * 3); for (let i = 0; i < g.attributes.position.count; i++) c.set([f.r, f.g, f.b], (k + i) * 3); k += g.attributes.position.count; } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.BufferAttribute(no, 3)); o.setAttribute('color', new THREE.BufferAttribute(c, 3)); return o; }
  /** Fläche zwischen aufeinanderfolgenden Punktreihen */
  function haut(R, uv) { const p = [], t = []; for (let i = 1; i < R.length; i++) for (let j = 1; j < R[i].length; j++) { const a = R[i - 1][j - 1], b = R[i - 1][j], c = R[i][j], d = R[i][j - 1]; for (const q of [a, b, c, a, c, d]) { p.push(...q); if (uv) t.push(...uv(q)); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.computeVertexNormals(); return g; }
  const kiste = (b, h, t, x, y, z) => new THREE.BoxGeometry(b, h, t).translate(x, y, z), rohr = (r, l, x, y, z, achse = 'y') => { const g = new THREE.CylinderGeometry(r, r, l, 6); if (achse === 'x') g.rotateZ(Math.PI / 2); if (achse === 'z') g.rotateX(Math.PI / 2); return g.translate(x, y, z); };
  const WEISS = '#eef0ec', GRUEN = '#1f6b45', GRAU = '#8b9196', OBEN = 4.6, UNTEN = -.6;

  /** Seitenansicht auf eine Fläche malen: was = farbe, licht (leuchtende Fenster) oder rau (Glas glänzt) */
  function seitenbild(S, was) {
    const L = S.lang, px = FERN ? 32 : 60, c = document.createElement('canvas'); c.width = Math.round(L * px); c.height = Math.round((OBEN - UNTEN) * px); const g = c.getContext('2d'), X = k => k * px, Y = y => (OBEN - y) * px, farbe = was === 'farbe', b = L - 7.3; g.fillStyle = farbe ? WEISS : was === 'licht' ? '#000' : '#00a000'; g.fillRect(0, 0, c.width, c.height);
    const strich = (p, w = .055, f = GRUEN) => { if (!farbe) return; g.strokeStyle = f; g.lineWidth = w * px; g.lineJoin = g.lineCap = 'round'; g.beginPath(); p.forEach(([k, y], i) => i ? g.lineTo(X(k), Y(y)) : g.moveTo(X(k), Y(y))); g.stroke(); };
    if (farbe) { g.fillStyle = '#d9dccf'; g.fillRect(0, Y(.32), c.width, c.height); g.fillStyle = '#38473d'; g.fillRect(0, Y(.05), c.width, c.height); for (let i = 0; i < L * 5; i++) { g.fillStyle = `rgba(110,95,70,${zz(.02, .08)})`; g.fillRect(X(zz(0, L)), Y(zz(.3, 1.9)), zz(1, 3), zz(4, 26)); } }
    strich([[0, .34], [L, .34]], .06); strich([[0, 1.88], [5.4, 1.88], [5.75, 2.2], [6.1, 2.85], [6.5, 3.06], [b - .8, 3.06], [b - .3, 2.8], [b + .1, 2.2], [b - .4, 1.95], [6, 1.9]]); strich([[b + .3, 1.95], [b + 2.6, 1.95], [b + 3.3, 1.72], [L, 1.72]]); strich([[5.8, 4.2], [b, 4.2]], .05);
    for (const y of [1.18, 1.32, 1.46]) strich([[L - 3.1 + (1.46 - y) * 1.4, y], [L - .1, y + .05]], .06);
    const fenster = (k0, k1, y0, y1, vorhang, schieb) => {
      const x = X(k0), y = Y(y1), w = X(k1 - k0), h = (y1 - y0) * px, r = .07 * px; g.beginPath(); g.roundRect(x, y, w, h, r); if (was === 'rau') { g.fillStyle = '#001800'; g.fill(); return; } if (was === 'licht') { const v = g.createLinearGradient(0, y, 0, y + h); v.addColorStop(0, '#ffe3b0'); v.addColorStop(1, '#a8763c'); g.fillStyle = v; g.fill(); if (vorhang) { g.fillStyle = '#7a3a10'; for (const s of [x, x + w * (1 - vorhang)]) g.fillRect(s, y, w * vorhang, h); } return; }
      const v = g.createLinearGradient(0, y, 0, y + h); v.addColorStop(0, '#0e1418'); v.addColorStop(1, '#2b3940'); g.fillStyle = v; g.fill(); g.save(); g.clip(); if (vorhang) for (const [s, e] of vorhang >= .5 ? [[x, x + w]] : [[x, x + w * vorhang], [x + w * (1 - vorhang), x + w]]) for (let q = s; q < e; q += px * .07) { g.fillStyle = `hsl(${S.vorhang},${(Math.random() * 8 | 0) + 52}%,${(Math.random() * 14 | 0) + 26}%)`; g.fillRect(q, y, px * .08, h); } g.restore();
      g.strokeStyle = '#3d4549'; g.lineWidth = .045 * px; g.beginPath(); g.roundRect(x, y, w, h, r); g.stroke(); if (schieb) { g.beginPath(); g.moveTo(x, y + h * .3); g.lineTo(x + w, y + h * .3); g.stroke(); }
    };
    { const a = 7.4, n = Math.round((b - .5 - a) / 2.25), w = (b - .5 - a) / n; for (let i = 0; i < n; i++) fenster(a + i * w, a + (i + 1) * w - .2, 3.24, 4.04, .13, i > 0 && i < n - 1); }
    { const a = 8.3, n = Math.round((b - 1.9 - a) / 1.78), w = (b - 1.9 - a) / n; for (let i = 0; i < n; i++) fenster(a + i * w, a + (i + 1) * w - .26, .72, 1.6, S.zu, false); } for (const k of [.7, 2.5, 4.3]) fenster(k, k + 1.3, .72, .98, 0, false);
    if (farbe) { g.fillStyle = '#f6f7f4'; g.strokeStyle = '#9aa0a0'; g.lineWidth = .03 * px; g.fillRect(X(b + .35), Y(2.86), X(1), Y(1.4) - Y(2.86)); g.strokeRect(X(b + .35), Y(2.86), X(1), Y(1.4) - Y(2.86)); g.strokeRect(X(6.1), Y(1.75), X(1.7), Y(.75) - Y(1.75)); }
    fenster(b + .45, b + 1.25, 2.02, 2.74, 0, false); fenster(b + 1.55, b + 2.85, 2.02, 2.74, 0, false); fenster(b + 3, b + 4.3, 2.02, 2.74, 0, false); fenster(b + 4.45, b + 5.35, 2.02, 2.74, .25, false);
    const t = new THREE.CanvasTexture(c); if (was !== 'rau') t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  function schrift(text, b, h, malen) { const c = document.createElement('canvas'); c.width = b; c.height = h; const g = c.getContext('2d'); malen(g, text); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

  function bauen(S) {
    const L = S.lang, Z = k => L / 2 - k, b = L - 7.3, bug = k => { const f = (k - (L - 7.5)) / 7.5; return k < 1.6 ? HALB - .55 * (1 - Math.max(0, k) / 1.6) ** 2 : f <= 0 ? HALB : HALB * Math.max(0, 1 - Math.min(1, f) ** 2.3) ** .8 + .03; }, rand = k => 1.72 + .42 * weich((k - (L - 6)) / 6);
    const g = S.g = new THREE.Group(), uv = ([, y, z]) => [(L / 2 - z) / L, (y - UNTEN) / (OBEN - UNTEN)], ks = []; for (let i = 0; i <= 34; i++) ks.push(i < 5 ? i * .4 : i < 12 ? 1.6 + (i - 4) * (L - 9.1) / 8 : L - 7.5 + (i - 12) * 7.5 / 22);
    const haeute = [], ganz = (R, u) => haeute.push(haut(R, u)); // Rumpf mit schrägem Steven, darüber Oberdeck-Salon und Vorschiff-Salon
    for (const s of [1, -1]) { const um = r => s > 0 ? r : r.map(q => [...q].reverse());
      ganz(um(ks.map(k => [[UNTEN, .8], [0, .94], [.34, .985], [1, 1], [null, 1.01]].map(([y, w]) => { const h = y == null ? rand(k) : y, kk = k * (L - 1.5 * (1 - (h - UNTEN) / 2.75) * weich((k - L + 8) / 8)) / L; return [s * bug(k) * (w + (1 - w) * weich(1 - Math.abs(k / L * 2 - 1) * 1.02) * .7), h, Z(kk)]; }))), uv);
      ganz(um([5.8, 8, b - 2, b].map(k => [[1.5, 1.012], [3.95, 1.012], [4.2, .985], [4.36, .93]].map(([y, w]) => [s * HALB * w, y, Z(k + (y > 3 && k === b ? -.25 : 0))]))), uv);
      ganz(um([b - .1, b + 1.5, b + 3, b + 4.4, L - 2.35, L - 1.75].map((k, i) => [[1.6, .955], [2.86, .94], [2.98, .9]].map(([y, w]) => { const q = i === 5 ? k - (y - 1.6) * .45 : k; return [s * (bug(k) - .16) * w, y, Z(q)]; }))), uv); }
    const seite = new THREE.Mesh((() => { let n = 0; for (const h of haeute) n += h.attributes.position.count; const o = new THREE.BufferGeometry(); for (const [a, m] of [['position', 3], ['normal', 3], ['uv', 2]]) { const f = new Float32Array(n * m); let k = 0; for (const h of haeute) { f.set(h.attributes[a].array, k); k += h.attributes[a].array.length; } o.setAttribute(a, new THREE.BufferAttribute(f, m)); } return o; })(), S.seite = pbr({ map: seitenbild(S, 'farbe'), roughnessMap: seitenbild(S, 'rau'), roughness: 1, emissive: '#ffffff', emissiveMap: seitenbild(S, 'licht'), emissiveIntensity: 0, side: THREE.DoubleSide })); seite.castShadow = seite.receiveShadow = true; g.add(seite);
    const T = [], m = (geo, f) => T.push([geo, f]), quer = (a, e, y, f, w = 1, n = 6) => { const R = []; for (let i = 0; i <= n; i++) { const k = a + (e - a) * i / n; R.push([[-(bug(k) * w), typeof y === 'function' ? y(k) : y, Z(k)], [bug(k) * w, typeof y === 'function' ? y(k) : y, Z(k)]]); } m(haut(R.reverse()), f); };
    quer(.02, 6, DECK, '#7b6a55'); quer(b, L, k => rand(k) - .12, '#3c7a55', 1, 16); quer(5.75, b, 4.36, GRAU, .93); quer(b - .2, L - 2.3, 2.98, '#c9ccc6', .88, 8); m(kiste(.5, rand(0) + .6, .06, 0, .56, Z(.02)), WEISS); // Decks und Dächer
    m(haut([[[-bug(0), UNTEN, Z(0)], [-bug(0), 1.72, Z(0)]], [[bug(0), UNTEN, Z(0)], [bug(0), 1.72, Z(0)]]]), WEISS); m(kiste(HALB * 1.98, 2.7, .08, 0, 2.95, Z(5.84)), WEISS); m(kiste(1.5, 1.95, .05, 0, 2.6, Z(5.78)), '#1b2429'); for (const x of [-1.7, 1.7]) m(kiste(1.1, 1.1, .05, x, 3.1, Z(5.78)), '#1b2429'); for (const x of [-.02, .02]) m(kiste(.03, 1.95, .03, x * 2, 2.6, Z(5.75)), '#aab0b2');
    { const k = L - 1.75, w = (bug(k) - .16) * .95; m(haut([[[-w, 1.6, Z(k)], [-w * .94, 2.98, Z(k - .6)]], [[w, 1.6, Z(k)], [w * .94, 2.98, Z(k - .6)]]].reverse()), WEISS); for (const i of [-1, 0, 1]) { const x = i * w * .62, q = w * .27, a = [[2.06, 0], [2.76, 0]].map(([y]) => [y, Z(k - (y - 1.6) * .435) - .03]); m(haut([[[x + q, a[0][0], a[0][1]], [x + q * .96, a[1][0], a[1][1]]], [[x - q, a[0][0], a[0][1]], [x - q * .96, a[1][0], a[1][1]]]]), '#1a2328'); } }
    m(kiste(HALB * 1.9, 1.4, .08, 0, 3.66, Z(b - .3)), WEISS); for (const x of [-1.9, 1.9]) m(kiste(.8, .72, .05, x, 3.68, Z(b - .25)), '#1b2429');
    { const a = b - .15, e = b + 1.5, h0 = 2.96, h1 = 4.52, w = 1.34; const eck = (y, k0, k1, q) => [[-q, y, Z(k0)], [q, y, Z(k0)], [q, y, Z(k1)], [-q, y, Z(k1)], [-q, y, Z(k0)]], r = f => eck(h0 + (h1 - h0) * f, a + .1 * f, e - .42 * f, w * (1 - .07 * f)); m(haut([r(0), r(.38)]), WEISS); m(haut([r(.38), r(.9)]), '#1a2429'); m(haut([r(.9), r(1)]), WEISS); m(kiste(w * 2.05, .1, 1.62, 0, h1 + .04, Z((a + e) / 2 - .2)), '#7f868b'); // Steuerhaus mit Pfosten zwischen den Scheiben
      for (const f of [-1, -.34, .34, 1]) { const o = kiste(.07, .92, .06, 0, 0, 0).rotateX(.26); o.translate(f * w * .97, h0 + (h1 - h0) * .64, Z(e - .27) - .01); m(o, WEISS); } for (const s of [-1, 1]) for (const k of [a + .1, a + .75]) m(kiste(.06, .9, .07, s * w * .975, h0 + (h1 - h0) * .64, Z(k)), WEISS); m(kiste(w * 1.9, .08, .06, 0, h0 + .06, Z(e) - .02), GRUEN); }
    for (const [k, l, w, f] of [[b - 9.5, 2.6, 1.3, '#26384e'], [b - 6.6, 2.6, 1.3, '#26384e'], [b - 3.2, 1.2, 1, '#a4a9ab'], [7.2, .9, .8, '#e8e9e6']]) if (k > 6.6) m(kiste(w, .12, l, k % 2 > 1 ? .6 : -.5, 4.44, Z(k)), f); m(rohr(.05, 3.4, .9, 4.62, Z(b - 3), 'z'), '#e8e9e6'); m(rohr(.035, 1.9, 0, 5.45, Z(b + .3)), '#e8e9e6'); m(rohr(.03, 1, 0, 5.9, Z(b + .3), 'x'), '#e8e9e6'); m(kiste(.9, .1, .16, 0, 4.84, Z(b + .9)), '#dfe2e0'); // Dach: Solarplatten, Luken, liegender Mast, Radar
    // Heckdeck: Reling mit einer Lücke auf jeder Seite, Bänke, Gestänge des Sonnensegels
    const T0 = 2.2, T1 = 3.8; for (const s of [-1, 1]) for (const [a, e] of [[.15, T0], [T1, 5.7]]) { const n = 3; for (let i = 0; i < n; i++) { const k0 = a + (e - a) * i / n, k1 = a + (e - a) * (i + 1) / n, x0 = s * (bug(k0) - .06), x1 = s * (bug(k1) - .06), w = Math.atan2(x1 - x0, k0 - k1), l = Math.hypot(x1 - x0, k1 - k0) + .02; for (const [y, d, f] of [[2.62, .06, GRUEN], [2.3, .025, '#d8dbd8'], [2.05, .025, '#d8dbd8'], [1.8, .025, '#d8dbd8']]) m(new THREE.BoxGeometry(d, d, l).rotateY(w + Math.PI).translate((x0 + x1) / 2, y, Z((k0 + k1) / 2)), f); m(rohr(.03, 1.1, x0, 2.1, Z(k0)), WEISS); } m(rohr(.035, 1.1, s * (bug(e) - .06), 2.1, Z(e)), WEISS); }
    for (const [y, d, f] of [[2.62, .06, GRUEN], [2.3, .025, '#d8dbd8'], [2.05, .025, '#d8dbd8'], [1.8, .025, '#d8dbd8']]) m(kiste(bug(.15) * 2 - .1, d, d, 0, y, Z(.15)), f);
    for (const k of [.95, 5.35]) { const r = k < 3 ? 1 : -1; m(kiste(3.6, .06, .42, 0, 2, Z(k)), '#a9713f'); m(kiste(3.6, .34, .05, 0, 2.3, Z(k - r * .24)), '#a9713f'); for (const x of [-1.6, 0, 1.6]) m(kiste(.06, .42, .4, x, 1.77, Z(k)), '#4a5054'); }
    for (const s of [-1, 1]) { for (const k of [.3, 2.1, 3.9, 5.7]) m(rohr(.025, 1.6, s * 2.35, 3.4, Z(k)), '#c3c8ca'); m(rohr(.03, 5.6, s * 2.35, 4.16, Z(3), 'z'), '#c3c8ca'); } for (const k of [.3, 2.1, 3.9, 5.7]) { m(rohr(.025, 4.7, 0, 4.18, Z(k), 'x'), '#c3c8ca'); }
    for (const s of [-1, 1]) for (const [k, y] of [[6.5, 2.35], [b - .35, 2.45]]) for (let i = 0; i < 8; i++) m(new THREE.TorusGeometry(.32, .065, 5, 3, Math.PI / 4).rotateZ(i * Math.PI / 4).rotateY(Math.PI / 2).translate(s * (HALB + .07), y, Z(k)), i % 2 ? '#f3f3ee' : '#e4581c');
    { const boot = new THREE.CapsuleGeometry(.5, 1.7, 4, 10).rotateZ(Math.PI / 2); boot.scale(1, .8, 1).translate(0, 1.45, Z(-.45)); m(boot, '#f0f1ee'); for (const x of [-1, 1]) m(kiste(.07, 1.5, .07, x, 1.6, Z(-.05)), '#c3c8ca'); m(rohr(.025, 2, 0, 3.4, Z(.1)), WEISS); m(kiste(.5, .22, .3, .9, 1.92, Z(L - 1.35)), '#2f6b45'); m(rohr(.16, .4, -.5, 1.95, Z(L - 1.2), 'x'), '#2f6b45'); m(rohr(.02, 1.4, 0, 2.7, Z(L - .4)), WEISS); }
    const fest = new THREE.Mesh(netz(T), pbr({ vertexColors: true, roughness: .55, side: THREE.DoubleSide })); fest.castShadow = fest.receiveShadow = true; g.add(fest);
    const F = new THREE.PlaneGeometry(1.15, .72, 8, 3).translate(-.6, 0, 0); S.fahne = new THREE.Mesh(F, pbr({ side: THREE.DoubleSide, roughness: .9, map: schrift('', 96, 60, q => { for (const [i, f] of ['#15161a', '#c8102e', '#e9b71c'].entries()) { q.fillStyle = f; q.fillRect(0, i * 20, 96, 20); } }) })); S.fahne.position.set(0, 3.95, Z(.1)); S.fahne.rotation.y = Math.PI / 2; g.add(S.fahne); S.fahne0 = F.attributes.position.array.slice();
    const tafel = (karte, br, ho, k, y, mat = {}) => { for (const s of [1, -1]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(br, ho), pbr({ map: karte, roughness: .5, ...mat })); o.position.set(s * (HALB * 1.012 + .025), y, Z(k)); o.rotation.y = s * Math.PI / 2; g.add(o); } };
    tafel(schrift(S.name, 640, 84, (q, t) => { q.fillStyle = '#f7f7f2'; q.fillRect(0, 0, 640, 84); q.strokeStyle = '#8f9493'; q.lineWidth = 3; q.strokeRect(2, 2, 636, 80); q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = '800 60px Overpass,sans-serif'; q.fillStyle = '#5b4a1c'; q.fillText(t, 322, 48, 600); q.fillStyle = '#c79a2e'; q.fillText(t, 320, 46, 600); }), 4.1, .54, b - 3.4, 2.5);
    tafel(schrift('Weiße Flotte', 384, 96, (q, t) => { q.fillStyle = WEISS; q.fillRect(0, 0, 384, 96); q.fillStyle = GRUEN; q.font = '700 46px Overpass,sans-serif'; q.textBaseline = 'middle'; q.fillText(t, 78, 36, 300); q.strokeStyle = '#3a86b8'; q.lineWidth = 6; for (const y of [66, 80]) { q.beginPath(); for (let x = 8; x < 372; x += 4) q.lineTo(x, y + Math.sin(x * .07) * 5); q.stroke(); } }), 2.5, .6, 3.2, 1.42 - .1);
    S.lichter = []; for (const [f, x, y, k] of [['#ff3524', -1.45, 4.25, b + .5], ['#2bff6a', 1.45, 4.25, b + .5], ['#fff6e0', 0, 6.4, b + .3], ['#fff6e0', 0, 2.75, -.02]]) { const o = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), new THREE.MeshBasicMaterial({ color: f })); o.position.set(x, y, Z(k)); g.add(o); S.lichter.push(o); }
    S.segel = new THREE.Mesh(haut([0, 1, 2, 3, 4, 5, 6].map(i => { const x = -2.6 + i * 5.2 / 6; return [[x, 4.26 + .12 * Math.cos(x * .6), Z(.1)], [x, 4.26 + .12 * Math.cos(x * .6), Z(5.9)]]; })), pbr({ color: '#ded6c2', roughness: .95, side: THREE.DoubleSide })); S.segel.castShadow = true; g.add(S.segel); // Sonnensegel, bei Regen aufgezogen
    const schaum = schrift('', 128, 512, q => { // Kielwasser: aufgewühlter Streifen hinter der Schraube und zwei auslaufende Wellen
      for (let i = 0; i < 2600; i++) { const y = Math.random() ** 1.3 * 500, f = y / 512, rand = Math.random() < .5, x = 64 + (rand ? (Math.random() < .5 ? -1 : 1) * (20 + 36 * f + zz(-4, 4)) : (Math.random() + Math.random() - 1) * (16 + 16 * f)), r = zz(.8, rand ? 2.4 : 4); q.fillStyle = `rgba(255,255,255,${(1 - f) ** 1.6 * zz(.05, rand ? .32 : .4)})`; q.beginPath(); q.ellipse(x, y, r, r * zz(1, 2.6), 0, 0, 7); q.fill(); } });
    S.welle = new THREE.Mesh(new THREE.PlaneGeometry(12, 46).rotateX(-Math.PI / 2).translate(0, .09, L / 2 + 22.6), new THREE.MeshBasicMaterial({ map: schaum, transparent: true, depthWrite: false, opacity: 0, color: '#d5e0e3' })); S.welle.renderOrder = 3; g.add(S.welle);
    const saum = schrift('', 256, 64, q => { for (let i = 0; i < 1400; i++) { const x = Math.random() * 256, f = x / 256, m = 8 + 34 * f, y = m + (Math.random() + Math.random() - 1) * (4 + 12 * f), r = zz(.6, 2.2); q.fillStyle = `rgba(255,255,255,${(1 - f) * Math.min(1, f * 12) * zz(.05, .45)})`; q.beginPath(); q.ellipse(x, y, r * 2, r, 0, 0, 7); q.fill(); } });
    { const l = [], u = []; for (const s of [-1, 1]) { const R = [0, .15, .35, .6, 1].map(f => { const k = L - 1.7 - f * 15, x = bug(Math.min(k + .9, L)) * .97; return [[s * x, .1, Z(k)], [s * (x + 2.2), .1, Z(k)]]; }); haut(R).attributes.position.array.forEach(v => l.push(v)); [0, .15, .35, .6, 1].forEach((f, i, F) => { if (i) { const a = F[i - 1]; for (const q of [[a, 1], [a, 0], [f, 0], [a, 1], [f, 0], [f, 1]]) u.push(q[0], q[1]); } }); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(l, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); S.bugwelle = new THREE.Mesh(o, new THREE.MeshBasicMaterial({ map: saum, color: '#d5e0e3', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); S.bugwelle.renderOrder = 3; g.add(S.bugwelle); }
    szene.add(g);
  }
  /** Schiff an seinen Ort stellen und bewegen */
  function malen(S, dt, zeit, t) {
    const g = S.g; g.position.set(S.x, S.y + Math.sin(t * .9 + S.lang) * .025, S.z); g.rotation.set(Math.sin(t * .55 + S.lang) * .0025, -S.kurs, Math.sin(t * .7) * .006, 'YXZ'); const v = Math.abs(S.v || 0); S.welle.material.opacity = S.rueck ? 0 : Math.min(.95, v * .32); S.welle.visible = S.bugwelle.visible = v > .15 && !S.rueck; S.bugwelle.material.opacity = Math.min(.9, v * .3);
    for (const w of [S.welle, S.bugwelle]) w.material.color.set(['#d5e0e3', '#8d949c', '#2a3138', '#a3adb2'][zeit]); S.segel.visible = zeit === 3; const licht = zeit === 2 ? 1.1 : zeit === 1 ? .45 : zeit === 3 ? .25 : 0; S.seite.emissiveIntensity = licht; for (const l of S.lichter) l.visible = zeit > 0;
    const p = S.fahne.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = S.fahne0[i * 3]; p.array[i * 3 + 2] = Math.sin(x * 5 + t * 6) * .07 * -x; } p.needsUpdate = true;
  }
  /** Punkt auf dem Schiff: k vom Heck, q nach rechts, y über dem Wasser */
  const auf = (S, k, q, y) => { const l = k - S.lang / 2, s = Math.sin(S.kurs), c = -Math.cos(S.kurs); return [S.x + s * l - c * q, S.y + y, S.z + c * l + s * q]; };

  // ---------- Anleger
  let stege = null; function anleger() {
    stege = new THREE.Group(); const T = [], m = (g, f) => T.push([g, f]); // T in Weltkoordinaten minus Bezugspunkt je Anleger
    for (const h of HALT) {
      const w = pegel(h.s), n = h.kopf ? h.kopf : [-3352.4, 1131.5], g = new THREE.Group(); T.length = 0; g.position.set(n[0], 0, n[1]); h.g = g;
      if (h.kopf) {
        const y = w + 1, r = h.r, dx = h.land[0] - n[0], dz = h.land[1] - n[1], l = Math.hypot(dx, dz), a = Math.atan2(dx, dz), u = H(...h.land) + .06; const kopf = (b, ho, t, x, y1, z, f) => m(kiste(b, ho, t, x, y1, z).rotateY(-r), f); // Kopf längs zum Schiff (z), Steg zum Ufer
        kopf(2.3, .22, h.lang, 0, y - .11, 0, '#7d776c'); for (let i = 0; i < h.lang / .3; i++) kopf(2.24, .012, .05, 0, y + .004, -h.lang / 2 + i * .3, '#5f5a50'); const land = Math.sign(dx * Math.cos(r) + dz * Math.sin(r)) || 1; h.seite = land;
        for (const z of [-h.lang / 2 + .3, h.lang / 2 - .3]) { m(rohr(.24, 4.6, -land * .75, y - .6, z).rotateY(-r), '#23282b'); m(rohr(.27, .1, -land * .75, y + 1.72, z).rotateY(-r), '#e9b71c'); kopf(2.3, .07, .07, 0, y + 1.05, z * 1.04, '#c3c9cc'); kopf(2.3, .04, .04, 0, y + .55, z * 1.04, '#c3c9cc'); for (const x of [-1.1, 1.1]) kopf(.06, 1.05, .06, x, y + .53, z * 1.04, '#c3c9cc'); }
        for (const [z0, z1] of [[-h.lang / 2, -1.1], [1.1, h.lang / 2]]) { for (const q of [.55, 1.05]) kopf(.05, .05, z1 - z0, land * 1.1, y + q, (z0 + z1) / 2, '#c3c9cc'); for (const z of [z0, (z0 + z1) / 2, z1]) kopf(.06, 1.05, .06, land * 1.1, y + .53, z, '#c3c9cc'); }
        const teile = Math.ceil(l / 2), st = (y - u) / l; for (const [b, ho, q, hh, f] of [[1.7, .14, 0, -.07, '#7d776c'], [.05, .05, -.82, 1.05, '#c3c9cc'], [.05, .05, .82, 1.05, '#c3c9cc'], [.04, .04, -.82, .55, '#c3c9cc'], [.04, .04, .82, .55, '#c3c9cc']]) m(kiste(b, ho, Math.hypot(l - .9, st * (l - .9)), q, 0, 0).rotateX(Math.atan(st)).translate(0, (y + .0 + u) / 2 + hh, .45 + l / 2).rotateY(a), f);
        for (let i = 0; i <= teile; i++) for (const q of [-.82, .82]) { const s = .9 + (l - .9) * i / teile; m(rohr(.03, 1.1, q, y + (u - y) * s / l + .5, s).rotateY(a), '#c3c9cc'); }
      } else for (const z of [-7, 13]) m(rohr(.16, .55, 1.3, H(n[0], n[1] + z) + .27, z), '#23282b');
      const q = h.kopf ? [h.land[0] - n[0] + Math.sin(Math.atan2(h.land[0] - n[0], h.land[1] - n[1]) + 1.57) * 1.5, h.land[1] - n[1] + Math.cos(Math.atan2(h.land[0] - n[0], h.land[1] - n[1]) + 1.57) * 1.5] : [0, 0], b = H(n[0] + q[0], n[1] + q[1]); m(rohr(.045, 2.9, q[0], b + 1.4, q[1]), '#8c9296'); // Schild mit Fahrplan
      const o = new THREE.Mesh(netz(T), pbr({ vertexColors: true, roughness: .75 })); o.castShadow = o.receiveShadow = true; g.add(o);
      const karte = schrift(h.n, 512, 360, (c, t) => {
        c.fillStyle = '#f7f8f5'; c.fillRect(0, 0, 512, 360); c.fillStyle = GRUEN; c.fillRect(0, 0, 512, 96); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 56px Overpass,sans-serif'; c.fillText(t, 256, 52, 480); c.fillStyle = '#1b2a22'; c.font = '700 30px Overpass,sans-serif'; c.fillText('Weiße Flotte · nach Kettwig', 256, 130, 480);
        c.font = '500 27px Overpass,sans-serif'; const z = l => l.map(st => { const m = st * 60 + h.ab; return (m / 60 | 0) + '.' + String(m % 60).padStart(2, '0'); }).join('   '); c.textAlign = 'left'; c.fillText('Mo – Fr', 24, 180); c.fillText(z(ABFAHRT[0]), 24, 216, 464); c.fillText('Sa, So, Feiertag', 24, 268); c.fillText(z(ABFAHRT[1]), 24, 304, 464); });
      for (const s of [0, Math.PI]) { const e = new THREE.Mesh(new THREE.PlaneGeometry(1.15, .81), pbr({ map: karte, roughness: .6 })); const k = -h.kurs + s; e.position.set(q[0] + Math.sin(k) * .055, b + 2.35, q[1] + Math.cos(k) * .055); e.rotation.y = k; g.add(e); }
      stege.add(g);
    }
    szene.add(stege);
  }

  // ---------- Betrieb
    const A = { name: 'HEINRICH THÖNE', kurz: 'Heinrich Thöne', lang: 30, vorhang: 18, zu: .16, art: 'linie' }, B = { name: 'MÜLHEIM A.D. RUHR', kurz: 'Mülheim an der Ruhr', lang: 26, vorhang: 24, zu: .5, art: 'ruf' }, SCHNELL = [1, 3, 8], fremd = new Map();
  let jetzt = null; // Schiff, auf dem man selbst mitfährt
  const plaene = new Map(), plan = (S, ganz) => { const k = S.lang + (ganz ? 'g' : ''); if (!plaene.has(k)) plaene.set(k, runde(S.lang / 2 - 3, ganz)); return plaene.get(k); };
  /** Sekunde der laufenden Fahrt nach der Uhr oder null, wenn heute keine mehr fährt */
  function uhr() { const { tag, sek } = Fahrplan.jetzt(), w = (tag + 4) % 7, l = ABFAHRT[w === 0 || w === 6 || Fahrplan.feiertag(tag) ? 1 : 0], t = sek - l[0] * 3600; return t < 0 || t >= l.length * 7200 ? null : t % 7200; }
  /** Nächste planmäßige Abfahrt am Halt i Richtung Kettwig als Text */
  function naechste(i) { const { tag, sek } = Fahrplan.jetzt(), w = (tag + 4) % 7, l = ABFAHRT[w === 0 || w === 6 || Fahrplan.feiertag(tag) ? 1 : 0]; for (const st of l) { const m = st * 60 + HALT[i].ab; if (m * 60 > sek) return (m / 60 | 0) + '.' + String(m % 60).padStart(2, '0'); } return null; }
  const eigen = (S, P, t, f = 1) => { S.ab = S.her = null; S.frei = true; S.plan = P; S.t = t; S.stufe = f; S.wartet = 0; };
  /** Fahrplan verlassen: gleiche Stelle auf der kurzen Runde, die in Mintard wendet */
  function loesen(S) { if (S.frei) return; const G = plan(S, true), K = plan(S, false), q = stueck(G, S.t ?? 0); if (S.t == null) return eigen(S, K, 0); const i = G.e.indexOf(q), von = G.e.length - i, z = i < 7 ? K.e[i] : i < 9 ? K.e[8] : K.e[K.e.length - von] || K.e.at(-1); eigen(S, K, z.t0 + (S.t - q.t0) * (z.t1 - z.t0) / (q.t1 - q.t0)); }
  const wagen = S => ({ S, platz: () => [...auf(S, 3, 0, DECK + .02), S.kurs], mitte: () => [S.x, S.y, S.z, S.kurs], blick: [[27, 8.5], [46, 19]], bug: () => auf(S, S.lang - 1.2, 0, 4.1), tempo: () => S.v, titel: () => { const q = S.lage.q, z = nach(S); return ['MS ' + S.kurz, q.a === 'halt' && q.h >= 0 ? HALT[q.h].n : q.a === 'wende' ? 'wendet' : z === S.letzter ? 'wendet gleich' : z ? 'nächster Halt: ' + z.n : '']; } });
  /** Weg vom Ufer aufs Deck, S liegt am Halt h */
  function steg(S, h) { const [gx, gz] = h.kopf || h.land, l = auf(S, 3, 1, 0), m = auf(S, 3, 0, 0), s = Math.sign((gx - m[0]) * (l[0] - m[0]) + (gz - m[2]) * (l[2] - m[2])) || 1, y = h.kopf ? S.y + 1.02 : H(...h.land) + .1, w = [[h.land[0], H(...h.land) + .1, h.land[1]]]; if (h.kopf) w.push([h.kopf[0], y, h.kopf[1]]); w.push(auf(S, 3, s * (HALB + .75), h.kopf ? 1.03 : y - S.y + .05), auf(S, 3, s * (HALB - .3), DECK + .05)); return w; }
  const amHalt = (S, i) => S.lage && !S.her && S.lage.q.a === 'halt' && S.lage.q.h === i && !S.unterwegs;
  function schritt(S, dt) {
    const an = jetzt === S; if (!S.frei) { S.t = uhr(); if (S.t == null) S.lage = { q: { a: 'halt', h: 0, d: 1, t0: 0, t1: 1e9, s0: S.lang / 2 - 3, s1: S.lang / 2 - 3 }, s: S.lang / 2 - 3, w: 0, v: 0 }; else S.lage = lage(plan(S, true), S.t); }
    else { const q = stueck(S.plan, S.t), halt = q.a === 'halt', f = halt ? 1 : SCHNELL[S.stufe - 1] || S.stufe; let t = S.t + dt * f; if (halt && t >= q.t1) { if (an ? Fahrgast.rollt : S.ruf && (S.wartet += dt) < 90) t = q.t1 - .01; else S.ruf = false; } if (t >= S.plan.dauer) t -= S.plan.dauer; S.t = t; S.lage = lage(S.plan, t); }
    const q = S.lage.q, neu = q !== S.zuletzt && S.zuletzt; S.zuletzt = q; pose(S); if (S.ab) ablegen(S);
    if (S.her) { const a = S.her; S.t = S.plan.dauer - 14; S.wartet = 0; a.t += dt; const f = weich(a.t / 26); S.x = a.x + (S.x - a.x) * weich(f * 1.25); S.z = a.z + (S.z - a.z) * f; S.kurs = Math.PI; S.v = f < 1 ? 2 : 0; if (f >= 1) S.her = null; }
    if (q.a === 'halt' && q.h >= 0) S.letzter = HALT[q.h];
    if (an && neu) { if (q.a === 'halt' && q.h >= 0) { melden(HALT[q.h].n); Klang.gong && Klang.gong(1); } else if (q.a === 'fahrt') { const z = nach(S); if (z) melden(z === S.letzter ? 'Das Schiff wendet gleich und fährt zurück' : 'Nächster Halt: ' + z.n); if (q.t0 === 0 || q.s0 < 100) Klang.horn && Klang.horn(4); } else if (q.a === 'wende') melden('Das Schiff wendet'); }
    if (an && !S.frei && q === plan(S, true).e[6]) { loesen(S); } // hinter Mintard bleibt man in Mülheim: das Schiff wendet
  }
  const nach = S => { const P = S.frei ? S.plan : plan(S, true), i = P.e.indexOf(S.lage.q); for (let k = i + 1; k < i + 9; k++) { const e = P.e[k % P.e.length]; if (e.a === 'halt' && e.h >= 0) return HALT[e.h]; } return null; };
  /** Das zweite Schiff an den Halt i holen: es kommt aus etwa 400 m Entfernung */
  function rufen(i) {
    if (!i && !B.frei && B.x != null) { const x = B.x, z = B.z; eigen(B, plan(B, false), 0); B.t = B.plan.dauer - 14; B.lage = lage(B.plan, B.t); B.her = { x, z, t: 0 }; B.ruf = true; B.ziel = 0; melden('Die Mülheim an der Ruhr kommt herüber'); return; } // liegt schon gegenüber
    const P = plan(B, false), q = P.e.find(e => e.a === 'halt' && e.h === i && e.d === 1), v = P.e[P.e.indexOf(q) - 1]; eigen(B, P, Math.max(v.t0 + 1, v.t1 - (i ? 150 : 200)), 5); B.ruf = true; B.ziel = i; melden('Die Mülheim an der Ruhr ist gleich da'); }
  /** Vom Liegeplatz gegenüber dem Wasserbahnhof: erst geradeaus an der Heinrich Thöne vorbei, dann auf den gewohnten Weg */
  function ablegen(S) {
    const a = S.ab, q = S.lage.q, d = q.a === 'fahrt' && q.d === 1 ? S.lage.s - q.s0 : 0; if (d > 125) { S.ab = null; return; }
    const ort = e => { const s = a.s + e, m = punkt(s), u = punkt(s - 8), o = punkt(s + 8), k = Math.atan2(o[0] - u[0], -(o[1] - u[1])), r = seitlich(s, 1), f = weich((e - 20) / 60); return [a.x + (m[0] + Math.cos(k) * r - a.x) * f, m[1] + Math.sin(k) * r + (a.z - a.z0) * (1 - weich(e / 120))]; };
    [S.x, S.z] = ort(d); if (d > 0) { const u = ort(d - 5), o = ort(d + 5); S.kurs = Math.atan2(o[0] - u[0], -(o[1] - u[1])); } else S.kurs = Math.PI;
  }
  /** Am Liegeplatz geradewegs vom Ufer an Bord */
  function vomUfer(R) {
    const S = B, s = Math.sign((R.x - S.x) * -Math.cos(S.kurs + Math.PI) + (R.z - S.z) * -Math.sin(S.kurs + Math.PI)) || 1, u = auf(S, 3, s * (HALB + 2.4), 0), y = H(u[0], u[2]) + .1, weg = [[u[0], y, u[2]], auf(S, 3, s * (HALB + .5), Math.max(DECK + .05, y - S.y)), auf(S, 3, s * (HALB - .3), DECK + .05)], x = S.x, z = S.z;
    eigen(S, plan(S, false), 0); S.lage = lage(S.plan, 0); const s0 = S.lage.s; pose(S); S.ab = { x, z, z0: S.z, s: s0, weg, kurs: s > 0 ? Math.PI / 2 : -Math.PI / 2 }; S.t = S.plan.dauer - 14; S.lage = lage(S.plan, S.t); S.x = x; S.z = z; S.kurs = Math.PI; S.stufe = 1; S.ruf = false; jetzt = S; Fahrgast.ein(wagen(S), weg, R); melden(`Willkommen an Bord der ${S.kurz}`);
  }
  /** Vom Menü aus: das zweite Schiff liegt an seinem Platz, davor am Ufer steht man bereit: [x, z, kurs, höhe] */
  const LIEGT = { x: -3332.9, z: 1096, y: 36.8 };
  function bereitlegen() { strecke(); if (jetzt) { jetzt.stufe = 1; jetzt = null; } B.frei = false; B.ruf = false; B.ab = B.her = null; Object.assign(B, LIEGT, { kurs: Math.PI, v: 0, lage: null }); const u = auf(B, 3, -HALB - 3.4, 0); return [u[0], u[2], -Math.PI / 2, H(u[0], u[2])]; }
  const anBord = R => vomUfer(R);
  function einsteigen(S, i, R) { const h = HALT[i]; jetzt = S; S.ruf = false; S.stufe = 1; if (S.t == null) { eigen(S, plan(S, false), 0); S.t = S.plan.dauer - 14; } Fahrgast.ein(wagen(S), steg(S, h), R); const r = S.frei ? 0 : S.lage.q.t1 - S.t; melden(r > 60 ? `Abfahrt in ${Math.round(r / 60)} Minuten – Gas geben: sofort` : `Willkommen an Bord der ${S.kurz}`); }
  function aussteigen(S, i, R) { if (S.ab) { const w = S.ab.weg, k = S.ab.kurs, u = w[0]; Fahrgast.aus([...[...w].reverse(), [u[0] + Math.sin(k) * 1.6, u[1], u[2] - Math.cos(k) * 1.6]], k, () => { jetzt = null; S.frei = false; S.ab = null; R.deck = false; }); return; } const h = HALT[i], l = H(...h.land) + .1, k = h.kurs; Fahrgast.aus([...steg(S, h).reverse(), [h.land[0] + Math.sin(k) * 1.6, l, h.land[1] - Math.cos(k) * 1.6]], k, () => { jetzt = null; R.deck = false; S.stufe = 1; }); }
  function schneller(S) { if (!S.frei) loesen(S); S.stufe = S.stufe % 3 + 1; melden(['Normale Fahrt', 'Dreimal so schnell', 'Achtmal so schnell'][S.stufe - 1]); }

  // ---------- Leute an Bord
  let leute = []; const PLAETZE = [[.95, -1.35], [.95, .55], [.95, 1.3], [5.35, -1.2], [5.35, -.45], [5.35, 1.35]];
  function besatzung(S, nah) { if (nah && !S.leute) S.leute = PLAETZE.filter(() => Math.random() < .75).map(([k, q]) => { const art = Math.random() < .5 ? 'mann' : 'frau'; return { art, k, q, gr: art === 'mann' ? zz(.97, 1.03) : zz(.93, .99), ph: 0, weite: 0, sitz: 1, saat: Math.random(), von: 'flotte', nick: 0 }; }); if (!nah) return; for (const P of S.leute) { [P.x, P.y, P.z] = auf(S, P.k, P.q, DECK + .02); P.kurs = S.kurs + (P.k < 3 ? 0 : Math.PI); leute.push(P); } }

  function bild(dt, R, zeit, faehrt, freunde, t, gas) {
    strecke(); leute = []; schritt(A, dt); if (B.frei) schritt(B, dt); else { Object.assign(B, LIEGT); B.kurs = Math.PI; B.v = 0; B.lage = null; }
    if (jetzt && !Fahrgast.dabei) { jetzt.stufe = 1; jetzt = null; } // durch Springen oder Zurücksetzen von Bord
    for (const S of [A, B]) { const w = Math.hypot(S.x - R.x, S.z - R.z); if (S.frei && jetzt !== S && !S.ruf && (w > 850 || S === B && w > 420 && S.lage.q.a !== 'halt')) { S.frei = false; S.leute = null; S.zuletzt = null; } if (w > 1300) { if (S.g) S.g.visible = false; continue; } if (!S.g) bauen(S); S.g.visible = true; malen(S, dt, zeit, t); besatzung(S, w < 160 && zeit !== 2); }
    // Freunde auf einem eigenen Schiff
    const belegt = new Set(); for (const p of freunde || []) { if (p.kanu || Math.hypot(p.x - R.x, p.z - R.z) > 900 || untergrund(p.x, p.z) !== 'wasser' || Math.abs(p.y - 38.6) > 1.1 || [A, B].some(S => S.g && Math.hypot(S.x - p.x, S.z - p.z) < 14)) continue; let F = fremd.get(p.id); if (!F) { F = { ...B, name: B.name, g: null, lage: null, frei: false, leute: null }; bauen(F); fremd.set(p.id, F); } const l = F.lang / 2 - 3; F.kurs = p.kurs; F.x = p.x + Math.sin(p.kurs) * l; F.z = p.z - Math.cos(p.kurs) * l; F.y = p.y - DECK - .02; F.v = 3; malen(F, dt, zeit, t); belegt.add(p.id); }
    for (const [id, F] of fremd) F.g.visible = belegt.has(id);
    if (!stege && HALT.some(h => Math.hypot(h.land[0] - R.x, h.land[1] - R.z) < 900 && kachelBei(...h.land))) anleger(); if (stege) for (const h of HALT) h.g.visible = Math.hypot(h.land[0] - R.x, h.land[1] - R.z) < 900;
    const nah = [A, B].filter(S => S.g && S.g.visible).reduce((a, S) => { const w = Math.hypot(S.x - R.x, S.z - R.z); return Math.max(a, (jetzt === S ? .8 : 1) * (S.v > .1 || jetzt === S ? 1 : .35) * Math.max(0, 1 - w / 130) ** 2); }, 0); Klang.schiff && Klang.schiff(faehrt ? nah : 0);
    Fahrgast.bild(dt, R); if (!faehrt) return;
    if (jetzt) {
      if (!Fahrgast.sitzt) return; const S = jetzt, q = S.lage.q; if (q.a === 'halt' && q.h >= 0) { Tun.biete(`Aussteigen · ${HALT[q.h].n}`, () => aussteigen(S, q.h, R)); if (gas) { loesen(S); const p = stueck(S.plan, S.t); if (p.a === 'halt') S.t = Math.max(S.t, p.t1 - .05); } } else Tun.biete(S.stufe > 2 && S.frei ? 'Normal weiterfahren' : 'Schneller', () => schneller(S)); return;
    }
    // Auch vom Ufer direkt neben einem liegenden Schiff, nicht nur am Anleger selbst
    for (const S of [A, B]) {
      if (!S.g || !S.g.visible) continue; const liegt = S === B && !B.frei, i = liegt ? 0 : HALT.findIndex((h, i) => amHalt(S, i)); if (i < 0 || !liegt && !(S.frei || S.lage.q.t1 - (S.t ?? 0) > 9)) continue;
      const dx = R.x - S.x, dz = R.z - S.z, s = Math.sin(S.kurs), c = -Math.cos(S.kurs), w = Math.hypot(Math.max(0, Math.abs(dx * s + dz * c) - S.lang / 2), Math.max(0, Math.abs(dx * -c + dz * s) - HALB)); if (w > 9 || !liegt && Math.hypot(HALT[i].land[0] - R.x, HALT[i].land[1] - R.z) <= 11) continue;
      Tun.biete(`Einsteigen · ${S.kurz}`, () => liegt ? vomUfer(R) : einsteigen(S, i, R), w); return;
    }
    for (const [i, h] of HALT.entries()) {
      const w = Math.hypot(h.land[0] - R.x, h.land[1] - R.z); const rufbar = !B.frei || !B.ruf && jetzt !== B && Math.hypot(B.x - R.x, B.z - R.z) > 250; if (w > 11) { if (w > 60) h.gesagt = false; else if (rufbar && (i || R.x < h.land[0] + 9) && ![A, B].some(S => amHalt(S, i))) Tun.biete('Schiff rufen', () => rufen(i), 4 + w * .1); continue; } const da = [A, B].find(S => amHalt(S, i) && Math.hypot(S.x - h.land[0], S.z - h.land[1]) < 40);
      if (!h.gesagt && !da) { h.gesagt = true; const n = naechste(i); melden(n ? `${h.n}: nächstes Schiff um ${n} Uhr` : `${h.n}: heute fährt kein Linienschiff mehr, aber du kannst ein Schiff rufen`); }
      if (da) { if (da.frei || da.lage.q.t1 - (da.t ?? 0) > 9) Tun.biete(`Einsteigen · ${da.kurz}`, () => einsteigen(da, i, R), w); } else if (rufbar) Tun.biete('Schiff rufen', () => rufen(i), w);
    }
  }
  return { bild, rufen, HALT, A, B, lage, plan, strecke, punkt, pose, pegel, uhr, naechste, einsteigen, bereitlegen, anBord, melder: f => melden = f, get leute() { return leute; }, get jetzt() { return jetzt; }, get stege() { return stege; } };
})();
