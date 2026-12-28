'use strict';
// Bäche und Gräben (werkzeuge/2s_baeche.py): schmales Bett mit Ufergras und Steinen, fließendes Wasser, Betonrohr, wo ein Weg kreuzt, leises Plätschern.
const Baeche = (() => {
  const UFER = 1.15, GRAS = new THREE.Color(.86, .62, .22), LAUB = hell('#fff', .62), ERDE = new THREE.Color(.4, .36, .2), BETON = hell('#c3beb2', .85), LOCH = farbe('#07090a');
  let stoff = null, steinStoff = null, steinForm = null, uhr = 0; const laut = new Map(); // Punkte je Kachel fürs Plätschern
  function lesen(T, l, X, Z) { T.baeche = (l || []).map(([b, a, e, ...p]) => ({ b: b / 10, a, e, p: Array.from({ length: p.length / 2 }, (_, i) => [X + p[i * 2] / 10, Z + p[i * 2 + 1] / 10]) })); T.bachZellen = null; }
  const strich = (g, l, s, X, Z, o) => { g.beginPath(); l.p.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo']((x - X + o) * s, (z - Z + o) * s)); g.stroke(); };
  /** Bewuchs: hohes Gras am Ufer, nichts im Wasser */
  function wuchs(g, T, s, X, Z, o) { g.lineCap = 'butt'; for (const l of T.baeche) { g.strokeStyle = '#d8d8d8'; g.lineWidth = (l.b + 3.6) * s; strich(g, l, s, X, Z, o); } for (const l of T.baeche) { g.strokeStyle = '#000'; g.lineWidth = Math.max(1.3, l.b + .5) * s; strich(g, l, s, X, Z, o); } }
  function malen(g, T, ton, s, X, Z, o, mehr = 0) { g.lineCap = 'round'; g.strokeStyle = ton; for (const l of T.baeche) { g.lineWidth = Math.max(l.b * s, .8) + mehr * s; strich(g, l, s, X, Z, o); } }
  /** Steht hier Wasser oder Ufer? Für Bäume, Autos und Laternen */
  function besetzt(T, x, z) { if (!T.baeche.length) return false; if (!T.bachZellen) { const S = T.bachZellen = new Set(); for (const l of T.baeche) for (let i = 1; i < l.p.length; i++) { const [a, b] = [l.p[i - 1], l.p[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])), r = l.b / 2 + .5; for (let k = 0; k <= n; k++) { const u = a[0] + (b[0] - a[0]) * k / n, v = a[1] + (b[1] - a[1]) * k / n; for (let c = -r; c <= r; c += .9) for (let d = -r; d <= r; d += .9) S.add(Math.floor(u + c) * 65536 + Math.floor(v + d)); } } } return T.bachZellen.has(Math.floor(x) * 65536 + Math.floor(z)); }

  function wasser() { // gekräuselte Oberfläche, in beiden Richtungen nahtlos
    const n = 128, c = document.createElement('canvas'), d = document.createElement('canvas'); c.width = c.height = d.width = d.height = n; const g = c.getContext('2d'), k = d.getContext('2d'), b = g.createImageData(n, n), f = k.createImageData(n, n), r = zufall(4711), w = Array.from({ length: 26 }, () => [Math.round(r() * 10 - 5), Math.round(r() * 7 + 1) * (r() < .3 ? -1 : 1), r() * 6.28, .3 + r()]);
    const hoch = (x, y) => { let s = 0; for (const [a, e, p, m] of w) s += Math.sin((a * x + e * y) / n * 6.2832 + p) * m / (1 + Math.hypot(a, e) * .3); return s; };
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const h = hoch(x, y), i = (y * n + x) * 4; b.data[i] = 128 + (h - hoch(x + 1, y)) * 60; b.data[i + 1] = 128 + (h - hoch(x, y + 1)) * 60; b.data[i + 2] = 225; b.data[i + 3] = 255; const t = Math.max(0, Math.min(1, (h - 2.6) / 2.4)); f.data[i] = 118 + 130 * t; f.data[i + 1] = 124 + 126 * t; f.data[i + 2] = 104 + 146 * t; f.data[i + 3] = 255; }
    g.putImageData(b, 0, 0); k.putImageData(f, 0, 0); const T = [c, d].map((q, i) => { const t = new THREE.CanvasTexture(q); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = i ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; return t; }); return pbr({ map: T[1], normalMap: T[0], normalScale: new THREE.Vector2(.55, .55), roughness: .12, transparent: true, opacity: .86, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
  }
  /** Querschnitte eines Bachs: Mitte, Querrichtung, Wasserhöhe */
  function schnitte(l) {
    const S = l.p.map((p, i) => { const v = l.p[Math.max(0, i - 1)], n = l.p[Math.min(l.p.length - 1, i + 1)], d = Math.hypot(n[0] - v[0], n[1] - v[1]) || 1, qx = -(n[1] - v[1]) / d, qz = (n[0] - v[0]) / d, r = l.b / 2; return { x: p[0], z: p[1], qx, qz, y: Math.max(H(p[0], p[1]), H(p[0] + qx * r, p[1] + qz * r), H(p[0] - qx * r, p[1] - qz * r)) + .05 }; });
    let s = 0; S.forEach((c, i) => { if (i) s += Math.hypot(c.x - S[i - 1].x, c.z - S[i - 1].z); c.s = s; }); return S;
  }
  function bauen(T, gr, G, wald) {
    if (!T.baeche.length) return; const p = [], uv = [], no = [], ix = [], steine = [], punkte = [], r = zufall(T.kx * 71 + T.kz * 1319 + 5); G.wand = [0, 0, 0, 0];
    for (const l of T.baeche) {
      const S = schnitte(l), h = l.b / 2, P = (c, q, y) => [c.x + c.qx * q, y ?? H(c.x + c.qx * q, c.z + c.qz * q) + .02, c.z + c.qz * q], o = p.length / 3;
      S.forEach((c, i) => { const w = h * (.92 + .16 * Math.sin(c.x * .31 + c.z * .27)); for (const q of [-w - .12, w + .12]) { p.push(...P(c, q, c.y)); uv.push(q / 1.6, -c.s / 2.4); no.push(0, 1, 0); } if (i) { const k = o + i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } if (i % 5 === 2) punkte.push(c.x, c.z); });
      for (let i = 1; i < S.length; i++) { const a = S[i - 1], c = S[i]; for (const s of [-1, 1]) { // Ufer: außen auf dem Boden, dann eine kleine Böschung hinunter zum Wasser
        const hoch = (q, k) => q.y + .13 + .07 * Math.sin(q.s * .9 + k * 2 + q.x), A = P(a, s * (h + .42), hoch(a, s)), C = P(c, s * (h + .42), hoch(c, s)), u = [a, c].map(q => P(q, s * (h + UFER))); for (const [k, q] of [[0, A], [1, C]]) if (u[k][1] > q[1]) q[1] = u[k][1] + .03;
        const v = [-c.qx * s * .35, 1, -c.qz * s * .35]; const imWald = wald(a.x + a.qx * s * (h + 2.4), a.z + a.qz * s * (h + 2.4)); G.art = [imWald ? E.wald : E.rasen, 0, -1, 0]; G.platte([u[0], u[1], C, A], [c.qx * s * .1, 1, c.qz * s * .1], imWald ? LAUB : GRAS); G.art = [E.pfad, 0, -1, 0]; G.platte([A, C, P(c, s * (h - .04), c.y - .05), P(a, s * (h - .04), a.y - .05)], v, ERDE);
        if (!FERN || i % 3 === 0) for (let k = 0; k < 2; k++) if (r() < .5) { const f = r(), q = s * (h + (r() - .35) * .5), g = .07 + r() * r() * .3; steine.push([a.x + (c.x - a.x) * f + a.qx * q, a.y + (c.y - a.y) * f + .01, a.z + (c.z - a.z) * f + a.qz * q, g, r() * 6.3, r()]); } } }
      for (const [c, rohr, w] of [[S[0], l.a, 1], [S.at(-1), l.e, -1]]) if (rohr === 1) { // Rohr mit Stirnwand
        const n = S.length > 1 ? (w > 0 ? S[1] : S.at(-2)) : c, d = Math.hypot(n.x - c.x, n.z - c.z) || 1, tx = (n.x - c.x) / d, tz = (n.z - c.z) / d, B = h + .3, R = Math.min(.4, .2 + h * .2), Q = (q, y, v) => [c.x - tz * q + tx * v, y, c.z + tx * q + tz * v], u = c.y - .35, t = Math.max(c.y + R * 1.3 + .1, Math.min(c.y + 1.2, H(c.x - tx * .8, c.z - tz * .8) + .08)); G.art = [E.beton, 0, -1, 0];
        for (const [v, hin] of [[.02, 1], [-.26, -1]]) G.platte([Q(-B, u, v), Q(B, u, v), Q(B, t, v), Q(-B, t, v)], [tx * hin, 0, tz * hin], BETON); G.platte([Q(-B, t, .02), Q(B, t, .02), Q(B, t, -.26), Q(-B, t, -.26)], [0, 1, 0], BETON); for (const s of [-1, 1]) G.platte([Q(s * B, u, .02), Q(s * B, u, -.26), Q(s * B, t, -.26), Q(s * B, t, .02)], [-tz * s, 0, tx * s], BETON);
        for (const [R2, v, f] of [[R + .09, .03, hell('#8f8b82', .7)], [R, .04, LOCH]]) for (let i = 0; i < 6; i++) { const e = k => { const a = k / 12 * Math.PI * 2; return Q(Math.cos(a) * R2, c.y + R * .3 + Math.sin(a) * R2, v); }; G.platte([e(i * 2), e(i * 2 + 1), e(i * 2 + 2), Q(0, c.y + R * .3, v)], [tx, 0, tz], f); } }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); stoff ||= wasser(); const m = new THREE.Mesh(g, stoff); m.receiveShadow = true; m.renderOrder = 2.2; gr.add(m);
    if (steine.length) { steinForm ||= new THREE.IcosahedronGeometry(1, 1); steinStoff ||= pbr({ roughness: .85 }); const I = new THREE.InstancedMesh(steinForm.clone(), steinStoff, steine.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), F = new THREE.Color(); steine.forEach(([x, y, z, k, w, f], i) => { M.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(w * .1, w, .2)), new THREE.Vector3(k * 1.25, k * .62, k)); I.setMatrixAt(i, M); I.setColorAt(i, F.set(['#55524b', '#625e55', '#47453f', '#6c675b'][f * 4 | 0])); }); I.receiveShadow = true; I.castShadow = !FERN; gr.add(I); }
    T.bachPunkte = punkte;
  }
  /** Wasser fließen lassen; Rückgabe: wie laut es hier plätschert (0 bis 1) */
  function bild(dt, R, zeit, kacheln) {
    if (!stoff) return 0; uhr += dt; stoff.map.offset.y = uhr * .16 % 1; stoff.normalMap.offset.y = uhr * .27 % 1; stoff.color.set(['#a9b39a', '#8d8a7c', '#30373b', '#9aa097'][zeit]); let nah = 1e9;
    for (const T of kacheln) if (T.bachPunkte) for (let i = 0; i < T.bachPunkte.length; i += 2) { const d = (T.bachPunkte[i] - R.x) ** 2 + (T.bachPunkte[i + 1] - R.z) ** 2; if (d < nah) nah = d; } return Math.max(0, 1 - Math.sqrt(nah) / 26) ** 1.6;
  }
  return { lesen, wuchs, malen, besetzt, bauen, bild };
})();
