'use strict';
// Haltestellen der U18: Bahnsteige in Einstiegshöhe, Dächer, Mauern, Bänke und Namensschilder. Lage nach OpenStreetMap, Dächer nach Luftbild und 3D-Hausdaten, Aussehen nach Fotos.
// Jeder Steig folgt der Gleisachse g; q zählt von dort quer zum Steig hin (s = Seite), von/bis entlang der Achse von ihrem ersten Punkt aus.
const Ubahn = (() => {
  const KANTE = 1.45, HOCH = .98; // Abstand der Bahnsteigkante von der Gleisachse, Höhe über dem Gelände am Gleis (Schiene .13 + .85 wie in den Bahnhöfen unter der Erde)
  const HALTE = [
    { n: 'Rosendeller Straße', m: [1700, -463], dachfarbe: '#d8b52c', rand: '#efece0', steige: [
      { g: [[1565.94, -384.11], [1659.25, -438.8], [1664.9, -442.09], [1674.85, -447.8], [1682.39, -452.27], [1687.79, -455.37]], s: 1, breit: 3.3, von: 54, bis: 121.5, rampe: null, dach: [51, 136, -.35, 3.2], mauer: 1 },
      { g: [[1713.81, -472.44], [1715.44, -473.31], [1717.64, -474.54], [1719.81, -475.8], [1749.26, -493.68], [1777.15, -510.87], [1795.78, -522.45], [1822.16, -538.95]], s: -1, breit: 3.1, von: 14, bis: 91, rampe: null, dach: [2, 92, -.35, 3.9], mauer: 1 }] },
    { n: 'Rhein-Ruhr-Zentrum', m: [2272, -722], dachfarbe: '#a2a7a5', rand: '#dfe2e1', glas: true, steige: [
      { g: [[2211.7, -711.09], [2236.37, -714.08], [2240.56, -714.55], [2244.75, -714.96], [2269.19, -717.04], [2277.49, -717.7], [2315.05, -720.49]], s: -1, breit: 6.85, von: 31.5, bis: 96, rampe: null, dach: [30, 96, -.2, 6.7], insel: true }] }];
  // Dächer der Karte, die hier genauer gebaut werden (Mitte des Umrisses)
  const WEG = [[1761, -504, 26], [1639, -424, 26], [1674, -444, 9], [1722, -480, 9], [2275, -722, 12], [2236, -718.5, 6], [926, -105, 10]];
  const imRing = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; };

  /** Punkt auf der Achse nach t Metern: x, z und Querrichtung zum Steig */
  function achse(S, t) { let r = t; const g = S.g; for (let i = 1; ; i++) { const [ax, az] = g[i - 1], [bx, bz] = g[i], l = Math.hypot(bx - ax, bz - az); if (r > l && i < g.length - 1) { r -= l; continue; } const ux = (bx - ax) / l, uz = (bz - az) / l; return { x: ax + ux * r, z: az + uz * r, ux, uz, nx: -uz * S.s, nz: ux * S.s }; } }
  /** Lage im Steig: t entlang, q quer ab Gleisachse; null, wenn weit weg */
  function lage(S, x, z) { let best = null, l0 = 0; const g = S.g; for (let i = 1; i < g.length; i++) { const [ax, az] = g[i - 1], [bx, bz] = g[i], l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l, dx = x - ax, dz = z - az, t = dx * ux + dz * uz, q = (dx * -uz + dz * ux) * S.s; if ((t >= 0 || i === 1) && (t <= l || i === g.length - 1)) if (!best || Math.abs(q) < Math.abs(best[1])) best = [l0 + t, q]; l0 += l; } return best; }
  /** Oberkante: Ausgleichsgerade durch die Höhen des Gleises daneben, an der Rampe hinunter */
  function vermessen(S) { if (S.h0 != null) return; let n = 0, a = 0, b = 0, c = 0, d = 0; for (let t = S.von; t <= S.bis; t += 3) { const p = achse(S, t), y = H(p.x, p.z) + HOCH, u = (t - S.von) / (S.bis - S.von); n++; a += u; b += u * u; c += y; d += u * y; } const m = (n * d - a * c) / (n * b - a * a); S.h0 = (c - m * a) / n; S.h1 = S.h0 + m; }
  const LANG = S => S.stufen ? 2.1 : 9; // Treppe oder Rampe am Ende
  const eben = (S, t) => S.h0 + (S.h1 - S.h0) * (t - S.von) / (S.bis - S.von);
  /** Anfang und Ende der Rampe: bei vor liegt sie außerhalb des Steigs */
  const rampe = S => S.rampe === 0 ? S.vor ? [S.von - LANG(S), S.von] : [S.von, S.von + LANG(S)] : S.rampe === 1 ? [S.bis - LANG(S), S.bis] : null;
  function hoehe(S, t) { const r = rampe(S), y = eben(S, t); if (!r || t < r[0] || t > r[1]) return y; const f = (t - r[0]) / LANG(S), u = S.rampe ? 1 - f : f, e = achse(S, S.rampe ? r[1] : r[0]), k = KANTE + S.breit / 2, b = H(e.x + e.nx * k, e.z + e.nz * k) + .04, o = eben(S, S.rampe ? r[0] : r[1]); return b + (o - b) * u; }
  const spanne = S => { const r = rampe(S); return [Math.min(S.von, r ? r[0] : S.von), Math.max(S.bis, r ? r[1] : S.bis)]; };

  function lesen(T, d, X, Z) {
    if (!HALTE.some(h => h.m[0] > X - 120 && h.m[0] < X + 620 && h.m[1] > Z - 120 && h.m[1] < Z + 620)) return;
    d.b = d.b.filter(b => { if (b[3] === 5 || !Array.isArray(b[8])) return true; const r = b[8]; let x = 0, z = 0; for (let i = 0; i < r.length; i += 2) { x += r[i]; z += r[i + 1]; } x = X + x / r.length / 5; z = Z + z / r.length / 5; return b[3] === 1 || b[3] === 2 || !WEG.some(([a, c, w]) => Math.hypot(x - a, z - c) < w && r.length < 40); });
  }
  /** Fahrfläche der Steige; Stücke von 3 m */
  function decks(T, X, Z) {
    for (const h of HALTE) for (const S of h.steige) { if (Math.abs(h.m[0] - X - 250) > 400 || Math.abs(h.m[1] - Z - 250) > 400) continue; vermessen(S); const [a, b] = spanne(S), n = Math.round((b - a) / 3), k = KANTE + S.breit / 2;
      for (let i = 0; i < n; i++) { const t0 = a + (b - a) * i / n, t1 = a + (b - a) * (i + 1) / n, p = achse(S, t0), q = achse(S, t1); T.decks.push([p.x + p.nx * k, p.z + p.nz * k, hoehe(S, t0), q.x + q.nx * k, q.z + q.nz * k, hoehe(S, t1), S.breit / 2, .3, S.breit / 2, false]); } }
  }
  function steigBei(x, z, rand = 0) { for (const h of HALTE) { if (Math.abs(x - h.m[0]) > 130 || Math.abs(z - h.m[1]) > 130) continue; for (const S of h.steige) { const l = lage(S, x, z), [a, b] = spanne(S); if (l && l[0] > a - rand && l[0] < b + rand && l[1] > KANTE - rand && l[1] < KANTE + S.breit + rand) return [S, l[0], l[1]]; } } return null; }
  /** Höhe für Masten, Bänke und Leute auf dem Bahnsteig, sonst null */
  function hoch(x, z) { const s = steigBei(x, z); if (!s) return null; vermessen(s[0]); return hoehe(s[0], s[1]); }
  /** Bänke, Stützen, Mauer und die Seitenwand des Steigs */
  function blockt(x, z, y) {
    const s = steigBei(x, z, .25); if (!s) return false; const [S, t, q] = s; if (S.h0 == null) return false; const o = hoehe(S, Math.max(...[spanne(S)[0], Math.min(spanne(S)[1], t)])); if (y < o - .75) return true; if (y > o + 1.5) return false;
    if (S.mauer && q > KANTE + S.breit - .35) return true;
    for (const [a, b, l, w] of S.fest || []) if (Math.abs(t - a) < l + .25 && Math.abs(q - b) < w + .25) return true; return false;
  }

  // ---------- Bau
  function schild(text, breit, hoch, grund, schrift) { const c = leinwand(Math.round(128 * breit / hoch), 128, g => { g.fillStyle = grund; g.fillRect(0, 0, 4096, 128); g.fillStyle = schrift; g.font = '600 74px Overpass, "Helvetica Neue", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 64 * breit / hoch, 68, 128 * breit / hoch - 24); }), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return pbr({ map: t, roughness: .5 }); }
  function bauen(h) {
    const [mx, mz] = h.m, G = new THREE.Group(), teile = [], namen = [], glas = [];
    /** Körper zwischen zwei Stellen der Achse: quer q0..q1, Höhe unter und über der Bezugslinie; y0/y1 dürfen Funktionen von t sein */
    const koerper = (S, t0, t1, q0, q1, u, o, farbe, art, liste = teile) => {
      const P = [], N = [], f = (v, t) => typeof v === 'function' ? v(t) : v, eck = (t, q, y) => { const a = achse(S, t); return new THREE.Vector3(a.x + a.nx * q - mx, y, a.z + a.nz * q - mz); }, e = [t0, t1].flatMap(t => [[q0, f(u, t)], [q1, f(u, t)], [q1, f(o, t)], [q0, f(o, t)]].map(([q, y]) => eck(t, q, y))), M = e.reduce((s, v) => s.add(v), new THREE.Vector3()).multiplyScalar(1 / 8);
      for (const v of [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [3, 2, 6, 7], [0, 3, 7, 4], [1, 2, 6, 5]]) { let [a, b, c, d] = v.map(i => e[i]); const n = b.clone().sub(a).cross(c.clone().sub(a)); if (n.lengthSq() < 1e-9) n.copy(c).sub(a).cross(d.clone().sub(a)); n.normalize(); if (n.dot(a.clone().add(c).multiplyScalar(.5).sub(M)) < 0) { n.negate(); [b, d] = [d, b]; } for (const w of [a, b, c, a, c, d]) { P.push(w.x, w.y, w.z); N.push(n.x, n.y, n.z); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); liste.push([g, farbe, [0, 0, 0], [1, 1, 1], art]);
    };
    const RAU = [.92, 0, 0], STEIN = [.8, 0, 0], STAHL = [.5, .5, 0];
    for (const S of h.steige) {
      vermessen(S); S.fest = []; const Q0 = KANTE, Q1 = KANTE + S.breit, o = d => t => hoehe(S, t) + d, [A, E] = spanne(S), n = Math.max(1, Math.round((E - A) / 6)), r = rampe(S), grund = t => { const a = achse(S, t); return Math.min(H(a.x + a.nx * Q0, a.z + a.nz * Q0), H(a.x + a.nx * Q1, a.z + a.nz * Q1)) - .4; };
      const stellen = [...new Set([A, S.von, S.bis, E, ...(r || []), ...Array.from({ length: n + 1 }, (_, i) => A + (E - A) * i / n)].map(v => Math.round(v * 100) / 100))].sort((a, b) => a - b).filter((v, i, l) => !i || v - l[i - 1] > .05);
      for (let i = 1; i < stellen.length; i++) {
        const a = stellen[i - 1], b = stellen[i], aufRampe = r && a >= r[0] - .01 && b <= r[1] + .01; if (aufRampe && S.stufen) { for (let j = 0; j < 6; j++) { const u = a + (b - a) * j / 6, v = a + (b - a) * (j + 1) / 6, y = Math.max(hoehe(S, u), hoehe(S, v)); koerper(S, u, v, Q0, Q1, grund, y, '#7b7c78', STEIN); koerper(S, S.rampe ? v - .05 : u, S.rampe ? v : u + .05, Q0, Q1, y, y + .006, '#d9b52a', STEIN); } } else koerper(S, a, b, Q0 + .06, Q1 - (S.insel ? .06 : 0), grund, o(-.1), '#6d6e6a', RAU); if (!(aufRampe && S.stufen)) koerper(S, a, b, Q0, Q1, o(-.12), o(0), '#6b6d6a', STEIN);
        if (!aufRampe) for (const s of S.insel ? [0, 1] : [0]) { const q = (d, w) => s ? [Q1 - d - w, Q1 - d] : [Q0 + d, Q0 + d + w]; koerper(S, a, b, ...q(0, .3), o(0), o(.008), '#a3a49e', STEIN); koerper(S, a, b, ...q(.62, .3), o(0), o(.012), '#d2d2cc', STEIN); }
        if (S.mauer) { koerper(S, a, b, Q1 - .02, Q1 + .16, grund, o(1.15), '#75746d', RAU); koerper(S, a, b, Q1 - .05, Q1 + .19, o(1.15), o(1.22), '#94938c', STEIN); }
      }
      // Dach: Blech mit hellem Rand, darunter Lichtband, Stützen alle 7,5 m
      const [d0, d1, dq0, dq1] = S.dach, D = t => eben(S, Math.max(S.von, Math.min(S.bis, t))) + 3.35, m = Math.round((d1 - d0) / 7.5), qs = S.insel ? Q0 + S.breit / 2 : Q1 - .3;
      for (let i = 0; i < m; i++) {
        const a = d0 + (d1 - d0) * i / m, b = d0 + (d1 - d0) * (i + 1) / m, y = v => t => D(t) + v, x0 = Q0 + dq0, x1 = Q0 + dq1;
        koerper(S, a, b, x0, x1, y(0), y(.1), '#a9aaa5', [.6, 0, 0]); koerper(S, a, b, x0 + .12, h.glas ? x0 + (x1 - x0) * .3 : x1 - .12, y(.1), y(.16), h.dachfarbe, [.55, .1, 0]); if (h.glas) { koerper(S, a, b, x0 + (x1 - x0) * .7, x1 - .12, y(.1), y(.16), h.dachfarbe, [.55, .1, 0]); koerper(S, a + .1, b - .1, x0 + (x1 - x0) * .3, x0 + (x1 - x0) * .7, y(.1), y(.2), '#5f8f94', [.12, .2, 0]); }
        for (const q of [x0, x1 - .08]) koerper(S, a, b, q, q + .08, y(-.22), y(.2), h.rand, [.5, 0, 0]); koerper(S, a + 1.4, b - 1.4, S.insel ? qs - .5 : qs - 1.2, S.insel ? qs - .36 : qs - 1.06, y(-.05), y(0), '#fff6dc', [.4, 0, .9]);
        const t = (a + b) / 2; if (t > S.bis - .3 || t < S.von + .5 && !(r && t > r[0])) continue; const p = achse(S, t), yb = hoehe(S, t); teile.push([kiste, '#565e63', [p.x + p.nx * qs - mx, (yb + D(t)) / 2, p.z + p.nz * qs - mz], [.16, D(t) - yb, .16], STAHL, [0, -Math.atan2(p.uz, p.ux), 0]]); S.fest.push([t, qs, .1, .1]);
        const w = -Math.atan2(p.uz, p.ux), ort = (dt, dq, dy) => { const e = achse(S, t + dt); return [e.x + e.nx * dq - mx, hoehe(S, t + dt) + dy, e.z + e.nz * dq - mz]; }, aufR = r && t > r[0] - 3.5 && t < r[1] + 1; if (aufR) continue;
        if (i % 2) { // Bank mit orangen Schalen, Papierkorb
          for (const k of [-1.05, -.35, .35, 1.05]) teile.push([kiste, '#d9702a', ort(2.4 + k, qs, .46), [.5, .05, .44], [.45, 0, 0], [0, w, 0]], [kiste, '#d9702a', ort(2.4 + k, qs + (S.insel ? 0 : .2), .68), [.5, .4, .05], [.45, 0, 0], [0, w, 0]]); teile.push([kiste, '#565e63', ort(2.4, qs, .4), [2.8, .06, .1], STAHL, [0, w, 0]], [kiste, '#565e63', ort(1.5, qs, .2), [.08, .4, .3], STAHL, [0, w, 0]], [kiste, '#565e63', ort(3.3, qs, .2), [.08, .4, .3], STAHL, [0, w, 0]], [rohr, '#3f6f8f', ort(-1.6, qs, .45), [.2, .7, .2], [.5, 0, 0]]); S.fest.push([t + 2.4, qs, 1.4, .28], [t - 1.6, qs, .2, .2]);
        } else namen.push([S, t + 3.7, qs, D(t) - .62 - hoehe(S, t)]);
      }
    }
    const K = new THREE.Mesh(form(teile), dingMat); K.castShadow = K.receiveShadow = true; G.add(K);
    const mat = schild(h.n, 3, .42, '#f1f1ec', '#15181b'), F = new THREE.PlaneGeometry(3, .42), R = form([[kiste, '#4c5358', [0, 0, 0], [3.08, .5, .05], [.5, .4, 0]]]);
    for (const [S, t, q, dy] of namen) { const a = achse(S, t), w = -Math.atan2(a.uz, a.ux), y = hoehe(S, t) + dy, x = a.x + a.nx * q - mx, z = a.z + a.nz * q - mz, k = new THREE.Mesh(R, dingMat); k.position.set(x, y, z); k.rotation.y = w; G.add(k); for (const s of [0, 1]) { const f = new THREE.Mesh(F, mat); f.rotation.y = w + s * Math.PI; f.position.set(x + Math.sin(f.rotation.y) * .03, y, z + Math.cos(f.rotation.y) * .03); G.add(f); } }
    G.position.set(mx, 0, mz); szene.add(G); h.g = G;
  }
  let warten = 0;
  function bild(R) { warten--; for (const h of HALTE) { const w = Math.hypot(R.x - h.m[0], R.z - h.m[1]); if (h.g) h.g.visible = w < (FERN ? 330 : 700); else if (w < (FERN ? 300 : 600) && warten < 0) { warten = 20; bauen(h); } } }
  return { lesen, decks, hoch, blockt, bild, HALTE, steigBei };
})();
