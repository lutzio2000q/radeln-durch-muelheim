'use strict';
// Robotaxi: flacher Zweisitzer ohne Lenkrad und Fahrer, mit Flügeltüren. Die Robotaxis fahren im Verkehr mit (verkehr.js). Hier stehen die Form und das eigene Taxi: rufen, einsteigen, Ziel im Stadtplan wählen oder eine Stadtrundfahrt machen (Halte in stadtrundfahrt.js), aussteigen.
// Wege sucht es im Straßennetz aus daten/fahrnetz.json (werkzeuge/2q_fahrnetz.py); auf der Straße fährt es wie der Taxibus (verkehr.js).
const Robotaxi = (() => {
  const MASS = { LANG: 4.3, VORN: .82, RAD: 2.72, HINTEN: .76, HALB: .93 }, GOLD = '#b98d45', GLANZ = [.26, .55, 0], GLAS = [.06, .1, 0], DUNKEL = '#1b1c1e', RADX = [1.33, -1.39];
  const klemme = (v, a, b) => Math.min(b, Math.max(a, v)), weich = f => { f = klemme(f, 0, 1); return f * f * (3 - 2 * f); };

  // ---------- Form: Querschnitte entlang der Länge, vorn ist +x, rechts +z
  // x, Unterkante, halbe Breite, Gürtellinie, halbe Breite der Dachkante, Scheitel
  const SCHNITT = [[-2.15, .40, .74, .80, .60, .84], [-2.1, .33, .81, .85, .63, .91], [-2, .28, .87, .88, .64, .965], [-1.85, .25, .895, .89, .635, 1.02], [-1.65, .23, .91, .885, .62, 1.085], [-1.45, .22, .92, .875, .605, 1.145], [-1.25, .21, .92, .862, .59, 1.2], [-1.05, .2, .92, .85, .58, 1.248], [-.8, .2, .918, .835, .57, 1.292], [-.55, .2, .915, .82, .565, 1.32], [-.3, .2, .913, .808, .565, 1.332], [0, .2, .912, .796, .572, 1.32], [.25, .2, .913, .788, .588, 1.277], [.5, .2, .915, .78, .612, 1.2], [.75, .2, .918, .772, .648, 1.108], [1, .2, .92, .765, .7, 1.012], [1.15, .2, .92, .76, .735, .955], [1.35, .205, .92, .752, .745, .905], [1.55, .21, .915, .744, .74, .87], [1.75, .22, .9, .732, .725, .838], [1.9, .24, .875, .718, .69, .808], [2.02, .27, .835, .7, .64, .775], [2.1, .31, .77, .68, .57, .74], [2.15, .37, .68, .655, .48, .7]];
  const GROB = [0, 2, 4, 7, 10, 12, 15, 16, 18, 20, 23];
  /** Ein Querschnitt als Ring von rechts unten über das Dach nach links unten */
  function ring([x, u, w, g, k, o]) { const f = x > 1.1 ? .55 : x < -1.85 ? .6 : .87, d = g + (o - g) * f, r = [[w * .86, u], [w * .985, u + .1], [w, (u + g) / 2 + .03], [w * .982, g], [k, d], [k * .55, o - (o - d) * .26], [0, o]]; return [...r, ...r.slice(0, 6).reverse().map(([z, y]) => [-z, y])].map(([z, y]) => [x, y, z]); }
  const netz3 = () => ({ p: [], n: [], c: [], r: [] }), farbe = new THREE.Color();
  function geometrie(l) { const g = new THREE.BufferGeometry(), a = k => new THREE.Float32BufferAttribute(l.flatMap(o => o[k]), 3); g.setAttribute('position', a('p')); g.setAttribute('normal', a('n')); g.setAttribute('color', a('c')); g.setAttribute('rm', a('r')); return g; }
  const ausForm = teile => { const g = form(teile), a = n => [...g.attributes[n].array]; return { p: a('position'), n: a('normal'), c: a('color'), r: a('rm') }; };
  /** Haut des Wagens, sortiert nach Teilen: lack, glas, dazu bei offen = true die Türen rechts (r…) und links (l…) mit Innenseite */
  function haut(grob, offen) {
    const P = (grob ? GROB : SCHNITT.map((_, i) => i)).map(i => ring(SCHNITT[i])), n = P.length, m = P[0].length, T = { lack: netz3(), glas: netz3(), rlack: netz3(), rglas: netz3(), llack: netz3(), lglas: netz3() };
    const N = P.map((R, i) => R.map((_, j) => { const a = P[Math.max(0, i - 1)][j], b = P[Math.min(n - 1, i + 1)][j], c = R[Math.max(0, j - 1)], d = R[Math.min(m - 1, j + 1)], u = b.map((v, k) => v - a[k]), w = d.map((v, k) => v - c[k]), x = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...x) || 1; return x.map(v => v / l); }));
    const eck = (t, p, q, f, art) => { t.p.push(...p); t.n.push(...q); farbe.set(f); t.c.push(farbe.r, farbe.g, farbe.b); t.r.push(...art); };
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) {
      const s = j < 6 ? j : 11 - j, x = (P[i][0][0] + P[i + 1][0][0]) / 2, scheibe = s === 3 ? x > -1.05 && x < 1 : s > 3 && x > 0 && x < 1.15, tuer = offen && s > 0 && s < 4 && x > -.55 && x < 1, t = T[(tuer ? j < 6 ? 'r' : 'l' : '') + (scheibe ? 'glas' : 'lack')], f = scheibe ? '#0b1013' : s ? GOLD : DUNKEL, art = scheibe ? GLAS : s ? GLANZ : [.7, 0, 0];
      for (const [a, b] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]]) eck(t, P[a][b], N[a][b], f, art);
      if (offen && !scheibe) for (const [a, b] of [[i, j], [i + 1, j + 1], [i + 1, j], [i, j], [i, j + 1], [i + 1, j + 1]]) eck(t, P[a][b].map((v, k) => v - N[a][b][k] * .03), N[a][b].map(v => -v), '#4d453a', [.85, 0, 0]);
    }
    for (const i of [0, n - 1]) { const v = i ? 1 : -1, M = [P[i][0][0], .6, 0]; for (let j = 0; j < m; j++) { const a = P[i][j], b = P[i][(j + 1) % m]; for (const p of i ? [M, b, a] : [M, a, b]) eck(T.lack, p, [v, 0, 0], GOLD, GLANZ); } } return T;
  }
  const rund = new THREE.CylinderGeometry(1, 1, 1, 26, 1), bogen = new THREE.CylinderGeometry(1, 1, 1, 18, 1, false, Math.PI / 2 - .18, Math.PI + .36); // Rad; Radkasten: nur die obere Hälfte
  const spiegeln = f => [1, -1].flatMap(f);
  /** Räder mit glatten Deckeln, Lichtleisten, Kennzeichen, Heck; fein = mit allen Kleinigkeiten */
  function anbau(fein) {
    const R = Math.PI / 2, rad = fein ? rund : rohr, l = [[kiste, '#141517', [0, .235, 0], [3.5, .05, 1.42], PLA]];
    for (const x of RADX) l.push(...spiegeln(s => [[bogen, '#0c0d0e', [x, .345, s * .905], [.405, .05, .405], [.9, 0, 0], [R, 0, 0]], [rad, '#17181a', [x, .335, s * .85], [.335, .19, .335], [.85, 0, 0], [R, 0, 0]], [rad, '#a37d3e', [x, .335, s * .943], [.272, .012, .272], GLANZ, [R, 0, 0]], ...(fein ? [[rohr, '#1b1c1e', [x, .335, s * .95], [.055, .012, .055], PLA, [R, 0, 0]], ...[0, 1, 2, 3, 4].map(i => { const w = i * Math.PI * .4; return [kiste, '#6f5325', [x + Math.cos(w) * .16, .335 + Math.sin(w) * .16, s * .95], [.15, .012, .006], PLA, [0, 0, w]]; })] : [])]));
    l.push([kiste, '#fff6dc', [2.152, .625, 0], [.02, .028, 1.12], [.2, 0, 9]], ...spiegeln(s => [[kiste, '#fff6dc', [2.126, .628, s * .635], [.05, .028, .15], [.2, 0, 9], [0, s * .3, 0]]])); // Lichtleiste vorn
    l.push([kiste, '#b01212', [-2.156, .72, 0], [.02, .035, 1.24], [.3, 0, 1.6]], ...spiegeln(s => [[kiste, '#b01212', [-2.132, .722, s * .665], [.05, .035, .11], [.3, 0, 1.6], [0, s * -.3, 0]]]));
    l.push([kiste, '#141517', [2.13, .42, 0], [.05, .1, 1.05], PLA], [kiste, '#141517', [-2.14, .44, 0], [.05, .12, 1.25], PLA], ...[2.162, -2.168].map(x => [kiste, '#f1f1ec', [x, x > 0 ? .5 : .56, 0], [.012, .1, .5], PLA]));
    if (fein) {
      l.push(...[2.166, -2.172].map(x => [kiste, '#1d3f94', [x, x > 0 ? .5 : .56, x > 0 ? -.232 : .232], [.012, .1, .034], PLA]), ...[-1.2, -1.36, -1.52, -1.68].map((x, i) => [kiste, '#3a2f1e', [x, 1.222 - i * .048, 0], [.085, .012, .8 - i * .03], PLA, [0, 0, .29]])); // Kennzeichen, Lamellen statt Heckscheibe
      l.push(...spiegeln(s => [...[1, -.55].map(x => [kiste, '#57431f', [x, .53, s * .917], [.012, .46, .008], PLA]), [kiste, '#57431f', [.22, .27, s * .905], [1.56, .012, .012], PLA], [kiste, '#141517', [1.12, .74, s * .915], [.13, .035, .03], PLA], [kiste, '#57431f', [-.4, .72, s * .915], [.2, .02, .008], PLA]])); // Türfugen, Kameras statt Spiegel, Griffmulde
    } return l;
  }
  /** „TAXI“ auf beiden Türen */
  const schriftzug = () => { const o = ausForm(taxiSchrift(.916, .5, .15, '#33270f')); for (const k of ['p', 'n']) for (let i = 0; i < o[k].length; i += 3) { const x = o[k][i]; o[k][i] = -o[k][i + 2]; o[k][i + 2] = x; } for (let i = 0; i < o.p.length; i += 3) o.p[i] += .25; return o; };
  /** Ganzer Wagen in einem Netz, für den Verkehr und die Taxistände */
  FORMEN.robotaxi = () => { const h = haut(false, false); return geometrie([h.lack, h.glas, ausForm(anbau(true)), schriftzug()]); };
  FORMEN.robotaxiFern = () => { const h = haut(true, false); return geometrie([h.lack, h.glas, ausForm(anbau(false))]); };
  const BREMSE = [[kiste, '#ffffff', [-2.166, .72, 0], [.014, .07, 1.26]], ...spiegeln(s => [[kiste, '#ffffff', [-2.146, .722, s * .67], [.05, .07, .11], PLA, [0, s * -.3, 0]]]), [kiste, '#ffffff', [-1.06, 1.262, 0], [.05, .045, .5]]]; // Leiste und dritte Leuchte am Dach
  FORMEN.robotaxiBremse = () => form(BREMSE);
  const BREMSROT = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(2.2, .02, .015) }); // auch am Tag deutlich heller als das Rücklicht

  // ---------- Das gerufene Taxi: Türen und Scheiben einzeln, innen zwei Sitze und ein Bildschirm, hinten der Fahrradträger auf der Anhängerkupplung
  const ANGEL = [.98, .9, .8], TRAEGER = [-2.45, .5]; let teile = null;
  function bauen() {
    if (!teile) {
      const h = haut(false, true), zu = l => geometrie(l), weg = (o, s) => { const q = { ...o, p: o.p.map((v, i) => v - [ANGEL[0], ANGEL[1], s * ANGEL[2]][i % 3]) }; return q; }, text = schriftzug(), halb = s => { const o = netz3(); for (let i = 0; i < text.p.length; i += 9) if (text.p[i + 2] * s > 0) for (const k of 'pncr') o[k].push(...text[k].slice(i, i + 9)); return o; };
      const innen = [[kiste, '#26231f', [-.1, .27, 0], [2.5, .05, 1.6], [.9, 0, 0]], [kiste, '#26231f', [-1, .62, 0], [.06, .75, 1.5], [.9, 0, 0]], ...spiegeln(s => [[kiste, '#d8cdb9', [-.38, .4, s * .37], [.62, .18, .62], [.8, 0, 0], [0, 0, .1]], [kiste, '#d8cdb9', [-.78, .7, s * .37], [.16, .62, .6], [.8, 0, 0], [0, 0, .28]], [kiste, '#c4b79f', [-.92, 1.06, s * .37], [.1, .17, .3], [.8, 0, 0], [0, 0, .28]]]), [kiste, '#d8cdb9', [-.4, .5, 0], [.55, .1, .12], [.8, 0, 0]],
        [kiste, '#2b2823', [.98, .72, 0], [.42, .1, 1.5], [.7, 0, 0], [0, 0, -.12]], [kiste, '#bfb298', [.78, .68, 0], [.05, .05, 1.5], [.7, 0, 0]], [kiste, '#0b0d0f', [.7, .8, 0], [.025, .28, .5], [.2, 0, 0], [0, 0, -.2]], [kiste, '#3f86b8', [.684, .8, .06], [.012, .22, .32], [.3, 0, 1.4], [0, 0, -.2]], [kiste, '#d9dde0', [.684, .8, -.17], [.012, .22, .1], [.3, 0, 1.2], [0, 0, -.2]], [kiste, '#f2b632', [.676, .8, .05], [.01, .17, .018], [.3, 0, 2.6], [.35, 0, -.2]], ...spiegeln(s => [[kiste, '#ffe2ad', [.2, .3, s * .74], [1.3, .012, .02], [.4, 0, 5]]])]; // der Bildschirm zeigt den Weg
      const [TX, TY] = TRAEGER, traeger = [[kugelF, '#8f9499', [-2.24, .43, 0], [.028, .028, .028], MET], [rohr, '#26282b', [-2.18, .36, 0], [.024, .16, .024], MET, [0, 0, .9]], [kiste, '#1d1f21', [-2.27, .45, 0], [.13, .09, .1], PLA], [kiste, '#2a2d30', [-2.42, .43, 0], [.36, .05, .07], MET], // Kupplungskugel, Klemme, Ausleger
        ...spiegeln(s => [[kiste, '#2a2d30', [TX, .43, s * .3], [.05, .05, .62], MET], [kiste, '#3a3e42', [TX, TY - .015, s * .56], [.11, .02, .56], MET], ...[-1, 1].map(e => [kiste, '#3a3e42', [TX + e * .05, TY + .012, s * .56], [.012, .05, .56], MET]), [kiste, '#0f1011', [TX, TY + .05, s * .56], [.135, .03, .045], PLA], [rohr, '#c3c8cc', [-2.31, .8, s * .2], [.016, .72, .016], MET], [kiste, '#b01212', [-2.665, .38, s * .62], [.03, .11, .2], [.3, 0, 1.6]], [kiste, '#d98a1a', [-2.665, .38, s * .475], [.03, .11, .08], [.3, 0, 0]]]), // Schienen mit Spanngurten, Haltebügel, Rücklichter
        [rohr, '#c3c8cc', [-2.31, 1.16, 0], [.016, .432, .016], MET, [Math.PI / 2, 0, 0]], [rohr, '#c3c8cc', [-2.38, 1.12, .06], [.013, .17, .013], MET, [0, 0, 1.15]], [kiste, '#0f1011', [TX, 1.085, .06], [.07, .08, .07], PLA], [kiste, '#17181a', [-2.64, .38, 0], [.035, .15, 1.5], PLA], [kiste, '#2a2d30', [-2.56, .42, 0], [.18, .04, .3], MET], [kiste, '#f1f1ec', [-2.661, .38, 0], [.012, .1, .5], PLA], [kiste, '#1d3f94', [-2.664, .38, .232], [.012, .1, .034], PLA]]; // Haltearm am Rahmen, Leuchtenträger mit Kennzeichen
      teile = { rumpf: zu([h.lack, ausForm(anbau(true)), ausForm(innen), ausForm(traeger)]), glas: zu([h.glas]), tuer: [1, -1].map(s => zu([weg(h[s > 0 ? 'rlack' : 'llack'], s), weg(halb(s), s)])), tglas: [1, -1].map(s => zu([weg(h[s > 0 ? 'rglas' : 'lglas'], s)])), bremse: form([...BREMSE, [kiste, '#ffffff', [-2.672, .485, 0], [.03, .045, 1.36]], ...spiegeln(s => [[kiste, '#ffffff', [-2.684, .38, s * .62], [.012, .13, .22]]])]), scheibe: pbr({ color: '#0d1417', roughness: .05, transparent: true, opacity: .5, side: THREE.DoubleSide, depthWrite: false }, null, 'scheibe'), rot: BREMSROT }; // die Leuchten am Träger bremsen mit, denn das Rad verdeckt die Leiste
    }
    const g = new THREE.Group(), m = (geo, mat, wo = g, s = true) => { const o = new THREE.Mesh(geo, mat); o.castShadow = o.receiveShadow = s; wo.add(o); return o; }; m(teile.rumpf, dingMat); m(teile.glas, teile.scheibe, g, false); g.bremse = m(teile.bremse, teile.rot, g, false); g.bremse.visible = false;
    g.tueren = [1, -1].map((s, i) => { const t = new THREE.Group(); t.position.set(ANGEL[0], ANGEL[1], s * ANGEL[2]); g.add(t); m(teile.tuer[i], dingMat, t); m(teile.tglas[i], teile.scheibe, t, false); return t; }); g.auf = 0; return g;
  }
  /** Flügeltüren: schwenken nach oben und etwas nach außen; f = 0 zu, 1 offen */
  function tueren(g, f) { f = weich(f); g.tueren.forEach((t, i) => t.rotation.set((i ? -1 : 1) * .42 * f, 0, -1.08 * f)); }

  // ---------- Straßennetz und Wegsuche
  let netz = null, laedt = null;
  function netzLaden() {
    return laedt ??= holen('fahrnetz.json').then(d => {
      const raus = Array.from({ length: d.k.length / 2 }, () => []), rein = raus.map(() => []), E = d.s.map(([a, b, ein, t, l], i) => {
        let x = d.k[a * 2], z = d.k[a * 2 + 1]; const p = [[x / 10, z / 10]], s = [0]; for (let j = 0; j < l.length; j += 2) p.push([(x += l[j]) / 10, (z += l[j + 1]) / 10]); p.push([d.k[b * 2] / 10, d.k[b * 2 + 1] / 10]); for (let j = 1; j < p.length; j++) s.push(s[j - 1] + Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1]));
        raus[a].push([i, 1]); rein[b].push([i, 1]); if (!ein) { raus[b].push([i, -1]); rein[a].push([i, -1]); } return { a, b, ein, t: t / 10, p, s, lang: s[s.length - 1] };
      }); return netz = { E, raus, rein };
    }).catch(e => { laedt = null; throw e; });
  }
  const bei = (e, f) => { let i = 1; while (i < e.s.length - 1 && e.s[i] < f) i++; const l = e.s[i] - e.s[i - 1] || 1, q = klemme((f - e.s[i - 1]) / l, 0, 1), [a, b] = [e.p[i - 1], e.p[i]]; return { x: a[0] + (b[0] - a[0]) * q, z: a[1] + (b[1] - a[1]) * q, ux: (b[0] - a[0]) / l, uz: (b[1] - a[1]) / l }; };
  /** Nächste Stelle im Netz: { i, f: Meter ab Anfang, d: Abstand, r: Fahrtrichtung, bei der man rechts steht } */
  function naechste(x, z, weit) {
    let best = null; netz.E.forEach((e, i) => { for (let j = 1; j < e.p.length; j++) { const [ax, az] = e.p[j - 1], dx = e.p[j][0] - ax, dz = e.p[j][1] - az, l2 = dx * dx + dz * dz; if (!l2) continue; const q = klemme(((x - ax) * dx + (z - az) * dz) / l2, 0, 1), ex = x - ax - dx * q, ez = z - az - dz * q, d = Math.hypot(ex, ez); if (d < weit) { weit = d; best = { i, f: e.s[j - 1] + Math.sqrt(l2) * q, d, r: -ex * dz + ez * dx < 0 && !e.ein ? -1 : 1 }; } } }); return best;
  }
  /** Nicht genau auf der Kreuzung halten */
  const abseits = o => { const l = netz.E[o.i].lang; o.f = l > 24 ? klemme(o.f, 10, l - 10) : l / 2; return o; };
  const knick = ([i, r], [j, q]) => { const a = netz.E[i], b = netz.E[j], u = bei(a, r > 0 ? a.lang : 0), v = bei(b, q > 0 ? 0 : b.lang); return Math.atan2((u.ux * v.uz - u.uz * v.ux) * r * q, (u.ux * v.ux + u.uz * v.uz) * r * q); }; // rechts herum positiv
  const danach = ([i, r]) => { const e = netz.E[i], l = netz.raus[r > 0 ? e.b : e.a], w = l.filter(k => k[0] !== i || k[1] === r); return w.length ? w : l; };
  /** Schnellster Weg vom Ende des Stücks k zum Stück ziel.i, als Folge von [Stück, Richtung]; Wenden nur, wo die Straße endet oder es sonst ein großer Umweg wäre */
  function weg(k, ziel) {
    const n = netz.E.length * 2, zeit = new Float64Array(n).fill(1e9), vor = new Int32Array(n).fill(-1), H2 = [], id = ([i, r]) => i * 2 + (r < 0 ? 1 : 0);
    const rein = (t, q) => { let i = H2.push([t, q]) - 1; while (i) { const p = i - 1 >> 1; if (H2[p][0] <= H2[i][0]) break; [H2[p], H2[i]] = [H2[i], H2[p]]; i = p; } }, raus = () => { const o = H2[0], l = H2.pop(); if (H2.length) { H2[0] = l; for (let i = 0; ;) { let c = i * 2 + 1; if (c >= H2.length) break; if (c + 1 < H2.length && H2[c + 1][0] < H2[c][0]) c++; if (H2[i][0] <= H2[c][0]) break; [H2[i], H2[c]] = [H2[c], H2[i]]; i = c; } } return o; };
    const weiter = (k, t, von) => { const e = netz.E[k[0]]; for (const q of netz.raus[k[1] > 0 ? e.b : e.a]) { const um = q[0] === k[0] && q[1] !== k[1], w = Math.abs(knick(k, q)), c = t + netz.E[q[0]].t * (q[0] === ziel.i ? .5 : 1) + (um ? netz.raus[k[1] > 0 ? e.b : e.a].length > 1 ? 80 : 45 : w > 2 ? 60 : w > .6 ? knick(k, q) < 0 ? 5 : 3 : .6) + (q[0] === ziel.i && q[1] !== ziel.r ? 12 : 0), j = id(q); if (c < zeit[j]) { zeit[j] = c; vor[j] = von; rein(c, j); } } };
    weiter(k, 0, -1); while (H2.length) { const [t, j] = raus(); if (t > zeit[j]) continue; if (j >> 1 === ziel.i) { const l = []; for (let a = j; a >= 0; a = vor[a]) l.unshift([a >> 1, a & 1 ? -1 : 1]); return l; } weiter([j >> 1, j & 1 ? -1 : 1], t, j); } return null;
  }
  /** Aus Stücken { i, r, von, bis } einen Linienweg wie im Fahrplan machen; halt: Stelle auf dem Weg, an der die Vorderachse stehen bleibt */
  function strecke(l, name) {
    const M = { art: 0, abruf: true, robo: true, nr: -9, linie: 'Robotaxi', ziel: name || '', ids: [], rein: 1, tief: [], bei: [1e9], x: [], z: [], s: [], teile: [] }, dazu = (x, z) => { const n = M.x.length, d = n ? Math.hypot(x - M.x[n - 1], z - M.z[n - 1]) : 0; if (n && d < .05) return; M.x.push(x); M.z.push(z); M.s.push(n ? M.s[n - 1] + d : 0); };
    for (const t of l) { const e = netz.E[t.i], s0 = M.s.length ? M.s[M.s.length - 1] : 0, a = bei(e, t.von), b = bei(e, t.bis); dazu(a.x, a.z); const m = e.p.map((p, j) => [e.s[j], p]).filter(([s]) => (s - t.von) * t.r > .02 && (t.bis - s) * t.r > .02); if (t.r < 0) m.reverse(); for (const [, p] of m) dazu(...p); dazu(b.x, b.z); M.teile.push({ ...t, s0, s1: M.s[M.s.length - 1] }); }
    if (M.x.length < 2) dazu(M.x[0] + .1, M.z[0]); M.lang = M.s[M.s.length - 1]; return M;
  }
  const ganz = ([i, r], von, bis) => { const e = netz.E[i]; return { i, r, von: von ?? (r > 0 ? 0 : e.lang), bis: bis ?? (r > 0 ? e.lang : 0) }; }, laenge = t => Math.abs(t.bis - t.von);
  /** Hinter dem Halt noch ein Stück geradeaus, damit es sauber in der Spur ausrollt */
  function auslauf(l, meter) { for (let n = 0; n < 6 && meter > 0; n++) { const k = [l[l.length - 1].i, l[l.length - 1].r], q = danach(k).filter(w => w[0] !== k[0]).sort((a, b) => Math.abs(knick(k, a)) - Math.abs(knick(k, b)))[0]; if (!q) return l; const lang = netz.E[q[0]].lang, g = Math.min(lang, meter); l.push(ganz(q, null, q[1] > 0 ? g : lang - g)); meter -= g; } return l; }
  /** Strecke bis zur Stelle o; anfang: Stücke, die schon feststehen. Liefert den Weg mit gesetztem Halt */
  function bisZu(anfang, o, name) {
    const l = [...anfang], k = l[l.length - 1], w = weg([k.i, k.r], o); if (!w) return null; for (const q of w.slice(0, -1)) l.push(ganz(q)); const e = netz.E[o.i], r = w[w.length - 1][1]; l.push(ganz([o.i, r], null, o.f)); const s = l.reduce((a, t) => a + laenge(t), 0); l.push(ganz([o.i, r], o.f)); auslauf(l, 24 - Math.abs((r > 0 ? e.lang : 0) - o.f)); const M = strecke(l, name); M.bei = [s]; return M;
  }

  // ---------- Das eigene Taxi: kommt → wartet → faehrt ⇄ haelt → geht
  let P = null, zustand = '', ziel = null, wunsch = false, geduld = 0, nah = 0, drin = false, schau = false, gast = null, spiel = {}, melde = () => {}, unter = '', halten = 0, bald = false, tour = null, gleich = false; // tour: Nummer des nächsten oder jetzigen Halts der Stadtrundfahrt
  const ort = (a, y, q) => { const v = new THREE.Vector3(a, y, q); P.m.updateMatrixWorld(); return P.m.localToWorld(v).toArray(); }, sIst = () => P.sIst ?? P.bei, rest = () => Math.max(0, P.linie.M.bei[0] - sIst()), an = () => Fahrgast.dabei === wagen, grund = (x, z, y) => { const h = Leben.hoehe(x, z, y); return Math.abs(h - y) < 2.5 ? h : H(x, z); };
  const wagen = {
    innen: true, platz: () => [...ort(TRAEGER[0], TRAEGER[1], 0), P.rumpf - Math.PI / 2], mitte: () => { const [x, y, z] = ort(-.1, .5, 0); return [x, y, z, P.rumpf]; }, blick: [[8.8, 3.5], [17, 8.5]], bug: () => ort(-.5, 1.12, 0), neig: 1.6, auge: -.3, tempo: () => P.v,
    titel: () => { if (Rundfahrt.bleibt && ziel) { const o = Rundfahrt.HALTE[tour]; return [o.n, `Stadtrundfahrt · Halt ${tour + 1} von ${Rundfahrt.HALTE.length} · ${o.teil}`]; } const n = spiel.strasse(P.mx, P.mz); if (n && n !== unter && performance.now() > halten) { unter = n; halten = performance.now() + 1500; } const r = rest(); return [unter || 'Robotaxi', P.linie.steht ? 'Robotaxi · hält' : ziel ? `${ziel.tour ? 'Stadtrundfahrt · ' : 'Robotaxi · nach '}${ziel.name} · ${r > 950 ? (r / 1000).toFixed(1).replace('.', ',') + ' km' : Math.max(10, Math.round(r / 10) * 10) + ' m'}` : 'Robotaxi']; }
  };
  const gemeldet = e => { console.warn('Robotaxi:', e.message); melde('Das Robotaxi ist gerade nicht erreichbar'); };
  function weg2() { if (P) { Verkehr.robo = null; szene.remove(P.m); } P = null; zustand = ''; ziel = null; wunsch = bald = gleich = false; tour = null; gast = null; Rundfahrt.aus(); Mitnahme.knopf(); knopf2(); }
  /** Zweiter Knopf neben dem von mitnahme.js */
  let text2 = ''; function knopf2(t = '', f = null, taste = '') { const b = document.getElementById('b-ziel'); b.onclick = f; if (t === text2) return; text2 = t; b.hidden = !t; b.firstElementChild.textContent = t; b.lastElementChild.hidden = !taste; }
  /** Tempo auf dem Weg zum Halt (für verkehr.js); s: Stelle der Vorderachse */
  function tempo(p, soll, s) { const L = p.linie, d = L.M.bei[0] - s; if (L.steht) return 0; if (d < .6 && p.v < 1 || d < -2) { L.steht = true; return 0; } return Math.min(soll, Math.sqrt(2 * 1.5 * Math.max(0, d)) + .12); }

  /** Rückwärts durchs Netz: Anfahrten von etwa lang Metern bis zur Stelle o */
  function anfahrten(o, lang) {
    const e = netz.E[o.i], erst = o.r > 0 ? o.f : e.lang - o.f, fertig = [], offen = [[[o.i, o.r]], erst]; const l = [[[[o.i, o.r]], erst]]; offen.length = 0;
    while (l.length && fertig.length < 24) { const [k, m] = l.shift(), [i, r] = k[0], a = netz.E[i]; if (m >= lang) { const da = i === o.i && k.length === 1, uebrig = m - lang, st = ganz([i, r], r > 0 ? uebrig : a.lang - uebrig, da ? o.f : null); fertig.push([st, ...k.slice(1, -1).map(q => ganz(q)), ...(da ? [] : [ganz([o.i, o.r], null, o.f)])]); continue; } if (k.length > 14) continue; for (const q of netz.rein[r > 0 ? a.a : a.b]) if (q[0] !== i && !k.some(w => w[0] === q[0])) l.push([[q, ...k], m + netz.E[q[0]].lang]); } return fertig;
  }
  async function rufen() {
    const R = spiel.R; if (an()) return spiel.planAuf(); if (Fahrgast.dabei || Kanu.an || Trecker.an) return melde('Erst aussteigen, dann kommt das Robotaxi'); if (P && zustand === 'kommt') return melde('Das Robotaxi ist schon unterwegs'); if (P && zustand === 'wartet' && Math.hypot(P.mx - R.x, P.mz - R.z) < 45) return melde('Das Robotaxi steht schon da');
    try { await netzLaden(); } catch (e) { return gemeldet(e); } const o = naechste(R.x, R.z, 280); if (!o) return melde('Hier kommt kein Auto hin. Näher an einer Straße klappt es'); abseits(o); const wo = bei(netz.E[o.i], o.f), weitab = Math.hypot(wo.x - R.x, wo.z - R.z) > 14; if (P) weg2();
    const frei = (x, z) => !Verkehr.fahrzeuge.some(a => Math.hypot(a.x - x, a.z - z) < 9) && Math.hypot(R.x - x, R.z - z) > 12, da = (x, z) => { const T = kachelBei(x, z); return T && T.fertig && T.wege; }; let best = null;
    for (const lang of FERN ? [150, 110, 75, 45] : [190, 150, 110, 75, 45]) for (const r of netz.E[o.i].ein ? [1] : [o.r, -o.r]) for (const l of anfahrten({ ...o, r }, lang)) { const a = bei(netz.E[l[0].i], l[0].von); if (!da(a.x, a.z) || !frei(a.x, a.z)) continue; const w = (Verkehr.sichtbar(a.x, a.z, 260) ? 300 : 0) + (r === o.r ? 0 : 40) - Math.min(80, Math.hypot(a.x - R.x, a.z - R.z)); if (!best || w < best.w) best = { w, l, r }; if (w < 0) break; }
    if (!best) best = { l: [ganz([o.i, o.r], o.r > 0 ? Math.max(0, o.f - 30) : Math.min(netz.E[o.i].lang, o.f + 30), o.f)], r: o.r }; const s = best.l.reduce((a, t) => a + laenge(t), 0), l = [...best.l, ganz([o.i, best.r], o.f)], M = strecke(auslauf(l, 20), 'dir'); M.bei = [s + 1]; stellen(M, Math.min(2, s / 2), false); P.v = 7; zustand = 'kommt'; geduld = 0; melde(weitab ? `Dein Robotaxi wartet gleich an der nächsten Straße: ${spiel.strasse(wo.x, wo.z)}` : 'Dein Robotaxi kommt');
  }
  function stellen(M, s, steht) { P = Verkehr.robo = Verkehr.roboBauen(M, s, steht); tueren(P.m, 0); }
  /** Neuer Weg ab der jetzigen Stelle: was schon dicht vor dem Wagen liegt, fährt er noch zu Ende */
  function umleiten(o, name) {
    const s = sIst(), M = P.linie.M, vor = s + P.v * P.v / 3 + 9, l = []; let fern = null; for (const t of M.teile) { if (t.s1 < s - 12) continue; const a = Math.max(t.s0, s - 12); l.push({ i: t.i, r: t.r, von: t.von + (a - t.s0) * t.r, bis: t.r > 0 ? netz.E[t.i].lang : 0 }); if (t.s1 >= vor || t.bis !== l[l.length - 1].bis) { fern = t; break; } }
    if (!l.length) return false; const letzt = l[l.length - 1], start = l.reduce((a, t, i) => a + (i < l.length - 1 ? laenge(t) : 0), 0), hier = s - Math.max(M.teile.find(t => t.s1 >= s - 12).s0, s - 12); let N = null;
    if (letzt.i === o.i && (o.f - letzt.von) * letzt.r > Math.max(12, vor - s) && fern) { const m = [...l.slice(0, -1), { ...letzt, bis: o.f }, ganz([o.i, letzt.r], o.f)]; const h = start + Math.abs(o.f - letzt.von); N = strecke(auslauf(m, 20), name); N.bei = [h]; } else N = bisZu(l, o, name);
    if (!N) return false; P.linie.M = N; P.linie.weg = new Linien.Weg(N); P.bei += hier - s; P.sIst = hier; P.linie.steht = false; P.linie.ende = 0; return true;
  }
  /** Im Stadtplan gewählt (für spiel.js) */
  async function nach(x, z, name) {
    try { await netzLaden(); } catch (e) { return gemeldet(e); } if (!an()) return; const o = naechste(x, z, 1500); if (!o) return melde('Dorthin führt keine Straße'); abseits(o); const n = name || spiel.strasse(bei(netz.E[o.i], o.f).x, bei(netz.E[o.i], o.f).z) || 'Ziel im Stadtplan', q = bei(netz.E[o.i], o.f); if (Math.hypot(q.x - P.mx, q.z - P.mz) < 25) return melde('Da sind wir schon');
    if (!umleiten(o, n)) return melde('Dorthin findet das Robotaxi keinen Weg'); ziel = { x: q.x, z: q.z, name: n, tour: false }; Rundfahrt.aus(); wunsch = bald = false; zustand = 'faehrt'; const r = rest(); melde(`Es geht nach ${n}: ${r > 950 ? (r / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(r / 10) * 10 + ' m'}`); if (Klang.gong) Klang.gong();
  }
  /** Stadtrundfahrt: zum nächsten Halt; der erste ist der, der am nächsten liegt */
  function rundfahrt() {
    const L = Rundfahrt.HALTE, weit = o => Math.hypot(o.halt[0] - P.mx, o.halt[1] - P.mz), erst = tour == null; if (erst) tour = L.reduce((b, o, i) => weit(o) < weit(L[b]) ? i : b, 0); else if (ziel && ziel.tour) tour = (tour + 1) % L.length;
    for (let n = 0; n < L.length; n++, tour = (tour + 1) % L.length) {
      const z = L[tour], o = naechste(...z.halt, 160); if (!o) continue; abseits(o); const q = bei(netz.E[o.i], o.f), neu = { x: q.x, z: q.z, name: z.n, tour: true }; wunsch = false;
      if (P.linie.steht && Math.hypot(q.x - P.mx, q.z - P.mz) < 45) { ziel = neu; zustand = 'haelt'; zeigen(); return; } // wir stehen schon da
      if (!umleiten(o, z.n)) continue; ziel = neu; zustand = 'faehrt'; Rundfahrt.aus(); melde(erst ? `Stadtrundfahrt mit ${L.length} Halten. Zuerst: ${z.n}` : `Als Nächstes: ${z.n}`); return;
    } melde('Wähle ein Ziel im Stadtplan');
  }
  function zeigen() { geduld = 0; Rundfahrt.los(Rundfahrt.HALTE[tour]); }
  /** Die Fahrt überspringen: gleich am nächsten Halt stehen */
  function springen() { const o = abseits(naechste(...Rundfahrt.HALTE[tour].halt, 160)), q = bei(netz.E[o.i], o.f), n = tour, z = ziel; Rundfahrt.aus(); spiel.versetzen([q.x, q.z, Math.atan2(q.ux * o.r, -q.uz * o.r)], () => { hinstellen(o); tour = n; ziel = z; zustand = 'haelt'; Fahrgast.ein(wagen, [], spiel.R, true); gastSetzen(); zeigen(); }); }
  /** Genug gesehen: Kamera zurück zum Taxi, dann geht es weiter */
  function weiter() { if (Rundfahrt.bleibt) Rundfahrt.zurueck(); }
  function davonfahren() { const M = P.linie.M, t = M.teile.find(t => t.s1 >= sIst()) || M.teile[M.teile.length - 1], l = []; let k = [t.i, t.r], m = 0; for (let n = 0; n < 30 && m < 900; n++) { const w = danach(k).filter(q => Math.abs(knick(k, q)) < 2.2 || danach(k).length < 2); k = w[Math.random() * w.length | 0] || danach(k)[0]; if (!k) break; l.push(k); m += netz.E[k[0]].lang; } if (l.length) { const [i, r] = l[l.length - 1]; umleiten({ i, f: netz.E[i].lang / 2, r }, ''); } P.linie.M.bei = [1e9]; P.linie.steht = false; }

  // ---------- Ein- und aussteigen: das Rad kommt hinten auf den Träger
  const quer = (x, z) => (x - P.mx) * Math.cos(P.rumpf) + (z - P.mz) * Math.sin(P.rumpf), laengs = (x, z) => (x - P.mx) * Math.sin(P.rumpf) - (z - P.mz) * Math.cos(P.rumpf), boden = (a, q) => { const [x, , z] = ort(a, 0, q); return [x, grund(x, z, P.y), z]; };
  function einsteigen() {
    if (Fahrgast.dabei || !P) return; const R = spiel.R, q = quer(R.x, R.z), a = laengs(R.x, R.z), s = Math.sign(q) || 1, w = []; if (a > -2.4) { if (Math.abs(q) < 1.6) w.push(boden(klemme(a, -2, 3.2), s * 1.75)); w.push(boden(-2.7, s * 1.7)); } w.push(boden(-3.5, s * .9)); zustand = 'steigt'; Fahrgast.ein(wagen, w, R); geduld = 0; if (!gleich) melde('Das Rad kommt hinten auf den Träger');
  }
  function aussteigen() {
    if (!an() || !Fahrgast.sitzt) return; const p = [2.2, 3, 4, 5, -2.2, -3, -4].flatMap(q => [-2.2, -.6, -3.8].map(a => { const [x, , z] = boden(a, q), u = untergrund(x, z); return [a, q, spiel.frei(x, z) && u !== 'wasser' ? Math.abs(q) + (q < 0 ? 4 : 0) + (u === 'strasse' ? 5 : 0) + Math.abs(a + 2.2) * .3 : 1e9]; })).sort((a, b) => a[2] - b[2])[0]; if (p[2] > 1e8) p[0] = -3.6, p[1] = 0; P.linie.steht = true; P.v = 0; zustand = 'ab'; ziel = null; tour = null; Rundfahrt.aus(); Mitnahme.knopf(); knopf2(); gastWeg();
    const s = Math.sign(p[1]), l = p[1] ? [boden(-3.4, s * .7), boden(-2.9, s * 1.7), boden(p[0], p[1])] : [boden(p[0], p[1])]; Fahrgast.aus(l, P.rumpf, () => { zustand = 'geht'; geduld = 0; melde('Gute Weiterfahrt!'); });
  }
  /** Auf Wunsch an der nächsten guten Stelle rechts halten */
  function anhalten() { const M = P.linie.M, v = sIst() + P.v * P.v / 2.6 + 5; let s = v; while (s < v + 90 && M.teile.some(t => Math.min(Math.abs(s - t.s0), Math.abs(s - t.s1)) < 8 && netz.raus[t.r > 0 ? netz.E[t.i].b : netz.E[t.i].a].length > 2)) s += 2; if (s < M.bei[0]) M.bei = [Math.min(s, M.lang - 1)]; bald = true; melde('Das Robotaxi hält gleich'); }
  function gastWeg() { if (gast) { P.m.remove(gast); gast = null; } }
  /** Wer mitfährt, sitzt rechts im Wagen; dieselbe Jacke, derselbe Helm */
  function gastSetzen() { gast = new THREE.Group(); const o = rad.koerper.clone(); o.visible = true; o.position.set(0, -.975, -.2); gast.add(o); const h = new THREE.MeshStandardMaterial({ color: '#23262c', roughness: .9 }), b = (x, y, z, l, w) => { const m = new THREE.Mesh(kiste, h); m.position.set(x, y, z); m.rotation.x = w; m.scale.set(.13, .13, l); gast.add(m); }; for (const x of [-.1, .1]) { b(x, .02, -.26, .5, .05); b(x, -.16, -.56, .42, -.9); } gast.rotation.y = -Math.PI / 2; gast.position.set(-.5, .5, .37); gast.scale.setScalar(.9); P.m.add(gast); }

  /** Nach jedem Bild des Verkehrs */
  function bild(dt, R, faehrt, von) {
    if (drin !== an()) document.body.classList.toggle('robo', drin = !drin); if (schau !== Rundfahrt.zeigt) document.body.classList.toggle('zeigt', schau = !schau); // ohne Treten und Bremse; vor einem Gebäude auch ohne Tacho
    if (P && dt) { // festgefahren: erst machen verkeilte Wagen Platz, viel später auch haltende Müll- und Paketwagen
      const steht = P.v < .3 && !P.linie.steht; P.lange = steht ? (P.anAmpel ? 0 : P.lange || 0) + dt : P.v > 2.5 ? 0 : P.lange || 0; if (steht && (P.stau > 9 || P.lange > 40)) { const fx = Math.sin(P.kurs), fz = -Math.cos(P.kurs), vorn = (a, weit) => { const dx = a.x - P.x, dz = a.z - P.z; return dx * dx + dz * dz < weit * weit && dx * fx + dz * fz > -3 && Math.abs(a.y - P.y) < 3; }; for (const a of Verkehr.autos) if (vorn(a, 15) && (P.lange > 90 || a.v < .4 && !a.anAmpel && (P.lange > 40 || !(a.dienst && a.steht)))) a.weg = true; if (P.lange > 13) for (const a of [...Leben.raeder, ...Leben.leute]) if (!a.von && !a.fest && a.v < .3 && vorn(a, 7)) a.weg = true; }
    }
    if (P) {
      const L = P.linie, offen = zustand === 'wartet' || zustand === 'steigt' || zustand === 'ab' || zustand === 'haelt' && !(geduld > 60) && !(ziel && ziel.tour) || zustand === 'geht' && geduld < 1.2; const soll = offen && L.steht ? 1 : 0; P.m.auf = klemme(P.m.auf + klemme(soll - P.m.auf, -dt / 1.5, dt / 1.5), 0, 1); tueren(P.m, P.m.auf); P.m.bremse.visible = P.licht >= 2; geduld += dt; P.klemmt = !L.steht && P.v < .2 && !P.anAmpel ? (P.klemmt || 0) + dt : 0; const d = Math.hypot(P.mx - R.x, P.mz - R.z);
      if (!an() && ['steigt', 'faehrt', 'haelt', 'ab'].includes(zustand)) return weg2(); // an einen anderen Ort gereist
      if ((zustand === 'kommt' && d < 16 || zustand === 'faehrt' && rest() < 14) && !L.steht && P.v < .25 && !P.anAmpel) { if ((nah += dt) > 1.6) { L.steht = true; P.v = 0; } } else nah = 0; // jemand steht im Weg: dann eben hier
      if (zustand === 'kommt') { if (L.steht) { zustand = 'wartet'; geduld = 0; if (Klang.gong) Klang.gong(); } else if (geduld > 90 || d > 420) { weg2(); return; } }
      if (zustand === 'wartet') { if (geduld > (d > 30 ? 150 : 75) || d > 340) { zustand = 'geht'; geduld = 0; } else if (faehrt && !Fahrgast.dabei && d < 13 && Math.abs(R.v) < 5) Tun.biete('Einsteigen · Robotaxi', einsteigen, -1); }
      if (zustand === 'steigt' && Fahrgast.sitzt) { zustand = 'haelt'; geduld = gleich ? 50.5 : 38; gastSetzen(); if (!gleich) melde('Wohin? Wähle ein Ziel, sonst beginnt gleich die Stadtrundfahrt'); gleich = false; }
      if (zustand === 'geht') { if (L.steht && geduld > 2.6 && P.m.auf < .02) davonfahren(); if (geduld > 6 && (d > 70 && !Verkehr.sichtbar(P.mx, P.mz) || d > 240)) { weg2(); return; } }
      if (an() && Fahrgast.sitzt) {
        if (gast) gast.visible = von !== 2;
        if (zustand === 'faehrt' && L.steht) { zustand = 'haelt'; geduld = 0; if (Klang.gong) Klang.gong(); if (bald) { bald = false; aussteigen(); return; } if (ziel && ziel.tour) zeigen(); else if (ziel) melde('Ziel erreicht: ' + ziel.name); }
        if (zustand === 'haelt') { Tun.biete('Aussteigen', aussteigen); if (ziel && ziel.tour) { Mitnahme.knopf('Weiter', weiter); knopf2('Anderes Ziel', spiel.planAuf, 'X'); if (!Rundfahrt.zeigt) rundfahrt(); } else { Mitnahme.knopf(ziel ? 'Neues Ziel' : 'Ziel wählen', spiel.planAuf); knopf2('Stadtrundfahrt', rundfahrt); if (geduld > (ziel ? 1e9 : 52)) rundfahrt(); } }
        else if (zustand === 'faehrt') { if (ziel && ziel.tour) { Mitnahme.knopf('Direkt hin', springen); knopf2('Anderes Ziel', spiel.planAuf, 'X'); } else { Mitnahme.knopf('Ziel ändern', spiel.planAuf); knopf2('Stadtrundfahrt', rundfahrt); } if (P.v < .3 && P.klemmt > 6) Tun.biete('Hier aussteigen', aussteigen); else if (!bald) Tun.biete('Anhalten und aussteigen', anhalten); }
      }
    }
  }
  /** Vom Menü aus: das Taxi steht mit offenen Türen an der nächsten Straße. Erst der Platz, an den man reist … */
  async function bereitlegen(R) { try { await netzLaden(); } catch (e) { gemeldet(e); return null; } const o = abseits(naechste(R.x, R.z, 5000)), q = bei(netz.E[o.i], o.f); vorn = o; return [q.x, q.z, Math.atan2(q.ux * o.r, -q.uz * o.r)]; }
  let vorn = null;
  /** … dann, sobald dort alles gebaut ist, einsteigen */
  function hinstellen(o) {
    const r = o.r; if (P) weg2(); const lang = netz.E[o.i].lang, zurueck = Math.min(18, r > 0 ? o.f : lang - o.f), l = [ganz([o.i, r], o.f - zurueck * r, o.f), ganz([o.i, r], o.f)], M = strecke(auslauf(l, 20), 'dir'); M.bei = [zurueck]; stellen(M, zurueck, true); for (const a of Verkehr.autos) if (Math.hypot(a.x - P.mx, a.z - P.mz) < 9) a.weg = true;
  }
  function anBord() {
    hinstellen(vorn); P.m.auf = 1; zustand = 'wartet'; geduld = 0; gleich = true;
    const p = [[-1.2, 2.4], [-1.2, 1.9], [-3, 2.2], [-4, 0]].map(([a, q]) => boden(a, q)).find(([x, , z]) => spiel.frei(x, z)) || boden(-4, 0); spiel.stellen(p[0], p[2], P.rumpf, p[1]); einsteigen();
  }
  /** Weg auf der Karte: k rechnet Orte in Bildpunkte um */
  function malen(g, k, breite) {
    if (P && !an() && (zustand === 'kommt' || zustand === 'wartet')) { const [u, v] = k(P.mx, P.mz); g.save(); g.translate(u, v); g.rotate(P.rumpf); g.fillStyle = '#e0a93a'; g.strokeStyle = '#2b2008'; g.lineWidth = breite * .35; g.beginPath(); g.rect(-breite * .85, -breite * 1.5, breite * 1.7, breite * 3); g.fill(); g.stroke(); g.restore(); } // hier ist das gerufene Taxi
    if (!P || !an() || !ziel) return; const M = P.linie.M, s = sIst(); g.save(); g.lineJoin = g.lineCap = 'round'; g.beginPath(); const [a, b] = k(P.mx, P.mz); g.moveTo(a, b); for (let i = 0; i < M.x.length && M.s[i] < M.bei[0]; i++) if (M.s[i] > s) g.lineTo(...k(M.x[i], M.z[i])); const [u, v] = k(ziel.x, ziel.z); g.lineTo(u, v); g.strokeStyle = '#fff'; g.lineWidth = breite * 1.7; g.stroke(); g.strokeStyle = '#a8741a'; g.lineWidth = breite; g.stroke(); g.fillStyle = '#a8741a'; g.strokeStyle = '#fff'; g.lineWidth = breite * .6; g.beginPath(); g.arc(u, v, breite * 1.5, 0, 7); g.fill(); g.stroke(); g.restore(); }
  return { MASS, BREMSROT, bauen, tempo, rufen, nach, bild, bereitlegen, anBord, malen, melder: s => { spiel = s; melde = s.melde; }, /** sitzt man gerade darin? Dann ist der Stadtplan die Zielwahl */ get mit() { return an() && Fahrgast.sitzt; }, /** für Prüfungen */ get wagen() { return P; }, get zustand() { return zustand; }, get ziel() { return ziel; }, einsteigen, aussteigen, anhalten, rundfahrt, netzLaden, wegsuche: (a, b) => { const o = abseits(naechste(...a, 500)), q = abseits(naechste(...b, 500)); return bisZu([ganz([o.i, o.r], o.f)], q, 'Probe'); } };
})();
